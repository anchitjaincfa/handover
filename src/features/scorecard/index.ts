/**
 * The free Exit Readiness Scorecard — the barrel other packages import from.
 *
 * Twelve questions, no account, no AI, no network. Every question maps onto one
 * of the 36 real score metrics in `docs/score-spec.md` §6 and uses that
 * metric's published bands, so the teaser is consistent with the full product
 * rather than a different scale wearing the same name.
 */

export { ScorecardFlow } from './scorecard-flow';
export { ScorecardResultPanel } from './result-panel';
export { ScorecardEmailCapture } from './email-capture';

export {
  PILLAR_EXIT_COST,
  PILLAR_LABEL,
  SCORECARD_QUESTIONS,
  UNKNOWN_VALUE,
  type BandPoints,
  type ScorecardOption,
  type ScorecardQuestion,
} from './questions';

export {
  MAX_METRIC_WEIGHT_COVERAGE,
  PILLAR_ORDER,
  isComplete,
  scoreScorecard,
  type ScorecardAnswers,
  type ScorecardMetricResult,
  type ScorecardPillarResult,
  type ScorecardResult,
} from './scoring';
