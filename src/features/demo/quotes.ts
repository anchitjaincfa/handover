/**
 * Ray Whitfield's answers, verbatim.
 *
 * Cascade Pest Control is a **fictional** business invented for this demo
 * (fixture `cascade-pest-bend-v1`), and these are the twenty-four answers its
 * fictional owner gave across three intake sessions. They are transcribed
 * unchanged from `docs/fixture.md` §11 so the demo can show real provenance —
 * an owner's own sentence sitting under the number it produced — without
 * calling a model and without inventing anything at render time.
 *
 * `er_demo_read` does not currently return observation quotes (see
 * INTEGRATION_NOTES.md), so the demo carries them here and matches them to the
 * live facts by fact key. When the RPC starts returning quotes, this file
 * becomes the fallback rather than the source.
 */

export interface DemoQuote {
  id: string;
  /** The owner's words. Never edited, never paraphrased. */
  text: string;
  speaker: string;
  /** Where it was said. */
  source: string;
  /** ISO date of the sitting. */
  date: string;
  /** Fact keys this answer is the provenance for. */
  factKeys: readonly string[];
  /** One line naming what the answer established. */
  establishes: string;
}

const SESSION_1 = { source: 'Exit interview, first sitting', date: '2026-06-24' };
const SESSION_2 = { source: 'Exit interview, second sitting', date: '2026-07-08' };
const SESSION_3 = { source: 'Exit interview, third sitting', date: '2026-07-22' };

