import 'server-only';

import { cookies } from 'next/headers';
import { cache } from 'react';

import type {
  EvidenceGrade,
  InterviewArc,
  RequirementState,
  SessionKind,
} from '@/contracts/domain';
import type { FactValue } from '@/contracts/facts';
import { env } from '@/config/env';
import { createClient } from '@/lib/supabase/server';
import { ACTIVE_ORG_COOKIE, canWriteRole } from '@/features/org';
import {
  ARC_ORDER,
  DOMAIN_META,
  INTERVIEW_CAPS,
  REFRESH_INTENT_KEYS,
  topicKeyForIntent,
} from '@/features/interview/constants';
import { buildCoverage, estimateMinutesRemaining } from '@/features/interview/progress';
import { ensureBusinessEntity } from '@/features/interview/entities';
import { selectAndScript } from '@/features/interview/intent-context';
import { acknowledgeAnswer } from '@/features/interview/scripted';
import { appendSessionEvent, type Db } from '@/features/interview/rpc';
import {
  displayFactValue,
  factLabel,
  loadTaxonomy,
  type CoverageRequirementRow,
  type TaxonomyCatalog,
} from '@/features/interview/taxonomy';
import {
  SESSION_PHASE,
  type CapturedItemView,
  type ConflictCardView,
  type GapView,
  type InterviewBundle,
  type InterviewMessageView,
  type InterviewSessionView,
  type PendingQuestionView,
  type RequirementView,
  type SessionLifecycleAction,
  type SessionPhase,
  type SessionSummaryView,
} from '@/features/interview/types';

// ---------------------------------------------------------------------------
// Org context
// ---------------------------------------------------------------------------

export interface InterviewOrgContext {
  orgId: string;
  orgName: string;
  slug: string;
  isDemo: boolean;
  canWrite: boolean;
}

/**
 * Resolve the organization the current user is interviewing for.
 *
 * `@/features/org` owns `requireOrgContext`, but that redirects on failure,
 * which is wrong inside a Route Handler. This returns `null` instead, and
 * agrees with the orgs feature on which org is active by reading the same
 * `handover.org` cookie. Membership is re-checked here every time, and RLS
 * refuses anything this check would miss.
 */
export const getInterviewOrg = cache(
  async (requestedOrgId?: string): Promise<InterviewOrgContext | null> => {
    const supabase = await createClient();

    const { data: claims } = await supabase.auth.getClaims();
    const userId =
      typeof claims?.claims?.sub === 'string' ? claims.claims.sub : null;

    if (!userId) return null;

    const { data: memberships, error } = await supabase
      .from('er_member')
      .select('org_id,role')
      .eq('user_id', userId);

    if (error || !memberships || memberships.length === 0) return null;

    // `@/features/org` exports the cookie NAME but keeps its reader internal,
    // so the cookie is read here rather than deep-importing that module.
    const cookieStore = await cookies();
    const cookieOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value ?? null;

    const chosen =
      memberships.find((row) => row.org_id === requestedOrgId) ??
      memberships.find((row) => row.org_id === cookieOrgId) ??
      memberships[0];

    const { data: org } = await supabase
      .from('er_org')
      .select('id,name,slug,is_demo')
      .eq('id', chosen.org_id)
      .maybeSingle();

    if (!org) return null;

    return {
      orgId: org.id,
      orgName: org.name,
      slug: org.slug,
      isDemo: org.is_demo,
      canWrite: canWriteRole(chosen.role),
    };
  },
);

// ---------------------------------------------------------------------------
// Session metadata
// ---------------------------------------------------------------------------

export interface SessionMetadata {
  phase: SessionPhase;
  elapsedSeconds: number;
  sittings: number;
  lastResumedAt: string | null;
  /** Selected but possibly never asked. Drives lost-question recovery. */
  pendingIntentKey: string | null;
  lastIntentKey: string | null;
  currentDomain: string | null;
  turnsInCurrentDomain: number;
  offeredDomainSwitchAtTurn: number | null;
  probesByTopic: Record<string, number>;
  domainTurnCounts: Record<string, number>;
  /** Refresh sessions only: the cutoff the changelog is measured against. */
  refreshBaseline: string | null;
  refreshIntentKeys: string[] | null;
}

