/**
 * The guided tour — one loop of the product, end to end.
 *
 * Handover's whole claim is a chain:
 *
 *   the owner answers a question
 *     → a canonical fact is extracted from the answer
 *       → the fact makes a risk measurable
 *         → the measurement is the objection a buyer will raise
 *           → the objection becomes a section of the playbook
 *             → the section names a corrective action
 *               → the action is worth points of readiness and dollars of price
 *
 * Seven steps, one story: Cascade Pest Control's largest customer, which is
 * 14% of revenue held together by a Thursday golf game and nothing in writing.
 *
 * The narrative — the interviewer's question, the owner's words, the buyer's
 * objection, the playbook prose — is fixture content for a **fictional**
 * business and is scripted here, because the demo must never call a model.
 * Every *figure* is bound to the live `er_demo_read` payload; where a fact or
 * a projection is not in the dataset the step says so rather than filling the
 * hole with a number.
 */

import type {
  CustomerConcentrationOutput,
  RelationshipTransferabilityOutput,
} from '@/contracts/projections';
import type {
  DashboardWorkItem,
  TraceFact,
  TraceRecord,
} from '@/features/dashboard';
import { buildTrace } from '@/features/dashboard';
import { formatMoney, formatMoneyRange, formatPct } from '@/lib/format';

import type { DemoContext } from './context';
import { demoQuote, type DemoQuote } from './quotes';

export const TOUR_ANCHOR_CUSTOMER = 'Cascade Ridge Property Management';

export interface TourMeasure {
  key: string;
  label: string;
  /** Pre-formatted, or `null` when the projection has not produced it. */
  display: string | null;
  note: string;
  trace?: TraceRecord | null;
}

export interface TourObjection {
  persona: string;
  headline: string;
  says: string;
  does: string;
}

export interface TourPlaybookExtract {
  artifact: string;
  section: string;
  /** Plain prose. The demo never generates this; it is fixture content. */
  body: readonly string[];
  provenance: string;
}

export interface TourStepQuestion {
  text: string;
  whyBuyersAsk: string;
}

export interface ResolvedTourStep {
  id: string;
  ordinal: number;
  stage: string;
  title: string;
  lede: string;
  question: TourStepQuestion | null;
  quote: DemoQuote | null;
  facts: readonly TraceFact[];
  /** Rendered when `facts` is empty — the real empty state, not a guess. */
  factsEmpty: string | null;
  measures: readonly TourMeasure[];
  objection: TourObjection | null;
  playbook: TourPlaybookExtract | null;
  action: {
    item: DashboardWorkItem | null;
    /** What the action is, when no work item is in the dataset. */
    fallback: string;
  } | null;
  outcome: readonly TourMeasure[];
  takeaway: string;
}

export const TOUR_STEP_COUNT = 7;

export function buildTourSteps(
  context: DemoContext,
  workItems: readonly DashboardWorkItem[],
): readonly ResolvedTourStep[] {
  const anchorFacts = collectAnchorFacts(context);
  const concentration = context.projection('customer.concentration');
  const transferability = context.projection('relationship.transferability');
  const score = context.projection('score.readiness');

  const anchorCustomer =
    concentration?.customers?.find((customer) =>
      customer.name.toLowerCase().includes('cascade ridge'),
    ) ?? null;

  const action =
    findWorkItem(workItems, 'cascade ridge') ??
    findWorkItem(workItems, 'handshake') ??
    findWorkItem(workItems, 'agreement');

  return [
    stepOne(),
    stepTwo(anchorFacts),
    stepThree(context, concentration, transferability, anchorCustomer),
    stepFour(anchorCustomer, concentration),
    stepFive(),
    stepSix(action),
    stepSeven(action, score?.readinessScore ?? null),
  ];
}

// ---------------------------------------------------------------------------
// Step 1 — the owner answers
// ---------------------------------------------------------------------------

function stepOne(): ResolvedTourStep {
  return {
    id: 'answer',
    ordinal: 1,
    stage: 'The owner answers',
    title: 'It starts with a question a buyer would ask',
    lede: 'Handover interviews the owner the way an acquirer would, in plain language. No jargon, one question at a time, and "I don’t know" is an acceptable answer that gets recorded as a finding rather than pushed on.',
    question: {
      text: 'When your best customer needs something, who do they call? You, or somebody else there?',
      whyBuyersAsk:
        'A buyer is not asking who is friendly with whom. They are asking whether the revenue belongs to the business or to the person selling it — because only one of those two things is for sale.',
    },
    quote: demoQuote('q2'),
    facts: [],
    factsEmpty: null,
    measures: [],
    objection: null,
    playbook: null,
    action: null,
    outcome: [],
    takeaway:
      'Ray answered honestly and did not think he had said anything alarming. Everything that follows on this page comes out of those three sentences.',
  };
}

