/**
 * Static interview content: arcs, domains, opening questions, and the
 * deterministic owner-facing phrasing for all 88 coverage requirements.
 *
 * This file is DATA. It never calls a model and never touches the database, so
 * the whole interview can run with `AI_ENABLED=false`.
 *
 * Source of truth for the arc/domain split and the opening questions:
 * `docs/taxonomy.md` Part 3. Source of truth for the intent keys:
 * `supabase/migrations/0004_er_taxonomy_seed.sql`.
 */

import type { InterviewArc } from '@/contracts/domain';

// ---------------------------------------------------------------------------
// Caps. Every one of these is enforced somewhere in this feature.
// ---------------------------------------------------------------------------

export const INTERVIEW_CAPS = {
  /** Hard ceiling per session. `er_turn.ordinal` also checks this in SQL. */
  maxTurnsPerSession: 60,
  /** `er_question_ledger.times_asked` is constrained to 1..2 in SQL. */
  maxAsksPerIntent: 2,
  /** Re-asks of the same topic because the first answer was thin. */
  maxProbesPerTopic: 2,
  /** After this many turns in one domain we offer to move on. */
  turnsBeforeDomainSwitchOffer: 6,
  /** Extraction + phrasing. Nothing else may call a model for one answer. */
  maxModelCallsPerAnswer: 2,
  /** Used for the "time remaining" estimate, in seconds per turn. */
  secondsPerTurnEstimate: 95,
  /** Answers longer than this are rejected before they reach the database. */
  maxAnswerCharacters: 6_000,
} as const;

// ---------------------------------------------------------------------------
// Arcs
// ---------------------------------------------------------------------------

export const ARC_ORDER: readonly InterviewArc[] = [
  'transferability',
  'diligence',
  'transaction',
];

export interface ArcMeta {
  readonly key: InterviewArc;
  readonly ordinal: 1 | 2 | 3;
  readonly label: string;
  /** What the arc is really asking, in the owner's language. */
  readonly question: string;
  readonly domains: readonly string[];
  readonly typicalMinutes: string;
}

export const ARC_META: Readonly<Record<InterviewArc, ArcMeta>> = {
  transferability: {
    key: 'transferability',
    ordinal: 1,
    label: 'Does it run without you',
    question:
      'Does this business still work on Monday if you do not show up?',
    domains: [
      'owner_dependency',
      'customers',
      'revenue_model',
      'people',
      'operations',
    ],
    typicalMinutes: '45 to 60 minutes',
  },
  diligence: {
    key: 'diligence',
    ordinal: 2,
    label: 'Can a buyer check it',
    question:
      'Can a buyer and a lender verify what you just told me?',
    domains: [
      'financials',
      'suppliers',
      'systems',
      'assets',
      'legal',
      'seasonality',
    ],
    typicalMinutes: '60 to 75 minutes, often split across two sittings',
  },
  transaction: {
    key: 'transaction',
    ordinal: 3,
    label: 'What you want out of it',
    question:
      'What do you want out of this, and what will a buyer find that you have not mentioned?',
    domains: ['sales_marketing', 'risks', 'transition'],
    typicalMinutes: '45 minutes',
  },
};

// ---------------------------------------------------------------------------
// Domains
// ---------------------------------------------------------------------------

export interface DomainMeta {
  readonly key: string;
  readonly arc: InterviewArc;
  readonly label: string;
  /** Why this domain exists, written for the owner. */
  readonly purpose: string;
  /** Used when the interview first enters this domain. */
  readonly openers: readonly [string, string];
  readonly requirementCount: number;
}