const DEFAULT_METADATA: SessionMetadata = {
  phase: SESSION_PHASE.DRAFT,
  elapsedSeconds: 0,
  sittings: 0,
  lastResumedAt: null,
  pendingIntentKey: null,
  lastIntentKey: null,
  currentDomain: null,
  turnsInCurrentDomain: 0,
  offeredDomainSwitchAtTurn: null,
  probesByTopic: {},
  domainTurnCounts: {},
  refreshBaseline: null,
  refreshIntentKeys: null,
};

const PHASES: ReadonlySet<string> = new Set(Object.values(SESSION_PHASE));

function numberRecord(value: unknown): Record<string, number> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  const output: Record<string, number> = {};

  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === 'number' && Number.isFinite(entry)) {
      output[key] = entry;
    }
  }

  return output;
}

export function parseSessionMetadata(raw: unknown): SessionMetadata {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_METADATA };
  }

  const source = raw as Record<string, unknown>;
  const phase = source.phase;

  return {
    phase: PHASES.has(String(phase))
      ? (phase as SessionPhase)
      : SESSION_PHASE.ACTIVE,
    elapsedSeconds:
      typeof source.elapsedSeconds === 'number' ? source.elapsedSeconds : 0,
    sittings: typeof source.sittings === 'number' ? source.sittings : 0,
    lastResumedAt:
      typeof source.lastResumedAt === 'string' ? source.lastResumedAt : null,
    pendingIntentKey:
      typeof source.pendingIntentKey === 'string'
        ? source.pendingIntentKey
        : null,
    lastIntentKey:
      typeof source.lastIntentKey === 'string' ? source.lastIntentKey : null,
    currentDomain:
      typeof source.currentDomain === 'string' ? source.currentDomain : null,
    turnsInCurrentDomain:
      typeof source.turnsInCurrentDomain === 'number'
        ? source.turnsInCurrentDomain
        : 0,
    offeredDomainSwitchAtTurn:
      typeof source.offeredDomainSwitchAtTurn === 'number'
        ? source.offeredDomainSwitchAtTurn
        : null,
    probesByTopic: numberRecord(source.probesByTopic),
    domainTurnCounts: numberRecord(source.domainTurnCounts),
    refreshBaseline:
      typeof source.refreshBaseline === 'string'
        ? source.refreshBaseline
        : null,
    refreshIntentKeys: Array.isArray(source.refreshIntentKeys)
      ? source.refreshIntentKeys.filter(
          (entry): entry is string => typeof entry === 'string',
        )
      : null,
  };
}

