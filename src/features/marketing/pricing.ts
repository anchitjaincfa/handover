/**
 * Handover pricing. One source of truth for the landing page and `/pricing`.
 *
 * Billing is MOCK in this build (`BILLING_MODE=mock`). No card is collected
 * anywhere, no payment processor is wired up, and every plan CTA goes to sign
 * in. Copy on both pages must say so plainly — see `BILLING_DISCLOSURE`.
 *
 * Prices are in DOLLARS (docs/DECISIONS.md D2) so `formatMoney` can render
 * them directly.
 */

export type PlanKey = 'exit_interview' | 'keep_current' | 'advisor_seat';

export type BillingPeriod = 'one_time' | 'monthly' | 'annual';

export interface Plan {
  key: PlanKey;
  name: string;
  /** Who should buy this, in one line. */
  audience: string;
  /** Price in dollars. */
  price: number;
  period: BillingPeriod;
  /** How the price reads under the figure. */
  periodLabel: string;
  /** Two sentences at most. */
  summary: string;
  includes: readonly string[];
  /** What this plan explicitly does not do. Honesty beats a longer list. */
  excludes: readonly string[];
  ctaLabel: string;
  ctaHref: string;
  /** The one plan the page recommends. Exactly one. */
  recommended: boolean;
  /** Requires an Exit Interview first. */
  requiresInterview: boolean;
}

export const PLANS: readonly Plan[] = [
  {
    key: 'exit_interview',
    name: 'Exit Interview',
    audience: 'An owner getting ready to sell, once.',
    price: 499,
    period: 'one_time',
    periodLabel: 'one time, per business',
    summary:
      'The full interview, the readiness score, and the complete document set. You own the output whether or not you ever sell.',
    includes: [
      'The full exit interview — three arcs, fourteen areas of the business, resumable across as many sittings as you need',
      'Exit readiness score across the eight pillars, with every number traceable back to the answer it came from',
      'Evidence completeness shown separately, so an honest "I don’t know" is never punished as a zero',
      'Owner-dependency map, customer concentration, seasonality calendar and financial hygiene review',
      'SDE normalization with each add-back rated for how well it will survive a buyer’s accountant',
      'Indicative value range and an illustrative net-proceeds walk',
      'All nine documents, including the operating playbook, the objection pack and the sequenced action plan',
      'Print-ready versions of everything, and export of your own data at any time',
    ],
    excludes: [
      'It is not a valuation, an appraisal or a quality-of-earnings report',
      'It does not find you a buyer and it does not represent you in a transaction',
    ],
    ctaLabel: 'Start an exit interview',
    ctaHref: '/login',
    recommended: true,
    requiresInterview: false,
  },
  {
    key: 'keep_current',
    name: 'Keep Current',
    audience: 'An owner who is a year or more away from a sale.',
    price: 99,
    period: 'monthly',
    periodLabel: 'per month, cancel any time',
    summary:
      'A business changes while you prepare it. Keep Current re-asks what has gone stale and rewrites the documents around the answers.',
    includes: [
      'Quarterly refresh sessions that only ask about what has actually changed',
      'Staleness flags on every fact, so you can see which parts of the package a buyer would question today',
      'A changelog for every document version, showing what moved and why',
      'Progress tracking against your action plan, with the score history behind it',
      'Invite your bookkeeper, your operations lead or your spouse to answer in their own areas',
      'Share links staged by disclosure level — teaser, after an NDA, after a letter of intent — with passcode, expiry and an access log',
    ],
    excludes: [
      'It requires a completed Exit Interview first',
      'It does not include advisor seats for people outside your business',
    ],
    ctaLabel: 'Add Keep Current',
    ctaHref: '/login',
    recommended: false,
    requiresInterview: true,
  },
  {
    key: 'advisor_seat',
    name: 'Advisor seat',
    audience: 'A broker, CPA or exit planner with a book of clients.',
    price: 1_499,
    period: 'annual',
    periodLabel: 'per seat, per year',
    summary:
      'One place to see every client business you work with, how ready each one is, and what is holding it back.',
    includes: [
      'A portfolio view of every client business that has granted you access',
      'Readiness, evidence completeness and the biggest single gap for each one, side by side',
      'Read, comment or edit access, set per client by the owner and revocable by the owner',
      'Add-back review workflow — accept, adjust or reject each one, with your reasoning recorded',
      'Document review states: owner draft, CPA review, broker review, approved for disclosure',
      'Branded export of any document for your own client work',
    ],
    excludes: [
      'Each client business still needs its own Exit Interview',
      'It does not give you access to a client’s data unless that client grants it, and they can revoke it at any time',
    ],
    ctaLabel: 'Set up an advisor seat',
    ctaHref: '/login',
    recommended: false,
    requiresInterview: false,
  },
];

