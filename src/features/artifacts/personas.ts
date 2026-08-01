/**
 * The three buyers who will actually look at a main-street business, and the
 * different reasons each of them says no.
 *
 * One generator is parameterized by these records. There is no per-persona
 * implementation anywhere in this feature — a fourth buyer type is a new entry
 * in this file and nothing else.
 */

import type { ProjectionKey } from '@/contracts/projections';

export const PERSONA_ID = {
  SEARCH_FUND: 'search_fund',
  STRATEGIC: 'strategic',
  SBA_INDIVIDUAL: 'sba_individual',
} as const;

export type PersonaId = (typeof PERSONA_ID)[keyof typeof PERSONA_ID];

export interface BuyerPersona {
  id: PersonaId;
  /** The section of the objection-pack template this persona writes into. */
  sectionKey: 'financial_buyer' | 'strategic_buyer' | 'owner_operator';
  name: string;
  shortName: string;
  /** One sentence an owner will recognise. */
  summary: string;
  profile: string;
  /** What they are buying. Drives which objections they raise at all. */
  motivation: string;
  /** How they pay, which decides what kills the deal. */
  financing: string;
  /** The things this buyer looks at first. */
  priorities: readonly string[];
  /** What makes this specific buyer walk away rather than re-price. */
  walkAwayTriggers: readonly string[];
  /** Projections that carry the evidence this persona argues from. */
  focusProjections: readonly ProjectionKey[];
  /** Voice instructions for the model. Never flattering, never cruel. */
  voice: string;
}

export const BUYER_PERSONAS = {
  search_fund: {
    id: 'search_fund',
    sectionKey: 'financial_buyer',
    name: 'Search fund or private-equity associate',
    shortName: 'Search fund',
    summary:
      'Models the numbers. Will find every add-back you cannot document.',
    profile:
      'A 32–40 year old principal running a funded or self-funded search, or ' +
      'an associate at a lower-middle-market fund. Has an investment committee ' +
      'to answer to and will not champion a file they cannot defend on paper.',
    motivation:
      'Buying cash flow at a defensible multiple, with a five-to-seven year ' +
      'hold and an exit at a higher multiple. They are underwriting the ' +
      'earnings, not the story.',
    financing:
      'SBA 7(a) or a bank facility at 70–85% of price, plus equity from ' +
      'investors who see the same file. Debt service coverage is the ' +
      'binding constraint on what they can pay.',
    priorities: [
      'Quality of earnings: which add-backs survive a third-party review',
      'Whether the monthly numbers reconcile to the tax returns',
      'Customer concentration and what happens if the top account leaves',
      'Whether management runs the business without the seller',
      'Working capital, seasonality, and the cash low point',
      'What the multiple should be, and why it is not the seller\'s number',
    ],
    walkAwayTriggers: [
      'Financial records that cannot answer a quality-of-earnings question',
      'An earnings figure that moves when it is examined',
      'A seller who refuses any earn-out, holdback, or seller note',
    ],
    focusProjections: [
      'sde.normalized',
      'valuation.range',
      'financial.hygiene',
      'revenue.predictability',
      'customer.concentration',
      'seasonality.calendar',
      'net_proceeds',
    ],
    voice:
      'Numerate, unsentimental, specific. Quotes figures back with their ' +
      'periods. Asks what a quality-of-earnings review would find. Does not ' +
      'insult the owner and does not pretend the business is worthless.',
  },

  strategic: {
    id: 'strategic',
    sectionKey: 'strategic_buyer',
    name: 'Strategic competitor or regional roll-up',
    shortName: 'Strategic buyer',
    summary:
      'Wants your customers and your route density. Does not want you, and ' +
      'may not want your overhead either.',
    profile:
      'An operator of a larger business in the same trade, or a private-equity ' +
      'backed roll-up buying density in a region. They already know the market ' +
      'rate, the labour market, and what the work actually costs.',
    motivation:
      'Customer contracts, geographic density, licensed technicians, and the ' +
      'ability to fold the back office into theirs. They are buying the ' +
      'revenue base, not the company.',
    financing:
      'Balance sheet or an existing acquisition facility. Price is less of a ' +
      'constraint than certainty: they will pay for a book of business that ' +
      'actually transfers.',
    priorities: [
      'Which customer relationships survive a change of ownership',
      'Contract assignability and change-of-control clauses',
      'Whether the technicians and licences come with the business',
      'What overhead disappears on day one, and what that does to the price',
      'Whether they could simply hire the crew instead of buying the company',
      'Non-solicit and non-compete coverage on the seller and the staff',
    ],
    walkAwayTriggers: [
      'Revenue that is demonstrably personal to the seller',
      'Customers on handshakes with nothing that transfers',
      'A price that exceeds the cost of taking the same market share organically',
    ],
    focusProjections: [
      'customer.concentration',
      'relationship.transferability',
      'owner.dependency',
      'team.succession',
      'legal.cleanliness',
      'growth.story',
    ],
    voice:
      'Direct, operationally fluent, slightly impatient. Compares everything ' +
      'to what it would cost them to do it themselves. Names the specific ' +
      'accounts and people they care about.',
  },

  sba_individual: {
    id: 'sba_individual',
    sectionKey: 'owner_operator',
    name: 'First-time individual buyer on an SBA loan',
    shortName: 'Individual buyer',
    summary:
      'Buying a job that pays. Personally guaranteeing the loan, so their ' +
      'question is whether they can run it and still make the payment.',
    profile:
      'A corporate manager or trade professional buying their first business, ' +
      'putting 10% down, and signing a personal guarantee against their house. ' +
      'Their lender is as much the decision-maker as they are.',
    motivation:
      'A living. They need the business to cover debt service, pay them a ' +
      'salary, and not require twenty-two years of undocumented knowledge on ' +
      'day one.',
    financing:
      'SBA 7(a), 10% equity, a personal guarantee, and a lender who reads the ' +
      'same financial statements. If the lender declines the file, there is no ' +
      'deal at any price.',
    priorities: [
      'Can I legally operate this on day one — licences, permits, registrations',
      'What do I actually do every week, and can I learn it',
      'What is left after debt service and a salary',
      'How long the seller will stay and what they will teach',
      'Whether the staff will stay after the sale',
      'What happens in the worst month of the year',
    ],
    walkAwayTriggers: [
      'A licence or registration that cannot transfer to them',
      'A lender declining the file on financial-reporting quality',
      'A transition period too short to learn the business',
    ],
    focusProjections: [
      'owner.dependency',
      'documentation.coverage',
      'team.succession',
      'seasonality.calendar',
      'net_proceeds',
      'legal.cleanliness',
      'financial.hygiene',
    ],
    voice:
      'Earnest, anxious, practical. Asks what a Tuesday looks like. Worries ' +
      'out loud about the payment and about being the only one who can do the ' +
      'job. Not naive — they have read the same books everyone else has.',
  },
} as const satisfies Record<PersonaId, BuyerPersona>;