// ---------------------------------------------------------------------------
// Step 2 — the extracted fact
// ---------------------------------------------------------------------------

const ANCHOR_FACT_KEYS = [
  'customer.revenue.ttm',
  'customer.contract_in_place',
  'customer.contract_assignable',
  'customer.relationship_owner_person',
] as const;

function collectAnchorFacts(context: DemoContext): TraceFact[] {
  const facts: TraceFact[] = [];

  for (const key of ANCHOR_FACT_KEYS) {
    const fact =
      context.fact(key, TOUR_ANCHOR_CUSTOMER) ??
      pickByEntityName(context, key, 'cascade ridge');

    if (fact) facts.push(context.traceFact(fact));
  }

  return facts;
}

function pickByEntityName(
  context: DemoContext,
  key: string,
  needle: string,
) {
  return (
    context
      .facts(key)
      .find((fact) =>
        (context.entityName(fact.entityId) ?? '')
          .toLowerCase()
          .includes(needle),
      ) ?? null
  );
}

function stepTwo(facts: readonly TraceFact[]): ResolvedTourStep {
  return {
    id: 'fact',
    ordinal: 2,
    stage: 'The extracted fact',
    title: 'The answer becomes canonical facts, each with an evidence grade',
    lede: 'The model proposes what it heard. It never decides. Every proposal is validated against the taxonomy and committed in one database transaction, and each resulting fact carries a grade saying how strongly it is supported — owner stated, confirmed by staff, document supported, or third-party verified.',
    question: null,
    quote: null,
    facts,
    factsEmpty:
      'No facts for this customer are in the demonstration dataset yet. In a live file, four separate facts come out of that one answer: what the account bills, whether there is a written agreement, whether it could be assigned to a buyer, and whose relationship it is.',
    measures: [],
    objection: null,
    playbook: null,
    action: null,
    outcome: [],
    takeaway:
      'Note the grades. Everything here is owner stated, which is the weakest of the four. That is not an accusation — it is the honest starting point, and it is why the evidence completeness figure is reported separately from the readiness score.',
  };
}

// ---------------------------------------------------------------------------
// Step 3 — the measurable risk
// ---------------------------------------------------------------------------

type AnchorCustomer = CustomerConcentrationOutput['customers'][number];

function stepThree(
  context: DemoContext,
  concentration: CustomerConcentrationOutput | null,
  transferability: RelationshipTransferabilityOutput | null,
  anchorCustomer: AnchorCustomer | null,
): ResolvedTourStep {
  const measures: TourMeasure[] = [
    {
      key: 'top1',
      label: 'Largest customer, share of revenue',
      display:
        concentration?.top1RevenuePct != null
          ? formatPct(concentration.top1RevenuePct)
          : null,
      note: 'Above 10% is the line acquirers watch. Above 20% they start pricing a holdback.',
      trace: concentration
        ? buildTrace({
            label: 'the largest customer share',
            display:
              concentration.top1RevenuePct != null
                ? formatPct(concentration.top1RevenuePct)
                : 'Not established',
            method:
              'The top customer’s trailing twelve-month billings against total trailing revenue.',
            projection: { key: 'customer.concentration', version: 1 },
            factIds: concentration.metrics.flatMap(
              (metric) => metric.factIds,
            ),
            index: context.traceIndex,
            limit: 6,
          })
        : null,
    },
    {
      key: 'anchor',
      label: `${anchorCustomer?.name ?? TOUR_ANCHOR_CUSTOMER}, trailing billings`,
      display: anchorCustomer ? formatMoney(anchorCustomer.revenueTtm) : null,
      note: 'One account, one relationship, no document.',
    },
    {
      key: 'top3',
      label: 'Top three customers',
      display:
        concentration?.top3RevenuePct != null
          ? formatPct(concentration.top3RevenuePct)
          : null,
      note: 'How much of the business walks if the three biggest do.',
    },
    {
      key: 'transferable',
      label: 'Revenue under an assignable agreement',
      display:
        concentration?.transferableContractRevenuePct != null
          ? formatPct(concentration.transferableContractRevenuePct)
          : null,
      note: 'The gap between this and total revenue is what a buyer cannot rely on receiving.',
    },
    {
      key: 'owner-held',
      label: 'Revenue where the owner is the relationship',
      display:
        transferability?.ownerHeldRevenuePct != null
          ? formatPct(transferability.ownerHeldRevenuePct)
          : null,
      note: 'Not one account — every account whose only contact at the business is the person leaving.',
    },
  ];

  return {
    id: 'risk',
    ordinal: 3,
    stage: 'The measurable risk',
    title: 'Facts turn a worry into a number',
    lede: 'Every figure below is produced by a deterministic projection over the fact snapshot. No model is involved in any of them, which is why the same answer always produces the same number, and why every number can name the facts it used.',
    question: null,
    quote: null,
    facts: [],
    factsEmpty: null,
    measures,
    objection: null,
    playbook: null,
    action: null,
    outcome: [],
    takeaway:
      '"My biggest customer is a good friend" is a feeling. A named percentage of revenue, on a handshake, held by one person, is a number a lender will underwrite against — and it is the same sentence, measured.',
  };
}

