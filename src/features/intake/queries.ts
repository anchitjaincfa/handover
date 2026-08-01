import 'server-only';

import {
  REQUIREMENT_STATE,
  type RequirementState,
} from '@/contracts/domain';
import { createClient } from '@/lib/supabase/server';

import {
  INTAKE_REQUIREMENT_KEYS,
  INTAKE_STEPS,
  type IntakeStep,
} from './steps';
import type {
  CoverageContribution,
  IntakeDraft,
  IntakeState,
  IntakeStepProgress,
} from './types';

/**
 * Reads for the intake wizard.
 *
 * Draft answers live on `er_session.metadata.intake`, which is the only place
 * a half-finished answer belongs: it is per-organization, it survives a closed
 * laptop, and it is never mistaken for canonical truth. Committed answers live
 * in `er_fact` and are read back here so the coverage panel reports what the
 * database actually holds rather than what the form thinks it sent.
 */

/**
 * why: `src/contracts/database.ts` was generated before migrations 0003–0005.
 * `er_fact.period_key` / `is_unknown` and
 * `er_coverage_requirement.required_fact_keys` exist in the schema but not in
 * the generated types, so the two reads below widen their rows explicitly.
 * Regenerating the contract is integration's call — see INTEGRATION_NOTES.md.
 */
interface FactRow {
  fact_definition_id: string;
  is_unknown: boolean | null;
  period_key: string | null;
  status: string;
}

interface RequirementRow {
  id: string;
  intent_key: string;
  label: string | null;
  importance: number;
  required_fact_keys: string[] | null;
}

interface SessionRow {
  id: string;
  metadata: unknown;
}

const EMPTY_PROGRESS: Record<string, IntakeStepProgress> = Object.fromEntries(
  INTAKE_STEPS.map((step) => [
    step.id,
    {
      stepId: step.id,
      visited: false,
      answered: 0,
      unknown: 0,
      total: step.fields.length,
      savedAt: null,
    } satisfies IntakeStepProgress,
  ]),
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Read the draft and per-step progress back out of session metadata. */
export function readIntakeMetadata(metadata: unknown): {
  draft: IntakeDraft;
  progress: Record<string, IntakeStepProgress>;
} {
  const draft: IntakeDraft = {};
  const progress: Record<string, IntakeStepProgress> = {
    ...structuredClone(EMPTY_PROGRESS),
  };

  if (!isRecord(metadata)) return { draft, progress };

  const intake = metadata.intake;
  if (!isRecord(intake)) return { draft, progress };

  if (isRecord(intake.draft)) {
    for (const [key, entry] of Object.entries(intake.draft)) {
      if (!isRecord(entry)) continue;

      if (entry.kind === 'unknown' && typeof entry.reason === 'string') {
        draft[key] = { kind: 'unknown', reason: entry.reason };
        continue;
      }

      if (
        entry.kind === 'value' &&
        (typeof entry.value === 'string' || typeof entry.value === 'number')
      ) {
        draft[key] = { kind: 'value', value: entry.value };
      }
    }
  }

  if (isRecord(intake.progress)) {
    for (const step of INTAKE_STEPS) {
      const entry = intake.progress[step.id];
      if (!isRecord(entry)) continue;

      progress[step.id] = {
        stepId: step.id,
        visited: entry.visited === true,
        answered: typeof entry.answered === 'number' ? entry.answered : 0,
        unknown: typeof entry.unknown === 'number' ? entry.unknown : 0,
        total: step.fields.length,
        savedAt: typeof entry.savedAt === 'string' ? entry.savedAt : null,
      };
    }
  }

  return { draft, progress };
}

/** The active intake session for this organization, if one has been started. */
export async function findIntakeSession(
  orgId: string,
): Promise<SessionRow | null> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('er_session')
    .select('id, metadata')
    .eq('org_id', orgId)
    .eq('kind', 'intake')
    .eq('status', 'active')
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return data ?? null;
}

/** The `business` and owner `person` entities intake writes against. */
export async function findIntakeEntities(orgId: string): Promise<{
  businessEntityId: string | null;
  ownerEntityId: string | null;
  attributes: Record<string, unknown>;
}> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('er_entity')
    .select('id, entity_type, external_key, attributes')
    .eq('org_id', orgId)
    .in('external_key', ['business', 'owner']);

  const business = (data ?? []).find((row) => row.external_key === 'business');
  const owner = (data ?? []).find((row) => row.external_key === 'owner');

  return {
    businessEntityId: business?.id ?? null,
    ownerEntityId: owner?.id ?? null,
    attributes: isRecord(business?.attributes) ? business.attributes : {},
  };
}