/** The `er_session.status` value that corresponds to a product phase. */
function statusForPhase(
  phase: SessionPhase,
): 'active' | 'paused' | 'completed' | 'abandoned' {
  switch (phase) {
    case SESSION_PHASE.PAUSED:
      return 'paused';
    case SESSION_PHASE.COMPLETE:
      return 'completed';
    case SESSION_PHASE.ABANDONED:
      return 'abandoned';
    default:
      // draft, active and review all keep the row writable.
      return 'active';
  }
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export interface SessionRow {
  id: string;
  orgId: string;
  kind: SessionKind;
  status: string;
  arc: InterviewArc;
  title: string;
  turnCount: number;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  metadata: SessionMetadata;
}

function toSessionRow(row: {
  id: string;
  org_id: string;
  kind: string;
  status: string;
  arc: string | null;
  title: string | null;
  turn_count: number;
  started_at: string;
  updated_at: string;
  completed_at: string | null;
  metadata: unknown;
}): SessionRow {
  const metadata = parseSessionMetadata(row.metadata);

  return {
    id: row.id,
    orgId: row.org_id,
    kind: row.kind as SessionKind,
    status: row.status,
    arc: (row.arc as InterviewArc | null) ?? 'transferability',
    title: row.title ?? 'Exit interview',
    turnCount: row.turn_count,
    startedAt: row.started_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
    metadata,
  };
}

export function toSessionView(row: SessionRow): InterviewSessionView {
  return {
    id: row.id,
    orgId: row.orgId,
    kind: row.kind,
    phase: row.metadata.phase,
    title: row.title,
    arc: row.arc,
    turnCount: row.turnCount,
    version: row.turnCount,
    startedAt: row.startedAt,
    updatedAt: row.updatedAt,
    completedAt: row.completedAt,
    elapsedSeconds: row.metadata.elapsedSeconds,
    sittings: row.metadata.sittings,
  };
}

const SESSION_COLUMNS =
  'id,org_id,kind,status,arc,title,turn_count,started_at,updated_at,completed_at,metadata';

export async function listSessions(
  db: Db,
  orgId: string,
): Promise<InterviewSessionView[]> {
  const { data, error } = await db
    .from('er_session')
    .select(SESSION_COLUMNS)
    .eq('org_id', orgId)
    .order('updated_at', { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => toSessionView(toSessionRow(row)));
}

export async function getSessionRow(
  db: Db,
  orgId: string,
  sessionId: string,
): Promise<SessionRow | null> {
  const { data, error } = await db
    .from('er_session')
    .select(SESSION_COLUMNS)
    .eq('org_id', orgId)
    .eq('id', sessionId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return toSessionRow(data);
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export async function createSession(
  db: Db,
  input: {
    orgId: string;
    kind: SessionKind;
    arc?: InterviewArc;
    title?: string;
    refreshIntentKeys?: readonly string[];
  },
): Promise<SessionRow> {
  const isRefresh = input.kind === 'refresh';

  const metadata: SessionMetadata = {
    ...DEFAULT_METADATA,
    phase: SESSION_PHASE.DRAFT,
    sittings: 1,
    lastResumedAt: new Date().toISOString(),
    refreshBaseline: isRefresh ? new Date().toISOString() : null,
    refreshIntentKeys: isRefresh
      ? [...(input.refreshIntentKeys ?? REFRESH_INTENT_KEYS)]
      : null,
  };

  const { data, error } = await db
    .from('er_session')
    .insert({
      org_id: input.orgId,
      kind: input.kind,
      status: 'active',
      arc: input.arc ?? 'transferability',
      title:
        input.title ??
        (isRefresh ? 'Refresh check-in' : 'Exit interview'),
      metadata: metadata as unknown as never,
    })
    .select(SESSION_COLUMNS)
    .single();

  if (error) throw new Error(error.message);

  await appendSessionEvent(db, {
    orgId: input.orgId,
    eventType: 'session.created',
    sessionId: data.id,
    payload: { kind: input.kind },
  }).catch(() => undefined);

  return toSessionRow(data);
}

export interface UpdateSessionInput {
  orgId: string;
  sessionId: string;
  /** Optimistic guard. When supplied it must equal `er_session.turn_count`. */
  expectedVersion?: number;
  metadata: SessionMetadata;
  phase?: SessionPhase;
  arc?: InterviewArc;
}

export class SessionVersionConflictError extends Error {
  constructor(
    readonly expected: number,
    readonly actual: number,
  ) {
    super(
      `This interview moved on in another window (expected turn ${expected}, found ${actual}).`,
    );
    this.name = 'SessionVersionConflictError';
  }
}

/**
 * Write session metadata with an optimistic version check.
 *
 * `er_session.turn_count` is the version: it is bumped inside `er_commit_turn`
 * under a row lock, so two tabs cannot both advance the same session. The
 * `.eq('turn_count', expectedVersion)` predicate makes the metadata write fail
 * rather than clobber the other tab.
 */
export async function updateSession(
  db: Db,
  input: UpdateSessionInput,
): Promise<SessionRow> {
  const phase = input.phase ?? input.metadata.phase;
  const metadata: SessionMetadata = { ...input.metadata, phase };
  const status = statusForPhase(phase);

  let query = db
    .from('er_session')
    .update({
      status,
      metadata: metadata as unknown as never,
      updated_at: new Date().toISOString(),
      ...(input.arc ? { arc: input.arc } : {}),
      ...(phase === SESSION_PHASE.COMPLETE
        ? { completed_at: new Date().toISOString() }
        : {}),
    })
    .eq('org_id', input.orgId)
    .eq('id', input.sessionId);

  if (typeof input.expectedVersion === 'number') {
    query = query.eq('turn_count', input.expectedVersion);
  }

  const { data, error } = await query.select(SESSION_COLUMNS).maybeSingle();

  if (error) throw new Error(error.message);

  if (!data) {
    const current = await getSessionRow(db, input.orgId, input.sessionId);

    throw new SessionVersionConflictError(
      input.expectedVersion ?? -1,
      current?.turnCount ?? -1,
    );
  }

  return toSessionRow(data);
}

/**
 * Move a session through `draft → active ↔ paused → review → complete`.
 * Elapsed time accumulates per sitting so the timer survives a resume.
 */
export async function applyLifecycleAction(
  db: Db,
  input: {
    orgId: string;
    sessionId: string;
    action: SessionLifecycleAction;
    expectedVersion?: number;
  },
): Promise<SessionRow> {
  const row = await getSessionRow(db, input.orgId, input.sessionId);
  if (!row) throw new Error('Interview session not found.');

  const now = new Date();
  const metadata: SessionMetadata = { ...row.metadata };

  const closeSitting = (): void => {
    if (metadata.lastResumedAt) {
      const started = new Date(metadata.lastResumedAt).getTime();
      const delta = Math.max(0, Math.round((now.getTime() - started) / 1000));
      // Ignore an abandoned browser tab: cap one sitting at three hours.
      metadata.elapsedSeconds += Math.min(delta, 3 * 60 * 60);
      metadata.lastResumedAt = null;
    }
  };

  let phase: SessionPhase = metadata.phase;

  switch (input.action) {
    case 'start':
      phase = SESSION_PHASE.ACTIVE;
      metadata.lastResumedAt = now.toISOString();
      if (metadata.sittings === 0) metadata.sittings = 1;
      break;
    case 'resume':
      phase = SESSION_PHASE.ACTIVE;
      metadata.lastResumedAt = now.toISOString();
      metadata.sittings += 1;
      break;
    case 'pause':
      closeSitting();
      phase = SESSION_PHASE.PAUSED;
      break;
    case 'review':
      closeSitting();
      phase = SESSION_PHASE.REVIEW;
      break;
    case 'complete':
      closeSitting();
      phase = SESSION_PHASE.COMPLETE;
      break;
    case 'abandon':
      closeSitting();
      phase = SESSION_PHASE.ABANDONED;
      break;
  }

  metadata.phase = phase;

  const updated = await updateSession(db, {
    orgId: input.orgId,
    sessionId: input.sessionId,
    expectedVersion: input.expectedVersion,
    metadata,
    phase,
  });

  await appendSessionEvent(db, {
    orgId: input.orgId,
    eventType: `session.${input.action}`,
    sessionId: input.sessionId,
    payload: { phase },
  }).catch(() => undefined);

  return updated;
}

// ---------------------------------------------------------------------------
// Aggregated read for the interview room
// ---------------------------------------------------------------------------

export interface LatestRequirementState {
  requirementId: string;
  entityId: string;
  status: RequirementState;
  coverage: number;
  bestEvidenceGrade: EvidenceGrade | null;
  notes: string | null;
  updatedAt: string;
}

export interface SessionContext {
  session: SessionRow;
  org: InterviewOrgContext;
  taxonomy: TaxonomyCatalog;
  messages: InterviewMessageView[];
  ledger: Map<string, { timesAsked: number; answered: boolean }>;
  /** Latest state per (requirement, entity) across every session in the org. */
  requirementStates: LatestRequirementState[];
  entityNames: Map<string, string>;
  businessEntityId: string | null;
  conflicts: ConflictCardView[];
  captured: CapturedItemView[];
  lastTurnIntentKey: string | null;
  lastAssistantAt: string | null;
  lastTurnCommittedAt: string | null;
}

export async function loadSessionContext(
  db: Db,
  org: InterviewOrgContext,
  sessionId: string,
): Promise<SessionContext | null> {
  const session = await getSessionRow(db, org.orgId, sessionId);
  if (!session) return null;

  const taxonomy = await loadTaxonomy();

  const [
    messagesResult,
    ledgerResult,
    statesResult,
    entitiesResult,
    conflictsResult,
    observationsResult,
    turnsResult,
  ] = await Promise.all([
    db
      .from('er_message')
      .select('id,role,content,created_at,metadata')
      .eq('org_id', org.orgId)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .limit(300),
    db
      .from('er_question_ledger')
      .select('intent_key,times_asked,answered_at')
      .eq('org_id', org.orgId)
      .eq('session_id', sessionId),
    db
      .from('er_requirement_state')
      .select(
        'requirement_id,entity_id,status,coverage,best_evidence_grade,notes,updated_at',
      )
      .eq('org_id', org.orgId)
      .order('updated_at', { ascending: true }),
    db
      .from('er_entity')
      .select('id,name,entity_type')
      .eq('org_id', org.orgId)
      .eq('active', true)
      .limit(1_000),
    db
      .from('er_conflict')
      .select(
        'id,entity_id,fact_definition_id,current_value,proposed_value,created_at,current_fact_id,conflicting_observation_id',
      )
      .eq('org_id', org.orgId)
      .eq('status', 'open')
      .order('created_at', { ascending: true }),
    db
      .from('er_observation')
      .select(
        'id,entity_id,fact_definition_id,freeform_key,value,confidence,evidence_grade,quote,source_message_id,created_at',
      )
      .eq('org_id', org.orgId)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(500),
    db
      .from('er_turn')
      .select('ordinal,answer_message_id,next_intent_key,committed_at')
      .eq('org_id', org.orgId)
      .eq('session_id', sessionId)
      .order('ordinal', { ascending: true }),
  ]);

  for (const result of [
    messagesResult,
    ledgerResult,
    statesResult,
    entitiesResult,
    conflictsResult,
    observationsResult,
    turnsResult,
  ]) {
    if (result.error) throw new Error(result.error.message);
  }

  const entityNames = new Map<string, string>();
  let businessEntityId: string | null = null;

  for (const entity of entitiesResult.data ?? []) {
    entityNames.set(entity.id, entity.name);
    if (entity.entity_type === 'business' && !businessEntityId) {
      businessEntityId = entity.id;
    }
  }

  const messages: InterviewMessageView[] = (messagesResult.data ?? [])
    .filter((row) => row.role === 'assistant' || row.role === 'user')
    .map((row) => {
      const metadata = row.metadata as Record<string, unknown> | null;

      return {
        id: row.id,
        role: row.role as 'assistant' | 'user',
        content: row.content,
        createdAt: row.created_at,
        intentKey:
          metadata && typeof metadata.intentKey === 'string'
            ? metadata.intentKey
            : null,
      };
    });

  const ledger = new Map<string, { timesAsked: number; answered: boolean }>();

  for (const row of ledgerResult.data ?? []) {
    ledger.set(row.intent_key, {
      timesAsked: row.times_asked,
      answered: row.answered_at !== null,
    });
  }

  const latestByKey = new Map<string, LatestRequirementState>();

  for (const row of statesResult.data ?? []) {
    latestByKey.set(`${row.requirement_id}:${row.entity_id}`, {
      requirementId: row.requirement_id,
      entityId: row.entity_id,
      status: row.status as RequirementState,
      coverage: Number(row.coverage),
      bestEvidenceGrade: row.best_evidence_grade as EvidenceGrade | null,
      notes: row.notes,
      updatedAt: row.updated_at,
    });
  }

  const turnByAnswerMessage = new Map<string, number>();
  let lastTurnIntentKey: string | null = null;
  let lastTurnCommittedAt: string | null = null;

  for (const turn of turnsResult.data ?? []) {
    turnByAnswerMessage.set(turn.answer_message_id, turn.ordinal);
    lastTurnIntentKey = turn.next_intent_key;
    lastTurnCommittedAt = turn.committed_at;
  }

  const captured: CapturedItemView[] = (observationsResult.data ?? []).map(
    (row) => {
      const definition = row.fact_definition_id
        ? taxonomy.byFactId.get(row.fact_definition_id)
        : undefined;
      const key = definition?.key ?? row.freeform_key ?? 'observation';

      return {
        key,
        label: factLabel(key, definition),
        entityName: entityNames.get(row.entity_id) ?? 'the business',
        displayValue: displayFactValue(row.value as FactValue, definition),
        evidenceGrade: row.evidence_grade as EvidenceGrade,
        confidence: Number(row.confidence),
        quote: row.quote,
        scoreEligible: definition?.scoreEligible ?? false,
        turnOrdinal: row.source_message_id
          ? (turnByAnswerMessage.get(row.source_message_id) ?? 0)
          : 0,
      };
    },
  );

  const conflicts: ConflictCardView[] = (conflictsResult.data ?? []).map(
    (row) => {
      const definition = taxonomy.byFactId.get(row.fact_definition_id);
      const key = definition?.key ?? 'fact';

      return {
        id: row.id,
        entityId: row.entity_id,
        entityName: entityNames.get(row.entity_id) ?? 'the business',
        factKey: key,
        factLabel: factLabel(key, definition),
        currentValue: row.current_value as FactValue,
        currentDisplay: displayFactValue(
          row.current_value as FactValue,
          definition,
        ),
        currentAsOf: null,
        currentQuote: null,
        proposedValue: row.proposed_value as FactValue,
        proposedDisplay: displayFactValue(
          row.proposed_value as FactValue,
          definition,
        ),
        proposedAsOf: null,
        proposedQuote: null,
        createdAt: row.created_at,
      };
    },
  );

  const lastAssistant = [...messages]
    .reverse()
    .find((message) => message.role === 'assistant');

  return {
    session,
    org,
    taxonomy,
    messages,
    ledger,
    requirementStates: [...latestByKey.values()],
    entityNames,
    businessEntityId,
    conflicts,
    captured,
    lastTurnIntentKey,
    lastAssistantAt: lastAssistant?.createdAt ?? null,
    lastTurnCommittedAt,
  };
}

// ---------------------------------------------------------------------------
// Derived views
// ---------------------------------------------------------------------------

function requirementApplies(
  requirement: CoverageRequirementRow,
  session: SessionRow,
): boolean {
  const only = session.metadata.refreshIntentKeys;

  if (only && only.length > 0) {
    return only.includes(requirement.intentKey);
  }

  return true;
}

export function buildRequirementViews(
  context: SessionContext,
): RequirementView[] {
  const stateByRequirement = new Map<string, LatestRequirementState>();

  for (const state of context.requirementStates) {
    const existing = stateByRequirement.get(state.requirementId);

    if (!existing || existing.updatedAt < state.updatedAt) {
      stateByRequirement.set(state.requirementId, state);
    }
  }

  return context.taxonomy.requirements
    .filter((requirement) => requirementApplies(requirement, context.session))
    .map((requirement) => {
      const state = stateByRequirement.get(requirement.id);
      const ledger = context.ledger.get(requirement.intentKey);

      return {
        id: requirement.id,
        intentKey: requirement.intentKey,
        arc: requirement.arc,
        domain: requirement.domain,
        label: requirement.label,
        buyerReason: requirement.buyerReason,
        importance: requirement.importance,
        minimumEvidenceGrade: requirement.minimumEvidenceGrade,
        state: state?.status ?? 'missing',
        coverage: state?.coverage ?? 0,
        bestEvidenceGrade: state?.bestEvidenceGrade ?? null,
        timesAsked: ledger?.timesAsked ?? 0,
        answered: ledger?.answered ?? false,
      };
    });
}

/**
 * A gap is an intent the owner was asked and could not answer. "I don't know"
 * is recorded once and never nagged: the question ledger stops it coming back.
 */
export function buildGaps(
  requirements: RequirementView[],
  context: SessionContext,
): GapView[] {
  const notesByRequirement = new Map<string, string | null>();

  for (const state of context.requirementStates) {
    notesByRequirement.set(state.requirementId, state.notes);
  }

  return requirements
    .filter(
      (requirement) =>
        requirement.timesAsked > 0 &&
        (requirement.state === 'missing' || requirement.coverage === 0),
    )
    .map((requirement) => ({
      intentKey: requirement.intentKey,
      domain: requirement.domain,
      label: requirement.label,
      reason:
        notesByRequirement.get(requirement.id) ??
        'Asked during the interview and not answered yet.',
      importance: requirement.importance,
    }));
}

export function buildSessionSnapshot(context: SessionContext) {
  const requirements = buildRequirementViews(context);
  const coverage = buildCoverage(
    requirements,
    context.session.metadata.domainTurnCounts,
  );
  const gaps = buildGaps(requirements, context);

  return {
    requirements,
    coverage,
    gaps,
    estimatedMinutesRemaining: estimateMinutesRemaining(
      requirements,
      context.session.turnCount,
    ),
  };
}

/**
 * Everything the interview room renders, in one read.
 *
 * The pending question is recovered here: if the last committed turn nominated
 * an intent but no assistant message followed it, the answer was saved and the
 * question was lost. The room shows it again rather than silently stalling.
 */
export async function loadInterviewBundle(
  db: Db,
  org: InterviewOrgContext,
  sessionId: string,
): Promise<InterviewBundle | null> {
  const context = await loadSessionContext(db, org, sessionId);
  if (!context) return null;

  const businessEntityId =
    context.businessEntityId ??
    (await ensureBusinessEntity(db, org.orgId, org.orgName));

  const snapshot = buildSessionSnapshot(context);

  const lastAssistant = [...context.messages]
    .reverse()
    .find((message) => message.role === 'assistant');

  const lastUser = [...context.messages]
    .reverse()
    .find((message) => message.role === 'user');

  const pendingIntentKey =
    context.lastTurnIntentKey ?? context.session.metadata.pendingIntentKey;

  // The question was delivered if an assistant message carries this intent
  // key and it is the most recent assistant turn.
  const delivered =
    lastAssistant !== undefined &&
    lastAssistant.intentKey === pendingIntentKey &&
    (context.lastTurnCommittedAt === null ||
      lastAssistant.createdAt >= context.lastTurnCommittedAt);

  let pendingQuestion: PendingQuestionView | null = null;

  if (context.session.metadata.phase !== SESSION_PHASE.COMPLETE) {
    const selected = selectAndScript(context, businessEntityId, {
      forceIntentKey: pendingIntentKey,
      acknowledgement: delivered
        ? null
        : (acknowledgeAnswer(lastUser?.content ?? '') ?? null),
    });

    pendingQuestion = {
      intentKey: selected.intent.intentKey,
      text: delivered ? lastAssistant.content : selected.text,
      domain: selected.domain,
      arc: selected.arc,
      buyerReason: selected.buyerReason,
      recovered: !delivered && context.messages.length > 0,
    };
  }

  return {
    session: toSessionView(context.session),
    businessName: org.orgName,
    messages: context.messages,
    requirements: snapshot.requirements,
    coverage: snapshot.coverage,
    conflicts: context.conflicts,
    captured: context.captured,
    gaps: snapshot.gaps,
    pendingQuestion,
    estimatedMinutesRemaining: snapshot.estimatedMinutesRemaining,
    aiEnabled: env.AI_ENABLED,
  };
}

/** The completion summary shown when a sitting ends. */
export function buildSessionSummary(
  context: SessionContext,
): SessionSummaryView {
  const snapshot = buildSessionSnapshot(context);

  const domainsTouched = Object.entries(
    context.session.metadata.domainTurnCounts,
  )
    .filter(([, turns]) => turns > 0)
    .map(([domain]) => domain);

  return {
    turnsTaken: context.session.turnCount,
    minutesElapsed: Math.round(context.session.metadata.elapsedSeconds / 60),
    factsCaptured: context.captured.length,
    requirementsClosed: snapshot.coverage.satisfied + snapshot.coverage.partial,
    gapsRecorded: snapshot.gaps.length,
    openConflicts: context.conflicts.length,
    domainsTouched,
    captured: context.captured,
    gaps: snapshot.gaps,
  };
}

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

export function isSessionWritable(session: SessionRow): boolean {
  return (
    session.metadata.phase === SESSION_PHASE.DRAFT ||
    session.metadata.phase === SESSION_PHASE.ACTIVE ||
    session.metadata.phase === SESSION_PHASE.REVIEW
  );
}

export function isTurnCapReached(session: SessionRow): boolean {
  return session.turnCount >= INTERVIEW_CAPS.maxTurnsPerSession;
}

export function arcOrdinal(arc: InterviewArc): number {
  return ARC_ORDER.indexOf(arc) + 1;
}

export function domainExists(domain: string): boolean {
  return domain in DOMAIN_META;
}

export function aiEnabled(): boolean {
  return env.AI_ENABLED;
}
