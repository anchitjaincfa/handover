import 'server-only';

import type {
  CommitConflict,
  CommitObservation,
  CommitRequirementState,
} from '@/contracts/rpc';
import type { EvidenceGrade } from '@/contracts/domain';
import type { FactValue, JsonObject } from '@/contracts/facts';
import { env } from '@/config/env';
import { scrubCredentials } from '@/lib/ai/credential-safety';
import { extractTurn } from '@/lib/ai/extract-turn';
import type { InterviewExtraction } from '@/lib/ai/extraction';
import type { AiCallTelemetry } from '@/lib/ai/runtime';
import { refreshAnalysisAfterCanonicalWrite } from '@/features/analysis/server';
import { INTERVIEW_CAPS } from '@/features/interview/constants';
import {
  ensureBusinessEntity,
  externalKeyFor,
  resolveEntities,
  type EntityRef,
} from '@/features/interview/entities';
import {
  advanceCounters,
  selectAndScript,
} from '@/features/interview/intent-context';
import {
  appendAssistantQuestion,
  commitTurn,
  isProbeCapError,
  isTurnCapError,
  recordAiCall,
  type CommitFactV2,
  type Db,
} from '@/features/interview/rpc';
import {
  acknowledgeAnswer,
  isUnknownAnswer,
  isWeakAnswer,
  previousAnswerSummary,
} from '@/features/interview/scripted';
import {
  buildSessionSnapshot,
  isSessionWritable,
  isTurnCapReached,
  loadSessionContext,
  updateSession,
  SessionVersionConflictError,
  type InterviewOrgContext,
  type SessionContext,
} from '@/features/interview/session-repository';
import { displayFactValue, factLabel } from '@/features/interview/taxonomy';
import {
  SESSION_PHASE,
  type CapturedItemView,
  type SelectedIntent,
  type TurnRequestPayload,
} from '@/features/interview/types';

// ---------------------------------------------------------------------------
// Errors the route handler turns into HTTP responses
// ---------------------------------------------------------------------------

export class TurnRejectedError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'TurnRejectedError';
  }
}

// ---------------------------------------------------------------------------
// Result
// ---------------------------------------------------------------------------

export interface TurnResult {
  context: SessionContext;
  businessEntityId: string;
  /** Null when nothing was committed (question recovery). */
  commit: {
    turnId: string;
    ordinal: number;
    idempotentReplay: boolean;
  } | null;
  selected: SelectedIntent;
  captured: CapturedItemView[];
  newConflictIds: string[];
  version: number;
  /** Written to the cost ledger by the caller after the response is built. */
  telemetry: AiCallTelemetry[];
  credentialRedacted: boolean;
  answerText: string;
  acknowledgement: string | null;
  extractionFailed: boolean;
  /** The answer is safe; only its derived snapshot failed to refresh. */
  analysisRefreshFailed: boolean;
}

// ---------------------------------------------------------------------------
// Commit payload assembly
// ---------------------------------------------------------------------------

interface CommitPayload {
  observations: CommitObservation[];
  facts: CommitFactV2[];
  requirementStates: CommitRequirementState[];
  conflicts: CommitConflict[];
  captured: CapturedItemView[];
  newConflictIds: string[];
}

function freeformKeyForIntent(intentKey: string): string {
  return `interview.${intentKey.replace(/[.-]/g, '_')}`;
}

function collectEntityRefs(
  extraction: InterviewExtraction | null,
): EntityRef[] {
  if (!extraction) return [];

  return [
    ...extraction.observations.map((entry) => entry.entity),
    ...extraction.canonicalFactProposals.map((entry) => entry.entity),
    ...extraction.requirementUpdates.map((entry) => entry.entity),
    ...extraction.suggestedFreeformNotes.map((entry) => entry.entity),
  ];
}