export const DOMAIN_META: Readonly<Record<string, DomainMeta>> = {
  owner_dependency: {
    key: 'owner_dependency',
    arc: 'transferability',
    label: 'How much is you',
    purpose:
      'Measure how much of the business is actually you, and what it would cost to replace that.',
    openers: [
      'Walk me through last Tuesday. What time did you get there, and what did you end up doing all day?',
      'When was the last time you took a real week off, with no phone calls? What did you come back to?',
    ],
    requirementCount: 6,
  },
  customers: {
    key: 'customers',
    arc: 'transferability',
    label: 'Customers',
    purpose:
      'Establish who pays the bills, how concentrated that is, and whether those relationships belong to the business or to you.',
    openers: [
      'Think about your biggest customers. Who are the ones where, if they called tomorrow and said they were done, it would really hurt?',
      'When your best customer needs something, who do they call? You, or somebody else there?',
    ],
    requirementCount: 6,
  },
  revenue_model: {
    key: 'revenue_model',
    arc: 'transferability',
    label: 'What you sell',
    purpose:
      'Understand what the business sells, how much of it repeats, and whether a new owner could quote a job correctly.',
    openers: [
      'Say a customer calls you this afternoon with a typical job. How do you land on the price you quote them?',
      'Of the work you did last year, how much comes back around on its own, versus having to go win it again?',
    ],
    requirementCount: 5,
  },
  people: {
    key: 'people',
    arc: 'transferability',
    label: 'Your crew',
    purpose:
      'Identify who runs the work, who is hard to replace, and who is likely to leave when you do.',
    openers: [
      'Tell me about your crew. Who has been with you longest, and what would fall apart if they retired next month?',
      'If you sold and stepped away, who on the team do you think would stay, and who might follow you out the door?',
    ],
    requirementCount: 6,
  },
  operations: {
    key: 'operations',
    arc: 'transferability',
    label: 'How the work gets done',
    purpose:
      'Map how work actually gets done and how much of that is written down rather than remembered.',
    openers: [
      'Take me from the moment the phone rings to the moment the money is in the bank. What are the steps, and who does each one?',
      'If you hired somebody new next week to do what you do, is there anything written down they could follow, or would you just show them?',
    ],
    requirementCount: 5,
  },
  financials: {
    key: 'financials',
    arc: 'diligence',
    label: 'The numbers',
    purpose:
      'Build an earnings number a buyer can defend, and make sure it ties to the tax returns.',
    openers: [
      'Besides your paycheck, what else does the business pay for that is really for you or the family? The truck, the phone, health insurance, that kind of thing.',
      'Who does your books, and if I put last year’s profit and loss next to your tax return, would they tell the same story?',
    ],
    requirementCount: 11,
  },
  suppliers: {
    key: 'suppliers',
    arc: 'diligence',
    label: 'Who you buy from',
    purpose:
      'Find dependence on the supply side and check whether it survives new ownership.',
    openers: [
      'Who do you buy the most from, and how long have you been dealing with them?',
      'If that supplier called tomorrow and said they were done, how long would it take you to find another one, and would you pay more?',
    ],
    requirementCount: 4,
  },
  systems: {
    key: 'systems',
    arc: 'diligence',
    label: 'Systems and accounts',
    purpose:
      'Inventory what the business runs on and confirm control of every account can be handed over cleanly. No passwords or codes are ever requested or recorded.',
    openers: [
      'What software or online accounts does the business run on day to day? The bookkeeping, the scheduling, the website, the phones.',
      'For each of those, whose name is the account actually in, the business or yours personally? I do not need any logins, just who it belongs to.',
    ],
    requirementCount: 5,
  },
  assets: {
    key: 'assets',
    arc: 'diligence',
    label: 'Equipment and premises',
    purpose:
      'Schedule the physical assets, their condition and any loans against them, and settle the building question.',
    openers: [
      'What equipment and vehicles does the business have, and is any of it still being paid off?',
      'The building you are in. Do you own it or rent it? If you own it, would you want to sell it too, or keep it and rent to whoever buys the business?',
    ],
    requirementCount: 6,
  },
  legal: {
    key: 'legal',
    arc: 'diligence',
    label: 'Ownership, debt and paperwork',
    purpose:
      'Confirm who owns the business, what it owes, what licenses it needs, and what it is fighting about.',
    openers: [
      'Who owns the business on paper? Is it all you, or is anyone else on the paperwork, even a small piece?',
      'What does the business owe right now? Loans, the line of credit, equipment financing, anything on cards. And did you sign personally on any of it?',
    ],
    requirementCount: 10,
  },
  seasonality: {
    key: 'seasonality',
    arc: 'diligence',
    label: 'The shape of the year',
    purpose:
      'Show the shape of the year in revenue, cash and labor.',
    openers: [
      'Which months of the year are you slammed, and which ones are quiet?',
      'What time of year is the bank account at its thinnest, and how do you get through it?',
    ],
    requirementCount: 4,
  },
  sales_marketing: {
    key: 'sales_marketing',
    arc: 'transaction',
    label: 'Where work comes from',
    purpose:
      'Determine whether demand comes from a system the buyer inherits, or from you personally.',
    openers: [
      'When somebody new calls you, how did they usually hear about you?',
      'Who set up your website, and who has the domain in their name? You, the business, or somebody who did it for you years ago?',
    ],
    requirementCount: 5,
  },
  risks: {
    key: 'risks',
    arc: 'transaction',
    label: 'What could go wrong',
    purpose:
      'Surface what you already know is wrong, on your terms, before a buyer finds it on theirs.',
    openers: [
      'If a friend were thinking about buying this business, what is the one thing you would feel obligated to warn them about?',
      'What has changed in your industry the last couple of years that makes it harder than it used to be?',
    ],
    requirementCount: 4,
  },
  transition: {
    key: 'transition',
    arc: 'transaction',
    label: 'Your exit',
    purpose:
      'Capture what you want, what you will accept, and what you actually take home.',
    openers: [
      'When you picture the day you hand over the keys, when is that, and what are you doing the week after?',
      'Set the sale price aside for a second. What number would you need to actually land in your account, after the loans and the taxes, for this to have been worth it?',
    ],
    requirementCount: 11,
  },
};