export const DEMO_QUOTES: readonly DemoQuote[] = [
  {
    id: 'q1',
    text: 'I don’t need to look at a spreadsheet to know how we’re doing. I can tell you by the third week of June whether it’s a good year, just from how tired I am.',
    speaker: 'Ray Whitfield',
    ...SESSION_1,
    factKeys: ['financials.prepared_by', 'financials.monthly_close_days'],
    establishes: 'There is no management reporting behind the owner’s judgement.',
  },
  {
    id: 'q2',
    text: 'Gil and I have been doing business on a handshake since ’11. You put a contract in front of that man and he’ll think you don’t trust him. That’s the last thing I’m gonna do.',
    speaker: 'Ray Whitfield',
    ...SESSION_1,
    factKeys: [
      'customer.contract_in_place',
      'customer.contract_assignable',
      'customer.relationship_owner_person',
      'customers.top1_revenue_pct',
    ],
    establishes:
      'The largest account has no written agreement and is held personally by the owner.',
  },
  {
    id: 'q3',
    text: 'Marisol runs the day-to-day. She’s better at it than I am, honestly. No, she’s never seen the P&L — why would she? That’s not her job.',
    speaker: 'Ray Whitfield',
    ...SESSION_1,
    factKeys: [
      'employee.is_key_person',
      'employee.has_written_agreement',
      'employee.expected_to_stay_post_close',
    ],
    establishes:
      'The only succession candidate has never been shown the numbers she would have to run.',
  },
  {
    id: 'q4',
    text: 'Every quote over two grand comes through me. It’s not that I don’t trust the guys. It’s that they’ll leave money on the table and never know they did it.',
    speaker: 'Ray Whitfield',
    ...SESSION_1,
    factKeys: [
      'owner.decision_authority_delegated',
      'owner.task.delegable_today',
      'owner.task.documented',
    ],
    establishes: 'Pricing authority is undelegated and unwritten.',
  },
  {
    id: 'q5',
    text: 'February’s just February. You get through it. I’ve been getting through it for twenty-two years.',
    speaker: 'Ray Whitfield',
    ...SESSION_2,
    factKeys: ['business.revenue.monthly'],
    establishes: 'The seasonal cash trough is accepted rather than managed.',
  },
  {
    id: 'q6',
    text: 'The license is in my name, yeah. Has to be somebody’s name.',
    speaker: 'Ray Whitfield',
    ...SESSION_1,
    factKeys: [
      'owner.is_sole_licensed_professional',
      'license.transferability',
      'employee.holds_required_license',
    ],
    establishes:
      'The operating licence the business runs on is personal to the owner.',
  },
  {
    id: 'q7',
    text: 'We tried one of those cloud programs back in — must’ve been ’16. Salesman came out from Portland with a laptop. Bev couldn’t make heads or tails of it and we sent it back inside the trial window. The paper tickets work. Boys know how to fill out a ticket.',
    speaker: 'Ray Whitfield',
    ...SESSION_2,
    factKeys: [
      'system.data_export_available',
      'system.is_business_critical',
      'system.transferable_at_close',
    ],
    establishes:
      'There is no exportable customer, service or revenue history.',
  },
  {
    id: 'q9',
    text: 'Diane does the books. Six, seven hours a week, mostly Sunday nights at the kitchen table. She’s on payroll for thirty-eight because that’s what the CPA said made sense back whenever. She’s been doing it since ’06.',
    speaker: 'Ray Whitfield',
    ...SESSION_2,
    factKeys: ['addback.total', 'financials.prepared_by'],
    establishes:
      'A family member is paid materially above the cost of replacing the work.',
  },
  {
    id: 'q10',
    text: 'A fella I know sold Deschutes Termite to one of those roll-up outfits out of Texas for four-point-two. Similar size operation, right down the road. So that’s my number. I’m not gonna take a haircut because somebody in a fleece vest tells me to.',
    speaker: 'Ray Whitfield',
    ...SESSION_3,
    factKeys: [],
    establishes: 'Where the asking price came from.',
  },
  {
    id: 'q12',
    text: 'Rodrigo thing? That was a nothing. Lawyer said pay him and move on, so we paid him and moved on. Eighteen grand to make it go away. Cheaper than being right.',
    speaker: 'Ray Whitfield',
    ...SESSION_2,
    factKeys: ['legal.litigation_open_count'],
    establishes:
      'A wage-and-hour claim was settled and nothing about the practice changed.',
  },
  {
    id: 'q13',
    text: 'The boat’s a business expense. I’ve closed more work on that boat than I have in this office.',
    speaker: 'Ray Whitfield',
    ...SESSION_2,
    factKeys: ['addback.total'],
    establishes: 'An add-back a buyer will contest.',
  },
  {
    id: 'q14',
    text: 'I know which of my guys can go into Sisters Ranch and which ones can’t. That’s not written down anywhere. That’s twenty-two years of knowing people.',
    speaker: 'Ray Whitfield',
    ...SESSION_1,
    factKeys: ['owner.task.documented', 'ops.core_process.documented'],
    establishes: 'Dispatch judgement exists only in the owner’s head.',
  },
  {
    id: 'q15',
    text: 'Nobody’s ever asked me for a customer list. I guess it’d be in the program. Bev could probably print something off, if you gave her a day.',
    speaker: 'Ray Whitfield',
    ...SESSION_2,
    factKeys: ['system.data_export_available'],
    establishes: 'The customer list cannot be produced on demand.',
  },
  {
    id: 'q16',
    text: 'Dean owns the building. He’s Diane’s brother. Thirty-two hundred a month, and he hasn’t raised it since — I want to say 2019? He’s been good to us. Real good to us.',
    speaker: 'Ray Whitfield',
    ...SESSION_2,
    factKeys: ['lease.assignability'],
    establishes: 'The premises are leased from family, below market.',
  },
  {
    id: 'q17',
    text: 'Eighteen, twenty-four months and I’m done. Diane’s already picked out the place in Sunriver. I’ll stay on ninety days to introduce folks around, but I’m not working for somebody else in my own shop. That’s not what this was for.',
    speaker: 'Ray Whitfield',
    ...SESSION_3,
    factKeys: [],
    establishes: 'The transition period the owner expects to offer.',
  },
  {
    id: 'q19',
    text: 'I did forty-some termite inspections myself this last February and March. Realtors call me direct. They don’t want the kid, they want me. Been that way since before some of these agents had a license.',
    speaker: 'Ray Whitfield',
    ...SESSION_2,
    factKeys: ['owner.hours_per_week', 'owner.performs_sales_pct'],
    establishes:
      'In the leanest month the owner is doing field work personally.',
  },
  {
    id: 'q20',
    text: 'License lapsed once, back in ’23. Ninety days maybe? Less. The state sent a letter, we paid twelve hundred bucks, it was handled. Nobody got hurt, nothing got sprayed wrong.',
    speaker: 'Ray Whitfield',
    ...SESSION_2,
    factKeys: ['license.expiration_date', 'license.transferability'],
    establishes: 'A prior lapse in the licence the business operates under.',
  },
  {
    id: 'q22',
    text: 'Tyler asked me about buying in a while back. Couple years ago now. I told him let’s talk about it sometime. Haven’t circled back on that.',
    speaker: 'Ray Whitfield',
    ...SESSION_1,
    factKeys: ['employee.expected_to_stay_post_close'],
    establishes: 'A retention risk the owner has not followed up.',
  },
  {
    id: 'q23',
    text: 'I still take the on-call phone May through September. It’s my phone number on the trucks. Been my number since 2004. What am I gonna do, change the trucks?',
    speaker: 'Ray Whitfield',
    ...SESSION_1,
    factKeys: ['owner.hours_per_week', 'owner.task.hours_per_week'],
    establishes: 'Out-of-hours cover is the owner personally, in season.',
  },
  {
    id: 'q24',
    text: 'My CPA says after everything I’m looking at maybe a million-six in the bank. That’s what we planned around. Diane’s got the Sunriver place picked out and her mother’s care isn’t getting cheaper.',
    speaker: 'Ray Whitfield',
    ...SESSION_3,
    factKeys: [],
    establishes: 'What the owner needs the sale to produce.',
  },
];

export const DEMO_QUOTE_BY_ID: ReadonlyMap<string, DemoQuote> = new Map(
  DEMO_QUOTES.map((quote) => [quote.id, quote]),
);

/** First quote that stands behind a given fact key, if there is one. */
export function quoteForFactKey(factKey: string): DemoQuote | null {
  return (
    DEMO_QUOTES.find((quote) => quote.factKeys.includes(factKey)) ?? null
  );
}

export function demoQuote(id: string): DemoQuote | null {
  return DEMO_QUOTE_BY_ID.get(id) ?? null;
}
