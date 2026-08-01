/**
 * The banding tables. This file IS `docs/score-spec.md` §6, transcribed.
 *
 * Every scored metric lands on one of five rungs — 0, 25, 50, 75, 100 — and
 * nothing else. The thresholds here are frozen. If a calculation and a
 * narrative disagree, the narrative is wrong (`docs/DECISIONS.md` D3): change
 * the prose, never the band.
 *
 * `SCORE_METRIC_KEYS` are projection OUTPUTS, not taxonomy facts
 * (`docs/DECISIONS.md` D1). Nothing in this file reads or writes `er_fact`.
 */

import type { ScoreMetricKey } from '@/contracts/facts';
import type { PillarKey } from '@/contracts/projections';

export type BandPoints = 0 | 25 | 50 | 75 | 100;

export const BAND_POINTS: readonly BandPoints[] = [0, 25, 50, 75, 100];

export type MetricUnit =
  | 'percent'
  | 'count'
  | 'hours'
  | 'days'
  | 'years'
  | 'ratio'
  | 'index';

/** Which way is good. Drives the arrow the interface draws, nothing else. */
export type MetricDirection = 'lower_is_better' | 'higher_is_better';

export interface BandRung {
  points: BandPoints;
  /** Plain-language range, e.g. "20 hours or fewer" or "4 to 5". */
  label: string;
  /** True when `value` sits on this rung. Rungs are tested best-first. */
  test: (value: number) => boolean;
}

export interface BandLadder {
  direction: MetricDirection;
  unit: MetricUnit;
  /** Ordered 100 → 0. Exactly five entries unless the spec omits a rung. */
  rungs: readonly BandRung[];
}

export interface BandPlacement {
  points: BandPoints;
  /** Index into `ladder.rungs`. */
  rungIndex: number;
  label: string;
}

function formatThreshold(value: number, unit: MetricUnit): string {
  switch (unit) {
    case 'percent':
      return `${trimNumber(value)}%`;
    case 'hours':
      return `${trimNumber(value)} hours`;
    case 'days':
      return `${trimNumber(value)} days`;
    case 'years':
      return `${trimNumber(value)} years`;
    case 'ratio':
      return trimNumber(value);
    case 'index':
      return trimNumber(value);
    case 'count':
    default:
      return trimNumber(value);
  }
}

function trimNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value);
}

/**
 * Lower is better, expressed as a descending ladder of "at most" thresholds:
 * `atMost([10, 20, 35, 50])` reads ≤10 → 100, ≤20 → 75, ≤35 → 50, ≤50 → 25,
 * anything above → 0.
 */
export function atMost(
  thresholds: readonly [number, number, number, number],
  unit: MetricUnit,
): BandLadder {
  const [t100, t75, t50, t25] = thresholds;

  return {
    direction: 'lower_is_better',
    unit,
    rungs: [
      {
        points: 100,
        label: `${formatThreshold(t100, unit)} or less`,
        test: (value) => value <= t100,
      },
      {
        points: 75,
        label: `Over ${formatThreshold(t100, unit)}, up to ${formatThreshold(t75, unit)}`,
        test: (value) => value <= t75,
      },
      {
        points: 50,
        label: `Over ${formatThreshold(t75, unit)}, up to ${formatThreshold(t50, unit)}`,
        test: (value) => value <= t50,
      },
      {
        points: 25,
        label: `Over ${formatThreshold(t50, unit)}, up to ${formatThreshold(t25, unit)}`,
        test: (value) => value <= t25,
      },
      {
        points: 0,
        label: `More than ${formatThreshold(t25, unit)}`,
        test: () => true,
      },
    ],
  };
}

/**
 * Higher is better: `atLeast([70, 50, 30, 10])` reads ≥70 → 100, ≥50 → 75,
 * ≥30 → 50, ≥10 → 25, below → 0.
 */
