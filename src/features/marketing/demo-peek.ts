import type { EvidenceGrade } from '@/contracts/domain';

/**
 * The landing page's peek at the real product.
 *
 * Everything here describes **Cascade Pest Control**, the demo business that
 * ships with Handover. It is transcribed from `docs/fixture.md` — the headline
 * figures from the plan and §4.2/§6/§11 of the fixture — and it exists so no
 * public page has to hardcode a figure inside JSX.
 *
 * Two rules this file obeys:
 *
 *  1. **No pillar scores.** `docs/DECISIONS.md` D3 records that the fixture's
 *     narrative pillar numbers are not reproducible from the frozen bands and
 *     several are mathematically impossible. The authoritative rendering of any
 *     pillar is `/demo`, computed by the real projections. The peek shows the
 *     composite only, which D3 confirms lands in the 57.7–58.5 range on its own.
 *  2. **Nothing here is a market statistic.** External statistics come from
 *     `src/data/benchmarks.ts` and nowhere else. These are one demo business's
 *     own numbers, and the page says so.
 */

export interface DemoPeek {
  businessName: string;
  location: string;
  ownerName: string;
  ownerRole: string;
  yearsOwned: number;
  employeeCount: number;
  /** TTM revenue in DOLLARS (docs/DECISIONS.md D2). */
  ttmRevenue: number;
  /** Composite readiness score, 0–100. */
  readinessScore: number;
  /** Percentage of TTM revenue held by the single largest customer, 0–100. */
  topCustomerRevenuePct: number;
  /** Where a reader can go to see all of this computed properly. */
  href: string;
}

export const DEMO_PEEK: DemoPeek = {
  businessName: 'Cascade Pest Control',
  location: 'Bend, Oregon',
  ownerName: 'Ray Whitfield',
  ownerRole: 'Owner',
  yearsOwned: 22,
  employeeCount: 11,
  ttmRevenue: 1_420_300,
  readinessScore: 58,
  topCustomerRevenuePct: 14.0,
  href: '/demo',
};

export interface DemoFinding {
  key: string;
  /** What the finding is, in the words a buyer would use. */
  title: string;
  /** Why it matters at a sale. Plain, specific, no dollar guesses. */
  consequence: string;
  severity: 'critical' | 'high';
}

/**
 * One owner-dependency item, verbatim in substance from `docs/fixture.md`
 * §1.5 and §12.2 gap 1. It is the single most expensive thing in the file and
 * the clearest illustration of what the interview is actually for.
 */
export const DEMO_OWNER_DEPENDENCY_ITEM: DemoFinding = {
  key: 'operator_license_personal',
  title: 'The pesticide Operator License is in the owner’s personal name.',
  consequence:
    'Without Ray, or another licensed named applicator, the business cannot legally apply pesticides for money. Every route stops on the first day of new ownership. This is not a transition question — a buyer will treat it as whether the business exists at all, and will hold back part of the price until it is fixed.',
  severity: 'critical',
};

export interface DemoQuote {
  quote: string;
  speaker: string;
  source: string;
  grade: EvidenceGrade;
  /** The finding this quote is the evidence for. */
  supports: string;
}

/**
 * A provenance citation exactly as the product renders one: the owner's own
 * words, attributed, graded, attached to the finding they support.
 * `docs/fixture.md` §11 quote Q2.
 */
export const DEMO_PROVENANCE_QUOTE: DemoQuote = {
  quote:
    "Gil and I have been doing business on a handshake since '11. You put a contract in front of that man and he'll think you don't trust him. That's the last thing I'm gonna do.",
  speaker: 'Ray Whitfield, owner',
  source: 'Exit interview, June–July 2026',
  grade: 'owner_stated',
  supports:
    'The largest customer, at 14.0% of revenue, has no written agreement and no relationship with anyone at the business other than the owner.',
};

/**
 * The nine documents the artifact engine produces. Listed on the landing page
 * as "what you get", and again on pricing.
 */
export interface Deliverable {
  key: string;
  name: string;
  description: string;
}

export const DELIVERABLES: readonly Deliverable[] = [
  {
    key: 'playbook',
    name: 'Operating playbook',
    description:
      'How the business actually runs, written so a competent stranger could follow it. Every claim cites the answer it came from.',
  },
  {
    key: 'sop',
    name: 'SOP library',
    description:
      'The procedures that currently exist only in your head, written down one at a time and marked as tested or untested.',
  },
  {
    key: 'objection_pack',
    name: 'Buyer objection pack',
    description:
      'The 25 to 40 things a buyer will push back on, each with the evidence that triggers it, a prepared answer, and the fix that removes it.',
  },
  {
    key: 'diligence_qa',
    name: 'Diligence question and answer set',
    description:
      'The document requests and questions that arrive after a letter of intent, answered in advance from your own facts.',
  },
  {
    key: 'teaser',
    name: 'Anonymous teaser',
    description:
      'A one-page summary a broker can send out without naming you, staged so nothing confidential leaves before it should.',
  },
  {
    key: 'cim',
    name: 'Confidential information memorandum',
    description:
      'The full buyer package: the business, the numbers, the people, the risks — with the risks stated rather than buried.',
  },
  {
    key: 'action_plan',
    name: 'Sequenced action plan',
    description:
      'What to fix first, who owns it, what it costs, roughly what it is worth at exit, and when it needs to be done by.',
  },
  {
    key: 'net_proceeds',
    name: 'Net proceeds memo',
    description:
      'An illustrative walk from an indicative value range down to what would actually reach your bank account after debt, fees and estimated tax.',
  },
  {
    key: 'refresh_changelog',
    name: 'Refresh changelog',
    description:
      'What changed since the last version, so the package stays true while you are still running the business.',
  },
];