/**
 * Turn the model's proposals plus the deterministic fallbacks into exactly one
 * `er_commit_turn` payload.
 *
 * Everything the model proposed is a *proposal*: unknown fact keys are
 * dropped, unresolved entities are dropped, and a contested value becomes an
 * `er_conflict` row rather than overwriting a canonical fact.
 */
function buildCommitPayload(input: {
  context: SessionContext;
  businessEntityId: string;
  extraction: InterviewExtraction | null;
  answerText: string;
  answeredIntentKey: string;
  entityIdByKey: Map<string, string>;
  turnOrdinalHint: number;
}): CommitPayload {
  const { context, businessEntityId, extraction, answerText } = input;
  const taxonomy = context.taxonomy;

  const observations: CommitObservation[] = [];
  const facts: CommitFactV2[] = [];
  const requirementStates: CommitRequirementState[] = [];
  const conflicts: CommitConflict[] = [];
  const captured: CapturedItemView[] = [];
  const newConflictIds: string[] = [];

  const answeredRequirement = taxonomy.byIntentKey.get(
    input.answeredIntentKey,
  );
  const unknown = isUnknownAnswer(answerText);

  const resolveEntity = (ref: EntityRef): string | null =>
    input.entityIdByKey.get(externalKeyFor(ref)) ??
    (ref.entityId && context.entityNames.has(ref.entityId)
      ? ref.entityId
      : null);

  // -- 1. Model observations ------------------------------------------------
  for (const observation of extraction?.observations ?? []) {
    const entityId = resolveEntity(observation.entity);
    if (!entityId) continue;

    const definition = observation.factKey
      ? taxonomy.byFactKey.get(observation.factKey)
      : undefined;

    if (observation.factKey && !definition) continue;

    const id = crypto.randomUUID();

    observations.push(
      definition
        ? {
            id,
            entity_id: entityId,
            fact_definition_id: definition.id,
            value: observation.value,
            confidence: observation.confidence,
            evidence_grade: observation.evidenceGrade,
            status: 'resolved',
            quote: observation.exactQuote,
          }
        : {
            id,
            entity_id: entityId,
            freeform_key: observation.freeformKey ?? 'interview.note',
            value: observation.value,
            confidence: observation.confidence,
            evidence_grade: observation.evidenceGrade,
            status: 'resolved',
            quote: observation.exactQuote,
          },
    );

    const key =
      observation.factKey ?? observation.freeformKey ?? 'interview.note';

    captured.push({
      key,
      label: factLabel(key, definition),
      entityName: observation.entity.displayName,
      displayValue: displayFactValue(observation.value, definition),
      evidenceGrade: observation.evidenceGrade,
      confidence: observation.confidence,
      quote: observation.exactQuote,
      scoreEligible: definition?.scoreEligible ?? false,
      turnOrdinal: input.turnOrdinalHint,
    });
  }

  // -- 2. Free-form notes ---------------------------------------------------
  for (const note of extraction?.suggestedFreeformNotes ?? []) {
    const entityId = resolveEntity(note.entity);
    if (!entityId) continue;

    observations.push({
      id: crypto.randomUUID(),
      entity_id: entityId,
      freeform_key: note.key,
      value: note.value,
      confidence: 0.5,
      evidence_grade: 'owner_stated',
      status: 'resolved',
      quote: note.exactQuote,
    });
  }

  // -- 3. Canonical fact proposals -----------------------------------------
  for (const proposal of extraction?.canonicalFactProposals ?? []) {
    if (proposal.disposition === 'do_not_promote') continue;

    const entityId = resolveEntity(proposal.entity);
    const definition = taxonomy.byFactKey.get(proposal.factKey);

    if (!entityId || !definition) continue;

    const observationId = crypto.randomUUID();

    observations.push({
      id: observationId,
      entity_id: entityId,
      fact_definition_id: definition.id,
      value: proposal.value,
      confidence: proposal.confidence,
      evidence_grade: proposal.evidenceGrade,
      status:
        proposal.disposition === 'create_conflict' ? 'disputed' : 'resolved',
      quote: proposal.exactQuote,
    });

    if (proposal.disposition === 'create_conflict') {
      const conflictId = crypto.randomUUID();
      newConflictIds.push(conflictId);

      conflicts.push({
        id: conflictId,
        entity_id: entityId,
        fact_definition_id: definition.id,
        current_fact_id: proposal.currentFactId,
        conflicting_observation_id: observationId,
        current_value: (proposal.currentValue ?? null) as FactValue,
        proposed_value: proposal.value,
      });

      continue;
    }

    facts.push({
      entity_id: entityId,
      fact_definition_id: definition.id,
      value: proposal.value,
      evidence_grade: proposal.evidenceGrade,
      confidence: proposal.confidence,
      observation_id: observationId,
      as_of_date: proposal.asOfDate,
      period_key: 'current',
    });

    captured.push({
      key: proposal.factKey,
      label: factLabel(proposal.factKey, definition),
      entityName: proposal.entity.displayName,
      displayValue: displayFactValue(proposal.value, definition),
      evidenceGrade: proposal.evidenceGrade,
      confidence: proposal.confidence,
      quote: proposal.exactQuote,
      scoreEligible: definition.scoreEligible,
      turnOrdinal: input.turnOrdinalHint,
    });
  }

  // -- 4. Requirement states ------------------------------------------------
  const seenRequirements = new Set<string>();

  for (const update of extraction?.requirementUpdates ?? []) {
    const requirement = taxonomy.byIntentKey.get(update.intentKey);
    if (!requirement) continue;

    seenRequirements.add(requirement.id);

    requirementStates.push({
      requirement_id: requirement.id,
      entity_id: businessEntityId,
      status: update.state,
      coverage: update.coverage,
      best_evidence_grade: update.bestEvidenceGrade,
      notes: update.notes,
    });
  }

  // Deterministic fallback. With AI off this is the ONLY thing that moves
  // coverage, which is what makes the scripted interview complete on its own.
  if (answeredRequirement && !seenRequirements.has(answeredRequirement.id)) {
    if (unknown) {
      requirementStates.push({
        requirement_id: answeredRequirement.id,
        entity_id: businessEntityId,
        status: 'missing',
        coverage: 0,
        best_evidence_grade: null,
        notes: `unknown: ${answerText.slice(0, 240)}`,
      });
    } else {
      const weak = isWeakAnswer(answerText);

      requirementStates.push({
        requirement_id: answeredRequirement.id,
        entity_id: businessEntityId,
        status: 'partial',
        coverage: weak ? 0.4 : 0.75,
        best_evidence_grade: 'owner_stated',
        notes: null,
      });
    }
  }

  // -- 5. "I don't know" persists as an unknown fact, not a blank -----------
  if (unknown && answeredRequirement) {
    const primaryKey = answeredRequirement.requiredFactKeys[0];
    const definition = primaryKey
      ? taxonomy.byFactKey.get(primaryKey)
      : undefined;

    if (definition) {
      facts.push({
        entity_id: businessEntityId,
        fact_definition_id: definition.id,
        is_unknown: true,
        unknown_reason: `Owner does not know (asked ${answeredRequirement.intentKey}).`,
        period_key: 'current',
        evidence_grade: 'owner_stated',
        confidence: 1,
      });

      captured.push({
        key: definition.key,
        label: factLabel(definition.key, definition),
        entityName: context.org.orgName,
        displayValue: 'Owner does not know — recorded as a gap',
        evidenceGrade: 'owner_stated',
        confidence: 1,
        quote: answerText.slice(0, 240),
        scoreEligible: false,
        turnOrdinal: input.turnOrdinalHint,
      });
    }
  }

  // -- 6. Always keep the verbatim answer, attributable to the question -----
  if (!unknown && answerText.trim().length > 0) {
    observations.push({
      id: crypto.randomUUID(),
      entity_id: businessEntityId,
      freeform_key: freeformKeyForIntent(input.answeredIntentKey),
      value: answerText,
      confidence: 0.4,
      evidence_grade: 'owner_stated',
      status: 'resolved',
      quote: answerText.slice(0, 1_500),
    });

    if (captured.length === 0 && answeredRequirement) {
      captured.push({
        key: freeformKeyForIntent(input.answeredIntentKey),
        label: answeredRequirement.label,
        entityName: context.org.orgName,
        displayValue: answerText.slice(0, 160),
        evidenceGrade: 'owner_stated',
        confidence: 0.4,
        quote: answerText.slice(0, 240),
        scoreEligible: false,
        turnOrdinal: input.turnOrdinalHint,
      });
    }
  }

  return {
    observations,
    facts,
    requirementStates,
    conflicts,
    captured,
    newConflictIds,
  };
}