export const DOMAIN_ORDER: readonly string[] = ARC_ORDER.flatMap(
  (arc) => ARC_META[arc].domains,
);

export function domainLabel(domain: string | null): string {
  if (!domain) return 'General';
  return DOMAIN_META[domain]?.label ?? domain.replace(/_/g, ' ');
}

export function arcForDomain(domain: string): InterviewArc {
  return DOMAIN_META[domain]?.arc ?? 'transferability';
}

/**
 * The probe budget is keyed by topic. One coverage requirement is one topic:
 * `er_coverage_requirement` has no topic column, and the seeded intent keys
 * (`od.task_inventory`) are already one-per-subject.
 */
export function topicKeyForIntent(intentKey: string): string {
  return intentKey;
}

// ---------------------------------------------------------------------------
// Deterministic owner-facing phrasing, one per seeded coverage requirement.
//
// These are what the interview asks when `AI_ENABLED=false`. When the model is
// on, the same text is handed to the model as the intent to rephrase, so the
// question the owner sees never drifts off the selected intent.
//
// Voice rules from docs/taxonomy.md Part 3: short sentences, one question at a
// time, never say EBITDA / add-back / concentration / assignability, never ask
// for a password, code or key.
// ---------------------------------------------------------------------------

export const SCRIPTED_QUESTIONS: Readonly<Record<string, string>> = {
  // --- owner_dependency -----------------------------------------------------
  'od.owner_time_load':
    'In a normal week, how many hours do you actually put in? And in your busiest week of the year, what does that number go to?',
  'od.absence_evidence':
    'When was the last time you were away for more than a few days, with no phone calls? How long was it, and what did you come back to?',
  'od.task_inventory':
    'Walk me through the things only you do. Start with the ones that would stop the work if you were not there, and tell me roughly how many hours a month each one takes.',
  'od.revenue_relationship_hold':
    'Of the work you did last year, how much of it came in because the customer deals with you personally rather than with the business?',
  'od.second_in_command':
    'Is there someone who runs the place when you are not there? What are they allowed to decide on their own, and how big a price or purchase can they approve?',
  'od.license_and_continuity':
    'Is there a license the business operates under, and whose name is it in? And if you were suddenly out for a month, is anything written down about what happens?',

  // --- customers ------------------------------------------------------------
  'cu.top_customer_roster':
    'Who are your ten biggest customers, and roughly what did each of them spend with you over the last twelve months?',
  'cu.concentration_metrics':
    'Your single biggest customer, what share of your revenue is that? And your top three together?',
  'cu.contract_status_top_accounts':
    'Are your big accounts on a signed agreement, or a handshake? For the ones with paper, does that agreement stay in place if the business changes hands?',
  'cu.relationship_ownership':
    'For each of your major accounts, who inside the business do they actually deal with day to day, and how long have they been buying from you?',
  'cu.retention_and_churn':
    'Over the last year, how many customers did you win, and how many did you lose? Do you know roughly what the lost ones were worth?',
  'cu.at_risk_disclosure':
    'Is there any big customer you already know is leaving, cutting back, or having trouble paying?',

  // --- revenue_model --------------------------------------------------------
  'rm.stream_breakdown':
    'What are the different kinds of work you sell? Roughly how much revenue came from each one over the last twelve months?',
  'rm.recurring_and_contracted':
    'Of last year’s revenue, how much comes back on its own every month or every year, and how much did you have to go win again?',
  'rm.backlog':
    'How much signed work do you have on the books that has not been done yet, and how many months would that cover you for?',
  'rm.pricing_transferability':
    'A customer calls this afternoon with a typical job. How do you land on the price? Is that written down anywhere, or is it in your head?',
  'rm.pricing_power':
    'When did you last raise your prices, by how much, and what happened?',

  // --- seasonality ----------------------------------------------------------
  'se.monthly_revenue_history':
    'Can you get me revenue month by month for the last three years? Whatever your bookkeeping program or your tax preparer can print is fine.',
  'se.season_shape':
    'Which months are you slammed, and which ones are quiet? Roughly how much bigger is your best month than your worst one?',
  'se.cash_trough':
    'What time of year is the bank account at its thinnest, and how do you get through it?',
  'se.seasonal_staffing':
    'When the busy season hits, how do you cover it? Overtime, seasonal hires, subcontractors? And what do those people do in the slow months?',

  // --- financials -----------------------------------------------------------
  'fi.revenue_history':
    'What was your revenue each of the last three years, and where is this year heading?',
  'fi.margin_structure':
    'Of every dollar that comes in, roughly how much goes straight back out on materials and the labor that does the work?',
  'fi.earnings_bridge':
    'What did the business show as profit on last year’s tax return, before we add anything back for the things it pays for you?',
  'fi.owner_addbacks':
    'Besides your paycheck, what else does the business pay for you and your family? The truck, the phone, health insurance, retirement, anything like that.',
  'fi.discretionary_addbacks':
    'What else runs through the books that a new owner would not have to spend? Travel, meals, memberships, family on the payroll.',
  'fi.nonrecurring_addbacks':
    'Was there anything unusual in the last year or two that should not happen again? A lawsuit, a big repair, a move.',
  'fi.noncash_and_financing':
    'What did you take in depreciation last year, and what do you pay in interest? And realistically, what do you spend a year replacing equipment?',
  'fi.books_quality':
    'Who does your books, on what basis, and if I put last year’s profit and loss next to the tax return, would they tell the same story?',
  'fi.receivables_and_payables':
    'How much are customers into you for right now, and how much of that is more than ninety days old? And what do you owe your suppliers?',
  'fi.inventory_position':
    'What do you carry in inventory, what is it worth, and how much of it has not moved in a year?',
  'fi.working_capital_peg':
    'On a normal day, how much cash and unpaid invoices does it take to keep the business running?',

  // --- people ---------------------------------------------------------------
  'pe.roster_and_cost':
    'Tell me about your crew. Who is there, what do they do, how long have they been with you, and what does each of them cost you a year?',
  'pe.key_person_identification':
    'Who would be hardest to replace, and what is it they know or hold that nobody else does?',
  'pe.retention_protection':
    'Do any of your key people have a written agreement? An employment contract, a non-compete, anything that holds them in place.',
  'pe.post_close_intentions':
    'If you sold and stepped away, who do you think stays, and who follows you out the door?',
  'pe.workforce_health':
    'How many people have you lost in the last year, do you have any open positions, and how does your pay compare with what others around here pay?',
  'pe.employment_compliance':
    'Is anyone working for you as a 1099 subcontractor? And for the W-2 folks, do you have signed offer letters and I-9s on file?',

  // --- suppliers ------------------------------------------------------------
  'su.spend_roster':
    'Who do you buy the most from, and roughly how much went to each of them last year?',
  'su.concentration_and_substitutability':
    'If your main supplier called tomorrow and said they were done, how long would it take you to replace them, and would you pay more?',
  'su.agreement_transferability':
    'Do you have written agreements, dealer rights, or special pricing with any supplier? Would those stay in place if the business changed hands?',
  'su.terms_and_cost_trend':
    'What payment terms do your main suppliers give you, and how much have your costs gone up in the last year or two?',

  // --- operations -----------------------------------------------------------
  'op.core_process_map':
    'Take me from the moment the phone rings to the moment the money is in the bank. What are the steps, and who does each one?',
  'op.documentation_coverage':
    'If you hired somebody next week to do a job, is there anything written down they could follow? Where does it live?',
  'op.unit_economics_visibility':
    'Do you know which jobs and which customers actually make you money? How do you know?',
  'op.quality_and_warranty':
    'How often does work have to be redone, and what does that cost you? Do you carry any warranty or guarantee?',
  'op.footprint_and_outsourcing':
    'Where does the work actually happen, and is any of it subcontracted out to somebody else?',

  // --- systems (credential-free by design) ----------------------------------
  'sy.system_inventory':
    'What software and online accounts does the business run on day to day? The bookkeeping, the scheduling, the website, the phones. Roughly what do they cost a month?',
  'sy.account_ownership':
    'For each of those, whose name is the account in, the business or yours personally? And who is the administrator? I do not want any logins, just who it belongs to.',
  'sy.transfer_mechanics':
    'For each account, is there a written process for handing administrative control to a new owner, and who would carry it out? Again, no passwords, just the procedure.',
  'sy.billing_continuity':
    'What card or bank account pays for each of those systems? A business card, or a personal one?',
  'sy.data_portability':
    'If you needed to get your customer list and your financial history out of those systems, could you? Who would do it, and how long would it take?',

  // --- assets ---------------------------------------------------------------
  'as.equipment_schedule':
    'What equipment and vehicles does the business have? How old is each one, and what shape is it in?',
  'as.replacement_horizon':
    'What is going to need replacing in the next couple of years, and roughly what will that cost?',
  'as.liens_and_conveyance':
    'Is any of that equipment still being paid off, or leased? And is there anything you would want to keep for yourself rather than sell with the business?',
  'as.premises_status':
    'The building you work out of, do you own it, rent it, or is it in a family member’s name?',
  'as.owner_real_estate_plan':
    'If you own the building, would you want to sell it along with the business, or keep it and rent to whoever buys?',
  'as.lease_terms':
    'What is the rent, how much time is left on the lease, are there renewal options, and can the lease be handed to a new owner?',

  // --- legal ----------------------------------------------------------------
  'le.entity_basics':
    'How is the business set up? Corporation, LLC, sole proprietor. In what state, and how long has it been that way?',
  'le.cap_table':
    'Who owns the business on paper? Is it all you, or is anyone else on the paperwork, even a small piece?',
  'le.owner_consents':
    'If anyone else is on the ownership paperwork, do they have to sign off on a sale, or could they block it?',
  'le.licenses_and_permits':
    'What licenses and permits does the business need to operate? Whose name is each one in, and does it move to a new owner?',
  'le.change_of_control_exposure':
    'Are there contracts, customers, suppliers, the lease, or loans, that let the other side walk away if the business changes hands?',
  'le.litigation_and_claims':
    'Has the business been sued, or had a claim filed against it, in the last few years? Is anything open right now?',
  'le.liens_and_encumbrances':
    'Are there any liens, judgments, or filings against the business or its equipment?',
  'le.debt_schedule':
    'What does the business owe right now? Loans, the line of credit, equipment financing, cards. And did you have to sign personally on any of it?',
  'le.tax_standing':
    'Are payroll, sales and income taxes all current? Has the business ever been on a payment plan with the state or the IRS?',
  'le.insurance_program':
    'What insurance does the business carry, what are the limits, what does it cost, and have you had any claims in the last few years?',

  // --- sales_marketing ------------------------------------------------------
  'sm.lead_engine':
    'When somebody new calls you, how did they usually hear about you?',
  'sm.sales_process':
    'Once a lead comes in, who follows up, how does it get quoted, and how often do you win the work?',
  'sm.marketing_investment':
    'What do you spend a year to bring work in? Advertising, listings, sponsorships, anything at all.',
  'sm.digital_asset_ownership':
    'Who set up your website, and whose name is the domain in? What about the Google listing and the reviews?',
  'sm.brand_conveyance':
    'If you sold, does the buyer get the name, the phone number, the listings and the reviews?',

  // --- risks ----------------------------------------------------------------
  'ri.disclosed_risk_register':
    'If a friend were thinking about buying this business, what is the one thing you would feel obligated to warn them about?',
  'ri.competitive_and_regulatory':
    'Who else does what you do around here, and what has changed in your industry the last couple of years that makes it harder?',
  'ri.site_and_environmental':
    'Is there anything about the property, storage, chemicals, tanks, spills, an old building, that a buyer or a lender would want looked at?',
  'ri.security_incidents':
    'In the last two years, has the business had a break-in, a ransomware problem, or lost money to a scam?',

  // --- transition -----------------------------------------------------------
  'tr.timing':
    'When you picture the day you hand over the keys, when is that? And how firm is that date?',
  'tr.transition_support':
    'How long would you stay on after the sale to introduce people and show the ropes, and in what capacity?',
  'tr.noncompete':
    'Would you sign an agreement not to compete? For how long, and over how big an area?',
  'tr.structure_preference':
    'Have you and your accountant talked about whether you would sell the assets of the business or the shares? Does either one matter to you?',
  'tr.seller_financing':
    'Would you carry any of the price yourself, as a note the buyer pays you back over time? If so, how much, and over how long?',
  'tr.earnout_tolerance':
    'Would you accept part of the price being tied to how the business does after you leave?',
  'tr.buyer_and_legacy_priorities':
    'What kind of buyer do you want? Somebody running it themselves, a competitor, an investor. And what matters most to you about how it ends?',
  'tr.confidentiality_plan':
    'Who is allowed to know the business is for sale? Your family, your staff, your customers, your banker.',
  'tr.price_expectation':
    'What price do you have in mind, and where did that number come from? Has anyone made you an offer, or done a valuation?',
  'tr.net_proceeds_math':
    'Set the sale price aside for a second. What number would you need to actually land in your account, after the loans and the taxes, for this to have been worth it?',
  'tr.tax_planning_flags':
    'What state will you be living in when this closes, and has your accountant raised anything about spreading the payments over more than one year for tax?',
};

/**
 * The domains a refresh session revisits. These are the things that drift
 * between sittings: staff, prices, top customers, and new risks.
 */
export const REFRESH_INTENT_KEYS: readonly string[] = [
  'pe.roster_and_cost',
  'pe.post_close_intentions',
  'pe.workforce_health',
  'rm.pricing_power',
  'cu.top_customer_roster',
  'cu.at_risk_disclosure',
  'cu.concentration_metrics',
  'fi.revenue_history',
  'ri.disclosed_risk_register',
  'le.litigation_and_claims',
  'le.debt_schedule',
  'tr.timing',
];
