/**
 * Handover — interview engine.
 *
 * The one rule that shapes everything here: **the LLM never decides what to
 * ask and never writes a canonical fact.** A deterministic selector
 * (`next-intent.ts`, frozen) picks the intent; `scripted.ts` phrases it; the
 * model, if enabled at all, only rewords that phrasing. Extraction proposes
 * observations, and `er_commit_turn` is the single transaction that writes
 * them.
 *
 * Import from this barrel only. Nothing outside the feature may deep-import.
 *
 * Server-only modules (`session-repository`, `turn-service`, `conflicts`,
 * `refresh`, `taxonomy`, `entities`, `rpc`) carry `import 'server-only'`, so a
 * Client Component that pulls one in fails the build rather than leaking a
 * Supabase client. `constants`, `types`, `progress`, `scripted` and
 * `next-intent` are safe on both sides.
 */

// -- Pure content and types (client-safe) -----------------------------------
export {
  ARC_META,
  ARC_ORDER,
  DOMAIN_META,
  DOMAIN_ORDER,
  INTERVIEW_CAPS,
  REFRESH_INTENT_KEYS,
  SCRIPTED_QUESTIONS,
  arcForDomain,
  domainLabel,
  topicKeyForIntent,
  type ArcMeta,
  type DomainMeta,
} from '@/features/interview/constants';

export {
  SESSION_PHASE,
  SESSION_PHASE_LABEL,
  type ArcProgressView,
  type CapturedItemView,
  type ConflictCardView,
  type CoverageSnapshot,
  type DomainProgressView,
  type GapView,
  type InterviewBundle,
  type InterviewDataParts,
  type InterviewMessageView,
  type InterviewSessionView,
  type PendingQuestionView,
  type RefreshChangeEntry,
  type RefreshChangelog,
  type RequirementView,
  type SelectedIntent,
  type SessionLifecycleAction,
  type SessionPhase,
  type SessionSummaryView,
  type TurnCommittedData,
  type TurnNoticeData,
  type TurnRequestPayload,
} from '@/features/interview/types';

export {
  buildCoverage,
  buildDomainProgress,
  estimateMinutesRemaining,
  formatElapsed,
  formatMinutesRemaining,
} from '@/features/interview/progress';

export {
  acknowledgeAnswer,
  isUnknownAnswer,
  isWeakAnswer,
  previousAnswerSummary,
  scriptQuestion,
} from '@/features/interview/scripted';

export {
  selectNextIntent,
  type NextIntent,
  type NextIntentInput,
  type OpenConflictCandidate,
  type QuestionLedgerEntry,
  type RequirementCandidate,
} from '@/features/interview/next-intent';

// -- Server-only ------------------------------------------------------------
export {
  applyLifecycleAction,
  buildGaps,
  buildRequirementViews,
  buildSessionSnapshot,
  buildSessionSummary,
  createSession,
  loadInterviewBundle,
  getInterviewOrg,
  getSessionRow,
  isSessionWritable,
  isTurnCapReached,
  listSessions,
  loadSessionContext,
  toSessionView,
  updateSession,
  SessionVersionConflictError,
  type InterviewOrgContext,
  type SessionContext,
  type SessionRow,
} from '@/features/interview/session-repository';

export {
  openingQuestion,
  persistQuestion,
  runTurn,
  summariseTurn,
  writeCostLedger,
  TurnRejectedError,
  type TurnResult,
} from '@/features/interview/turn-service';

export {
  applyConflictResolution,
  loadOpenConflicts,
} from '@/features/interview/conflicts';

export {
  CONFLICT_RESOLUTION_LABEL,
  type ConflictResolution,
} from '@/features/interview/conflict-model';

export {
  buildRefreshChangelog,
  refreshAgenda,
} from '@/features/interview/refresh';

export {
  displayFactValue,
  factLabel,
  loadTaxonomy,
  SCORE_INPUT_FACT_KEYS,
  type CoverageRequirementRow,
  type FactDefinitionRow,
  type TaxonomyCatalog,
} from '@/features/interview/taxonomy';

export {
  ensureBusinessEntity,
  resolveEntities,
  type EntityRef,
} from '@/features/interview/entities';

export { type Db } from '@/features/interview/rpc';
