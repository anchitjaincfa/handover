/**
 * Shared interview types. Safe to import from Client Components: nothing here
 * imports `server-only`, the Supabase client, or `@/config/env`.
 */

import type {
  EvidenceGrade,
  InterviewArc,
  RequirementState,
  SessionKind,
} from '@/contracts/domain';
import type { FactValue } from '@/contracts/facts';
import type { NextIntent } from '@/features/interview/next-intent';

// ---------------------------------------------------------------------------
// Session lifecycle
// ---------------------------------------------------------------------------

/**
 * Product lifecycle: `draft → active ↔ paused → review → complete`.
 *
 * `er_session.status` only knows `active | paused | completed | abandoned`, so
 * the finer phase lives in `er_session.metadata.phase` and the two are kept in
 * step by `session-repository.ts`:
 *
 *   draft   → status 'active'    (created, no question asked yet)
 *   active  → status 'active'
 *   paused  → status 'paused'    (SQL then refuses turn commits)
 *   review  → status 'active'    (coverage done, owner reading the summary)
 *   complete→ status 'completed' (completed_at set)
 *   abandoned → status 'abandoned'
 */
export const SESSION_PHASE = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  PAUSED: 'paused',
  REVIEW: 'review',
  COMPLETE: 'complete',
  ABANDONED: 'abandoned',
} as const;

export type SessionPhase =
  (typeof SESSION_PHASE)[keyof typeof SESSION_PHASE];

export const SESSION_PHASE_LABEL: Record<SessionPhase, string> = {
  draft: 'Not started',
  active: 'In progress',
  paused: 'Paused',
  review: 'Ready to review',
  complete: 'Finished',
  abandoned: 'Abandoned',
};

export type SessionLifecycleAction =
  | 'start'
  | 'pause'
  | 'resume'
  | 'review'
  | 'complete'
  | 'abandon';

// ---------------------------------------------------------------------------
// Read models
// ---------------------------------------------------------------------------

export interface InterviewMessageView {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  createdAt: string;
  /** Set on assistant messages so the UI can show "why buyers ask this". */
  intentKey: string | null;
}

export interface RequirementView {
  id: string;
  intentKey: string;
  arc: InterviewArc;
  domain: string;
  label: string;
  buyerReason: string | null;
  importance: 1 | 2 | 3 | 4 | 5;
  minimumEvidenceGrade: EvidenceGrade;
  state: RequirementState;
  coverage: number;
  bestEvidenceGrade: EvidenceGrade | null;
  timesAsked: number;
  answered: boolean;
}

export interface DomainProgressView {
  domain: string;
  label: string;
  arc: InterviewArc;
  total: number;
  satisfied: number;
  partial: number;
  disputed: number;
  /** 0–100, weighted by requirement importance. */
  coveragePct: number;
  turnsSpent: number;
}

export interface ArcProgressView {
  arc: InterviewArc;
  label: string;
  question: string;
  coveragePct: number;
  domains: DomainProgressView[];
}

export interface CoverageSnapshot {
  totalRequirements: number;
  satisfied: number;
  partial: number;
  missing: number;
  disputed: number;
  notApplicable: number;
  /** 0–100, importance-weighted across every applicable requirement. */
  coveragePct: number;
  arcs: ArcProgressView[];
}

export interface CapturedItemView {
  /** Fact key or free-form key. */
  key: string;
  label: string;
  entityName: string;
  displayValue: string;
  evidenceGrade: EvidenceGrade;
  confidence: number;
  quote: string | null;
  scoreEligible: boolean;
  turnOrdinal: number;
}

export interface ConflictCardView {
  id: string;
  entityId: string;
  entityName: string;
  factKey: string;
  factLabel: string;
  currentValue: FactValue;
  currentDisplay: string;
  currentAsOf: string | null;
  currentQuote: string | null;
  proposedValue: FactValue;
  proposedDisplay: string;
  proposedAsOf: string | null;
  proposedQuote: string | null;
  createdAt: string;
}