// ---------------------------------------------------------------------------
// Step 4 — the buyer objection
// ---------------------------------------------------------------------------

function stepFour(
  anchorCustomer: AnchorCustomer | null,
  concentration: CustomerConcentrationOutput | null,
): ResolvedTourStep {
  const share =
    anchorCustomer?.revenuePct ?? concentration?.top1RevenuePct ?? null;

  return {
    id: 'objection',
    ordinal: 4,
    stage: 'The buyer objection',
    title: 'The number is the objection, arriving before the buyer does',
    lede: 'Handover rehearses the deal against three buyer personas: a search-fund principal, a strategic competitor, and an SBA individual buyer. This is what the first of them does with the measurement on the previous step.',
    question: null,
    quote: null,
    facts: [],
    factsEmpty: null,
    measures: [],
    objection: {
      persona:
        'Search-fund principal, 30s, SBA 7(a) financing at 80–85% of the price, personally guaranteeing the loan, moving to Bend',
      headline: 'Your biggest customer is a golf game.',
      says: `${share !== null ? `${formatPct(share)} of revenue` : 'The largest share of revenue'} with no contract, no purchase order, no master agreement, an expired insurance certificate, money sitting past ninety days, nobody else at the company has ever met the man, and he is sixty-six and thinking about his own exit.`,
      does: 'Ask for a specific retention holdback against twelve-month retention of the account, released in tranches. Or exclude the account from the valuation altogether and price the business on what is left.',
    },
    playbook: null,
    action: null,
    outcome: [],
    takeaway:
      'An objection you have already written an answer to is a negotiation. An objection you meet for the first time in a diligence call is a repricing.',
  };
}

// ---------------------------------------------------------------------------
// Step 5 — the playbook section
// ---------------------------------------------------------------------------

function stepFive(): ResolvedTourStep {
  return {
    id: 'playbook',
    ordinal: 5,
    stage: 'The playbook section',
    title: 'The objection becomes a written section a stranger could act on',
    lede: 'Nine documents are generated from the same fact snapshot: the operating playbook, the SOP library, the objection pack, the diligence question-and-answer set, a teaser, a CIM, the action plan, a refresh changelog, and a net-proceeds memo. Every claim in them points back at a fact and its evidence grade.',
    question: null,
    quote: null,
    facts: [],
    factsEmpty: null,
    measures: [],
    objection: null,
    playbook: {
      artifact: 'Operating playbook',
      section: 'Key accounts · Cascade Ridge Property Management',
      body: [
        'This account is the single largest source of revenue in the business and it operates without a written agreement. Service is monthly exterior perimeter treatment with on-call interior, quarterly rodent stations, and treatments on unit turnover, across a managed portfolio of residential doors and a small number of commercial strips.',
        'Pricing was set verbally when the relationship began and has been raised twice, both times by telephone. There is no purchase order and no master service agreement. The certificate of insurance naming the customer as additional insured has lapsed and has not been reissued.',
        'The relationship is held by the owner alone. No other employee has met the principal. Correspondence is held in a personal email account that is not a company asset and cannot be conveyed at closing.',
        'Before this business goes to market, this account must be papered: a short service agreement with a thirty-day termination right, an assignment clause, current insurance certificates, and a second named contact at Cascade who has met the customer. Frame the conversation as insurance-certificate housekeeping and a rate lock for next year, not as preparation for a sale.',
      ],
      provenance:
        'Written from the customer facts on step 2 and the owner’s answer on step 1. Every sentence above is traceable to a graded fact.',
    },
    action: null,
    outcome: [],
    takeaway:
      'This is the part an owner cannot buy anywhere else for a sensible price. A broker will list the business. Nobody writes down what is in the owner’s head.',
  };
}