/**
 * What the requirements intake touches actually look like right now.
 *
 * Counted from `er_fact`, not from the draft: a value only counts once it has
 * been committed through `er_commit_turn`. A fact marked `is_unknown` counts
 * as a declared unknown — a finding — and deliberately does **not** count
 * towards coverage.
 */
export async function loadCoverage(
  orgId: string,
  requirementKeys: readonly string[] = INTAKE_REQUIREMENT_KEYS,
): Promise<CoverageContribution[]> {
  if (requirementKeys.length === 0) return [];

  const supabase = await createClient();

  const [requirementResult, definitionResult, factResult] = await Promise.all([
    supabase
      .from('er_coverage_requirement')
      .select('*')
      .in('intent_key', requirementKeys as string[]),
    supabase.from('er_fact_definition').select('id, key').eq('active', true),
    supabase
      .from('er_fact')
      .select('*')
      .eq('org_id', orgId)
      .eq('status', 'current'),
  ]);

  const requirements = (requirementResult.data ??
    []) as unknown as RequirementRow[];
  const definitions = definitionResult.data ?? [];
  const facts = (factResult.data ?? []) as unknown as FactRow[];

  const keyByDefinitionId = new Map(
    definitions.map((definition) => [definition.id, definition.key]),
  );

  const knownKeys = new Set<string>();
  const unknownKeys = new Set<string>();

  for (const fact of facts) {
    const key = keyByDefinitionId.get(fact.fact_definition_id);
    if (!key) continue;

    if (fact.is_unknown) unknownKeys.add(key);
    else knownKeys.add(key);
  }

  const order = new Map(requirementKeys.map((key, index) => [key, index]));

  return requirements
    .map((requirement) => {
      const required = requirement.required_fact_keys ?? [];
      const known = required.filter((key) => knownKeys.has(key)).length;
      const declaredUnknown = required.filter(
        (key) => unknownKeys.has(key) && !knownKeys.has(key),
      ).length;
      const coverage = required.length === 0 ? 0 : known / required.length;

      let state: RequirementState = REQUIREMENT_STATE.MISSING;
      if (known > 0 && known === required.length) {
        state = REQUIREMENT_STATE.SATISFIED;
      } else if (known > 0 || declaredUnknown > 0) {
        state = REQUIREMENT_STATE.PARTIAL;
      }

      return {
        intentKey: requirement.intent_key,
        label: requirement.label ?? requirement.intent_key,
        importance: requirement.importance,
        requiredKeys: required,
        known,
        declaredUnknown,
        coverage,
        state,
      } satisfies CoverageContribution;
    })
    .sort(
      (a, b) =>
        (order.get(a.intentKey) ?? 0) - (order.get(b.intentKey) ?? 0),
    );
}

/** Which step to drop someone on when they come back. */
export function resumeStep(
  progress: Record<string, IntakeStepProgress>,
): string {
  const next = INTAKE_STEPS.find((step) => !progress[step.id]?.visited);

  return next?.id ?? INTAKE_STEPS[INTAKE_STEPS.length - 1].id;
}

/** Everything the wizard needs, in one round of queries. */
export async function loadIntakeState(orgId: string): Promise<IntakeState> {
  const [session, entities] = await Promise.all([
    findIntakeSession(orgId),
    findIntakeEntities(orgId),
  ]);

  const { draft, progress } = readIntakeMetadata(session?.metadata);
  const coverage = await loadCoverage(orgId);

  return {
    orgId,
    businessEntityId: entities.businessEntityId,
    ownerEntityId: entities.ownerEntityId,
    sessionId: session?.id ?? null,
    draft,
    progress,
    coverage,
    resumeStepId: resumeStep(progress),
    complete: INTAKE_STEPS.every((step) => progress[step.id]?.visited),
  };
}

/** Coverage rows for one step only. */
export function coverageForStep(
  step: IntakeStep,
  coverage: readonly CoverageContribution[],
): CoverageContribution[] {
  return coverage.filter((entry) =>
    step.requirementKeys.includes(entry.intentKey),
  );
}