// ---------------------------------------------------------------------------
// Extraction context
// ---------------------------------------------------------------------------

function buildExtractionInputs(
  context: SessionContext,
  businessEntityId: string,
): {
  entityCatalogJson: string;
  currentFactsJson: string;
  activeRequirementsJson: string;
  allowedFactKeysJson: string;
  evidenceContextJson: string;
} {
  const entities = [...context.entityNames.entries()]
    .slice(0, 120)
    .map(([id, name]) => ({ entityId: id, displayName: name }));

  const requirements = context.taxonomy.requirements
    .slice(0, 120)
    .map((requirement) => ({
      intentKey: requirement.intentKey,
      label: requirement.label,
      requiredFactKeys: requirement.requiredFactKeys,
    }));

  const allowedFactKeys = context.taxonomy.factDefinitions
    .filter((definition) => definition.scoreEligible)
    .map((definition) => definition.key);

  return {
    entityCatalogJson: JSON.stringify({
      businessEntityId,
      businessName: context.org.orgName,
      entities,
    }),
    currentFactsJson: JSON.stringify(
      context.captured.slice(-40).map((item) => ({
        key: item.key,
        entity: item.entityName,
        value: item.displayValue,
        grade: item.evidenceGrade,
      })),
    ),
    activeRequirementsJson: JSON.stringify(requirements),
    allowedFactKeysJson: JSON.stringify(allowedFactKeys),
    evidenceContextJson: JSON.stringify({
      source: 'exit_interview_answer',
      defaultEvidenceGrade: 'owner_stated',
      speaker: 'business owner',
    }),
  };
}