export const PERSONA_LIST: readonly BuyerPersona[] =
  Object.values(BUYER_PERSONAS);

export function personaById(id: string): BuyerPersona | null {
  return (
    PERSONA_LIST.find((persona) => persona.id === id) ?? null
  );
}

export function personaForSectionKey(
  sectionKey: string,
): BuyerPersona | null {
  return (
    PERSONA_LIST.find((persona) => persona.sectionKey === sectionKey) ?? null
  );
}

// ---------------------------------------------------------------------------
// Objection severity
// ---------------------------------------------------------------------------

export const OBJECTION_SEVERITY = {
  DEAL_BREAKER: 'deal_breaker',
  PRICE: 'price',
  STRUCTURE: 'structure',
  DILIGENCE: 'diligence',
} as const;

export type ObjectionSeverity =
  (typeof OBJECTION_SEVERITY)[keyof typeof OBJECTION_SEVERITY];

export const OBJECTION_SEVERITY_LABEL: Record<ObjectionSeverity, string> = {
  deal_breaker: 'Ends the deal',
  price: 'Cuts the price',
  structure: 'Changes the structure',
  diligence: 'Slows diligence',
};

export const OBJECTION_SEVERITY_TONE: Record<
  ObjectionSeverity,
  'critical' | 'caution' | 'info' | 'neutral'
> = {
  deal_breaker: 'critical',
  price: 'caution',
  structure: 'info',
  diligence: 'neutral',
};

export const OBJECTION_SEVERITY_ORDER: readonly ObjectionSeverity[] = [
  'deal_breaker',
  'price',
  'structure',
  'diligence',
];
