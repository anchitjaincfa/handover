import type { FactSnapshot } from '@/contracts/facts';
import type {
  ScoreMetricKey,
  ScoreEligibleFactKey,
} from '@/contracts/facts';
import type {
  EvidenceGrade,
  WorkItemEffort,
  WorkItemHorizon,
  WorkItemType,
} from '@/contracts/domain';

export const PILLAR_KEY = {
  OWNER_DEPENDENCY: 'owner_dependency',
  FINANCIAL_HYGIENE: 'financial_hygiene',
  REVENUE_QUALITY: 'revenue_quality',
  CUSTOMER_CONCENTRATION: 'customer_concentration',
  TEAM_SUCCESSION: 'team_succession',
  DOCUMENTATION: 'documentation',
  GROWTH_STORY: 'growth_story',
  LEGAL_CLEANUP: 'legal_cleanup',
} as const;

export type PillarKey =
  (typeof PILLAR_KEY)[keyof typeof PILLAR_KEY];

export const PILLAR_WEIGHT = {
  owner_dependency: 20,
  financial_hygiene: 15,
  revenue_quality: 15,
  customer_concentration: 12,
  team_succession: 12,
  documentation: 12,
  growth_story: 8,
  legal_cleanup: 6,
} as const satisfies Record<PillarKey, number>;

export const PROJECTION_KEYS = [
  'customer.concentration',
  'owner.dependency',
  'revenue.predictability',
  'financial.hygiene',
  'team.succession',
  'documentation.coverage',
  'legal.cleanliness',
  'growth.story',
  'sde.normalized',
  'valuation.range',
  'net_proceeds',
  'evidence.completeness',
  'gap.ranking',
  'seasonality.calendar',
  'relationship.transferability',
  'score.readiness',
] as const;

export type ProjectionKey = (typeof PROJECTION_KEYS)[number];

export type FactSelector =
  | {
      kind: 'one';
      entityId: string;
      factKey: ScoreEligibleFactKey;
      required: boolean;
    }
  | {
      kind: 'entity_type';
      entityType:
        | 'business'
        | 'person'
        | 'customer'
        | 'vendor'
        | 'referrer'
        | 'process'
        | 'system'
        | 'contract'
        | 'initiative';
      factKey: ScoreEligibleFactKey | string;
      minimumCount?: number;
      required: boolean;
    };

export interface ProjectionResult<T> {
  value: T;
  usedFactIds: string[];
  missingFactKeys: string[];
}

export interface Projection<K extends ProjectionKey> {
  readonly key: K;
  readonly version: number;
  readonly requires: readonly FactSelector[];
  compute(
    snapshot: FactSnapshot,
  ): ProjectionResult<ProjectionOutputByKey[K]>;
}

export interface MetricScore {
  /** A derived score metric, NOT a taxonomy fact key. See contracts/facts.ts. */
  metricKey: ScoreMetricKey;
  value: number | null;
  points: 0 | 25 | 50 | 75 | 100 | null;
  weight: number;
  rationale: string;
  factIds: string[];
}

export interface PillarProjectionOutput {
  pillarKey: PillarKey;
  publishedWeight: number;
  points: number | null;
  available: boolean;
  inputCoverage: number;
  rationale: string;
  metrics: MetricScore[];
}

export interface CustomerConcentrationOutput
  extends PillarProjectionOutput {
  pillarKey: 'customer_concentration';
  customerCount: number;
  top1RevenuePct: number | null;
  top3RevenuePct: number | null;
  revenueHhi: number | null;
  transferableContractRevenuePct: number | null;
  customers: Array<{
    entityId: string;
    name: string;
    revenueTtm: number;
    revenuePct: number;
    contractAssignability:
      | 'assignable'
      | 'consent_required'
      | 'non_assignable'
      | 'no_contract'
      | 'unknown'
      | null;
  }>;
}

export interface OwnerDependencyOutput extends PillarProjectionOutput {
  pillarKey: 'owner_dependency';
  ownerHoursPerWeek: number | null;
  exclusiveCriticalProcessCount: number | null;
  ownerOnlyDecisionPct: number | null;
  relationshipOwnedRevenuePct: number | null;
  longestUnattendedDays: number | null;
  ownerProcesses: Array<{
    entityId: string;
    name: string;
    criticality: string | null;
    documented: boolean | null;
    delegability: string | null;
  }>;
}

