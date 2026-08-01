/**
 * Browser-safe interview entrypoint.
 *
 * Client Components must import from here instead of the main feature barrel,
 * which deliberately also exposes request-scoped repositories and services.
 */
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
} from './constants';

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
} from './types';

export {
  buildCoverage,
  buildDomainProgress,
  estimateMinutesRemaining,
  formatElapsed,
  formatMinutesRemaining,
} from './progress';

export {
  acknowledgeAnswer,
  isUnknownAnswer,
  isWeakAnswer,
  previousAnswerSummary,
  scriptQuestion,
} from './scripted';

export {
  selectNextIntent,
  type NextIntent,
  type NextIntentInput,
  type OpenConflictCandidate,
  type QuestionLedgerEntry,
  type RequirementCandidate,
} from './next-intent';

export {
  CONFLICT_RESOLUTION_LABEL,
  type ConflictResolution,
} from './conflict-model';
