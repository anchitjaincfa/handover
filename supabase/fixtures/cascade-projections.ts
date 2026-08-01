/**
 * Projection outputs for the Cascade snapshot.
 *
 * ⚠️ TEMPORARY OWNERSHIP NOTE. `src/projections/**` belongs to Agent D and did
 * not exist when this seed was generated. Business math is supposed to live
 * there and nowhere else (AGENTS.md rule 8), so this module is a stand-in that
 * exists only to make the public demo render.
 *
 * Every value below is typed against the real contracts in
 * `src/contracts/projections.ts`, so when the registry lands the swap is
 * mechanical: replace `buildProjections()` with a call into the registry over
 * the seeded snapshot, re-run `npm run fixture:generate`, and diff `seed.sql`.
 * Nothing else in the generator changes.
 */

import type {
  CustomerConcentrationOutput,
  DocumentationCoverageOutput,
  EvidenceCompletenessOutput,
  FinancialHygieneOutput,
  GapRankingOutput,
  GrowthStoryOutput,
  LegalCleanlinessOutput,
  MetricScore,
  NetProceedsOutput,
  NormalizedSdeOutput,
  OwnerDependencyOutput,
  PillarKey,
  ProjectionKey,
  ReadinessScoreOutput,
  RelationshipTransferabilityOutput,
  RevenuePredictabilityOutput,
  SeasonalityCalendarOutput,
  TeamSuccessionOutput,
  ValuationRangeOutput,
} from '@/contracts/projections';
import type { EvidenceGrade } from '@/contracts/domain';

import {
  ADDBACKS,
  CV_WINDOW,
  DEFENSIBLE_SDE,
  FUNDED_DEBT,
  GROSS_MARGIN_CV,
  MONTHLY,
  MONTHLY_REVENUE_CV,
  RELATED_PARTY_RENT_ADJUSTMENT,
  REVENUE_CAGR_3Y_PCT,
  SELLER_SDE,
  TTM,
  VALUATION_TODAY,
  enterpriseValue,
  netProceeds,
} from './cascade-financials.ts';
import {
  CUSTOMERS,
  KEY_ROLES,
  LEAD_SOURCE_HHI,
  PROCESSES,
  REQUIREMENT_STATES,
  SCORE_METRIC_INPUTS,
  TRANSFERABLE_CONTRACT_PCT,
  OWNER_HELD_REVENUE_PCT,
  MEDIAN_TENURE_YEARS,
  HIGH_RETENTION_RISK_COUNT,
  KEY_ROLES_WITH_BACKUP_PCT,
  REVENUE_HHI,
  TOP1_PCT,
  TOP3_PCT,
  RECURRING_PCT,
  CONTRACTED_PCT,
  GROSS_RETENTION_PCT,
  CRITICAL_SOP_COVERAGE_PCT,
  TESTED_SOP_PCT,
  SYSTEM_TRANSFER_PLAN_PCT,
  SOP_CURRENT_PCT,
  ASSIGNABILITY_KNOWN_PCT,
  PERMITS_INSURANCE_CURRENT_PCT,
  OPEN_MATERIAL_MATTER_COUNT,
  UNRESOLVED_LIEN_COUNT,
  OWNER_ONLY_DECISION_PCT,
  EXCLUSIVE_CRITICAL_PROCESS_COUNT,
} from './cascade.ts';
import { WORK_ITEMS } from './cascade-artifacts.ts';
import { loadTaxonomy } from './taxonomy.ts';
import { runScore, round, type ScoredPillar } from './score.ts';

export const PROJECTION_VERSION = 1;

const scored = runScore(SCORE_METRIC_INPUTS);
export const SCORE_RESULT = scored;

function pillar(key: PillarKey): ScoredPillar {
  const p = scored.pillars.find((x) => x.pillarKey === key);
  if (!p) throw new Error(`missing pillar ${key}`);
  return p;
}

function metrics(key: PillarKey): MetricScore[] {
  return pillar(key).metrics.map((m) => ({
    metricKey: m.metricKey,
    value: m.value,
    points: m.points,
    weight: m.weight,
    rationale:
      m.value === null
        ? `Not known. ${m.unknownReason ?? ''}`.trim()
        : `${m.value} against bands ${m.bandLabel}. ${m.derivation}`,
    factIds: [],
  }));
}