/** The comparison table's rows. Kept short: a table nobody reads is decoration. */
export interface ComparisonRow {
  key: string;
  feature: string;
  /** `true` / `false` / a short qualifier per plan. */
  values: Record<PlanKey, boolean | string>;
}

export const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    key: 'interview',
    feature: 'The full exit interview',
    values: {
      exit_interview: true,
      keep_current: 'Refresh sessions only',
      advisor_seat: false,
    },
  },
  {
    key: 'score',
    feature: 'Readiness score and the eight pillars',
    values: {
      exit_interview: true,
      keep_current: true,
      advisor_seat: 'Across all your clients',
    },
  },
  {
    key: 'documents',
    feature: 'All nine documents',
    values: {
      exit_interview: true,
      keep_current: 'Kept up to date',
      advisor_seat: 'Read and review',
    },
  },
  {
    key: 'financials',
    feature: 'SDE normalization and indicative value range',
    values: {
      exit_interview: true,
      keep_current: true,
      advisor_seat: 'Review and adjust',
    },
  },
  {
    key: 'refresh',
    feature: 'Quarterly refresh and staleness tracking',
    values: {
      exit_interview: false,
      keep_current: true,
      advisor_seat: false,
    },
  },
  {
    key: 'collaborators',
    feature: 'Invite people from your business to answer',
    values: {
      exit_interview: true,
      keep_current: true,
      advisor_seat: false,
    },
  },
  {
    key: 'sharing',
    feature: 'Disclosure-staged share links with an access log',
    values: {
      exit_interview: true,
      keep_current: true,
      advisor_seat: 'For clients who grant access',
    },
  },
  {
    key: 'portfolio',
    feature: 'Multi-client portfolio view',
    values: {
      exit_interview: false,
      keep_current: false,
      advisor_seat: true,
    },
  },
  {
    key: 'export',
    feature: 'Export and delete your data whenever you want',
    values: {
      exit_interview: true,
      keep_current: true,
      advisor_seat: true,
    },
  },
];

/**
 * Shown wherever a price is. This build takes no payment: there is no card
 * form, no processor, and no charge. Saying so is not a legal nicety — a
 * 63-year-old owner deciding whether to click a button deserves to know.
 */
export const BILLING_DISCLOSURE =
  'This build does not take payment. There is no card form anywhere in Handover, no payment processor is connected, and clicking a plan will not charge you. Every plan button takes you to sign in.';

export interface PricingFaq {
  key: string;
  question: string;
  answer: string;
}

export const PRICING_FAQ: readonly PricingFaq[] = [
  {
    key: 'charge',
    question: 'Will I be charged when I click one of these buttons?',
    answer:
      'No. This build collects no payment details of any kind. There is no card form in the product, no payment processor is connected to it, and the plan buttons take you to a sign-in page and nothing else.',
  },
  {
    key: 'refund',
    question: 'What is the refund policy on the Exit Interview?',
    answer:
      'When billing is switched on, the intended policy is a full refund within 30 days of purchase for any reason, including after you have read every document. The interview is worth paying for or it is not, and you should be the judge of that after seeing the output, not before. Keep Current is monthly and cancels at the end of the period you have already paid for. Advisor seats are refundable pro rata for whole unused months.',
  },
  {
    key: 'ownership',
    question: 'Who owns what I put in and what comes out?',
    answer:
      'You do. Your answers, your uploaded documents and every document Handover writes from them belong to you and to your business. You can export all of it at any time, in a form you can read without Handover. If you delete your account we delete your data, and we do not keep a copy to train anything.',
  },
  {
    key: 'training',
    question: 'Is my business information used to train an AI model?',
    answer:
      'No. Your answers are used to write your documents and nothing else. They are not used to train a model, they are not pooled with other businesses, and they are not sold. Benchmark figures shown in the product come from published sources listed with their citation, never from other customers’ data.',
  },
  {
    key: 'renewal',
    question: 'What happens to my documents if I stop paying for Keep Current?',
    answer:
      'They stay yours. You keep read access and print access to every document version that existed when the subscription ended, and you can export all of it. What stops is the refreshing: no new sessions, no new staleness checks, no new versions.',
  },
  {
    key: 'multiple',
    question: 'I own two businesses. Do I need to pay twice?',
    answer:
      'Yes. The Exit Interview is priced per business, because the interview, the facts and the documents are per business. There is no discount for a second one yet; if that becomes common we will add one.',
  },
  {
    key: 'seat_sharing',
    question: 'Can my whole brokerage share one advisor seat?',
    answer:
      'No. A seat is one named person, because access to a client’s business is logged against a person and the log is what makes the access defensible. Each advisor at the firm needs a seat.',
  },
];