export interface RevenuePredictabilityOutput
  extends PillarProjectionOutput {
  pillarKey: 'revenue_quality';
  recurringRevenuePct: number | null;
  contractedRevenuePct: number | null;
  grossRetentionPct: number | null;
  monthlyRevenueCv: number | null;
  grossMarginCv: number | null;
  monthsAnalyzed: number;
  trendAdjusted: boolean;
}

export interface FinancialHygieneOutput
  extends PillarProjectionOutput {
  pillarKey: 'financial_hygiene';
  monthlyCloseDays: number | null;
  statementCompletenessPct: number | null;
  cleanReconciledYears: number | null;
  addbackDocumentedPct: number | null;
  bookTaxVariancePct: number | null;
  interimCurrentThrough: string | null;
  taxReturnsAvailableYears: number | null;
  plTaxTieStatus: string | null;
}

export interface TeamSuccessionOutput extends PillarProjectionOutput {
  pillarKey: 'team_succession';
  keyRolesWithBackupPct: number | null;
  managerUnattendedDays: number | null;
  highRetentionRiskCount: number | null;
  voluntaryTurnoverPct: number | null;
  medianTenureYears: number | null;
  keyPeople: Array<{
    entityId: string;
    name: string;
    tenureYears: number | null;
    expectedToStay:
      | 'likely'
      | 'uncertain'
      | 'unlikely'
      | 'will_retire'
      | null;
    hasBackup: boolean | null;
  }>;
}

export interface DocumentationCoverageOutput
  extends PillarProjectionOutput {
  pillarKey: 'documentation';
  criticalSopCoveragePct: number | null;
  testedSopPct: number | null;
  systemTransferPlanPct: number | null;
  currentWithin12MonthsPct: number | null;
  processes: Array<{
    entityId: string;
    name: string;
    critical: boolean;
    documented: boolean;
    tested: boolean;
    lastUpdated: string | null;
  }>;
}

export interface LegalCleanlinessOutput
  extends PillarProjectionOutput {
  pillarKey: 'legal_cleanup';
  assignabilityKnownPct: number | null;
  permitsInsuranceCurrentPct: number | null;
  openMaterialMatterCount: number | null;
  unresolvedLienCount: number | null;
  ipEmployeeAssignmentPct: number | null;
  openMatters: Array<{
    entityId: string;
    name: string;
    category: string;
    severity: 'low' | 'medium' | 'high';
  }>;
}

export interface GrowthStoryOutput extends PillarProjectionOutput {
  pillarKey: 'growth_story';
  revenueCagr3yPct: number | null;
  qualifiedPipelineToRevenuePct: number | null;
  leadSourceHhi: number | null;
  validatedInitiativePct: number | null;
  initiatives: Array<{
    entityId: string;
    name: string;
    validated: boolean;
    owner: string | null;
    expectedOutcome: string | null;
    milestoneDate: string | null;
  }>;
}

export interface NormalizedSdeOutput {
  netIncome: number | null;
  reportedSde: number | null;
  proposedAddbacks: number;
  advisorAcceptedAddbacks: number;
  normalizedSde: number | null;
  defensibility: 'low' | 'medium' | 'high' | null;
  bridge: Array<{
    label: string;
    amount: number;
    evidenceGrade: EvidenceGrade;
    advisorStatus: 'unreviewed' | 'accepted' | 'rejected' | 'adjusted';
    includedAmount: number;
  }>;
}

export interface ValuationRangeOutput {
  method: 'sde_multiple' | 'ebitda_multiple' | 'revenue_multiple';
  normalizedEarnings: number | null;
  multipleLow: number;
  multipleHigh: number;
  enterpriseValueLow: number | null;
  enterpriseValueHigh: number | null;
  askingPrice: number | null;
  expectationGapLowPct: number | null;
  expectationGapHighPct: number | null;
  benchmark: {
    label: string;
    source: string;
    sourceDate: string;
    sampleSize: number | null;
  } | null;
  assumptions: string[];
}