function base(key: PillarKey, rationale: string) {
  const p = pillar(key);
  return {
    pillarKey: key,
    publishedWeight: p.publishedWeight,
    points: p.points,
    available: p.available,
    inputCoverage: p.inputCoverage,
    rationale,
    metrics: metrics(key),
  };
}

/* ------------------------------------------------------------------ */

export const OWNER_DEPENDENCY: OwnerDependencyOutput = {
  ...base(
    'owner_dependency',
    'Twenty-five recurring tasks take 152.5 hours a month and nobody else does any of them. The owner personally holds the licence the business operates under, so revenue stops the day he leaves, and 40.5% of revenue is his personal relationship. What keeps this from being worse is that fifty of those hours could be handed over inside ninety days with nothing but documentation.',
  ),
  pillarKey: 'owner_dependency',
  ownerHoursPerWeek: 55,
  exclusiveCriticalProcessCount: EXCLUSIVE_CRITICAL_PROCESS_COUNT,
  ownerOnlyDecisionPct: OWNER_ONLY_DECISION_PCT,
  relationshipOwnedRevenuePct: OWNER_HELD_REVENUE_PCT,
  longestUnattendedDays: 6,
  ownerProcesses: PROCESSES.map((p) => ({
    entityId: p.key,
    name: p.name,
    criticality: p.criticality,
    documented: p.documented === 'written_and_current',
    delegability: p.delegableToday,
  })),
};

export const CUSTOMER_CONCENTRATION: CustomerConcentrationOutput = {
  ...base(
    'customer_concentration',
    'The arithmetic is better than the story. A top customer at 14.0% and a Herfindahl index under 400 across 1,116 billing relationships is a diversified book. What drags this pillar down is that only 18.6% of revenue sits under an agreement that can move to a new owner without somebody else’s permission.',
  ),
  pillarKey: 'customer_concentration',
  customerCount: CUSTOMERS.reduce((s, c) => s + c.accountCount, 0),
  top1RevenuePct: TOP1_PCT,
  top3RevenuePct: TOP3_PCT,
  revenueHhi: REVENUE_HHI,
  transferableContractRevenuePct: TRANSFERABLE_CONTRACT_PCT,
  customers: CUSTOMERS.map((c) => ({
    entityId: c.key,
    name: c.name,
    revenueTtm: c.revenueTtm,
    revenuePct: round((c.revenueTtm / TTM.revenue) * 100),
    contractAssignability: c.assignability,
  })),
};

export const REVENUE_PREDICTABILITY: RevenuePredictabilityOutput = {
  ...base(
    'revenue_quality',
    'Recurring revenue of 82.1% is the best single fact in the file and scores full marks. Three things pull the pillar back to the middle: only 43.4% of revenue is under a written agreement, monthly revenue swings 2.59 times from trough to peak, and monthly gross margin moves with it. The revenue is durable; its shape is not smooth.',
  ),
  pillarKey: 'revenue_quality',
  recurringRevenuePct: RECURRING_PCT,
  contractedRevenuePct: CONTRACTED_PCT,
  grossRetentionPct: GROSS_RETENTION_PCT,
  monthlyRevenueCv: MONTHLY_REVENUE_CV,
  grossMarginCv: GROSS_MARGIN_CV,
  monthsAnalyzed: CV_WINDOW.length,
  trendAdjusted: true,
};

export const FINANCIAL_HYGIENE: FinancialHygieneOutput = {
  ...base(
    'financial_hygiene',
    'Three years of compiled statements that tie to timely-filed returns is a real asset and scores well. Against that: the books close quarterly on an unsupported 2019 desktop application on a home laptop, there is no statement of cash flows in any year, and no book-to-tax reconciliation has ever been prepared, so that metric is unknown rather than zero.',
  ),
  pillarKey: 'financial_hygiene',
  monthlyCloseDays: 60,
  statementCompletenessPct: 75,
  cleanReconciledYears: 3,
  addbackDocumentedPct: pillar('financial_hygiene').metrics.find(
    (m) => m.metricKey === 'financial.addback_documented_pct',
  )!.value,
  bookTaxVariancePct: null,
  interimCurrentThrough: '2026-06-30',
  taxReturnsAvailableYears: 3,
  plTaxTieStatus: null,
};

