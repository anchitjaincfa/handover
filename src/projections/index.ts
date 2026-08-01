/**
 * Handover projections — the deterministic core.
 *
 * Everything the rest of the app knows about a business is computed here,
 * from one resolved fact snapshot, in pure versioned TypeScript. Business
 * math lives nowhere else (AGENTS.md rule 8).
 *
 *   import { computeReadinessScore, createFactSnapshot } from '@/projections';
 *
 * Three rules hold across every function in this package:
 *
 *   1. `SCORE_METRIC_KEYS` are OUTPUTS. Nothing here reads one from
 *      `er_fact`, and extraction may never emit one (`DECISIONS.md` D1).
 *   2. Money is USD DOLLARS; percentages are 0–100 (`DECISIONS.md` D2).
 *   3. A missing input is `null` and is removed from the denominator. It is
 *      never scored as zero, and no calculation is tuned to reach a target
 *      headline number (`DECISIONS.md` D3).
 */

// -- Snapshot ---------------------------------------------------------------
export {
  createFactSnapshot,
  emptySnapshot,
  ledger,
  asArray,
  asBoolean,
  asNumber,
  asObject,
  asString,
  asTimeSeries,
  EMPTY_DEAL_INPUTS,
  type AddbackAdvisorStatus,
  type AddbackRecord,
  type AnalysisSnapshot,
  type BuyerDefensibility,
  type CoverageRequirementRecord,
  type CreateSnapshotInput,
  type DealInputs,
  type DebtItemRecord,
  type FactQuote,
  type FinancialPeriodRecord,
  type FinancialPeriodType,
  type RequirementStateRecord,
  type RequirementStatus,
  type SnapshotEntityInput,
  type SnapshotFactInput,
  type SnapshotLedger,
  type TimeSeriesPoint,
  type ValuationRunRecord,
  type WorkItemRecord,
} from './snapshot';

// -- Arithmetic -------------------------------------------------------------
export {
  clamp,
  coefficientOfVariation,
  compoundAnnualGrowthPct,
  daysBetween,
  detrendedCoefficientOfVariation,
  herfindahlFromPercentShares,
  herfindahlFromValues,
  isNumber,
  linearFit,
  mean,
  median,
  monthOf,
  monthsBetween,
  percentOf,
  round,
  roundOrNull,
  safeDivide,
  standardDeviation,
  sum,
  type LinearFit,
} from './math';

// -- Traceable reads --------------------------------------------------------
export {
  businessEntity,
  businessEntityId,
  collect,
  collectBooleans,
  collectNumbers,
  collectStrings,
  factIdsOf,
  ownerEntity,
  ownerEntityId,
  presentValues,
  quotesForFact,
  quotesForFacts,
  readBoolean,
  readBusinessBoolean,
  readBusinessNumber,
  readBusinessSeries,
  readBusinessString,
  readNumber,
  readOwnerBoolean,
  readOwnerNumber,
  readOwnerString,
  readSeries,
  readString,
  type EntityFactRow,
  type Sourced,
} from './read';

// -- Bands ------------------------------------------------------------------
export {
  atLeast,
  atMost,
  BAND_POINTS,
  ladder,
  METRIC_DEFINITIONS,
  metricDefinition,
  metricsForPillar,
  nextRungUp,
  placeOnLadder,
  type BandLadder,
  type BandPlacement,
  type BandPoints,
  type BandRung,
  type MetricDefinition,
  type MetricDirection,
  type MetricUnit,
} from './bands';

// -- Pillar assembly --------------------------------------------------------
export {
  assemblePillar,
  OVERALL_AVAILABILITY_THRESHOLD,
  PILLAR_AVAILABILITY_THRESHOLD,
  PILLAR_LABEL,
  PILLAR_ORDER,
  PILLAR_QUESTION,
  scoreMetric,
  type MetricComputation,
  type MetricScoreDetail,
  type PillarDetail,
} from './pillar-kit';

// -- Pillars ----------------------------------------------------------------
export {
  computeCustomerConcentration,
  CUSTOMER_CONCENTRATION_VERSION,
  type ConcentrationCustomer,
  type ContractAssignability,
  type CustomerConcentrationDetail,
} from './pillars/customer-concentration';

export {
  computeOwnerDependency,
  OWNER_DEPENDENCY_VERSION,
  TASK_CRITICALITY_LABEL,
  TASK_DELEGABILITY_LABEL,
  transferDifficulty,
  type OwnerDependencyDetail,
  type OwnerTask,
  type TaskCriticality,
  type TaskDelegability,
} from './pillars/owner-dependency';