// ---------------------------------------------------------------------------
// The turn
// ---------------------------------------------------------------------------

/**
 * Commit one answer and choose the next question.
 *
 * Order matters and is fixed: persist the answer, extract, validate, commit
 * everything in the single `er_commit_turn` transaction, then select the next
 * intent. Only after all of that does the caller start streaming. Nothing
 * critical happens in `onEnd`.
 */
export async function runTurn(input: {
  db: Db;
  org: InterviewOrgContext;
  payload: TurnRequestPayload;
  signal?: AbortSignal;
}): Promise<TurnResult> {
  const { db, org, payload } = input;

  const context = await loadSessionContext(db, org, payload.sessionId);

  if (!context) {
    throw new TurnRejectedError(404, 'not_found', 'Interview session not found.');
  }

  if (!org.canWrite) {
    throw new TurnRejectedError(
      403,
      'read_only',
      'You have read-only access to this interview.',
    );
  }

  if (!isSessionWritable(context.session)) {
    throw new TurnRejectedError(
      409,
      'session_not_active',
      'This interview is paused or finished. Resume it before answering.',
    );
  }

  if (context.session.turnCount !== payload.expectedVersion) {
    throw new SessionVersionConflictError(
      payload.expectedVersion,
      context.session.turnCount,
    );
  }

  const businessEntityId = await ensureBusinessEntity(
    db,
    org.orgId,
    org.orgName,
  );

  const telemetry: AiCallTelemetry[] = [];

  // ---- Question recovery: no answer to commit, just re-ask ----------------
  if (payload.mode === 'resume_question') {
    const selected = selectAndScript(context, businessEntityId, {
      forceIntentKey: context.lastTurnIntentKey,
    });

    return {
      context,
      businessEntityId,
      commit: null,
      selected,
      captured: [],
      newConflictIds: [],
      version: context.session.turnCount,
      telemetry,
      credentialRedacted: false,
      answerText: '',
      acknowledgement: null,
      extractionFailed: false,
      analysisRefreshFailed: false,
    };
  }

  if (isTurnCapReached(context.session)) {
    throw new TurnRejectedError(
      409,
      'turn_cap',
      'This sitting has reached its limit. Start a new sitting to carry on.',
    );
  }

  // ---- Never trust the client's text --------------------------------------
  const raw = payload.answer.trim();

  if (raw.length === 0) {
    throw new TurnRejectedError(400, 'empty_answer', 'Type an answer first.');
  }

  if (raw.length > INTERVIEW_CAPS.maxAnswerCharacters) {
    throw new TurnRejectedError(
      400,
      'answer_too_long',
      'That answer is longer than this form accepts. Shorten it and send again.',
    );
  }

  const scrubbed = scrubCredentials(raw);
  const answerText = scrubbed.text;

  // ---- Model call 1 of 2: extraction --------------------------------------
  const extractionInputs = buildExtractionInputs(context, businessEntityId);

  // Which question is this answering? The client says so, but the server
  // decides: the committed `next_intent_key` and the session's own pending key
  // win over anything the browser sent.
  const claimedIntentKey =
    payload.answeredIntentKey ||
    context.session.metadata.pendingIntentKey ||
    context.lastTurnIntentKey ||
    '';

  const answeredIntent = selectAndScript(context, businessEntityId, {
    forceIntentKey: claimedIntentKey,
  });

  const pendingIntentKey =
    claimedIntentKey || answeredIntent.intent.intentKey;

  const extractionOutcome = await extractTurn(
    {
      selectedIntent: answeredIntent.intent,
      latestAnswer: answerText,
      ...extractionInputs,
    },
    { signal: input.signal },
  );

  if (extractionOutcome.telemetry) telemetry.push(extractionOutcome.telemetry);

  const entityRefs = collectEntityRefs(extractionOutcome.extraction);
  const resolved = await resolveEntities(db, org.orgId, entityRefs);

  const payloadToCommit = buildCommitPayload({
    context,
    businessEntityId,
    extraction: extractionOutcome.extraction,
    answerText,
    answeredIntentKey: pendingIntentKey,
    entityIdByKey: resolved.byKey,
    turnOrdinalHint: context.session.turnCount + 1,
  });

  // ---- Choose the next intent BEFORE committing ---------------------------
  //
  // `er_append_assistant_question` refuses any intent that is not the latest
  // turn's `next_intent_key`, so the selection has to be inside the same
  // commit. The selector is pure, so it runs against a projection of what the
  // transaction is about to write rather than against a second round trip.
  const projected = projectContext(context, {
    businessEntityId,
    requirementStates: payloadToCommit.requirementStates,
    answeredIntentKey: pendingIntentKey,
    answeredDomain: answeredIntent.domain,
    wasProbe:
      (context.ledger.get(pendingIntentKey)?.timesAsked ?? 0) > 1 ||
      isWeakAnswer(answerText),
  });

  const acknowledgement = acknowledgeAnswer(answerText);

  const selected = selectAndScript(projected, businessEntityId, {
    acknowledgement,
  });

  advanceCounters(projected.session.metadata, {
    answeredIntentKey: pendingIntentKey,
    answeredDomain: answeredIntent.domain,
    wasProbe: isWeakAnswer(answerText),
    turnCount: context.session.turnCount + 1,
    nextIntent: selected.intent,
  });

  // ---- The single transaction --------------------------------------------
  let commitResult;

  try {
    commitResult = await commitTurn(db, {
      p_org_id: org.orgId,
      p_session_id: context.session.id,
      p_idempotency_key: payload.idempotencyKey,
      p_answer_message: {
        client_message_id: payload.clientMessageId,
        content: answerText,
        metadata: {
          intentKey: pendingIntentKey,
          inputMode: payload.inputMode,
          credentialRedacted: scrubbed.redacted,
        } as JsonObject,
      },
      p_observations: payloadToCommit.observations,
      p_facts: payloadToCommit.facts,
      p_requirement_states: payloadToCommit.requirementStates,
      p_conflicts: payloadToCommit.conflicts,
      p_turn: {
        next_intent_key: selected.intent.intentKey,
        extraction_model: extractionOutcome.extraction
          ? env.AI_INTERVIEW_MODEL
          : null,
        extraction: (extractionOutcome.extraction
          ? { answerQuality: extractionOutcome.extraction.answerQuality }
          : {}) as JsonObject,
      },
    });
  } catch (error) {
    if (isTurnCapError(error)) {
      throw new TurnRejectedError(
        409,
        'turn_cap',
        'This sitting has reached its limit. Start a new sitting to carry on.',
      );
    }

    throw error;
  }

  // `er_commit_turn` has committed at this point. Analysis is deliberately a
  // second, best-effort transaction: a broken projection or storage RPC must
  // never make a safely recorded owner answer look lost.
  const analysisRefresh = await refreshAnalysisAfterCanonicalWrite(
    org.orgId,
    'interview',
  );

  // ---- Session bookkeeping ------------------------------------------------
  const metadata = { ...projected.session.metadata };
  metadata.pendingIntentKey = selected.intent.intentKey;

  if (metadata.phase === SESSION_PHASE.DRAFT) {
    metadata.phase = SESSION_PHASE.ACTIVE;
  }

  if (selected.intent.kind === 'complete') {
    metadata.phase = SESSION_PHASE.REVIEW;
  }

  const nextVersion = commitResult.ordinal;
  projected.session.turnCount = nextVersion;
  projected.session.metadata = metadata;

  try {
    await updateSession(db, {
      orgId: org.orgId,
      sessionId: context.session.id,
      expectedVersion: nextVersion,
      metadata,
    });
  } catch (error) {
    // The facts are already committed; losing the counters only costs the
    // breadth heuristic one turn of accuracy. Never fail the answer for it.
    if (!(error instanceof SessionVersionConflictError)) throw error;
  }

  return {
    context: projected,
    businessEntityId,
    commit: {
      turnId: commitResult.turnId,
      ordinal: commitResult.ordinal,
      idempotentReplay: commitResult.idempotentReplay,
    },
    selected,
    captured: payloadToCommit.captured,
    newConflictIds: payloadToCommit.newConflictIds,
    version: nextVersion,
    telemetry,
    credentialRedacted:
      scrubbed.redacted || extractionOutcome.credentialsDropped,
    answerText,
    acknowledgement,
    extractionFailed: extractionOutcome.failure !== null,
    analysisRefreshFailed: !analysisRefresh.ok,
  };
}