export const TEAM_SUCCESSION: TeamSuccessionOutput = {
  ...base(
    'team_succession',
    'A median tenure of nine years and no voluntary departure in twelve months are genuinely good and score full marks. They are outweighed by the two metrics that matter most for a transfer: only one of five key roles has a second pair of hands, and four of eleven people are at high or medium-high flight risk — including the only credible successor.',
  ),
  pillarKey: 'team_succession',
  keyRolesWithBackupPct: KEY_ROLES_WITH_BACKUP_PCT,
  managerUnattendedDays: 6,
  highRetentionRiskCount: HIGH_RETENTION_RISK_COUNT,
  voluntaryTurnoverPct: 0,
  medianTenureYears: MEDIAN_TENURE_YEARS,
  keyPeople: KEY_ROLES.map((r) => ({
    entityId: r.role,
    name: r.person,
    tenureYears: null,
    expectedToStay: null,
    hasBackup: r.hasBackup,
  })),
};

export const DOCUMENTATION_COVERAGE: DocumentationCoverageOutput = {
  ...base(
    'documentation',
    'Two written procedures exist in the entire business: a school district reporting protocol and a 2014 safety binder nobody has signed. Against twelve critical processes that is 8.3% coverage. No business-critical system has a written access-transfer procedure. This is the lowest pillar in the file and the cheapest one to move.',
  ),
  pillarKey: 'documentation',
  criticalSopCoveragePct: CRITICAL_SOP_COVERAGE_PCT,
  testedSopPct: TESTED_SOP_PCT,
  systemTransferPlanPct: SYSTEM_TRANSFER_PLAN_PCT,
  currentWithin12MonthsPct: SOP_CURRENT_PCT,
  processes: PROCESSES.map((p) => ({
    entityId: p.key,
    name: p.name,
    critical: p.criticality === 'revenue_stops',
    documented: p.documented !== 'not_written',
    tested: p.testedWithin12m,
    lastUpdated: null,
  })),
};

export const GROWTH_STORY: GrowthStoryOutput = {
  ...base(
    'growth_story',
    'Revenue has compounded at 7.9% a year, which lands one tenth of a point below the next band. Beyond that there is no growth engine to score: one lead source produces 61% of new customers, three growth ideas exist without an owner, a budget or a date, and there is no pipeline record at all — so that metric is unknown rather than zero. The upside here is real and entirely unexploited.',
  ),
  pillarKey: 'growth_story',
  revenueCagr3yPct: REVENUE_CAGR_3Y_PCT,
  qualifiedPipelineToRevenuePct: null,
  leadSourceHhi: LEAD_SOURCE_HHI,
  validatedInitiativePct: 0,
  initiatives: [
    {
      entityId: 'init.redmond_expansion',
      name: 'Redmond route expansion',
      validated: false,
      owner: null,
      expectedOutcome: null,
      milestoneDate: null,
    },
    {
      entityId: 'init.field_service_platform',
      name: 'Replace the route program with a field-service platform',
      validated: false,
      owner: null,
      expectedOutcome: '$9,000 to $14,000 in year one',
      milestoneDate: null,
    },
    {
      entityId: 'init.price_increase',
      name: 'Catch-up residential price increase',
      validated: false,
      owner: null,
      expectedOutcome: null,
      milestoneDate: null,
    },
  ],
};