export interface NetProceedsOutput {
  enterpriseValueLow: number | null;
  enterpriseValueHigh: number | null;
  debtPayoff: number;
  excessCash: number;
  transactionCostPct: number;
  transactionCostsLow: number | null;
  transactionCostsHigh: number | null;
  estimatedTaxRatePct: number;
  estimatedTaxesLow: number | null;
  estimatedTaxesHigh: number | null;
  netProceedsLow: number | null;
  netProceedsHigh: number | null;
  waterfall: Array<{
    key:
      | 'enterprise_value'
      | 'debt'
      | 'excess_cash'
      | 'transaction_costs'
      | 'estimated_taxes'
      | 'net_proceeds';
    label: string;
    low: number | null;
    high: number | null;
  }>;
  disclaimer: string;
}

export interface EvidenceCompletenessOutput {
  percentage: number;
  numerator: number;
  denominator: number;
  applicableRequirementCount: number;
  byGrade: Record<EvidenceGrade, number>;
  byState: Record<
    'missing' | 'partial' | 'satisfied' | 'disputed',
    number
  >;
  weakRequirements: Array<{
    requirementId: string;
    intentKey: string;
    coverage: number;
    evidenceGrade: EvidenceGrade | null;
    weightedContribution: number;
  }>;
}

export interface RankedGap {
  key: string;
  title: string;
  description: string;
  pillarKey: PillarKey | null;
  workType: WorkItemType;
  priority: 1 | 2 | 3 | 4 | 5;
  effort: WorkItemEffort;
  horizon: WorkItemHorizon;
  scoreLift: number | null;
  impactLow: number | null;
  impactHigh: number | null;
  sourceFactIds: string[];
}

export interface GapRankingOutput {
  gaps: RankedGap[];
  totalOpen: number;
  quickWins: number;
  estimatedScoreLiftAvailable: number;
}

export interface SeasonalityCalendarOutput {
  monthsAnalyzed: number;
  monthlyCv: number | null;
  peakMonths: number[];
  troughMonths: number[];
  cashLowPointMonth: number | null;
  calendar: Array<{
    month: number;
    label: string;
    averageRevenue: number | null;
    index: number | null;
    staffingNote: string | null;
    cashNote: string | null;
  }>;
}

export interface RelationshipTransferabilityOutput {
  transferableRevenuePct: number | null;
  ownerHeldRevenuePct: number | null;
  relationships: Array<{
    entityId: string;
    entityType: 'customer' | 'vendor' | 'referrer';
    name: string;
    economicValue: number | null;
    currentOwner: string | null;
    successor: string | null;
    transferability: 'high' | 'medium' | 'low' | 'unknown';
    introductionStatus:
      | 'not_planned'
      | 'planned'
      | 'introduced'
      | 'transferred';
  }>;
}

export interface ReadinessScoreOutput {
  readinessScore: number | null;
  evidenceCompleteness: number;
  availableWeight: number;
  provisional: boolean;
  pillars: PillarProjectionOutput[];
}

export interface ProjectionOutputByKey {
  'customer.concentration': CustomerConcentrationOutput;
  'owner.dependency': OwnerDependencyOutput;
  'revenue.predictability': RevenuePredictabilityOutput;
  'financial.hygiene': FinancialHygieneOutput;
  'team.succession': TeamSuccessionOutput;
  'documentation.coverage': DocumentationCoverageOutput;
  'legal.cleanliness': LegalCleanlinessOutput;
  'growth.story': GrowthStoryOutput;
  'sde.normalized': NormalizedSdeOutput;
  'valuation.range': ValuationRangeOutput;
  net_proceeds: NetProceedsOutput;
  'evidence.completeness': EvidenceCompletenessOutput;
  'gap.ranking': GapRankingOutput;
  'seasonality.calendar': SeasonalityCalendarOutput;
  'relationship.transferability': RelationshipTransferabilityOutput;
  'score.readiness': ReadinessScoreOutput;
}

export type ProjectionRegistry = {
  [K in ProjectionKey]: Projection<K>;
};
