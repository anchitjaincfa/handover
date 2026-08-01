/**
 * The business profile wizard.
 *
 * Six short steps. Every question maps to a fact key that exists in
 * `docs/taxonomy.md` — nothing here invents a key, and nothing here writes a
 * `SCORE_METRIC_KEYS` entry, because those are projection outputs, not facts.
 *
 * Rules baked into the shape of this file:
 *   - **Money is dollars.** Never cents. `docs/DECISIONS.md` D2.
 *   - **Percentages are 0–100**, one decimal, never 0–1.
 *   - **"I don't know" is an answer.** Every field allows it unless the value
 *     is structurally required to identify the business. An unknown is written
 *     as a fact with `is_unknown` and a reason, so it shows up as a named gap
 *     rather than as a blank we might mistake for "not asked yet".
 *   - A handful of things an owner naturally says have no taxonomy key at all
 *     (industry, how long they have personally owned it). Those are recorded
 *     as entity attributes and are explicitly *not* facts.
 */

export const INTAKE_SUBJECT = {
  /** The `business` entity. */
  BUSINESS: 'business',
  /** The `person` entity representing the owner. */
  OWNER: 'owner',
} as const;

export type IntakeSubject =
  (typeof INTAKE_SUBJECT)[keyof typeof INTAKE_SUBJECT];

export type IntakeFieldKind =
  | 'text'
  | 'integer'
  | 'money'
  | 'percent'
  | 'enum'
  | 'month'
  | 'year';

export interface IntakeOption {
  value: string;
  label: string;
}

export interface IntakeField {
  /** Form field name. Also the key inside the saved draft. */
  name: string;
  /** The question, as you would ask it out loud. */
  label: string;
  /** What a good answer looks like. Shown under the label. */
  hint?: string;
  /** Why a buyer cares. Shown in the "why this matters" panel. */
  buyerReason?: string;
  kind: IntakeFieldKind;

  /**
   * The taxonomy fact key this writes. Omitted when the answer is useful
   * context with no key in `docs/taxonomy.md` — see `attribute`.
   */
  factKey?: string;
  /**
   * Recorded on the entity's `attributes` instead of as a fact. Used only
   * where the taxonomy genuinely has no key.
   */
  attribute?: string;
  /** Which entity the fact hangs off. */
  subject: IntakeSubject;
  /** For `cardinality = time_series` keys. Defaults to `current`. */
  periodKey?: string;

  options?: readonly IntakeOption[];
  /** Shown inside the control, e.g. `$` or `%`. */
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  /** Cannot be left blank and cannot be marked unknown. */
  hard?: boolean;
  /** Set false for the few identity fields where "I don't know" is nonsense. */
  allowUnknown?: boolean;
}

export interface IntakeStep {
  id: string;
  /** Sidebar and heading label. */
  title: string;
  /** One sentence under the heading. */
  description: string;
  /** Roughly how long this step takes, in minutes. */
  minutes: number;
  fields: readonly IntakeField[];
  /**
   * `er_coverage_requirement.intent_key` values this step contributes to.
   * Drives the "what this filled in" panel; the numbers are read back from
   * the database, never asserted here.
   */
  requirementKeys: readonly string[];
}

const CURRENT_YEAR = 2026;

/** Fiscal years the size step asks about, most recent first. */
export const REVENUE_YEARS = [
  CURRENT_YEAR - 1,
  CURRENT_YEAR - 2,
  CURRENT_YEAR - 3,
] as const;

const ENTITY_TYPE_OPTIONS: readonly IntakeOption[] = [
  { value: 'sole_proprietorship', label: 'Sole proprietor (just me, no company)' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'llc', label: 'LLC' },
  { value: 's_corp', label: 'S corporation' },
  { value: 'c_corp', label: 'C corporation' },
  { value: 'other', label: 'Something else' },
];