export interface GapView {
  intentKey: string;
  domain: string;
  label: string;
  reason: string;
  importance: 1 | 2 | 3 | 4 | 5;
}

export interface SessionSummaryView {
  turnsTaken: number;
  minutesElapsed: number;
  factsCaptured: number;
  requirementsClosed: number;
  gapsRecorded: number;
  openConflicts: number;
  domainsTouched: string[];
  captured: CapturedItemView[];
  gaps: GapView[];
}

export interface InterviewSessionView {
  id: string;
  orgId: string;
  kind: SessionKind;
  phase: SessionPhase;
  title: string;
  arc: InterviewArc;
  turnCount: number;
  /** Optimistic concurrency token. Equals `er_session.turn_count`. */
  version: number;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  /** Seconds of wall-clock time recorded across all sittings. */
  elapsedSeconds: number;
  sittings: number;
}

export interface PendingQuestionView {
  intentKey: string;
  /** Deterministic phrasing. Always present, model or no model. */
  text: string;
  domain: string | null;
  arc: InterviewArc | null;
  buyerReason: string | null;
  /** True when a previous sitting committed an answer but lost the question. */
  recovered: boolean;
}

export interface InterviewBundle {
  session: InterviewSessionView;
  businessName: string;
  messages: InterviewMessageView[];
  requirements: RequirementView[];
  coverage: CoverageSnapshot;
  conflicts: ConflictCardView[];
  captured: CapturedItemView[];
  gaps: GapView[];
  /** The question waiting to be asked, or null when the interview is done. */
  pendingQuestion: PendingQuestionView | null;
  estimatedMinutesRemaining: number;
  aiEnabled: boolean;
}

// ---------------------------------------------------------------------------
// Turn wire format
// ---------------------------------------------------------------------------

export interface TurnRequestPayload {
  sessionId: string;
  /** Client-generated, stable across retries. Drives SQL idempotency. */
  idempotencyKey: string;
  clientMessageId: string;
  answer: string;
  /** Must equal the server's `session.version`, or the turn is rejected. */
  expectedVersion: number;
  /** The intent the owner was answering. */
  answeredIntentKey: string;
  /** `answer` skips straight to phrasing when the question was lost. */
  mode: 'answer' | 'resume_question';
  /** Owner typed or spoke the answer. Recorded on the message metadata. */
  inputMode: 'text' | 'voice';
}

export interface TurnCommittedData {
  turnId: string | null;
  ordinal: number;
  idempotentReplay: boolean;
  nextIntentKey: string | null;
  version: number;
  phase: SessionPhase;
  captured: CapturedItemView[];
  newConflicts: ConflictCardView[];
  coverage: CoverageSnapshot;
  question: PendingQuestionView | null;
  estimatedMinutesRemaining: number;
}

export interface TurnNoticeData {
  tone: 'info' | 'caution' | 'critical';
  title: string;
  body: string;
}

/**
 * Data parts carried on the UI message stream. Keys become `data-<key>` parts.
 */
export interface InterviewDataParts {
  turn: TurnCommittedData;
  notice: TurnNoticeData;
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Refresh sessions
// ---------------------------------------------------------------------------

export interface RefreshChangeEntry {
  factKey: string;
  factLabel: string;
  entityName: string;
  previousDisplay: string;
  currentDisplay: string;
  changedAt: string;
  evidenceGrade: EvidenceGrade;
}

export interface RefreshChangelog {
  sessionId: string;
  since: string;
  changes: RefreshChangeEntry[];
  unchangedCount: number;
  newGaps: GapView[];
}

// ---------------------------------------------------------------------------
// Internal selection result
// ---------------------------------------------------------------------------

export interface SelectedIntent {
  intent: NextIntent;
  /** Owner-facing deterministic phrasing for `intent`. */
  text: string;
  domain: string | null;
  arc: InterviewArc | null;
  buyerReason: string | null;
  requirementId: string | null;
}