/**
 * A local projection of what the transaction is about to persist, so the
 * deterministic selector sees post-commit state without a second read.
 */
function projectContext(
  context: SessionContext,
  input: {
    businessEntityId: string;
    requirementStates: CommitRequirementState[];
    answeredIntentKey: string;
    answeredDomain: string | null;
    wasProbe: boolean;
  },
): SessionContext {
  const now = new Date().toISOString();

  const states = [...context.requirementStates];

  for (const state of input.requirementStates) {
    const index = states.findIndex(
      (entry) =>
        entry.requirementId === state.requirement_id &&
        entry.entityId === state.entity_id,
    );

    const projectedState = {
      requirementId: state.requirement_id,
      entityId: state.entity_id,
      status: state.status,
      coverage: state.coverage ?? 0,
      bestEvidenceGrade: (state.best_evidence_grade ?? null) as
        | EvidenceGrade
        | null,
      notes: state.notes ?? null,
      updatedAt: now,
    };

    if (index >= 0) states[index] = projectedState;
    else states.push(projectedState);
  }

  const ledger = new Map(context.ledger);
  const existing = ledger.get(input.answeredIntentKey);

  if (existing) {
    ledger.set(input.answeredIntentKey, { ...existing, answered: true });
  }

  return {
    ...context,
    requirementStates: states,
    ledger,
    session: {
      ...context.session,
      turnCount: context.session.turnCount + 1,
      metadata: {
        ...context.session.metadata,
        probesByTopic: { ...context.session.metadata.probesByTopic },
        domainTurnCounts: { ...context.session.metadata.domainTurnCounts },
      },
    },
  };
}