const PREPARED_BY_OPTIONS: readonly IntakeOption[] = [
  { value: 'owner', label: 'I do them myself' },
  { value: 'internal_bookkeeper', label: 'Someone on my payroll' },
  { value: 'outsourced_bookkeeper', label: 'An outside bookkeeper' },
  { value: 'cpa_compiled', label: 'My CPA puts them together' },
  { value: 'cpa_reviewed', label: 'My CPA reviews them formally' },
  { value: 'cpa_audited', label: 'They are audited' },
];

const PL_TIES_OPTIONS: readonly IntakeOption[] = [
  { value: 'yes', label: 'Yes, they match' },
  { value: 'minor_differences', label: 'Close, with small differences' },
  { value: 'material_differences', label: 'No, there are real differences' },
  { value: 'not_checked', label: 'Nobody has ever checked' },
];

const FLEXIBILITY_OPTIONS: readonly IntakeOption[] = [
  { value: 'firm', label: 'That date is firm' },
  { value: 'prefer_but_flexible', label: 'That is my preference, but I can move' },
  { value: 'opportunistic', label: 'Only if the right offer turns up' },
  { value: 'no_deadline', label: 'No deadline at all' },
];

const REASON_OPTIONS: readonly IntakeOption[] = [
  { value: 'retirement', label: 'Retirement' },
  { value: 'health', label: 'Health' },
  { value: 'relocation', label: 'Moving away' },
  { value: 'new_venture', label: 'Starting something else' },
  { value: 'partner_buyout', label: 'Buying out or leaving a partner' },
  { value: 'burnout', label: 'I have had enough' },
  { value: 'unsolicited_interest', label: 'Someone approached me' },
];

const SELLER_FINANCING_OPTIONS: readonly IntakeOption[] = [
  { value: 'yes', label: 'Yes, I would carry part of the price' },
  { value: 'maybe', label: 'Maybe, depending on the terms' },
  { value: 'no', label: 'No, I want all of it at closing' },
  { value: 'unsure', label: 'I do not know what that means yet' },
];

