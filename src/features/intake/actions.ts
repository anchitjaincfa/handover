'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { EVIDENCE_GRADE, REQUIREMENT_STATE } from '@/contracts/domain';
import type { JsonObject, JsonValue } from '@/contracts/facts';
import { createClient } from '@/lib/supabase/server';

import { refreshAnalysisAfterCanonicalWrite } from '@/features/analysis/server';
import { requireOrgContext } from '@/features/org';

import {
  findIntakeEntities,
  findIntakeSession,
  loadCoverage,
  readIntakeMetadata,
} from './queries';
import { factValueFor, parseStepForm, stepIdSchema } from './schemas';
import {
  INTAKE_STEPS,
  INTAKE_SUBJECT,
  findStep,
  stepIndex,
  type IntakeField,
} from './steps';
import type {
  IntakeAnswer,
  IntakeDraft,
  IntakeSaveState,
  IntakeStepProgress,
} from './types';

/**
 * Saving one step of the business profile.
 *
 * The write path is **`er_commit_turn` and nothing else**. That RPC is the
 * only writer for `er_fact`, and since migration 0005 it takes everything
 * intake needs: `period_key` for the three-year revenue series, and
 * `is_unknown` + `unknown_reason` so "I don't know" is persisted as an answer
 * instead of being dropped on the floor.
 *
 * Order matters. The draft is written to the session first, so a failure in
 * the commit never loses what someone typed; the commit runs second and is
 * transactional; the progress record is written last, from what actually
 * committed.
 */

const CURRENT_YEAR = 2026;

interface CommitFactPayload extends JsonObject {
  entity_id: string;
  fact_definition_id: string;
  value: JsonValue;
  period_key: string;
  is_unknown: boolean;
  unknown_reason: string | null;
  evidence_grade: string;
  confidence: number;
}

function saveError(
  stepId: string,
  message: string,
  fieldErrors: Record<string, string> = {},
): IntakeSaveState {
  return { status: 'error', message, fieldErrors, stepId };
}

function describeCommitError(error: unknown): string {
  const message =
    typeof (error as { message?: unknown })?.message === 'string'
      ? (error as { message: string }).message
      : '';

  if (/invalid value for fact|invalid enum value/i.test(message)) {
    return 'Handover could not store one of those answers. Nothing on this step was saved. Check the figures and try again, or mark the one you are unsure about as "I don’t know".';
  }

  if (/forbidden|permission denied|row-level security/i.test(message)) {
    return 'Your account can read this business but not change it. Ask an owner to fill this in, or to make you a collaborator.';
  }

  if (/active session not found/i.test(message)) {
    return 'Your intake session had already been closed. Reload the page and we will start a fresh one.';
  }

  if (/session turn cap reached/i.test(message)) {
    return 'This intake has been saved as many times as one session allows. Reload the page to continue in a new one.';
  }

  return 'We could not save that. Nothing was changed. Try again in a moment.';
}

/**
 * Make sure the business entity, the owner entity and an active intake
 * session all exist. Called on the first save and idempotent afterwards.
 */
async function ensureScaffold(
  orgId: string,
  orgName: string,
): Promise<{
  businessEntityId: string;
  ownerEntityId: string;
  sessionId: string;
  attributes: Record<string, unknown>;
}> {
  const supabase = await createClient();
  const existing = await findIntakeEntities(orgId);

  let businessEntityId = existing.businessEntityId;
  let ownerEntityId = existing.ownerEntityId;

  if (!businessEntityId) {
    const { data, error } = await supabase
      .from('er_entity')
      .insert({
        org_id: orgId,
        entity_type: 'business',
        name: orgName,
        external_key: 'business',
      })
      .select('id')
      .single();

    if (error || !data) throw error ?? new Error('business entity not created');
    businessEntityId = data.id;
  }

  if (!ownerEntityId) {
    const { data, error } = await supabase
      .from('er_entity')
      .insert({
        org_id: orgId,
        entity_type: 'person',
        name: 'Owner',
        external_key: 'owner',
        parent_id: businessEntityId,
      })
      .select('id')
      .single();

    if (error || !data) throw error ?? new Error('owner entity not created');
    ownerEntityId = data.id;
  }

  const session = await findIntakeSession(orgId);
  let sessionId = session?.id ?? null;

  if (!sessionId) {
    const { data, error } = await supabase
      .from('er_session')
      .insert({
        org_id: orgId,
        kind: 'intake',
        status: 'active',
        title: 'Business profile',
        metadata: {},
      })
      .select('id')
      .single();

    if (error || !data) throw error ?? new Error('intake session not created');
    sessionId = data.id;
  }

  return {
    businessEntityId,
    ownerEntityId,
    sessionId,
    attributes: existing.attributes,
  };
}

