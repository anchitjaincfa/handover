import type { ScoreMetricKey } from '@/contracts/facts';
import { PILLAR_WEIGHT, type PillarKey } from '@/contracts/projections';

/**
 * The free 12-question Exit Readiness Scorecard.
 *
 * Every question stands in for exactly one of the 36 real score metrics in
 * `docs/score-spec.md` §6, and its five answers are the published bands for
 * that metric, in the published order. Nothing here invents a scale. That is
 * what makes the teaser honest: the same answer in the full interview lands on
 * the same band and contributes the same points to the same pillar.
 *
 * What the teaser cannot do is cover all 36 metrics — twelve questions reach
 * roughly 44% of the metric weight behind the full score. The result page says
 * so, and reports the coverage it actually achieved rather than implying the
 * number is final.
 *
 * The sixth option on every question, "I am not sure", is the important one.
 * `docs/score-spec.md`: *never substitute zero for missing input.* An unknown
 * answer removes that metric from its pillar's denominator instead of scoring
 * it a zero, exactly as the real scorer does.
 */

export const UNKNOWN_VALUE = 'unknown';

export type BandPoints = 0 | 25 | 50 | 75 | 100;

export interface ScorecardOption {
  /** Stable within the question. Used as the radio value and in localStorage. */
  value: string;
  /** What the owner reads. Concrete, never a number on a 1–5 scale. */
  label: string;
  /** The band this answer lands on, or `null` for "I am not sure". */
  points: BandPoints | null;
}

export interface ScorecardQuestion {
  id: string;
  /** Which of the eight pillars this question feeds. */
  pillarKey: PillarKey;
  /** The real score metric this question stands in for. */
  metricKey: ScoreMetricKey;
  /** That metric's weight inside its pillar, from `docs/score-spec.md` §6. */
  metricWeight: number;
  /** The question itself. One sentence, no compound clauses. */
  prompt: string;
  /** Extra context under the prompt, when a term needs pinning down. */
  hint?: string;
  /** Why a buyer asks this. Shown with every question, not hidden. */
  whyBuyersAsk: string;
  /** Five bands, best first, then "I am not sure". */
  options: readonly ScorecardOption[];
}

const UNSURE: ScorecardOption = {
  value: UNKNOWN_VALUE,
  label: 'I am not sure',
  points: null,
};