export const LEGAL_CLEANLINESS: LegalCleanlinessOutput = {
  ...base(
    'legal_cleanup',
    'Assignability is well understood — that is the product working, not the business being tidy. Everything else is a step-down: five open material matters, six unreleased lien filings, no employee has signed a confidentiality or intellectual-property assignment, and four of fourteen required permits and policies are absent or inadequate.',
  ),
  pillarKey: 'legal_cleanup',
  assignabilityKnownPct: ASSIGNABILITY_KNOWN_PCT,
  permitsInsuranceCurrentPct: PERMITS_INSURANCE_CURRENT_PCT,
  openMaterialMatterCount: OPEN_MATERIAL_MATTER_COUNT,
  unresolvedLienCount: UNRESOLVED_LIEN_COUNT,
  ipEmployeeAssignmentPct: 0,
  openMatters: [
    { entityId: 'matter.wage_hour', name: 'Live wage-and-hour exposure after the 2025 settlement', category: 'employment', severity: 'high' },
    { entityId: 'matter.misclassification', name: '1099 fumigation subcontractor who is plainly a W-2 employee', category: 'employment', severity: 'medium' },
    { entityId: 'matter.unreported_incident', name: 'Unreported September 2024 vehicle incident with no release', category: 'insurance', severity: 'medium' },
    { entityId: 'matter.license_gap', name: '2023 applicator licence gap against a contractual licensing representation', category: 'regulatory', severity: 'high' },
    { entityId: 'matter.ccb', name: 'Exclusion carpentry performed without a Construction Contractors Board licence', category: 'regulatory', severity: 'medium' },
  ],
};

export const NORMALIZED_SDE: NormalizedSdeOutput = {
  netIncome: TTM.netIncome,
  reportedSde: SELLER_SDE,
  proposedAddbacks: ADDBACKS.reduce((s, a) => s + a.amount, 0),
  advisorAcceptedAddbacks: ADDBACKS.reduce(
    (s, a) => s + (a.advisorAmount ?? a.amount),
    0,
  ),
  normalizedSde: DEFENSIBLE_SDE,
  defensibility: 'medium',
  bridge: [
    { label: 'Net income before tax', amount: TTM.netIncome, evidenceGrade: 'document_supported' as EvidenceGrade, advisorStatus: 'accepted', includedAmount: TTM.netIncome },
    { label: 'Interest expense', amount: TTM.interest, evidenceGrade: 'document_supported' as EvidenceGrade, advisorStatus: 'accepted', includedAmount: TTM.interest },
    { label: 'Depreciation and amortisation', amount: TTM.depreciationAmortization, evidenceGrade: 'document_supported' as EvidenceGrade, advisorStatus: 'accepted', includedAmount: TTM.depreciationAmortization },
    ...ADDBACKS.map((a) => ({
      label: a.description,
      amount: a.amount,
      evidenceGrade: a.evidenceGrade as EvidenceGrade,
      advisorStatus: a.advisorStatus,
      includedAmount: a.advisorAmount ?? a.amount,
    })),
    {
      label: 'Related-party rent restated to market (a reduction, not an add-back)',
      amount: RELATED_PARTY_RENT_ADJUSTMENT,
      evidenceGrade: 'third_party_verified' as EvidenceGrade,
      advisorStatus: 'accepted' as const,
      includedAmount: RELATED_PARTY_RENT_ADJUSTMENT,
    },
  ],
};

const ev = enterpriseValue(VALUATION_TODAY);

export const VALUATION_RANGE: ValuationRangeOutput = {
  method: 'sde_multiple',
  normalizedEarnings: DEFENSIBLE_SDE,
  multipleLow: VALUATION_TODAY.multipleLow,
  multipleHigh: VALUATION_TODAY.multipleHigh,
  enterpriseValueLow: ev.low,
  enterpriseValueHigh: ev.high,
  askingPrice: VALUATION_TODAY.askingPrice,
  expectationGapLowPct: round(
    ((VALUATION_TODAY.askingPrice - ev.low) / ev.low) * 100,
  ),
  expectationGapHighPct: round(
    ((VALUATION_TODAY.askingPrice - ev.high) / ev.high) * 100,
  ),
  benchmark: {
    label:
      'Pest control, seller earnings $250k–$500k, owner-dependent, weak systems: 2.5x to 3.25x',
    source: 'Handover segment framework, built from BizBuySell closed-transaction data',
    sourceDate: '2026-Q2',
    sampleSize: null,
  },
  assumptions: [
    'Applied to defensible seller earnings, not the seller-presented figure.',
    'Base multiple 3.00x for this size and segment, adjusted down to a net 1.95x for the licence, the top-customer handshake, unbindable employees, the 2011 systems, open wage-and-hour exposure, the related-party lease and compiled-only financials.',
    'Floored at the segment low of 2.60x because the underlying revenue quality is genuinely strong.',
    'Cash-free, debt-free. Working capital delivered at a normalised peg.',
    'The asking price of $4,200,000 is anchored on a single transaction at a business twice the size that had already completed the work in this plan.',
  ],
};