function summariseForTranscript(
  fields: readonly IntakeField[],
  answers: IntakeDraft,
): string {
  const lines = fields
    .filter((field) => answers[field.name])
    .map((field) => {
      const answer = answers[field.name];

      if (answer.kind === 'unknown') {
        return `${field.label} — I don’t know.`;
      }

      const option = field.options?.find(
        (candidate) => candidate.value === String(answer.value),
      );

      return `${field.label} — ${option?.label ?? answer.value}`;
    });

  return lines.length > 0
    ? lines.join('\n')
    : 'No answers were given on this step.';
}

export async function saveIntakeStepAction(
  _previous: IntakeSaveState,
  formData: FormData,
): Promise<IntakeSaveState> {
  const context = await requireOrgContext();

  const stepParse = stepIdSchema.safeParse(formData.get('stepId'));

  if (!stepParse.success) {
    return saveError('business', 'We lost track of which step you were on. Start again from the top.');
  }

  const step = findStep(stepParse.data);

  if (!step) {
    return saveError('business', 'That step does not exist any more.');
  }

  if (!context.canWrite) {
    return saveError(
      step.id,
      'Your account can read this business but not change it. Ask an owner to fill this in, or to make you a collaborator.',
    );
  }

  const intent = String(formData.get('intent') ?? 'next');
  const { answers, fieldErrors } = parseStepForm(step, formData);

  if (Object.keys(fieldErrors).length > 0) {
    return saveError(
      step.id,
      'A couple of answers need another look. Nothing has been lost.',
      fieldErrors,
    );
  }

  let scaffold: Awaited<ReturnType<typeof ensureScaffold>>;

  try {
    scaffold = await ensureScaffold(context.org.id, context.org.name);
  } catch {
    return saveError(
      step.id,
      'We could not open your business profile for editing. Reload the page and try again.',
    );
  }

  const supabase = await createClient();

  // 1. Draft first, so nothing typed is ever lost to a failed commit.
  const session = await findIntakeSession(context.org.id);
  const { draft: existingDraft, progress: existingProgress } =
    readIntakeMetadata(session?.metadata);

  const mergedDraft: IntakeDraft = { ...existingDraft, ...answers };

  await supabase
    .from('er_session')
    .update({
      metadata: {
        intake: {
          draft: mergedDraft as unknown as JsonObject,
          progress: existingProgress as unknown as JsonObject,
          updatedAt: new Date().toISOString(),
        },
      },
      updated_at: new Date().toISOString(),
    })
    .eq('id', scaffold.sessionId)
    .eq('org_id', context.org.id);

  // 2. Attributes that have no taxonomy key. Context, never facts.
  const attributeUpdates: Record<string, unknown> = {};

  for (const field of step.fields) {
    if (!field.attribute) continue;

    const answer = answers[field.name];
    if (!answer) continue;

    attributeUpdates[field.attribute] =
      answer.kind === 'value' ? answer.value : null;
  }

  if (Object.keys(attributeUpdates).length > 0) {
    await supabase
      .from('er_entity')
      .update({
        attributes: {
          ...scaffold.attributes,
          ...attributeUpdates,
        } as unknown as JsonObject,
        updated_at: new Date().toISOString(),
      })
      .eq('id', scaffold.businessEntityId)
      .eq('org_id', context.org.id);
  }

  // 3. Facts, through the one RPC allowed to write them.
  const definitionKeys = step.fields
    .map((field) => field.factKey)
    .filter((key): key is string => Boolean(key));

  const { data: definitions } = await supabase
    .from('er_fact_definition')
    .select('id, key')
    .in('key', definitionKeys)
    .eq('active', true);

  const definitionIdByKey = new Map(
    (definitions ?? []).map((definition) => [definition.key, definition.id]),
  );

  const facts: CommitFactPayload[] = [];

  for (const field of step.fields) {
    if (!field.factKey) continue;

    const answer: IntakeAnswer | undefined = answers[field.name];
    if (!answer) continue;

    const definitionId = definitionIdByKey.get(field.factKey);
    if (!definitionId) continue;

    const entityId =
      field.subject === INTAKE_SUBJECT.OWNER
        ? scaffold.ownerEntityId
        : scaffold.businessEntityId;

    if (answer.kind === 'unknown') {
      facts.push({
        entity_id: entityId,
        fact_definition_id: definitionId,
        value: null,
        period_key: field.periodKey ?? 'current',
        is_unknown: true,
        unknown_reason: answer.reason,
        evidence_grade: EVIDENCE_GRADE.OWNER_STATED,
        confidence: 1,
      });
      continue;
    }

    facts.push({
      entity_id: entityId,
      fact_definition_id: definitionId,
      value: factValueFor(field, answer, CURRENT_YEAR),
      period_key: field.periodKey ?? 'current',
      is_unknown: false,
      unknown_reason: null,
      evidence_grade: EVIDENCE_GRADE.OWNER_STATED,
      confidence: 0.7,
    });
  }

  const answeredCount = Object.values(answers).filter(
    (answer) => answer.kind === 'value',
  ).length;
  const unknownCount = Object.values(answers).filter(
    (answer) => answer.kind === 'unknown',
  ).length;

  if (facts.length > 0 || answeredCount > 0) {
    const stamp = new Date().toISOString();
    const clientMessageId = `intake:${step.id}:${stamp}`;

    const { error } = await supabase.rpc('er_commit_turn', {
      p_org_id: context.org.id,
      p_session_id: scaffold.sessionId,
      p_idempotency_key: clientMessageId,
      p_answer_message: {
        client_message_id: clientMessageId,
        content: `Business profile — ${step.title}\n\n${summariseForTranscript(step.fields, answers)}`,
        metadata: { source: 'intake', stepId: step.id },
      },
      p_observations: [],
      p_facts: facts as unknown as JsonValue,
      p_requirement_states: [],
      p_conflicts: [],
      p_turn: { next_intent_key: null, extraction_model: null, extraction: {} },
    });

    if (error) {
      return saveError(step.id, describeCommitError(error));
    }
  }

  // 4. Requirement states, recomputed from what the database now holds.
  await writeRequirementStates(
    context.org.id,
    scaffold.sessionId,
    scaffold.businessEntityId,
    step.requirementKeys,
  );

  // The answers are already committed. A projection/storage failure must not
  // turn this into a failed save or tempt the owner to submit the turn again.
  const analysisRefresh = await refreshAnalysisAfterCanonicalWrite(
    context.org.id,
    'intake',
  );

  // 5. Progress last, from the committed result.
  const nextProgress: Record<string, IntakeStepProgress> = {
    ...existingProgress,
    [step.id]: {
      stepId: step.id,
      visited: true,
      answered: answeredCount,
      unknown: unknownCount,
      total: step.fields.length,
      savedAt: new Date().toISOString(),
    },
  };

  await supabase
    .from('er_session')
    .update({
      metadata: {
        intake: {
          draft: mergedDraft as unknown as JsonObject,
          progress: nextProgress as unknown as JsonObject,
          updatedAt: new Date().toISOString(),
        },
      },
      updated_at: new Date().toISOString(),
    })
    .eq('id', scaffold.sessionId)
    .eq('org_id', context.org.id);

  revalidatePath('/intake');
  revalidatePath(`/intake/${step.id}`);
  revalidatePath('/dashboard');

  if (intent === 'save') {
    return {
      status: 'success',
      message:
        analysisRefresh.ok
          ? 'Saved. You can close this and come back to it whenever suits.'
          : 'Your answers are saved. The score and analysis could not refresh just now, so they may take another save to catch up.',
      fieldErrors: {},
      stepId: step.id,
    };
  }

  const index = stepIndex(step.id);
  const next = INTAKE_STEPS[index + 1];

  redirect(next ? `/intake/${next.id}` : '/intake/done');
}