export const INTAKE_STEPS: readonly IntakeStep[] = [
  {
    id: 'business',
    title: 'The business',
    description:
      'The basics a buyer, a lender and an attorney all ask for in the first ten minutes.',
    minutes: 3,
    requirementKeys: ['le.entity_basics', 'op.footprint_and_outsourcing'],
    fields: [
      {
        name: 'legalName',
        label: 'What is the full legal name of the business?',
        hint: 'The name on your tax return and your bank account, including Inc. or LLC.',
        buyerReason:
          'Every document in the sale is drawn up in this exact name. Getting it wrong costs a week at closing.',
        kind: 'text',
        attribute: 'legalName',
        subject: INTAKE_SUBJECT.BUSINESS,
        placeholder: 'Cascade Pest Control, Inc.',
        hard: true,
        allowUnknown: false,
      },
      {
        name: 'entityType',
        label: 'How is the business set up?',
        hint: 'If you are not sure, your tax return says at the top.',
        buyerReason:
          'This decides whether a buyer can purchase the company itself or only its assets, and it changes what you pay in tax.',
        kind: 'enum',
        factKey: 'legal.entity_type',
        subject: INTAKE_SUBJECT.BUSINESS,
        options: ENTITY_TYPE_OPTIONS,
      },
      {
        name: 'stateOfFormation',
        label: 'Which state is it registered in?',
        hint: 'Two letters is fine.',
        buyerReason:
          'Consents, filings and the transfer mechanics all run through the state of formation.',
        kind: 'text',
        factKey: 'legal.state_of_formation',
        subject: INTAKE_SUBJECT.BUSINESS,
        placeholder: 'OR',
        max: 60,
      },
      {
        name: 'industry',
        label: 'What does the business do?',
        hint: 'A few words. "Pest control", "commercial HVAC", "dental practice".',
        buyerReason:
          'It sets which buyers are the right ones and which multiples are realistic.',
        kind: 'text',
        attribute: 'industry',
        subject: INTAKE_SUBJECT.BUSINESS,
        placeholder: 'Pest control',
        max: 120,
      },
      {
        name: 'foundedYear',
        label: 'What year did the business start?',
        hint: 'The year it opened, even if you bought it later.',
        buyerReason:
          'Operating history is a direct input to how a lender rates the risk.',
        kind: 'year',
        factKey: 'legal.years_in_operation',
        subject: INTAKE_SUBJECT.BUSINESS,
        min: 1850,
        max: CURRENT_YEAR,
        placeholder: '2004',
      },
      {
        name: 'locationsCount',
        label: 'How many places do you operate from?',
        hint: 'Count shops, yards and offices. A truck-based business with one yard is one.',
        buyerReason:
          'Multiple sites are harder to run from a distance but easier to grow.',
        kind: 'integer',
        factKey: 'ops.locations_count',
        subject: INTAKE_SUBJECT.BUSINESS,
        min: 0,
        max: 999,
        placeholder: '1',
      },
    ],
  },

  {
    id: 'size',
    title: 'How big it is',
    description: 'Headcount and the top line. Round numbers are fine for now.',
    minutes: 4,
    requirementKeys: ['pe.roster_and_cost', 'fi.revenue_history'],
    fields: [
      {
        name: 'headcountFte',
        label: 'How many full-time people, including you?',
        buyerReason:
          'Headcount sets the payroll base and how much HR diligence a buyer has to do.',
        kind: 'integer',
        factKey: 'people.headcount_fte',
        subject: INTAKE_SUBJECT.BUSINESS,
        min: 0,
        max: 10_000,
        placeholder: '11',
      },
      {
        name: 'headcountPt',
        label: 'How many part-time people?',
        buyerReason:
          'Part-time mix changes benefit costs and how fragile the schedule is.',
        kind: 'integer',
        factKey: 'people.headcount_pt',
        subject: INTAKE_SUBJECT.BUSINESS,
        min: 0,
        max: 10_000,
        placeholder: '0',
      },
      {
        name: 'contractorCount',
        label: 'How many people do you pay on a 1099?',
        hint: 'Regular subcontractors, not one-off suppliers.',
        buyerReason:
          'Heavy 1099 use raises a misclassification bill the buyer inherits.',
        kind: 'integer',
        factKey: 'people.contractor_1099_count',
        subject: INTAKE_SUBJECT.BUSINESS,
        min: 0,
        max: 10_000,
        placeholder: '1',
      },
      {
        name: 'revenueTtm',
        label: 'What did the business bring in over the last twelve months?',
        hint: 'Total sales before any costs. Dollars.',
        buyerReason:
          'Buyers underwrite the last twelve months, not last calendar year. It is the number everything else starts from.',
        kind: 'money',
        factKey: 'business.revenue.ttm',
        subject: INTAKE_SUBJECT.BUSINESS,
        prefix: '$',
        min: 0,
        placeholder: '1420300',
      },
      ...REVENUE_YEARS.map((year, index) => ({
        name: `revenue${year}`,
        label: `Total sales in ${year}`,
        hint:
          index === 0
            ? 'Take it from the tax return if you have it in front of you.'
            : undefined,
        buyerReason:
          'Three years of direction matters more to a buyer than any single year.',
        kind: 'money' as const,
        factKey: 'business.revenue.annual',
        subject: INTAKE_SUBJECT.BUSINESS,
        periodKey: `fy${year}`,
        prefix: '$',
        min: 0,
      })),
    ],
  },

  {
    id: 'owner',
    title: 'You and the business',
    description:
      'The hardest part of a sale is the part that only exists in your head. This is where we start measuring it.',
    minutes: 3,
    requirementKeys: [
      'od.owner_time_load',
      'od.absence_evidence',
      'le.cap_table',
    ],
    fields: [
      {
        name: 'ownerHoursPerWeek',
        label: 'In a normal week, how many hours do you put in?',
        hint: 'Count the evenings and the Saturday morning phone calls.',
        buyerReason:
          'If you work 65 hours, the buyer must either work them or pay someone. That salary comes straight out of the earnings they are buying.',
        kind: 'integer',
        factKey: 'owner.hours_per_week',
        subject: INTAKE_SUBJECT.OWNER,
        min: 0,
        max: 168,
        suffix: 'hrs',
        placeholder: '58',
      },
      {
        name: 'yearsOwned',
        label: 'How long have you owned it?',
        hint: 'Years. If you founded it, this is the same as the age of the business.',
        buyerReason:
          'How long you have run it shapes how much of the business is you and how much is a system.',
        kind: 'integer',
        attribute: 'yearsOwned',
        subject: INTAKE_SUBJECT.OWNER,
        min: 0,
        max: 100,
        suffix: 'yrs',
        placeholder: '22',
      },
      {
        name: 'ownershipPct',
        label: 'What share of the business do you own?',
        hint: 'On paper. If you own all of it, put 100.',
        buyerReason:
          'Everyone on the cap table has to sign. A forgotten five percent can stop a closing dead.',
        kind: 'percent',
        factKey: 'ownership.holder_pct',
        subject: INTAKE_SUBJECT.OWNER,
        suffix: '%',
        min: 0,
        max: 100,
        placeholder: '100',
      },
      {
        name: 'ownerRole',
        label: 'What is your job there day to day?',
        hint: 'Your actual work, not your title. "Sales and estimating", "I run the routes".',
        buyerReason:
          'A buyer has to replace what you do, not what your business card says.',
        kind: 'text',
        factKey: 'employee.role',
        subject: INTAKE_SUBJECT.OWNER,
        placeholder: 'Sales, pricing and the commercial accounts',
        max: 200,
      },
      {
        name: 'longestAwayDays',
        label:
          'In the last year, what is the longest you were away without working?',
        hint: 'Days in a row. No phone calls, no email, nothing.',
        buyerReason:
          'Time away is the cheapest proof there is that the business runs without you. A buyer wants to see at least two unbroken weeks.',
        kind: 'integer',
        factKey: 'owner.longest_consecutive_days_away_12m',
        subject: INTAKE_SUBJECT.OWNER,
        min: 0,
        max: 365,
        suffix: 'days',
        placeholder: '4',
      },
    ],
  },

  {
    id: 'money',
    title: 'The money',
    description:
      'Nothing here has to be exact. Where you are guessing, say so — a marked guess is worth more than a confident wrong number.',
    minutes: 4,
    requirementKeys: [
      'fi.books_quality',
      'fi.margin_structure',
      'fi.earnings_bridge',
    ],
    fields: [
      {
        name: 'netIncomeTtm',
        label: 'What did the books show as profit over the last twelve months?',
        hint: 'The bottom line before we add back anything personal. Dollars.',
        buyerReason:
          'This is the starting point for the earnings a buyer actually pays a multiple on.',
        kind: 'money',
        factKey: 'business.net_income.ttm',
        subject: INTAKE_SUBJECT.BUSINESS,
        prefix: '$',
        placeholder: '186400',
      },
      {
        name: 'grossMarginPct',
        label: 'Out of every dollar of sales, how much is left after the direct costs?',
        hint: 'Materials, chemicals, subcontractors and the crew on the job. As a percentage.',
        buyerReason:
          'Gross margin, not revenue, is the part of the business that survives a change of owner.',
        kind: 'percent',
        factKey: 'business.gross_margin_pct',
        subject: INTAKE_SUBJECT.BUSINESS,
        suffix: '%',
        min: 0,
        max: 100,
        placeholder: '52.5',
      },
      {
        name: 'preparedBy',
        label: 'Who puts your financial statements together?',
        buyerReason:
          'How the books are prepared sets how much a buyer discounts them before they even read them.',
        kind: 'enum',
        factKey: 'financials.prepared_by',
        subject: INTAKE_SUBJECT.BUSINESS,
        options: PREPARED_BY_OPTIONS,
      },
      {
        name: 'taxReturnYears',
        label: 'How many years of business tax returns can you put your hands on?',
        buyerReason:
          'Three years is the minimum an SBA lender will look at. Fewer stalls the loan.',
        kind: 'integer',
        factKey: 'financials.tax_returns_available_years',
        subject: INTAKE_SUBJECT.BUSINESS,
        min: 0,
        max: 30,
        suffix: 'yrs',
        placeholder: '3',
      },
      {
        name: 'plTiesToReturn',
        label:
          'If you put last year’s profit and loss next to the tax return, would they tell the same story?',
        buyerReason:
          'An unexplained gap between the books and the returns is the fastest way to lose a buyer and a lender.',
        kind: 'enum',
        factKey: 'financials.pl_ties_to_tax_return',
        subject: INTAKE_SUBJECT.BUSINESS,
        options: PL_TIES_OPTIONS,
      },
    ],
  },

  {
    id: 'customers',
    title: 'Who pays the bills',
    description:
      'How concentrated your revenue is, and how much of it comes back on its own.',
    minutes: 3,
    requirementKeys: [
      'cu.concentration_metrics',
      'cu.retention_and_churn',
      'rm.recurring_and_contracted',
    ],
    fields: [
      {
        name: 'customerCount',
        label: 'How many customers bought something in the last twelve months?',
        hint: 'A round number is fine.',
        buyerReason:
          'Customer count and concentration together describe the whole shape of your revenue risk.',
        kind: 'integer',
        factKey: 'customers.count_active_ttm',
        subject: INTAKE_SUBJECT.BUSINESS,
        min: 0,
        max: 1_000_000,
        placeholder: '1101',
      },
      {
        name: 'top1Pct',
        label: 'What share of your sales comes from your single biggest customer?',
        hint: 'As a percentage of total sales.',
        buyerReason:
          'Above roughly 20 percent in one account, most lenders and buyers start discounting the price or structuring around it.',
        kind: 'percent',
        factKey: 'customers.top1_revenue_pct',
        subject: INTAKE_SUBJECT.BUSINESS,
        suffix: '%',
        min: 0,
        max: 100,
        placeholder: '14',
      },
      {
        name: 'recurringPct',
        label: 'How much of your work comes back on its own, without selling it again?',
        hint: 'Service plans, contracts, standing monthly work. As a percentage.',
        buyerReason:
          'Recurring revenue survives the change of owner. Project revenue has to be won all over again.',
        kind: 'percent',
        factKey: 'revenue.recurring_pct',
        subject: INTAKE_SUBJECT.BUSINESS,
        suffix: '%',
        min: 0,
        max: 100,
        placeholder: '82',
      },
      {
        name: 'contractedPct',
        label: 'How much of it is under something signed?',
        hint: 'A written agreement, not a handshake. As a percentage of sales.',
        buyerReason:
          'Signed revenue is what a lender will actually lend against. The gap between recurring and signed is usually where the deal is won or lost.',
        kind: 'percent',
        factKey: 'revenue.contracted_pct',
        subject: INTAKE_SUBJECT.BUSINESS,
        suffix: '%',
        min: 0,
        max: 100,
        placeholder: '43',
      },
    ],
  },

  {
    id: 'exit',
    title: 'What you want out of it',
    description:
      'Nobody sees this but you and anyone you invite. It is what everything else gets measured against.',
    minutes: 4,
    requirementKeys: [
      'tr.timing',
      'tr.transition_support',
      'tr.seller_financing',
      'tr.price_expectation',
      'tr.net_proceeds_math',
    ],
    fields: [
      {
        name: 'targetExitDate',
        label: 'When would you like to be out?',
        hint: 'A month and a year. It does not have to be a decision, just a direction.',
        buyerReason:
          'The timeline decides the process, the pool of buyers, and how much can realistically be fixed first.',
        kind: 'month',
        factKey: 'transition.target_exit_date',
        subject: INTAKE_SUBJECT.OWNER,
      },
      {
        name: 'timelineFlexibility',
        label: 'How firm is that?',
        buyerReason:
          'A seller who can wait gets a better outcome, and both sides should know which kind of seller this is.',
        kind: 'enum',
        factKey: 'transition.timeline_flexibility',
        subject: INTAKE_SUBJECT.OWNER,
        options: FLEXIBILITY_OPTIONS,
      },
      {
        name: 'reasonForSale',
        label: 'Why are you selling?',
        hint: 'The version you would say out loud to a buyer.',
        buyerReason:
          'Every buyer asks this in the first ten minutes. A clear, consistent answer builds trust; a vague one starts them digging.',
        kind: 'enum',
        factKey: 'transition.reason_for_sale',
        subject: INTAKE_SUBJECT.OWNER,
        options: REASON_OPTIONS,
      },
      {
        name: 'priceExpectation',
        label: 'What do you think the business is worth?',
        hint: 'Your number, whatever it is based on. Dollars.',
        buyerReason:
          'The gap between what an owner expects and what the market pays is the single biggest reason small businesses never sell. We would rather find that gap now than in month six.',
        kind: 'money',
        factKey: 'transition.price_expectation',
        subject: INTAKE_SUBJECT.OWNER,
        prefix: '$',
        min: 0,
        placeholder: '4200000',
      },
      {
        name: 'sellerFinancing',
        label:
          'Would you be willing to wait for part of the money, paid by the buyer over a few years?',
        hint: 'This is called a seller note. Around nine in ten buyers expect one.',
        buyerReason:
          'SBA-financed deals routinely require the seller to carry part of the price. Refusing outright removes most of the buyer pool.',
        kind: 'enum',
        factKey: 'transition.seller_financing_openness',
        subject: INTAKE_SUBJECT.OWNER,
        options: SELLER_FINANCING_OPTIONS,
      },
      {
        name: 'monthsWillingToStay',
        label: 'How long would you stay on to train the new owner?',
        hint: 'Months. Most owners land somewhere between three and twelve.',
        buyerReason:
          'Staying through one busy season is the cheapest thing a seller can do to raise the price and get the deal closed.',
        kind: 'integer',
        factKey: 'transition.months_willing_to_stay',
        subject: INTAKE_SUBJECT.OWNER,
        min: 0,
        max: 120,
        suffix: 'months',
        placeholder: '6',
      },
      {
        name: 'netProceedsTarget',
        label:
          'Set the price aside. What do you need to actually land in your account?',
        hint: 'After the loans are paid off and the tax is gone. Dollars.',
        buyerReason:
          'The price is not the point. The after-tax number is the only one that funds a retirement, and it is usually far below what the price suggests.',
        kind: 'money',
        factKey: 'transition.net_proceeds_target',
        subject: INTAKE_SUBJECT.OWNER,
        prefix: '$',
        min: 0,
        placeholder: '1600000',
      },
    ],
  },
];

export const INTAKE_STEP_IDS = INTAKE_STEPS.map((step) => step.id);

export function findStep(stepId: string): IntakeStep | undefined {
  return INTAKE_STEPS.find((step) => step.id === stepId);
}

export function stepIndex(stepId: string): number {
  return INTAKE_STEPS.findIndex((step) => step.id === stepId);
}

/** Every fact key intake can write, for the coverage read-back. */
export const INTAKE_FACT_KEYS: readonly string[] = Array.from(
  new Set(
    INTAKE_STEPS.flatMap((step) =>
      step.fields
        .map((field) => field.factKey)
        .filter((key): key is string => Boolean(key)),
    ),
  ),
);

/** Every coverage requirement intake touches. */
export const INTAKE_REQUIREMENT_KEYS: readonly string[] = Array.from(
  new Set(INTAKE_STEPS.flatMap((step) => step.requirementKeys)),
);