/**
 * The first question of a sitting: nothing to commit, so the intent is chosen
 * straight from current coverage.
 */
export async function openingQuestion(input: {
  db: Db;
  org: InterviewOrgContext;
  sessionId: string;
}): Promise<{
  context: SessionContext;
  businessEntityId: string;
  selected: SelectedIntent;
}> {
  const context = await loadSessionContext(input.db, input.org, input.sessionId);

  if (!context) {
    throw new TurnRejectedError(404, 'not_found', 'Interview session not found.');
  }

  const businessEntityId = await ensureBusinessEntity(
    input.db,
    input.org.orgId,
    input.org.orgName,
  );

  const selected = selectAndScript(context, businessEntityId, {
    forceIntentKey: context.lastTurnIntentKey,
  });

  return { context, businessEntityId, selected };
}

/**
 * Persist the assistant question and its ledger row.
 *
 * Called after the phrasing text is final. If it fails, the turn is still
 * safely committed and `pendingIntentKey` plus the missing assistant message
 * let the next page load recover the question — which is exactly the
 * "answer saved but question lost" case.
 */
export async function persistQuestion(input: {
  db: Db;
  orgId: string;
  sessionId: string;
  intentKey: string;
  text: string;
  domain: string | null;
  buyerReason: string | null;
}): Promise<{ ok: boolean; probeCapReached: boolean }> {
  try {
    await appendAssistantQuestion(input.db, {
      orgId: input.orgId,
      sessionId: input.sessionId,
      clientMessageId: `q:${input.sessionId}:${input.intentKey}:${Date.now()}`,
      intentKey: input.intentKey,
      content: input.text,
      metadata: {
        intentKey: input.intentKey,
        domain: input.domain,
        buyerReason: input.buyerReason,
      },
    });

    return { ok: true, probeCapReached: false };
  } catch (error) {
    return { ok: false, probeCapReached: isProbeCapError(error) };
  }
}

/** One `er_ai_call` row per model call. Never allowed to fail a turn. */
export async function writeCostLedger(
  db: Db,
  orgId: string,
  sessionId: string | null,
  entries: readonly AiCallTelemetry[],
): Promise<void> {
  for (const telemetry of entries.slice(
    0,
    INTERVIEW_CAPS.maxModelCallsPerAnswer,
  )) {
    await recordAiCall(db, { orgId, sessionId, telemetry }).catch(
      () => undefined,
    );
  }
}

/**
 * Everything the UI needs after a turn: the running capture list, the coverage
 * rings, and the question that comes next.
 */
export function summariseTurn(result: TurnResult) {
  const snapshot = buildSessionSnapshot(result.context);

  return {
    ...snapshot,
    previousAnswerSummary: previousAnswerSummary(result.answerText),
  };
}