export function atLeast(
  thresholds: readonly [number, number, number, number],
  unit: MetricUnit,
): BandLadder {
  const [t100, t75, t50, t25] = thresholds;

  return {
    direction: 'higher_is_better',
    unit,
    rungs: [
      {
        points: 100,
        label:
          t100 === 100 && unit === 'percent'
            ? 'All of it'
            : `${formatThreshold(t100, unit)} or more`,
        test: (value) => value >= t100,
      },
      {
        points: 75,
        label: `${formatThreshold(t75, unit)} up to ${formatThreshold(t100, unit)}`,
        test: (value) => value >= t75,
      },
      {
        points: 50,
        label: `${formatThreshold(t50, unit)} up to ${formatThreshold(t75, unit)}`,
        test: (value) => value >= t50,
      },
      {
        points: 25,
        label: `${formatThreshold(t25, unit)} up to ${formatThreshold(t50, unit)}`,
        test: (value) => value >= t25,
      },
      {
        points: 0,
        label: `Under ${formatThreshold(t25, unit)}`,
        test: () => true,
      },
    ],
  };
}

/** An explicit ladder, for count metrics whose rungs are not a threshold run. */
export function ladder(
  direction: MetricDirection,
  unit: MetricUnit,
  rungs: readonly BandRung[],
): BandLadder {
  return { direction, unit, rungs };
}

/**
 * Place a value on a ladder. `null` in, `null` out — a metric with no input
 * is unavailable, and an unavailable metric is never scored zero.
 */
export function placeOnLadder(
  band: BandLadder,
  value: number | null | undefined,
): BandPlacement | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }

  for (let index = 0; index < band.rungs.length; index += 1) {
    const rung = band.rungs[index];
    if (rung.test(value)) {
      return { points: rung.points, rungIndex: index, label: rung.label };
    }
  }

  // Unreachable: every ladder ends in a catch-all. Belt and braces.
  const last = band.rungs[band.rungs.length - 1];
  return {
    points: last.points,
    rungIndex: band.rungs.length - 1,
    label: last.label,
  };
}

/** The next rung up from `points`, or null when already at the top. */
export function nextRungUp(
  band: BandLadder,
  points: BandPoints,
): BandRung | null {
  const ordered = [...band.rungs].sort((a, b) => a.points - b.points);
  return ordered.find((rung) => rung.points > points) ?? null;
}

// ---------------------------------------------------------------------------
// The 36 metrics
// ---------------------------------------------------------------------------

export interface MetricDefinition {
  key: ScoreMetricKey;
  pillar: PillarKey;
  /** Weight inside its pillar. Every pillar's weights total 100. */
  weight: number;
  /** Shown to the owner. Plain language, no jargon. */
  label: string;
  /** One sentence on why a buyer cares. */
  buyerReason: string;
  /** What a better answer looks like, in one sentence. */
  improvement: string;
  band: BandLadder;
  /** The taxonomy fact keys this metric is derived from. */
  inputs: readonly string[];
}

const COUNT_LADDER_0_1_23_45_6 = ladder('lower_is_better', 'count', [
  { points: 100, label: 'None', test: (value) => value <= 0 },
  { points: 75, label: 'One', test: (value) => value <= 1 },
  { points: 50, label: 'Two or three', test: (value) => value <= 3 },
  { points: 25, label: 'Four or five', test: (value) => value <= 5 },
  { points: 0, label: 'Six or more', test: () => true },
]);

const COUNT_LADDER_0_1_2_3_4 = ladder('lower_is_better', 'count', [
  { points: 100, label: 'None', test: (value) => value <= 0 },
  { points: 75, label: 'One', test: (value) => value <= 1 },
  { points: 50, label: 'Two', test: (value) => value <= 2 },
  { points: 25, label: 'Three', test: (value) => value <= 3 },
  { points: 0, label: 'Four or more', test: () => true },
]);

/**
 * The two legal count metrics skip the 75 rung on purpose
 * (`docs/score-spec.md` §6): "a material dispute or lien should cause a
 * visible step-down".
 */
const LEGAL_COUNT_LADDER = ladder('lower_is_better', 'count', [
  { points: 100, label: 'None', test: (value) => value <= 0 },
  { points: 50, label: 'One', test: (value) => value <= 1 },
  { points: 25, label: 'Two', test: (value) => value <= 2 },
  { points: 0, label: 'Three or more', test: () => true },
]);