export const NET_PROCEEDS: NetProceedsOutput = (() => {
  const low = netProceeds(VALUATION_TODAY, ev.low);
  const high = netProceeds(VALUATION_TODAY, ev.high);
  return {
    enterpriseValueLow: ev.low,
    enterpriseValueHigh: ev.high,
    debtPayoff: FUNDED_DEBT,
    excessCash: 0,
    transactionCostPct: VALUATION_TODAY.brokerFeePct,
    transactionCostsLow: low.brokerFee + low.otherTransactionCosts,
    transactionCostsHigh: high.brokerFee + high.otherTransactionCosts,
    estimatedTaxRatePct: round((low.tax / ev.low) * 100),
    estimatedTaxesLow: low.tax,
    estimatedTaxesHigh: high.tax,
    netProceedsLow: low.net,
    netProceedsHigh: high.net,
    waterfall: [
      { key: 'enterprise_value', label: 'Enterprise value', low: ev.low, high: ev.high },
      { key: 'debt', label: 'Funded debt repaid at closing', low: -FUNDED_DEBT, high: -FUNDED_DEBT },
      { key: 'excess_cash', label: 'Excess cash retained', low: 0, high: 0 },
      { key: 'transaction_costs', label: 'Broker, legal, quality of earnings', low: -(low.brokerFee + low.otherTransactionCosts), high: -(high.brokerFee + high.otherTransactionCosts) },
      { key: 'estimated_taxes', label: 'Estimated federal and Oregon tax', low: -low.tax, high: -high.tax },
      { key: 'net_proceeds', label: 'Net after tax', low: low.net, high: high.net },
    ],
    disclaimer:
      'An illustration, not tax advice. It assumes an Oregon S-corporation asset sale with goodwill taxed at long-term capital gains rates and equipment above tax basis taxed as ordinary recapture, and it assumes the seller materially participates so no net investment income tax applies. Confirm every figure with your own accountant before relying on it.',
  };
})();

/**
 * Evidence completeness over the seeded coverage-requirement states, using the
 * factors in score-spec §6. Requirements never reached in three sittings count
 * as missing — that is the point of showing this number beside the score.
 */
export const EVIDENCE_COMPLETENESS: EvidenceCompletenessOutput = (() => {
  const GRADE_FACTOR: Record<EvidenceGrade, number> = {
    owner_stated: 0.4,
    collaborator_stated: 0.6,
    document_supported: 0.85,
    third_party_verified: 1,
  };
  const { requirements } = loadTaxonomy();
  const IMPORTANCE_DEFAULT = 4;
  const importanceOf = (intentKey: string) =>
    requirements.get(intentKey)?.importance ?? IMPORTANCE_DEFAULT;

  let numerator = 0;
  let denominator = 0;
  const byGrade: Record<EvidenceGrade, number> = {
    owner_stated: 0,
    collaborator_stated: 0,
    document_supported: 0,
    third_party_verified: 0,
  };
  const byState = { missing: 0, partial: 0, satisfied: 0, disputed: 0 };
  const weak: EvidenceCompletenessOutput['weakRequirements'] = [];

  for (const r of REQUIREMENT_STATES) {
    const weight = importanceOf(r.intentKey);
    denominator += weight;
    const coverageFactor =
      r.status === 'satisfied'
        ? 1
        : r.status === 'partial'
          ? Math.min(r.coverage, 0.75)
          : r.status === 'disputed'
            ? r.coverage * 0.25
            : 0;
    const gradeFactor = r.grade ? GRADE_FACTOR[r.grade] : 0;
    const contribution = weight * coverageFactor * gradeFactor;
    numerator += contribution;
    if (r.grade) byGrade[r.grade] += 1;
    if (r.status !== 'not_applicable') {
      byState[r.status as keyof typeof byState] += 1;
    }
    if (coverageFactor * gradeFactor < 0.5) {
      weak.push({
        requirementId: r.intentKey,
        intentKey: r.intentKey,
        coverage: r.coverage,
        evidenceGrade: r.grade,
        weightedContribution: round(contribution),
      });
    }
  }

  // Requirements never reached in three sittings contribute nothing but stay
  // in the denominator at their real importance. Missing is missing.
  const reached = new Set(REQUIREMENT_STATES.map((r) => r.intentKey));
  let unreached = 0;
  for (const req of requirements.values()) {
    if (reached.has(req.intentKey)) continue;
    unreached += 1;
    denominator += req.importance;
  }
  byState.missing += unreached;

  return {
    percentage: round((numerator / denominator) * 100),
    numerator: round(numerator),
    denominator: round(denominator),
    applicableRequirementCount: requirements.size,
    byGrade,
    byState,
    weakRequirements: weak.sort(
      (a, b) => a.weightedContribution - b.weightedContribution,
    ).slice(0, 12),
  };
})();