export {
  computeRevenuePredictability,
  CV_MINIMUM_MONTHS,
  CV_WINDOW_MONTHS,
  latestMonths,
  REVENUE_PREDICTABILITY_VERSION,
  type RevenuePredictabilityDetail,
} from './pillars/revenue-predictability';

export {
  computeFinancialHygiene,
  FINANCIAL_HYGIENE_VERSION,
  INTERIM_CURRENT_DAYS,
  type CompletenessComponent,
  type FinancialHygieneDetail,
  type PlTaxTieStatus,
} from './pillars/financial-hygiene';

export {
  computeTeamSuccession,
  STAY_LABEL,
  TEAM_SUCCESSION_VERSION,
  type StayLikelihood,
  type TeamMember,
  type TeamSuccessionDetail,
} from './pillars/team-succession';

export {
  computeDocumentationCoverage,
  DOCUMENTATION_COVERAGE_VERSION,
  DOCUMENTATION_LABEL,
  type CriticalSystem,
  type DocumentationCoverageDetail,
  type DocumentedProcess,
  type ProcessDocumentation,
  type SystemTransferability,
} from './pillars/documentation-coverage';

export {
  computeLegalCleanliness,
  COVERAGE_LABEL,
  LEGAL_CLEANLINESS_VERSION,
  REQUIRED_COVERAGES,
  type AssignabilityRow,
  type LegalCleanlinessDetail,
  type LicenceRow,
  type RequiredCoverage,
} from './pillars/legal-cleanliness';

export {
  computeGrowthStory,
  GROWTH_STORY_VERSION,
  readLeadSourceMix,
  VALIDATION_LABEL,
  type GrowthInitiative,
  type GrowthStoryDetail,
  type InitiativeValidation,
  type LeadSource,
  type RevenueTrend,
} from './pillars/growth-story';

// -- Money ------------------------------------------------------------------
export {
  computeNormalizedSde,
  includedAddbackAmount,
  isContested,
  NORMALIZED_SDE_VERSION,
  type NormalizedSdeDetail,
  type SdeBridgeLine,
} from './money/sde';

export {
  computePriceGap,
  computeValuationRange,
  VALUATION_DISCLAIMER,
  VALUATION_RANGE_VERSION,
  type PriceGapDetail,
  type PriceGapVerdict,
  type ValuationRangeDetail,
} from './money/valuation';

export {
  computeNetProceeds,
  DEFAULT_ESCROW_PCT,
  NET_PROCEEDS_DISCLAIMER,
  NET_PROCEEDS_VERSION,
  type NetProceedsDetail,
  type WaterfallStep,
} from './money/net-proceeds';

// -- Standalone projections -------------------------------------------------
export {
  computeSeasonalityCalendar,
  MONTH_NAMES,
  PEAK_INDEX,
  SEASONALITY_VERSION,
  TROUGH_INDEX,
  type SeasonalityCalendarDetail,
  type SeasonalityMonth,
} from './seasonality';

export {
  computeRelationshipTransferability,
  RELATIONSHIP_TRANSFERABILITY_VERSION,
  TRANSFERABILITY_LABEL,
  type RelationshipRow,
  type RelationshipTransferabilityDetail,
  type Transferability,
} from './relationships';

export {
  computeEvidenceCompleteness,
  coverageFactor,
  EVIDENCE_COMPLETENESS_VERSION,
  freshnessFactor,
  requirementsByDomain,
  type EvidenceCompletenessDetail,
  type RequirementScore,
} from './evidence';

// -- Score ------------------------------------------------------------------
export {
  aggregatePillars,
  computeAllPillars,
  computeReadinessScore,
  READINESS_SCORE_VERSION,
  TOTAL_PILLAR_WEIGHT,
  type PillarBundle,
  type ReadinessScoreDetail,
} from './scorer';

export {
  READINESS_POINTS_PER_BAND,
  SCORE_LIFT_VERSION,
  simulateAllLifts,
  simulateMetricLift,
  simulateWorkItemLift,
  type DollarScenario,
  type ScoreLiftScenario,
} from './simulate';

export {
  computeGapRanking,
  GAP_RANKING_VERSION,
  type GapRankingDetail,
  type RankedGapDetail,
} from './gaps';

// -- Financial statements ---------------------------------------------------
export {
  buildAnnualPnl,
  buildMonthlyPnl,
  monthLabel,
  type AnnualPnlRow,
  type PnlRow,
  type PnlSummary,
} from './pnl';

// -- Registry ---------------------------------------------------------------
export {
  PROJECTION_LIST,
  PROJECTIONS,
  runAllProjections,
  runProjection,
} from './registry';

// -- One call for a whole screen --------------------------------------------
export { buildAnalysis, type AnalysisBundle } from './bundle';