/** Years of books that reconcile. 0.5 encodes "part of the current year". */
const CLEAN_YEARS_LADDER = ladder('higher_is_better', 'years', [
  { points: 100, label: 'Three years or more', test: (value) => value >= 3 },
  { points: 75, label: 'Two years', test: (value) => value >= 2 },
  { points: 50, label: 'One year', test: (value) => value >= 1 },
  {
    points: 25,
    label: 'Part of the current year',
    test: (value) => value > 0,
  },
  { points: 0, label: 'None', test: () => true },
]);

export const METRIC_DEFINITIONS: readonly MetricDefinition[] = [
  // -- Owner dependency — 20 --------------------------------------------
  {
    key: 'owner.hours_per_week',
    pillar: 'owner_dependency',
    weight: 25,
    label: 'Hours you work in a normal week',
    buyerReason:
      'A buyer either works those hours themselves or pays a manager to, and that salary comes straight out of earnings.',
    improvement:
      'Hand off the recurring work you do out of habit rather than necessity, starting with the tasks an employee could take today.',
    band: atMost([10, 20, 35, 50], 'hours'),
    inputs: ['owner.hours_per_week'],
  },
  {
    key: 'owner.exclusive_critical_process_count',
    pillar: 'owner_dependency',
    weight: 30,
    label: 'Critical jobs only you can do',
    buyerReason:
      'Each one is a thing that stops the day you leave, and each one has to be solved before a buyer will close.',
    improvement:
      'Pick the highest-hour job on the list, write the procedure down, and have someone else run it for a month while you watch.',
    band: COUNT_LADDER_0_1_23_45_6,
    inputs: [
      'owner.task.criticality',
      'owner.task.delegable_today',
      'owner.task.hours_per_week',
    ],
  },
  {
    key: 'owner.owner_only_decision_pct',
    pillar: 'owner_dependency',
    weight: 20,
    label: 'Share of your week only you can decide',
    buyerReason:
      'Decisions that route through one person are a bottleneck the day that person leaves.',
    improvement:
      'Write down the rule you use, set a spending or pricing ceiling someone else can work inside, and let them.',
    band: atMost([10, 25, 50, 75], 'percent'),
    inputs: [
      'owner.task.delegable_today',
      'owner.task.hours_per_week',
      'owner.decision_authority_delegated',
    ],
  },
  {
    key: 'owner.relationship_owned_revenue_pct',
    pillar: 'owner_dependency',
    weight: 25,
    label: 'Revenue that belongs to you personally',
    buyerReason:
      'Relationship-held revenue is the revenue most likely to leave in the first year after a sale.',
    improvement:
      'Introduce a named employee to each account, put them on the calls, and paper the agreement while you are still there.',
    band: atMost([10, 25, 50, 75], 'percent'),
    inputs: [
      'owner.customer_relationships_pct_revenue',
      'customer.relationship_owner_person',
      'customer.revenue.ttm',
    ],
  },

  // -- Financial hygiene — 15 -------------------------------------------
  {
    key: 'financial.monthly_close_days',
    pillar: 'financial_hygiene',
    weight: 20,
    label: 'Days to close the books each month',
    buyerReason:
      'A slow close means the buyer is valuing a business they cannot currently see.',
    improvement:
      'Move to a monthly close with a bookkeeper who reconciles the bank inside ten days.',
    band: atMost([10, 20, 30, 45], 'days'),
    inputs: ['financials.monthly_close_days'],
  },
  {
    key: 'financial.statement_completeness_pct',
    pillar: 'financial_hygiene',
    weight: 20,
    label: 'How complete the financial record is',
    buyerReason:
      'Three years of returns is the SBA minimum. Anything missing stalls the loan, not just the diligence.',
    improvement:
      'Fill the gaps: three years of returns, three years of monthly figures, interim statements closed within sixty days.',
    band: atLeast([100, 90, 75, 50], 'percent'),
    inputs: [
      'financials.tax_returns_available_years',
      'financials.interim_current_through',
      'financials.statement_basis',
      'financials.prepared_by',
      'business.revenue.annual',
      'business.revenue.monthly',
    ],
  },
  {
    key: 'financial.clean_reconciled_years',
    pillar: 'financial_hygiene',
    weight: 20,
    label: 'Years of books that tie to the tax returns',
    buyerReason:
      'An unexplained gap between the books and the returns is the fastest way to lose a buyer and a lender.',
    improvement:
      'Have your accountant reconcile each year, book to return, and keep the workpaper.',
    band: CLEAN_YEARS_LADDER,
    inputs: [
      'financials.pl_ties_to_tax_return',
      'financials.tax_returns_available_years',
    ],
  },
  {
    key: 'financial.addback_documented_pct',
    pillar: 'financial_hygiene',
    weight: 20,
    label: 'Add-backs you can prove with a document',
    buyerReason:
      'Buyers accept a substantiated add-back and discount an asserted one. Undocumented add-backs cost real price.',
    improvement:
      'Attach the invoice, statement or payroll record behind every add-back before anyone asks for it.',
    band: atLeast([90, 70, 50, 25], 'percent'),
    inputs: ['addback.total'],
  },
  {
    key: 'financial.book_tax_variance_pct',
    pillar: 'financial_hygiene',
    weight: 20,
    label: 'Gap between the books and the tax returns',
    buyerReason:
      'The first thing a lender does is compare your profit and loss to your return. They must agree.',
    improvement:
      'Reconcile the two, in writing, and keep the bridge with the statements.',
    band: atMost([1, 3, 5, 10], 'percent'),
    inputs: ['financials.pl_ties_to_tax_return'],
  },

  // -- Revenue quality — 15 ---------------------------------------------
  {
    key: 'revenue.recurring_pct',
    pillar: 'revenue_quality',
    weight: 25,
    label: 'Revenue that repeats without being re-sold',
    buyerReason:
      'Recurring revenue survives the change of ownership. Project revenue has to be won again by a stranger.',
    improvement:
      'Convert one-off customers onto a plan, and price the plan so it is the obvious choice.',
    band: atLeast([70, 50, 30, 10], 'percent'),
    inputs: ['revenue.recurring_pct', 'revenue.stream.gross_margin_pct'],
  },
  {
    key: 'revenue.contracted_pct',
    pillar: 'revenue_quality',
    weight: 20,
    label: 'Revenue under a signed contract',
    buyerReason:
      'Contracted revenue is what a lender will actually lend against. A handshake is not collateral.',
    improvement:
      'Paper the largest handshake accounts first, with a plain two-page agreement and an assignment clause.',
    band: atLeast([80, 60, 40, 20], 'percent'),
    inputs: ['revenue.contracted_pct', 'customer.contract_in_place'],
  },
  {
    key: 'revenue.gross_retention_pct',
    pillar: 'revenue_quality',
    weight: 20,
    label: 'Revenue kept from last year’s customers',
    buyerReason:
      'Retention is the durability test. A growing top line hiding heavy churn is a trap a buyer will find.',
    improvement:
      'Track why customers leave, then fix the two reasons that come up most.',
    band: atLeast([95, 90, 80, 70], 'percent'),
    inputs: ['customers.revenue_retention_pct'],
  },
  {
    key: 'revenue.monthly_cv',
    pillar: 'revenue_quality',
    weight: 20,
    label: 'How much revenue swings month to month',
    buyerReason:
      'A lender models the trough, not the average. A deep trough sets the working capital a buyer must bring.',
    improvement:
      'Sell work into the slow months and move part of the book onto level monthly billing.',
    band: atMost([0.1, 0.2, 0.35, 0.5], 'ratio'),
    inputs: ['business.revenue.monthly'],
  },
  {
    key: 'revenue.gross_margin_cv',
    pillar: 'revenue_quality',
    weight: 15,
    label: 'How much gross margin swings month to month',
    buyerReason:
      'Stable margin means the pricing works. Swinging margin means nobody is watching job profitability.',
    improvement:
      'Cost jobs individually so you can see which work is carrying the margin and which is eating it.',
    band: atMost([0.03, 0.06, 0.1, 0.15], 'ratio'),
    inputs: ['financials.gross_margin.monthly', 'business.gross_margin_pct'],
  },

  // -- Customer concentration — 12 --------------------------------------
  {
    key: 'customer.top1_revenue_pct',
    pillar: 'customer_concentration',
    weight: 40,
    label: 'Largest customer as a share of revenue',
    buyerReason:
      'Above roughly 20% in one account, most buyers and lenders start discounting the price or structuring around it.',
    improvement:
      'Grow the accounts underneath it, and put the largest one under a written, assignable agreement.',
    band: atMost([10, 15, 25, 35], 'percent'),
    inputs: ['customers.top1_revenue_pct', 'customer.revenue.ttm'],
  },
  {
    key: 'customer.top3_revenue_pct',
    pillar: 'customer_concentration',
    weight: 30,
    label: 'Top three customers as a share of revenue',
    buyerReason:
      'The top-three test is on nearly every letter of intent checklist there is.',
    improvement:
      'Add customers rather than volume: the ratio moves on the denominator.',
    band: atMost([25, 40, 55, 70], 'percent'),
    inputs: ['customers.top3_revenue_pct', 'customer.revenue.ttm'],
  },
  {
    key: 'customer.revenue_hhi',
    pillar: 'customer_concentration',
    weight: 20,
    label: 'Spread of revenue across the whole customer base',
    buyerReason:
      'One number for how lumpy the revenue is, on the same scale a competition regulator uses.',
    improvement:
      'Broaden the base. Every new account of ordinary size pulls this down.',
    band: atMost([1000, 1500, 2500, 3500], 'index'),
    inputs: ['customer.revenue.ttm', 'business.revenue.ttm'],
  },
  {
    key: 'customer.transferable_contract_revenue_pct',
    pillar: 'customer_concentration',
    weight: 10,
    label: 'Contracted revenue that transfers without permission',
    buyerReason:
      'A consent-required clause hands that customer a vote on whether your sale happens.',
    improvement:
      'Add an assignment clause at the next renewal, or pre-clear consent quietly before you go to market.',
    band: atLeast([90, 75, 50, 25], 'percent'),
    inputs: [
      'customer.contract_in_place',
      'customer.contract_assignable',
      'customer.revenue.ttm',
    ],
  },

  // -- Team and succession — 12 -----------------------------------------
  {
    key: 'team.key_roles_with_backup_pct',
    pillar: 'team_succession',
    weight: 30,
    label: 'Key roles with someone behind them',
    buyerReason:
      'Key-person loss is the second biggest cause of earnings falling after a sale, behind customer loss.',
    improvement:
      'Cross-train a second person into each role that currently has exactly one.',
    band: atLeast([90, 75, 50, 25], 'percent'),
    inputs: ['employee.is_key_person', 'employee.role', 'employee.holds_required_license'],
  },
  {
    key: 'team.manager_unattended_days',
    pillar: 'team_succession',
    weight: 25,
    label: 'Longest stretch the business ran without you',
    buyerReason:
      'Time away is the cheapest hard evidence that this is a business and not a job.',
    improvement:
      'Take two consecutive weeks off and let the team run it. That absence is the evidence.',
    band: atLeast([30, 14, 7, 2], 'days'),
    inputs: ['owner.longest_consecutive_days_away_12m'],
  },
  {
    key: 'team.high_retention_risk_count',
    pillar: 'team_succession',
    weight: 20,
    label: 'Key people who may not stay',
    buyerReason:
      'A buyer prices the risk that the person running the day-to-day leaves in month three.',
    improvement:
      'Talk to each one. A retention agreement and a pay review is cheaper than the discount.',
    band: COUNT_LADDER_0_1_2_3_4,
    inputs: ['employee.is_key_person', 'employee.expected_to_stay_post_close'],
  },
  {
    key: 'team.voluntary_turnover_pct',
    pillar: 'team_succession',
    weight: 15,
    label: 'Staff turnover in a year',
    buyerReason:
      'High turnover is a hidden operating cost and a culture warning a buyer will hear about in week one.',
    improvement:
      'Find out why people leave before the buyer’s diligence calls find out for you.',
    band: atMost([10, 15, 25, 35], 'percent'),
    inputs: ['people.turnover_rate_annual'],
  },
  {
    key: 'team.median_tenure_years',
    pillar: 'team_succession',
    weight: 10,
    label: 'Typical years of service on the team',
    buyerReason:
      'Long tenure is retention insurance. A wave of recent hires is not.',
    improvement:
      'This one improves by keeping the people you have. It cannot be bought quickly.',
    band: atLeast([5, 3, 2, 1], 'years'),
    inputs: ['employee.tenure_years'],
  },

  // -- Documentation — 12 -----------------------------------------------
  {
    key: 'documentation.critical_sop_coverage_pct',
    pillar: 'documentation',
    weight: 40,
    label: 'Core processes with a current written procedure',
    buyerReason:
      'Documentation is what turns your experience into an asset that can actually change hands.',
    improvement:
      'Write the five processes between an inquiry and the cash arriving. One page each is enough.',
    band: atLeast([90, 75, 50, 25], 'percent'),
    inputs: ['ops.core_process.documented', 'ops.sop_coverage_pct'],
  },
  {
    key: 'documentation.tested_sop_pct',
    pillar: 'documentation',
    weight: 25,
    label: 'Procedures someone else has actually followed',
    buyerReason:
      'A procedure nobody has followed is a draft. A buyer will treat it as one.',
    improvement:
      'Have someone other than the author run each procedure once and mark what was wrong.',
    band: atLeast([80, 60, 40, 20], 'percent'),
    inputs: ['ops.sop.tested_within_12m', 'ops.core_process.documented'],
  },
  {
    key: 'documentation.system_transfer_plan_pct',
    pillar: 'documentation',
    weight: 20,
    label: 'Critical systems with a written handover plan',
    buyerReason:
      'Accounts in a departing owner’s personal name are the most common failure on day one after a sale.',
    improvement:
      'For each critical system, write down who the account is in the name of and the steps to move it. Never the password.',
    band: atLeast([100, 80, 60, 30], 'percent'),
    inputs: [
      'system.is_business_critical',
      'system.access_transfer_procedure_documented',
      'system.transferable_at_close',
    ],
  },
  {
    key: 'documentation.current_within_12m_pct',
    pillar: 'documentation',
    weight: 15,
    label: 'Written procedures that are still current',
    buyerReason:
      'A stale procedure is worse than none: it tells a new owner to do the wrong thing confidently.',
    improvement:
      'Review each written procedure once a year and date it.',
    band: atLeast([90, 75, 50, 25], 'percent'),
    inputs: ['ops.core_process.documented'],
  },

  // -- Growth story — 8 --------------------------------------------------
  {
    key: 'growth.revenue_cagr_3y_pct',
    pillar: 'growth_story',
    weight: 30,
    label: 'Revenue growth over three years',
    buyerReason:
      'Direction of travel matters more to a buyer than any single year’s number.',
    improvement:
      'A price increase you have not taken is the fastest growth available to most owners.',
    band: atLeast([15, 8, 3, 0], 'percent'),
    inputs: ['business.revenue.annual', 'business.revenue.trend_direction'],
  },
  {
    key: 'growth.qualified_pipeline_to_revenue_pct',
    pillar: 'growth_story',
    weight: 25,
    label: 'Open quotes as a share of a year’s revenue',
    buyerReason:
      'The pipeline is the first thing a buyer checks after the deal is signed.',
    improvement:
      'Track quotes in one place so the number exists at all.',
    band: atLeast([50, 35, 20, 10], 'percent'),
    inputs: ['sales.pipeline_value', 'business.revenue.ttm'],
  },
  {
    key: 'growth.lead_source_hhi',
    pillar: 'growth_story',
    weight: 20,
    label: 'Spread of where new business comes from',
    buyerReason:
      'A buyer needs to know whether leads come from a repeatable system or from one channel that could change overnight.',
    improvement:
      'Add a second real channel before you sell, so no single source is most of the flow.',
    band: atMost([1500, 2500, 3500, 5000], 'index'),
    inputs: ['sales.lead_source_mix'],
  },
  {
    key: 'growth.validated_initiative_pct',
    pillar: 'growth_story',
    weight: 25,
    label: 'Growth plans with evidence behind them',
    buyerReason:
      'Buyers pay for upside they can test. An idea with an owner, a budget, a date and a result is testable.',
    improvement:
      'Give each growth idea an owner, a budget, an expected result and a date, then run one and record what happened.',
    band: atLeast([80, 60, 40, 20], 'percent'),
    inputs: ['initiative.validation_state'],
  },

  // -- Legal and clean-up — 6 -------------------------------------------
  {
    key: 'legal.assignability_known_pct',
    pillar: 'legal_cleanup',
    weight: 25,
    label: 'Agreements where you know whether they transfer',
    buyerReason:
      'Change-of-control clauses turn a signing into a consent campaign with third parties holding a veto.',
    improvement:
      'Read each agreement once and write down one word: assignable, consent, or no.',
    band: atLeast([100, 80, 60, 30], 'percent'),
    inputs: [
      'customer.contract_assignable',
      'supplier.contract_assignable',
      'lease.assignability',
      'license.transferability',
      'legal.contracts_change_of_control_pct',
    ],
  },
  {
    key: 'legal.permits_insurance_current_pct',
    pillar: 'legal_cleanup',
    weight: 25,
    label: 'Licences and insurance that are current',
    buyerReason:
      'A lapsed licence or a coverage gap is a closing condition, and sometimes a reason the business cannot legally operate.',
    improvement:
      'Move renewals to a monitored business mailbox with a reminder ninety days out.',
    band: atLeast([100, 90, 75, 50], 'percent'),
    inputs: ['license.expiration_date', 'insurance.policy_type'],
  },
  {
    key: 'legal.open_material_matter_count',
    pillar: 'legal_cleanup',
    weight: 25,
    label: 'Open claims, disputes or lawsuits',
    buyerReason:
      'Undisclosed litigation is a breach of the representations you sign, and it stops financing.',
    improvement:
      'Close what can be closed. Disclose the rest early — disclosed risks get priced, hidden ones get litigated.',
    band: LEGAL_COUNT_LADDER,
    inputs: ['legal.litigation_open_count'],
  },
  {
    key: 'legal.unresolved_lien_count',
    pillar: 'legal_cleanup',
    weight: 15,
    label: 'Liens and judgments still outstanding',
    buyerReason:
      'Liens have to be released to deliver clear title. Unknown filings delay funding by weeks.',
    improvement:
      'Pull your own UCC search and clear anything that relates to a loan you have already paid off.',
    band: LEGAL_COUNT_LADDER,
    inputs: [
      'legal.liens_or_judgments_count',
      'legal.liens_or_judgments_outstanding',
    ],
  },
  {
    key: 'legal.ip_employee_assignment_pct',
    pillar: 'legal_cleanup',
    weight: 10,
    label: 'Employees who have signed an assignment agreement',
    buyerReason:
      'Without one, the customer list and the work product have no legal protection at all.',
    improvement:
      'One template, one afternoon of signatures.',
    band: atLeast([100, 90, 75, 50], 'percent'),
    inputs: ['employee.ip_assignment_signed', 'employee.has_written_agreement'],
  },
];

const DEFINITION_BY_KEY = new Map<ScoreMetricKey, MetricDefinition>(
  METRIC_DEFINITIONS.map((definition) => [definition.key, definition]),
);

export function metricDefinition(key: ScoreMetricKey): MetricDefinition {
  const definition = DEFINITION_BY_KEY.get(key);

  if (!definition) {
    throw new Error(`No band definition for score metric: ${key}`);
  }

  return definition;
}

export function metricsForPillar(
  pillar: PillarKey,
): readonly MetricDefinition[] {
  return METRIC_DEFINITIONS.filter(
    (definition) => definition.pillar === pillar,
  );
}