// ---------------------------------------------------------------------------
// Step 6 — the corrective action
// ---------------------------------------------------------------------------

function stepSix(item: DashboardWorkItem | null): ResolvedTourStep {
  return {
    id: 'action',
    ordinal: 6,
    stage: 'The corrective action',
    title: 'The section produces one thing to do, sized and priced',
    lede: 'Gaps, clean-up items, data-room requests, conflicting answers, refreshes and objection fixes all land in a single work list, ranked by what each one is worth rather than by when it was found.',
    question: null,
    quote: null,
    facts: [],
    factsEmpty: null,
    measures: item
      ? [
          {
            key: 'effort',
            label: 'Effort',
            display:
              item.effort === 'small'
                ? 'An afternoon'
                : item.effort === 'medium'
                  ? 'A few weeks'
                  : item.effort === 'large'
                    ? 'Months'
                    : null,
            note: 'Sized by the gap ranking, not guessed at.',
          },
          {
            key: 'lift',
            label: 'Readiness points if done',
            display:
              item.scoreLift === null ? null : `+${item.scoreLift} points`,
            note: 'What the scorer expects this to return.',
          },
          {
            key: 'value',
            label: 'Enterprise value if done',
            display:
              item.impactLow === null && item.impactHigh === null
                ? null
                : formatMoneyRange(item.impactLow, item.impactHigh),
            note: 'A scenario calculation: normalized earnings against the multiple this gap is suppressing. Not a promise.',
            trace: item.trace ?? null,
          },
        ]
      : [],
    objection: null,
    playbook: null,
    action: {
      item,
      fallback:
        'Get a two-page service agreement signed with the largest account: thirty-day termination, an assignment clause, current insurance certificates, and a second named contact at Cascade who has met the customer.',
    },
    outcome: [],
    takeaway:
      'One afternoon with a two-page agreement. It is the cheapest item in the whole file and the most valuable, and the owner has been refusing to do it because asking a friend to sign something feels like an insult.',
  };
}

// ---------------------------------------------------------------------------
// Step 7 — the improved readiness
// ---------------------------------------------------------------------------

function stepSeven(
  item: DashboardWorkItem | null,
  readiness: number | null,
): ResolvedTourStep {
  const outcome: TourMeasure[] = [
    {
      key: 'now',
      label: 'Readiness today',
      display: readiness === null ? null : `${Math.round(readiness)} / 100`,
      note: 'The published score across all eight pillars.',
    },
    {
      key: 'lift',
      label: 'This action alone',
      display: item?.scoreLift == null ? null : `+${item.scoreLift} points`,
      note: 'Applied when the work item is marked done and the score is recalculated.',
    },
    {
      key: 'value',
      label: 'Estimated value of this action',
      display:
        item && (item.impactLow !== null || item.impactHigh !== null)
          ? formatMoneyRange(item.impactLow, item.impactHigh)
          : null,
      note: 'And it removes the single largest retention holdback a buyer would ask for.',
    },
  ];

  return {
    id: 'readiness',
    ordinal: 7,
    stage: 'The improved readiness',
    title: 'Doing the work moves the number, and you can see exactly why',
    lede: 'The score is not a rating handed down by a model. It is the sum of eight weighted pillars over banded metrics over graded facts, so when it moves you can open it and find the fact that moved it.',
    question: null,
    quote: null,
    facts: [],
    factsEmpty: null,
    measures: [],
    objection: null,
    playbook: null,
    action: null,
    outcome,
    takeaway:
      'That is the whole loop, once. A finished file runs it a few dozen times — and the difference between a business that sells and one that does not is usually a dozen afternoons nobody scheduled.',
  };
}

// ---------------------------------------------------------------------------

function findWorkItem(
  items: readonly DashboardWorkItem[],
  needle: string,
): DashboardWorkItem | null {
  const lower = needle.toLowerCase();
  return (
    items.find(
      (item) =>
        item.title.toLowerCase().includes(lower) ||
        (item.description ?? '').toLowerCase().includes(lower),
    ) ?? null
  );
}

/** Clamp an untrusted `?step=` value onto the tour. */
export function normaliseStep(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number.parseInt(raw ?? '1', 10);

  if (!Number.isFinite(parsed)) return 1;

  return Math.min(TOUR_STEP_COUNT, Math.max(1, parsed));
}
