/**
 * Dashboard — the authenticated home, and the component set the public demo
 * renders through.
 *
 * Import from this barrel only. Nothing here computes a business metric: every
 * figure is a canonical fact or an output typed in
 * `src/contracts/projections.ts`.
 *
 * The piece other features are most likely to want is score traceability:
 *
 *   import { TracedFigure, TraceDisclosure, buildTrace } from '@/features/dashboard';
 *
 * Build a `TraceRecord` beside any number you render and the reader can open
 * it to see the facts, the evidence grades and the owner's own words.
 */

// Model
export {
  ARC_LABEL,
  ARC_ORDER,
  ARC_QUESTION,
  EFFORT_LABEL,
  HORIZON_LABEL,
  PILLAR_LABEL,
  PILLAR_ORDER,
  PILLAR_QUESTION,
  WORK_TYPE_LABEL,
  dashboardCompleteness,
  pillarWeight,
  toPillarKey,
  type ArcProgress,
  type DashboardActivityEntry,
  type DashboardCompleteness,
  type DashboardLinks,
  type DashboardModel,
  type DashboardOrg,
  type DashboardWorkItem,
  type DomainProgress,
  type FreshnessSubject,
  type HeadlineFigure,
  type InterviewProgressModel,
} from './model';

// Traceability
export {
  buildTrace,
  emptyTraceIndex,
  toEvidenceState,
  traceFactLabel,
  weakestGrade,
  type TraceFact,
  type TraceIndex,
  type TraceRecord,
} from './trace';
export {
  TraceDisclosure,
  TracePanel,
  TraceStrength,
  TracedFigure,
} from './components/trace';

// The authenticated read path lives in `@/features/dashboard/server`. It is a
// separate entry point on purpose: it imports `server-only`, and this barrel
// has to stay safe to import from a Client Component.

// Staleness, derived on read
export {
  STALE_AFTER_DAYS,
  ageInDays,
  countNeedingAttention,
  deriveStaleness,
  readFreshness,
  type FreshnessReading,
  type Staleness,
  type StalenessLevel,
} from './staleness';

// Screens and panels
export { CostliestGaps } from './components/costliest-gaps';
export { DashboardEmpty } from './components/dashboard-empty';
export { DashboardView } from './components/dashboard-view';
export {
  DisabledAction,
  DisabledActionRow,
} from './components/disabled-action';
export { FreshnessPanel } from './components/freshness-panel';
export { InterviewProgress } from './components/interview-progress';
export { NextActions } from './components/next-actions';
export { PillarDetail } from './components/pillar-detail';
export { PillarGrid } from './components/pillar-grid';
export { PriceExpectationGap } from './components/price-gap';
export { ReadinessSummary } from './components/readiness-summary';
export { RecentActivity } from './components/recent-activity';