export const GAP_RANKING: GapRankingOutput = {
  gaps: WORK_ITEMS.filter((w) => w.status !== 'done').map((w) => ({
    key: w.key,
    title: w.title,
    description: w.description,
    pillarKey:
      w.sourceType === 'pillar' ? (w.sourceRef as PillarKey) : null,
    workType: w.workType,
    priority: w.priority,
    effort: w.effort,
    horizon: w.horizon,
    scoreLift: w.scoreLift,
    impactLow: w.impactLow,
    impactHigh: w.impactHigh,
    sourceFactIds: [],
  })),
  totalOpen: WORK_ITEMS.filter((w) => w.status !== 'done').length,
  quickWins: WORK_ITEMS.filter(
    (w) => w.status !== 'done' && w.effort === 'small' && w.horizon === '90d',
  ).length,
  estimatedScoreLiftAvailable: round(
    WORK_ITEMS.filter((w) => w.status !== 'done').reduce(
      (s, w) => s + (w.scoreLift ?? 0),
      0,
    ),
  ),
};

const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const SEASONALITY_CALENDAR: SeasonalityCalendarOutput = (() => {
  const byMonth = new Map<number, number[]>();
  for (const m of MONTHLY) {
    if (!byMonth.has(m.month)) byMonth.set(m.month, []);
    byMonth.get(m.month)!.push(m.revenue);
  }
  const averages = new Map<number, number>();
  for (const [month, values] of byMonth) {
    averages.set(
      month,
      Math.round(values.reduce((s, v) => s + v, 0) / values.length),
    );
  }
  const overall =
    [...averages.values()].reduce((s, v) => s + v, 0) / averages.size;

  const staffingNotes: Record<number, string> = {
    1: 'One technician is furloughed from the fifteenth and collects unemployment.',
    2: 'The thinnest month of the year for people and for cash. The owner is in crawlspaces doing termite inspections.',
    3: 'The furlough ends mid-month. Licence renewals and the workers-compensation audit both land.',
    7: 'Peak. Everybody has their own truck, which is why trainee supervision slips.',
  };
  const cashNotes: Record<number, string> = {
    2: 'Cash bottoms at $18,300 with $78,000 drawn on the line — about nine days of operating cash.',
    3: 'Peak borrowing. $95,000 drawn against a $150,000 limit.',
    9: 'The only window in which the 30-day covenant clean-down is achievable. In 2025 it was met by nine days.',
  };

  return {
    monthsAnalyzed: MONTHLY.length,
    monthlyCv: MONTHLY_REVENUE_CV,
    peakMonths: [7, 8, 6],
    troughMonths: [2, 1, 12],
    cashLowPointMonth: 2,
    calendar: Array.from({ length: 12 }, (_, i) => {
      const month = i + 1;
      const avg = averages.get(month) ?? null;
      return {
        month,
        label: MONTH_LABELS[i],
        averageRevenue: avg,
        index: avg === null ? null : Math.round((avg / overall) * 100),
        staffingNote: staffingNotes[month] ?? null,
        cashNote: cashNotes[month] ?? null,
      };
    }),
  };
})();