export const SCORECARD_QUESTIONS: readonly ScorecardQuestion[] = [
  {
    id: 'owner_hours',
    pillarKey: 'owner_dependency',
    metricKey: 'owner.hours_per_week',
    metricWeight: 25,
    prompt: 'In a normal week, how many hours do you personally work in the business?',
    hint: 'Count everything: the phone in the evening, the paperwork on Sunday, the jobs you go out on yourself.',
    whyBuyersAsk:
      'A buyer has to replace your hours with somebody’s wages. Fifty-five hours a week is a full-time manager the business is not currently paying for, and that cost comes out of the price.',
    options: [
      { value: 'lte_10', label: '10 hours or fewer', points: 100 },
      { value: 'lte_20', label: 'Between 11 and 20 hours', points: 75 },
      { value: 'lte_35', label: 'Between 21 and 35 hours', points: 50 },
      { value: 'lte_50', label: 'Between 36 and 50 hours', points: 25 },
      { value: 'gt_50', label: 'More than 50 hours', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'owner_decisions',
    pillarKey: 'owner_dependency',
    metricKey: 'owner.owner_only_decision_pct',
    metricWeight: 20,
    prompt:
      'Of the decisions made in a typical week, roughly what share can only be made by you?',
    hint: 'Pricing a job, approving a discount, deciding who goes where, agreeing to a payment plan.',
    whyBuyersAsk:
      'Decisions that only you can make do not transfer with the keys. They are the reason a buyer asks you to stay for a year, and the reason part of the price gets held back until you do.',
    options: [
      { value: 'lte_10', label: 'Almost none — about one in ten or fewer', points: 100 },
      { value: 'lte_25', label: 'About a quarter of them', points: 75 },
      { value: 'lte_50', label: 'About half of them', points: 50 },
      { value: 'lte_75', label: 'About three quarters of them', points: 25 },
      { value: 'gt_75', label: 'Nearly all of them come through me', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'owner_relationships',
    pillarKey: 'owner_dependency',
    metricKey: 'owner.relationship_owned_revenue_pct',
    metricWeight: 25,
    prompt:
      'What share of your revenue comes from customers who deal with you personally?',
    hint: 'Customers who would call you, not the business, if something went wrong — and who have not really met anyone else there.',
    whyBuyersAsk:
      'A relationship that belongs to you is revenue that might leave with you. A buyer discounts it heavily unless somebody else at the business has a real relationship with the customer too.',
    options: [
      { value: 'lte_10', label: 'About one tenth or less', points: 100 },
      { value: 'lte_25', label: 'About a quarter', points: 75 },
      { value: 'lte_50', label: 'About half', points: 50 },
      { value: 'lte_75', label: 'About three quarters', points: 25 },
      { value: 'gt_75', label: 'Nearly all of it is mine personally', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'clean_years',
    pillarKey: 'financial_hygiene',
    metricKey: 'financial.clean_reconciled_years',
    metricWeight: 20,
    prompt:
      'How many complete years of clean, reconciled financial statements could you hand a buyer tomorrow?',
    hint: 'Reconciled means the bank agrees with the books and the books agree with the tax return.',
    whyBuyersAsk:
      'A lender will not underwrite a loan without three years. A buyer who has to reconstruct your books does it at your expense, in time and in price.',
    options: [
      { value: 'gte_3', label: 'Three years or more', points: 100 },
      { value: 'two', label: 'Two years', points: 75 },
      { value: 'one', label: 'One year', points: 50 },
      { value: 'partial', label: 'Part of the current year only', points: 25 },
      { value: 'none', label: 'None that I would call clean', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'close_days',
    pillarKey: 'financial_hygiene',
    metricKey: 'financial.monthly_close_days',
    metricWeight: 20,
    prompt:
      'After a month ends, how many days until you know exactly what that month did?',
    hint: 'Not roughly. The final figure, with the bank reconciled.',
    whyBuyersAsk:
      'How fast you close is the clearest signal of whether the numbers are managed or reconstructed. A six-week close tells a buyer nobody is watching the business between statements.',
    options: [
      { value: 'lte_10', label: 'Within 10 days', points: 100 },
      { value: 'lte_20', label: 'Within about three weeks', points: 75 },
      { value: 'lte_30', label: 'Within about a month', points: 50 },
      { value: 'lte_45', label: 'Within about six weeks', points: 25 },
      { value: 'gt_45', label: 'Longer than six weeks, or only at year end', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'recurring_revenue',
    pillarKey: 'revenue_quality',
    metricKey: 'revenue.recurring_pct',
    metricWeight: 25,
    prompt:
      'What share of your revenue comes from customers who pay you again on a regular schedule?',
    hint: 'Contracts, service plans, retainers, standing routes — work that repeats without being sold again each time.',
    whyBuyersAsk:
      'Recurring revenue is the part of the business a buyer can count on in month one. Everything else has to be won again by somebody who has never done it there.',
    options: [
      { value: 'gte_70', label: '70% or more', points: 100 },
      { value: 'gte_50', label: 'Between 50% and 70%', points: 75 },
      { value: 'gte_30', label: 'Between 30% and 50%', points: 50 },
      { value: 'gte_10', label: 'Between 10% and 30%', points: 25 },
      { value: 'lt_10', label: 'Under 10% — almost everything is one-off work', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'monthly_variation',
    pillarKey: 'revenue_quality',
    metricKey: 'revenue.monthly_cv',
    metricWeight: 20,
    prompt:
      'Over the last twelve months, how did your best month compare with your worst month?',
    hint: 'Revenue, not profit. Your best single month against your worst single month.',
    whyBuyersAsk:
      'A buyer with a loan payment has to survive your worst month, not your average one. Wide swings mean the business needs a cash cushion the buyer has to fund on top of the purchase price.',
    options: [
      { value: 'lte_010', label: 'Within about 20% of each other', points: 100 },
      { value: 'lte_020', label: 'The best was up to half again as big', points: 75 },
      { value: 'lte_035', label: 'The best was roughly double the worst', points: 50 },
      { value: 'lte_050', label: 'The best was roughly three times the worst', points: 25 },
      { value: 'gt_050', label: 'More than three times', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'top_customer',
    pillarKey: 'customer_concentration',
    metricKey: 'customer.top1_revenue_pct',
    metricWeight: 40,
    prompt: 'What share of your revenue comes from your single largest customer?',
    whyBuyersAsk:
      'One customer above about a quarter of revenue turns the whole purchase into a bet on that one relationship. Lenders cap it, buyers discount it, and both will want to know whether there is a signed agreement behind it.',
    options: [
      { value: 'lte_10', label: '10% or less', points: 100 },
      { value: 'lte_15', label: 'Between 10% and 15%', points: 75 },
      { value: 'lte_25', label: 'Between 15% and 25%', points: 50 },
      { value: 'lte_35', label: 'Between 25% and 35%', points: 25 },
      { value: 'gt_35', label: 'More than 35%', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'role_backup',
    pillarKey: 'team_succession',
    metricKey: 'team.key_roles_with_backup_pct',
    metricWeight: 30,
    prompt:
      'Of the roles the business cannot run without, how many have somebody who could cover them?',
    hint: 'Cover for a month, competently, without you stepping in.',
    whyBuyersAsk:
      'A buyer is not just buying your job — they are buying every job with only one person in it. Each one is a resignation away from being their emergency.',
    options: [
      { value: 'gte_90', label: 'Nearly all of them', points: 100 },
      { value: 'gte_75', label: 'About three quarters', points: 75 },
      { value: 'gte_50', label: 'About half', points: 50 },
      { value: 'gte_25', label: 'About a quarter', points: 25 },
      { value: 'lt_25', label: 'Hardly any — most roles have exactly one person', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'sop_coverage',
    pillarKey: 'documentation',
    metricKey: 'documentation.critical_sop_coverage_pct',
    metricWeight: 40,
    prompt:
      'Of the procedures the business depends on, how many are written down well enough for somebody new to follow?',
    hint: 'Written down somewhere findable. Not "Marisol knows how", and not a note in your own handwriting.',
    whyBuyersAsk:
      'Written procedures are the difference between buying a business and buying a job with a training obligation attached. They are also the cheapest thing on this list to fix, which is why buyers read their absence as a signal about everything else.',
    options: [
      { value: 'gte_90', label: 'Nearly all of them', points: 100 },
      { value: 'gte_75', label: 'About three quarters', points: 75 },
      { value: 'gte_50', label: 'About half', points: 50 },
      { value: 'gte_25', label: 'About a quarter', points: 25 },
      { value: 'lt_25', label: 'Very little is written down', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'revenue_growth',
    pillarKey: 'growth_story',
    metricKey: 'growth.revenue_cagr_3y_pct',
    metricWeight: 30,
    prompt: 'How has revenue moved over the last three years?',
    hint: 'The overall direction, per year, not one exceptional year.',
    whyBuyersAsk:
      'A buyer is paying today for next year’s earnings. Growth is the only part of the story that argues for a higher multiple rather than a lower one.',
    options: [
      { value: 'gte_15', label: 'Up strongly — 15% a year or better', points: 100 },
      { value: 'gte_8', label: 'Up solidly — around 8% to 15% a year', points: 75 },
      { value: 'gte_3', label: 'Up modestly — around 3% to 8% a year', points: 50 },
      { value: 'gte_0', label: 'Flat', points: 25 },
      { value: 'lt_0', label: 'Down', points: 0 },
      UNSURE,
    ],
  },
  {
    id: 'assignability',
    pillarKey: 'legal_cleanup',
    metricKey: 'legal.assignability_known_pct',
    metricWeight: 25,
    prompt:
      'Do you know which of your contracts, leases, licences and permits would transfer to a new owner?',
    hint: 'Transfer without the other side being able to say no, or to reprice.',
    whyBuyersAsk:
      'A licence in your personal name, or a lease that lets the landlord refuse the buyer, can stop a closing outright. It is usually fixable — but only if it is found months before the closing, not weeks.',
    options: [
      { value: 'all', label: 'All of them — I have been through each one', points: 100 },
      { value: 'gte_80', label: 'Most of them', points: 75 },
      { value: 'gte_60', label: 'The important ones, roughly', points: 50 },
      { value: 'gte_30', label: 'A few of them', points: 25 },
      { value: 'lt_30', label: 'I have never looked at this', points: 0 },
      UNSURE,
    ],
  },
];

if (SCORECARD_QUESTIONS.length !== 12) {
  throw new Error('The free scorecard is specified as exactly 12 questions.');
}

export const PILLAR_LABEL: Record<PillarKey, string> = {
  owner_dependency: 'Owner dependency',
  financial_hygiene: 'Financial hygiene',
  revenue_quality: 'Revenue quality',
  customer_concentration: 'Customer concentration',
  team_succession: 'Team and succession',
  documentation: 'Documentation',
  growth_story: 'Growth story',
  legal_cleanup: 'Legal and clean-up',
};

/**
 * What it costs at exit when a pillar is weak. Written in consequences, not in
 * dollars: the scorecard has no earnings figure, and a dollar number without
 * one would be invented. The full product does put money against these, from
 * your own normalized earnings.
 */
export const PILLAR_EXIT_COST: Record<PillarKey, string> = {
  owner_dependency:
    'This is the single most expensive weakness on the list. A buyer prices in the risk that the business stops working when you stop showing up. In practice that means a lower multiple, more of the price paid later rather than at closing, and a transition period measured in years rather than the ninety days you had in mind.',
  financial_hygiene:
    'Messy books do not usually kill a deal outright — they shrink it. A buyer’s accountant strikes the add-backs that are not documented, and the earnings figure the price is calculated from gets smaller. If a bank is involved and the books cannot support a loan, your pool of buyers shrinks to people paying cash.',
  revenue_quality:
    'Unpredictable revenue is what a lender underwrites against, and lenders are conservative. Expect the buyer to ask you to carry part of the price yourself, or to tie part of it to next year’s results, so that the risk of a bad season sits with you rather than with them.',
  customer_concentration:
    'One large customer turns the sale into a bet on one relationship. Buyers respond by holding back part of the price until that customer has renewed under new ownership — and if the relationship is on a handshake rather than an agreement, they may simply not bid.',
  team_succession:
    'A business where key roles have exactly one person in them is a business a buyer has to insure against. They will want retention agreements signed before closing, and they will want the cost of those agreements taken off the price rather than added to it.',
  documentation:
    'Nothing written down means every question in diligence has to be answered by you, personally, from memory — which is slow, and which makes a buyer wonder what else is only in your head. It is the cheapest of these to fix and the most obvious when it has not been.',
  growth_story:
    'A business with no growth story is priced on what it earned last year, at the bottom of the multiple range for its industry. A credible, evidenced plan for the next three years is the only argument that moves the price up rather than down.',
  legal_cleanup:
    'Legal problems rarely change the price. They delay the closing, or they end it. An unassignable licence, an open dispute or an undocumented workforce turns into a condition the buyer sets, a sum held in escrow, or a reason for their attorney to advise walking away.',
};

/** The published pillar weights, re-exported so the UI has one import. */
export { PILLAR_WEIGHT };
export type { PillarKey };