/**
 * Recompute `er_requirement_state` for the requirements this step touches.
 *
 * Written as a plain upsert rather than through `er_commit_turn`: requirement
 * state is a derived read-back of `er_fact`, not canonical truth, and the RPC
 * only accepts it alongside a turn. `er_requirement_state` has ordinary
 * insert/update policies for org writers.
 */
async function writeRequirementStates(
  orgId: string,
  sessionId: string,
  entityId: string,
  requirementKeys: readonly string[],
): Promise<void> {
  const supabase = await createClient();
  const coverage = await loadCoverage(orgId, requirementKeys);

  if (coverage.length === 0) return;

  const { data: rows } = await supabase
    .from('er_coverage_requirement')
    .select('id, intent_key')
    .in('intent_key', requirementKeys as string[]);

  const idByIntent = new Map(
    (rows ?? []).map((row) => [row.intent_key, row.id]),
  );

  const payload = coverage
    .map((entry) => {
      const requirementId = idByIntent.get(entry.intentKey);
      if (!requirementId) return null;

      return {
        org_id: orgId,
        session_id: sessionId,
        requirement_id: requirementId,
        entity_id: entityId,
        status:
          entry.state === REQUIREMENT_STATE.SATISFIED
            ? REQUIREMENT_STATE.SATISFIED
            : entry.known > 0 || entry.declaredUnknown > 0
              ? REQUIREMENT_STATE.PARTIAL
              : REQUIREMENT_STATE.MISSING,
        coverage: Number(entry.coverage.toFixed(3)),
        best_evidence_grade:
          entry.known > 0 ? EVIDENCE_GRADE.OWNER_STATED : null,
        notes:
          entry.declaredUnknown > 0
            ? `${entry.declaredUnknown} of ${entry.requiredKeys.length} recorded as "the owner does not know".`
            : null,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (payload.length === 0) return;

  await supabase
    .from('er_requirement_state')
    .upsert(payload, { onConflict: 'session_id,requirement_id,entity_id' });
}