export const RELATIONSHIP_TRANSFERABILITY: RelationshipTransferabilityOutput =
  {
    transferableRevenuePct: TRANSFERABLE_CONTRACT_PCT,
    ownerHeldRevenuePct: OWNER_HELD_REVENUE_PCT,
    relationships: CUSTOMERS.filter((c) => c.accountCount === 1).map((c) => ({
      entityId: c.key,
      entityType: 'customer' as const,
      name: c.name,
      economicValue: c.revenueTtm,
      currentOwner: c.relationshipOwner,
      successor: null,
      transferability:
        c.assignability === 'assignable'
          ? ('high' as const)
          : c.assignability === 'consent_required' ||
              c.assignability === 'non_assignable'
            ? ('medium' as const)
            : c.relationshipOwnerPerson === 'person.ray_whitfield'
              ? ('low' as const)
              : ('medium' as const),
      introductionStatus: 'not_planned' as const,
    })),
  };

export const READINESS_SCORE: ReadinessScoreOutput = {
  readinessScore: scored.readinessScore,
  evidenceCompleteness: EVIDENCE_COMPLETENESS.percentage,
  availableWeight: scored.availableWeight,
  provisional: scored.provisional,
  pillars: [
    OWNER_DEPENDENCY,
    FINANCIAL_HYGIENE,
    REVENUE_PREDICTABILITY,
    CUSTOMER_CONCENTRATION,
    TEAM_SUCCESSION,
    DOCUMENTATION_COVERAGE,
    GROWTH_STORY,
    LEGAL_CLEANLINESS,
  ],
};

/** Every projection, keyed as the registry will key them. */
export const PROJECTIONS: Record<ProjectionKey, unknown> = {
  'owner.dependency': OWNER_DEPENDENCY,
  'customer.concentration': CUSTOMER_CONCENTRATION,
  'revenue.predictability': REVENUE_PREDICTABILITY,
  'financial.hygiene': FINANCIAL_HYGIENE,
  'team.succession': TEAM_SUCCESSION,
  'documentation.coverage': DOCUMENTATION_COVERAGE,
  'legal.cleanliness': LEGAL_CLEANLINESS,
  'growth.story': GROWTH_STORY,
  'sde.normalized': NORMALIZED_SDE,
  'valuation.range': VALUATION_RANGE,
  net_proceeds: NET_PROCEEDS,
  'evidence.completeness': EVIDENCE_COMPLETENESS,
  'gap.ranking': GAP_RANKING,
  'seasonality.calendar': SEASONALITY_CALENDAR,
  'relationship.transferability': RELATIONSHIP_TRANSFERABILITY,
  'score.readiness': READINESS_SCORE,
};

/**
 * Fact keys each projection reads. `er_projection_result.missing_fact_keys`
 * records the ones the snapshot could not supply, which is how the UI knows to
 * say "we don't know" instead of showing a zero.
 */
export const PROJECTION_MISSING_KEYS: Partial<
  Record<ProjectionKey, string[]>
> = {
  'financial.hygiene': ['financials.pl_ties_to_tax_return'],
  'growth.story': ['sales.pipeline_value', 'sales.close_rate_pct'],
  'documentation.coverage': ['ops.on_time_or_quality_metric_pct'],
  'score.readiness': [
    'financials.pl_ties_to_tax_return',
    'sales.pipeline_value',
  ],
};

/**
 * The earlier snapshot, taken on 8 July before the contract review and the
 * systems walkthrough. Documentation, growth and legal had no inputs yet, so
 * those three pillars are unavailable and the score is provisional.
 */
export const SCORE_RESULT_JULY08 = (() => {
  const notYetKnown = new Set<string>([
    'documentation.critical_sop_coverage_pct',
    'documentation.tested_sop_pct',
    'documentation.system_transfer_plan_pct',
    'documentation.current_within_12m_pct',
    'growth.revenue_cagr_3y_pct',
    'growth.qualified_pipeline_to_revenue_pct',
    'growth.lead_source_hhi',
    'growth.validated_initiative_pct',
    'legal.assignability_known_pct',
    'legal.permits_insurance_current_pct',
    'legal.open_material_matter_count',
    'legal.unresolved_lien_count',
    'legal.ip_employee_assignment_pct',
    'team.manager_unattended_days',
  ]);
  return runScore(
    SCORE_METRIC_INPUTS.map((m) =>
      notYetKnown.has(m.metricKey)
        ? {
            ...m,
            value: null,
            unknownReason:
              'Not yet asked. This snapshot was taken after the second sitting.',
          }
        : m,
    ),
  );
})();
