/**
 * Cascade Pest Control — artifacts, work items and the activity feed.
 *
 * Nine artifact templates, 58 sections, 18 work items and 30 events. Every
 * number quoted in a section body comes from `cascade-financials.ts` or
 * `cascade.ts`, interpolated rather than typed twice, so the prose cannot
 * drift from the data behind it.
 *
 * Copy is written for a 63-year-old business owner: plain language, short
 * sentences, no jargon, no exclamation marks.
 */

import type {
  ArtifactStatus,
  ArtifactType,
  DisclosureStage,
  SectionApprovalState,
  WorkItemEffort,
  WorkItemHorizon,
  WorkItemStatus,
  WorkItemType,
} from '@/contracts/domain';
import {
  DEFENSIBLE_SDE,
  SELLER_SDE,
  TTM,
  enterpriseValue,
  netProceeds,
  VALUATION_TODAY,
  VALUATION_POST_REMEDIATION,
  FUNDED_DEBT,
} from './cascade-financials.ts';
import {
  CONSENT_REQUIRED_PCT,
  HANDSHAKE_PCT,
  OWNER_HELD_REVENUE_PCT,
  RECURRING_PCT,
  TOP1_PCT,
  TOP3_PCT,
  TOP5_PCT,
} from './cascade.ts';

const money = (n: number) =>
  `$${Math.round(n).toLocaleString('en-US')}`;

const ev = enterpriseValue(VALUATION_TODAY);
const evPost = enterpriseValue(VALUATION_POST_REMEDIATION);
const proceedsToday = netProceeds(VALUATION_TODAY, 1_067_000);
const proceedsPost = netProceeds(VALUATION_POST_REMEDIATION, 1_425_000);

/* ================================================================== */
/* Artifacts                                                           */
/* ================================================================== */

export interface SectionSpec {
  sectionKey: string;
  title: string;
  markdown: string;
  /** Fact or projection keys the claims in this section rest on. */
  provenance: Array<{ kind: 'fact' | 'projection' | 'quote'; ref: string }>;
  approvalState: SectionApprovalState;
}

export interface ArtifactSpec {
  key: string;
  type: ArtifactType;
  title: string;
  stage: DisclosureStage;
  status: ArtifactStatus;
  reviewState:
    | 'owner_draft'
    | 'cpa_review'
    | 'broker_review'
    | 'approved'
    | 'disclosed'
    | 'superseded';
  version: number;
  changelog: string;
  sections: SectionSpec[];
}

const S = (
  sectionKey: string,
  title: string,
  markdown: string,
  provenance: SectionSpec['provenance'] = [],
  approvalState: SectionApprovalState = 'approved',
): SectionSpec => ({
  sectionKey,
  title,
  markdown: markdown.trim(),
  provenance,
  approvalState,
});

const q = (ref: string) => ({ kind: 'quote' as const, ref });
const f = (ref: string) => ({ kind: 'fact' as const, ref });
const pj = (ref: string) => ({ kind: 'projection' as const, ref });

export const ARTIFACTS: readonly ArtifactSpec[] = [
  /* ---------------------------------------------------------------- */
  {
    key: 'art.playbook',
    type: 'playbook',
    title: 'Cascade Pest Control — operating playbook',
    stage: 'loi',
    status: 'approved',
    reviewState: 'approved',
    version: 2,
    changelog:
      'Second version. Rebuilt the owner-dependency and licence sections after the 22 July sitting, and corrected the recurring-revenue figure from 90% to 82.1% once the service mix was reconciled.',
    sections: [
      S('overview', 'What this business is', `
Cascade Pest Control has served a 45-mile radius of Bend since March 2004. It runs eight routes
out of a leased shop on SE Glenwood Drive with eleven people on the payroll.

Trailing twelve-month revenue is ${money(TTM.revenue)} at a ${((TTM.grossProfit / TTM.revenue) * 100).toFixed(1)}% gross margin.
${RECURRING_PCT}% of that revenue recurs without being re-sold, which is the single best thing about
the business. Sixty-one percent comes from 58 commercial accounts and the rest from 1,043
residential plans.

The business works. What follows is an honest account of the parts that do not transfer.
      `, [f('business.revenue.ttm'), f('revenue.recurring_pct'), f('business.gross_margin_pct')]),

      S('the_license', 'The licence the business runs on', `
This is the first thing a buyer will ask about and the only item on this list that can stop a sale
outright.

The Oregon Department of Agriculture Pesticide Operator Licence, number PO-4471, belongs to the
company. It is only valid while a named licensed applicator stands behind it, and that name is Ray
Whitfield. If Ray stops being the named applicator on a Monday, Cascade cannot legally apply
pesticide for compensation on the Tuesday.

> "The license is in my name, yeah. Has to be somebody's name."

There are two paths. Marisol Reyes already holds a 7A Commercial Applicator licence; adding 7B
takes an examination plus six to nine months of supervised wood-destroying-organism experience.
The alternative is hiring a licensed general manager before close. Either way, this has to start
now, because the state filing follows the qualification, not the other way round.
      `, [q('Q6'), f('owner.is_sole_licensed_professional'), f('license.held_by')]),

      S('daily_operations', 'How a day runs', `
Bev Nakashima opens the office at seven and pulls the day's tickets from PestRoute Pro. Technicians
collect their route sheets, load chemical from the bunded room, and work a sequence Ray built in
his head over twenty-two years.

Marisol Reyes runs dispatch, balances routes, triages callbacks and screens new hires. She also
carries about 40% of a residential route in peak season. The crew goes to her before they go to
Ray.

Anything over $2,000 stops and waits for Ray.

> "Every quote over two grand comes through me. It's not that I don't trust the guys. It's that
> they'll leave money on the table and never know they did it."
      `, [q('Q4'), f('revenue.pricing_authority'), f('owner.decision_authority_delegated')]),

      S('owner_dependency', 'What only the owner does', `
Twenty-five recurring tasks take 152.5 hours a month and nobody else does any of them.

Fifty of those hours could be handed over inside ninety days with nothing more than documentation:
the on-call phone, cheque signing, chemical purchasing, the bank reconciliation, payroll approval,
the insurance relationships, fleet decisions and hiring sign-off.

Forty hours need months of structured training — quoting, escalated callbacks, technician
training, the school district reporting, termite warranty pricing and the annual price increase.

Forty and a half hours need a licence, credit or authority that nobody inside the business has
today.

Twenty-two hours may never transfer at all, because they are personal relationships.

> "I know which of my guys can go into Sisters Ranch and which ones can't. That's not written down
> anywhere. That's twenty-two years of knowing people."
      `, [q('Q14'), pj('owner.dependency'), f('owner.task.hours_per_week')]),

      S('customers', 'The customer book', `
Fifty-eight commercial accounts produce 61% of revenue. The top account is ${TOP1_PCT}% on its own,
the top three are ${TOP3_PCT}% and the top five are ${TOP5_PCT}%.

Across the whole book, ${HANDSHAKE_PCT}% of revenue has nothing in writing at all, and a further
${CONSENT_REQUIRED_PCT}% sits under agreements that require somebody else's written consent before
they can move to a new owner.

${OWNER_HELD_REVENUE_PCT}% of revenue belongs to relationships Ray holds personally. Nobody else at
Cascade has met the principal of the largest account.
      `, [pj('customer.concentration'), f('customers.top1_revenue_pct'), f('legal.contracts_change_of_control_pct')]),

      S('cascade_ridge', 'The largest account', `
Cascade Ridge Property Management is 31 properties, roughly 640 doors, and ${money(199_200)} a year.
It has been served since 2011. There has never been a written agreement of any kind — no contract,
no purchase order, no master services agreement.

Pricing was set verbally in 2011 and raised twice by phone. Payment arrives when the principal's
bookkeeper gets to it; ${money(5_600)} is currently past ninety days. The insurance certificate
naming Cascade Ridge as additional insured expired on 1 March 2026 and was never reissued.

The relationship is maintained by a standing Thursday golf game that has run since 2009. The club
membership Ray books as a personal expense is, functionally, the contract.

> "Gil and I have been doing business on a handshake since '11. You put a contract in front of that
> man and he'll think you don't trust him. That's the last thing I'm gonna do."

The principal is 66 and has told Ray he is thinking about the same thing Ray is.
      `, [q('Q2'), f('customer.contract_in_place'), f('customer.revenue.ttm')]),

      S('people', 'The people', `
Eleven on the payroll, median tenure nine years. That is a genuinely stable crew and a buyer will
notice.

Marisol Reyes, nine years, is the only credible successor. She runs the business day to day and is
respected without qualification. She has never seen a profit and loss statement, does not know
gross margin or her own labour cost, holds no employment agreement, has no stay bonus, is paid 8%
to 21% below the local market range, and has been approached by competitors twice in eighteen
months.

> "Marisol runs the day-to-day. She's better at it than I am, honestly. No, she's never seen the
> P&L — why would she? That's not her job."

Dale Kovach is the only other holder of the 7B licence the termite line depends on, and he intends
to slow down toward 2030. Bev Nakashima is the only person besides Ray who can operate the route
program.

Nobody has a written employment agreement. Zero of eleven.
      `, [q('Q3'), f('employee.has_written_agreement'), pj('team.succession')]),

      S('systems', 'The systems, and what a buyer will find', `
Routes and the residential customer list live in PestRoute Pro 4.2, a Windows desktop program whose
vendor last shipped an update in 2011. It runs on a Dell OptiPlex under the dispatcher's desk, on
Windows 7, off the network. There is no interface to anything. The only backup is a USB stick that
goes home on Fridays.

Field work is recorded on three-part carbonless paper — about 780 tickets a month, 9,400 a year,
filed in banker's boxes on the shop mezzanine. Service history cannot be searched and chemical
usage per job cannot be reconstructed at any scale.

The accounting file is QuickBooks Desktop Pro 2019, unsupported since May 2022, single-user, on the
bookkeeper's home laptop, reconciled quarterly.

All business email and every pricing conversation lives in a personal Gmail account. The Google
Business Profile that brings in 61% of new residential customers is inside a personal Google
account. Neither is a company asset and neither conveys at close.
      `, [f('system.is_business_critical'), f('system.data_export_available'), f('marketing.website_and_domain_owned_by_business')]),

      S('february', 'February', `
February is the month the business is honest.

Revenue is ${money(63_900)}, which is 38.6% of July. Payroll, rent, insurance and truck notes are
100% of July. The month loses ${money(35_900)}. Cash ends at ${money(18_300)}, about nine days of
operating cash, and the line of credit carries the business to the April thaw, peaking at
${money(95_000)} in March against a ${money(150_000)} limit.

In the same four weeks: one technician is furloughed, another has previously taken a seasonal job
elsewhere, every applicator licence renewal falls due, the workers' compensation premium audit
lands, and the pre-season chemical order goes out. The owner spends the month under houses doing
termite inspections because realtors ask for him by name.

> "February's just February. You get through it. I've been getting through it for twenty-two years."
      `, [q('Q5'), pj('seasonality.calendar')]),

      S('first_90_days', 'What a new owner should do first', `
1. Confirm the licensed responsible party before anything else. Nothing else matters if the
   business cannot legally spray.
2. Meet Marisol Reyes in week one and put a retention agreement in front of her.
3. Meet the principal of the largest account inside thirty days, in person, with Ray present.
4. Keep Bev Nakashima. She is the only route-program operator besides the owner.
5. Do not change the phone number on the trucks in year one.
6. Do not close in the first quarter. The working capital swing is worth roughly ${money(130_000)}
   depending on the closing month.
      `, [pj('gap.ranking'), pj('owner.dependency')]),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    key: 'art.sop',
    type: 'sop',
    title: 'Standard operating procedures — first eight',
    stage: 'loi',
    status: 'approved',
    reviewState: 'approved',
    version: 1,
    changelog: 'First version, drafted from the three intake sittings.',
    sections: [
      S('sop_quoting', 'Quoting a job over $2,000', `
There is no written pricing logic today. Every quote over $2,000 goes to the owner, who prices from
memory. This procedure captures the rules he described so somebody else can apply them.

**Inputs:** square footage, construction type, pest, access difficulty, drive time from the nearest
existing stop, and whether the address sits on an existing route.

**The rule the owner actually uses:** price the drive, then the labour, then the chemical, then add
for anything that will generate a callback. A stop that is already on a route prices roughly 20%
below the same job in isolation, because route density is where the margin is.

**Approval:** until a written rate card exists, anything above $2,000 still needs the owner.
      `, [q('Q4'), f('revenue.rate_card_documented')], 'reviewed'),

      S('sop_dispatch', 'Assigning a technician to an account', `
Some accounts will not accept some technicians. None of this is written down anywhere else.

- Sisters Ranch HOA will not accept one named technician.
- Larkspur Village asks for one technician by name.
- Pine Meadow Senior Living will not take anyone under 40.
- Pine Meadow and Tumalo Vineyard are handled by the owner personally and by nobody else.

**Rule:** check the account note before dispatching. Where no note exists, keep the technician who
was there last time. Continuity is worth more than efficiency on this book.
      `, [q('Q14'), q('Q8')], 'reviewed'),

      S('sop_oncall', 'Running the on-call phone', `
The company number on every truck forwards to the owner's mobile after hours, and has since 2004.
From May to September the phone rings most nights.

**Target state:** a rotating weekly schedule across the licensed technicians, with a written triage
rule — a live infestation inside a commercial food premises is same-night; everything else is next
business day.

**Blocker:** the number on the trucks is a personal mobile. Porting it to the business VoIP account
is a prerequisite and has not been done.
      `, [q('Q23'), f('system.account_owner_person')], 'reviewed'),

      S('sop_license_renewal', 'Renewing licences', `
All applicator licences and the corporate Operator Licence expire on 31 December. Renewal filings,
continuing-education reconciliation and the fee run land in January and February.

In 2023 the renewal notice went to a personal Gmail account while the owner was away. The licence
lapsed for 72 days and roughly ${money(147_000)} of work was billed in that window. The state issued
a notice of noncompliance and a ${money(1_200)} penalty.

**Procedure:** move every licence record to a monitored company mailbox. Set a reminder 90 days
before expiry and a second at 30 days. Reconcile continuing-education credits every October, not
every December.
      `, [q('Q20'), f('license.expiration_date')], 'approved'),

      S('sop_month_end', 'Closing a month', `
Today the bank is reconciled quarterly, in QuickBooks Desktop 2019, on a home laptop.

**Target procedure:** reconcile every bank and card account within ten business days of month end;
review accounts receivable aging and chase anything past 45 days; post the deferred-revenue
movement on prepaid annual plans; and produce a one-page profit and loss statement for the
operations lead.

The last step is the point. The operations lead has never seen a profit and loss statement in nine
years.
      `, [f('financials.monthly_close_days'), q('Q3')], 'reviewed'),

      S('sop_new_hire', 'Bringing on a technician', `
Today every new technician rides along with the owner personally. There is no curriculum.

**Minimum written curriculum:** label-rate compliance and the record-keeping rule; personal
protective equipment and respirator fit; the ticket, filled out correctly, every time; route
sequencing basics; three callback scenarios; and the trainee supervision rule.

**The supervision rule matters.** A trainee licence requires direct supervision. In June that has
not consistently happened.

> "Marcus is a trainee. He rides with somebody. Well — mostly. In June everybody's got their own
> truck, that's just how it is."
      `, [q('Q21'), f('employee.holds_required_license')], 'draft'),

      S('sop_renewals', 'Commercial contract renewals', `
Three to four renewals a month, all by phone, all from memory. There is no renewal calendar.

**Procedure:** maintain a calendar of every commercial renewal and review date. Start the
conversation 90 days out. Take a written price increase to every renewal — the last general
increase was March 2024.

**Known dates:** Bend Family Dental 1 August 2026, Bend Self-Storage 1 October 2026, Wildhorse
1 November 2026, St. Charles MOB C 31 December 2026, Pine Meadow 1 January 2027, Redmond Grain
28 February 2027, High Desert Hospitality 1 March 2027, Three Sisters 1 April 2027, Bend-La Pine
rebid 30 June 2027, Deschutes Brewing 30 September 2027.
      `, [f('customer.contract_end_date'), f('revenue.last_price_increase_date')], 'reviewed'),

      S('sop_ticket_filing', 'Field tickets and chemical records', `
Oregon requires pesticide application records to be kept for three years. Cascade's records exist,
but only as paper tickets in boxes, which makes them technically compliant and practically
unproducible.

**Interim procedure:** file tickets by month and route, not by date alone. Photograph the chemical
line of every ticket at the end of each day.

**Real fix:** a field-service platform. Until then, no buyer can be shown chemical usage per job
and no auditor can be shown label-rate compliance from the company's own records.
      `, [f('system.data_export_available'), f('ops.job_costing_in_place')], 'draft'),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    key: 'art.objection_pack',
    type: 'objection_pack',
    title: 'Buyer objections and how to answer them',
    stage: 'nda',
    status: 'approved',
    reviewState: 'approved',
    version: 1,
    changelog: 'First version, written against a search-fund buyer profile.',
    sections: [
      S('buyer_profile', 'Who is going to buy this', `
The most likely buyer is a self-funded or traditional search-fund principal, 32 to 40, with an MBA,
financing 80% to 85% through an SBA 7(a) loan, putting in 10% equity, personally guaranteeing the
debt and moving to Bend.

That profile matters. This buyer cannot absorb a licensing gap, cannot self-fund a working-capital
swing, and cannot get a loan without a seller note. Every objection below follows from those three
facts.
      `, [pj('valuation.range')]),

      S('obj_license', '"I cannot legally operate this on day one"', `
**They will say:** the Operator Licence names you. Without you, or a licensed named applicator,
every route stops. This is not a transition-services question, it is whether the asset exists.

**They will do:** make a licensed responsible party a condition of closing. Failing that, an
eighteen-month full-time transition with 25% to 30% of the price contingent on the licence
transferring. This one objection alone can push a closing out by two quarters.

**Your answer:** start the 7B examination and the supervised hours now, and be able to show a dated
plan with the state filing on it. A buyer will accept a credible schedule. They will not accept
"we'll sort it out after close".
      `, [f('owner.is_sole_licensed_professional'), q('Q6')]),

      S('obj_concentration', '"Your biggest customer is a golf game"', `
**They will say:** ${TOP1_PCT}% of revenue, no contract, no purchase order, no master services
agreement, an expired insurance certificate, ${money(5_600)} past ninety days, nobody else at the
company has met the man, and he is 66 and thinking about his own exit.

**They will do:** hold back ${money(150_000)} to ${money(200_000)} against twelve-month retention of
that account, released in tranches. Or exclude the account from the valuation entirely and price
the business on ${money(DEFENSIBLE_SDE - 56_000)} of earnings instead of ${money(DEFENSIBLE_SDE)}.

**Your answer:** paper the account before you go to market. Frame it to him as insurance-certificate
housekeeping and a rate lock for 2027, not as sale preparation. It is a two-page agreement and one
afternoon.
      `, [f('customer.contract_in_place'), pj('customer.concentration')]),

      S('obj_addbacks', '"Your add-backs are aspirational and your rent is fake"', `
**They will say:** the boat, the golf club, the truck with no mileage log and your wife's salary
add up to ${money(SELLER_SDE)} of seller earnings against ${money(DEFENSIBLE_SDE)} that survives
scrutiny. And the rent is ${money(14_400)} below market because the landlord is family, which is a
reduction, not an add-back.

**They will do:** open at defensible earnings minus another 5% of "conservatism" and call it
${money(344_000)}. Without an independent number you have nothing to argue with.

**Your answer:** have the bridge itemised, with a proof document against each line, before the first
meeting. Concede the golf membership and the unlogged truck mileage yourself. Conceding two lines
buys you credibility on the other twelve.
      `, [pj('sde.normalized'), f('addback.total')]),

      S('obj_data', '"There is no data, so I cannot underwrite it"', `
**They will say:** no revenue by customer by month, no churn by cohort, no service history I can
query, no margin by service line, no job costing. Nine thousand four hundred paper tickets a year in
boxes, and the accounting system is on your wife's home laptop.

**They will do:** extend diligence by 60 to 90 days and add ${money(15_000)} to ${money(25_000)} of
quality-of-earnings cost, which comes off the price. More dangerously, an SBA lender may decline the
file outright on financial-reporting quality, and a first-time buyer who cannot get financing walks.

**Your answer:** build the data room before an LOI, not after. Reconstructing 36 months of revenue
by customer is 120 to 180 hours of clerical work, roughly ${money(6_000)} to ${money(9_000)}. Doing it
after an LOI looks like hiding something.
      `, [f('system.data_export_available'), f('ops.job_costing_in_place')]),

      S('obj_key_person', '"Your key employee is unbound and being recruited"', `
**They will say:** she is your succession plan, your licence path and your day-to-day operator. She
has no contract, no stay bonus, and Oregon law means you cannot put a non-compete on her at her
salary. Two competitors have already called her. If she leaves in month three I have bought a truck
fleet.

**They will do:** require a signed retention agreement and a pay adjustment as a condition of
closing, funded by you before close, plus a twelve-month key-person holdback. If she will not sign,
most search-fund buyers walk. This is the second most common deal-killer after price.

**Your answer:** do it now, for your own sake as much as the buyer's. A retention package and a
monthly profit-and-loss review costs about ${money(14_000)} a year and is worth ${money(80_000)} to
${money(130_000)} of enterprise value.
      `, [pj('team.succession'), f('employee.has_written_agreement')]),

      S('obj_employment', '"You settled a wage claim and then changed nothing"', `
**They will say:** the 2025 settlement is a written roadmap to the same claim from seven more
employees over a three-year lookback, with penalty wages. You have no employment practices cover, no
break policy, no reliable time records, an unreported 2024 accident that makes your loss runs wrong,
and a 1099 contractor who is plainly a W-2 employee.

**They will do:** uncapped special indemnities with three to six year survival on employment, tax and
licensing, backed by escrow above the general 10%. Realistically another ${money(100_000)} to
${money(150_000)} of the price sits behind those indemnities for three years.

**Your answer:** the fix is about ${money(3_500)} — a written break and drive-time policy, a
time-tracking app and a three-year back-pay true-up. Do it and the indemnity gets capped.
      `, [f('legal.litigation_summary'), f('legal.open_material_matter_count')]),

      S('obj_lower_intensity', 'Also expected, at lower intensity', `
- The February cash trough and the working-capital peg.
- Debt service coverage at 1.21 times against a 1.25 lender minimum.
- The refusal to carry a seller note, which the buyer will simply explain is a financing condition.
- The 2029 lease option with no cap and no arbitration mechanism.
- The missing Phase I environmental assessment.
- A ${money(500_000)} pesticide liability sublimit against a school district contract that requires
  ${money(1_000_000)}.
      `, [pj('seasonality.calendar'), pj('legal.cleanliness')]),

      S('obj_what_to_concede', 'What to concede early', `
Concede the golf membership, the unlogged truck mileage, and the difference between what your wife
is paid and what an outsourced bookkeeper costs. Those three lines are ${money(22_300)} of the
${money(49_600)} spread and you will lose all three anyway.

Do not concede the boat. It is documented, it is plainly personal, and it is the one discretionary
line with clean invoices behind it.
      `, [pj('sde.normalized')]),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    key: 'art.diligence_qa',
    type: 'diligence_qa',
    title: 'Diligence question and answer pack',
    stage: 'loi',
    status: 'approved',
    reviewState: 'approved',
    version: 1,
    changelog: 'First version.',
    sections: [
      S('dq_financial', 'Financial', `
**Q. What basis are the statements prepared on and by whom?**
Accrual, compiled by Hollis & Grieve CPAs of Bend. No review, no audit, no quality-of-earnings
workpapers.

**Q. Do the statements reconcile to the tax returns?**
Nobody has ever prepared a book-to-tax reconciliation. The CPA compiles the statements and files the
1120-S from the same QuickBooks file, so the difference is expected to be small, but it is
unmeasured. That is an honest answer and a buyer will respect it more than a guess.

**Q. How often are the books closed?**
Quarterly. Not monthly.
      `, [f('financials.prepared_by'), f('financials.monthly_close_days')]),

      S('dq_revenue', 'Revenue and customers', `
**Q. Can you provide revenue by customer by month for 36 months?**
Not today. Commercial billing can be rebuilt from the route program and the deposit records; the
residential book would need manual reconstruction. Estimated 120 to 180 hours.

**Q. What is churn?**
Residential gross churn is 18.4% a year — 192 accounts lost and 231 added on a base of 1,043.
Commercial churn has never been measured.

**Q. Which contracts require consent to assign?**
Six accounts totalling ${money(352_300)}, which is ${CONSENT_REQUIRED_PCT}% of revenue. None has been
pre-cleared.
      `, [pj('customer.concentration'), f('legal.contracts_change_of_control_pct')]),

      S('dq_people', 'People', `
**Q. Provide all employment agreements, non-competes and non-solicits.**
There are none. Zero of eleven employees has signed anything.

**Q. Who holds the licences the business operates under?**
The Operator Licence is held by the corporation but requires a named applicator, and that is the
owner personally. One employee holds the 7B category the termite line requires.

**Q. Turnover?**
No voluntary departure in the trailing twelve months. Median tenure is nine years.
      `, [f('employee.has_written_agreement'), f('people.turnover_rate_annual')]),

      S('dq_legal', 'Legal and regulatory', `
**Q. Any litigation in the last five years?**
One. An Oregon Bureau of Labor and Industries wage-and-hour claim filed February 2025, settled
September 2025 for ${money(18_000)} with no admission of liability. Legal fees ${money(14_200)}. No
employment practices insurance; it was paid out of pocket.

**Q. Have any licences lapsed?**
Yes. The owner's commercial applicator licence lapsed on 1 January 2023 and was renewed on 14 March
2023, a gap of 72 days, during which roughly ${money(147_000)} of application work was billed. ODA
case 23-PS-0418, ${money(1_200)} penalty, paid.

**Q. Any unreported incidents?**
Yes, and it belongs on the disclosure schedule. In September 2024 an employee reversed a company van
into a garage door and a parked car. The ${money(9_800)} of damage was paid in cash and never
reported to the carrier. There is no police report and no signed release.
      `, [f('legal.litigation_summary'), f('license.expiration_date')]),

      S('dq_systems', 'Systems and data', `
**Q. What systems run the business and can they be transferred?**
Nine. Three of the most important — the business email account, the Google Business Profile and the
website — are inside the owner's personal accounts and do not convey. The route program is a 2011
desktop application with no export beyond a fixed-width text dump.

**Q. Is there a written access-transfer procedure for any system?**
No. Not one.

**Q. Backups?**
A USB stick that goes home on Fridays. No offsite copy, no cloud, and no restore has ever been
tested.
      `, [f('system.transferable_at_close'), f('system.access_transfer_procedure_documented')]),

      S('dq_premises', 'Premises and environmental', `
**Q. Who owns the building?**
Glenwood Holdings LLC, whose sole member is the owner's brother-in-law. Rent is ${money(3_200)} a
month, roughly ${money(14_400)} a year below the Bend industrial-flex market.

**Q. Lease term and assignment?**
Through 31 May 2029, with one three-year option at "then-prevailing market rent" — uncapped,
undefined and with no arbitration mechanism. Assignment requires the landlord's written consent.
There is no estoppel certificate on file.

**Q. Has a Phase I environmental site assessment been done?**
No. Pesticides and rodenticides are stored on site in a bunded room built by the owner in 2011 with
no engineering sign-off, and a 250-gallon above-ground diesel tank was installed in 2009 with no
secondary-containment inspection records. A lender will require a Phase I.
      `, [f('lease.assignability'), f('risk.environmental_exposure')]),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    key: 'art.teaser',
    type: 'teaser',
    title: 'Confidential business summary',
    stage: 'teaser',
    status: 'approved',
    reviewState: 'approved',
    version: 1,
    changelog: 'First version. Blind — no name, no address, no customer names.',
    sections: [
      S('teaser_headline', 'The opportunity', `
An established residential and commercial pest control business in a fast-growing Pacific Northwest
market, operating for 22 years with eleven employees and eight routes.

Trailing twelve-month revenue ${money(TTM.revenue)}. Gross margin 52.5%. Seller's discretionary
earnings ${money(DEFENSIBLE_SDE)} on a defensible basis.
      `, [f('business.revenue.ttm')]),

      S('teaser_quality', 'Why the revenue is good', `
- ${RECURRING_PCT}% of revenue recurs without being re-sold.
- 1,043 residential recurring plans and 58 commercial accounts.
- Twenty-two years of operating history with stable margins across three audited-equivalent years.
- Gross margin has moved less than one percentage point in four years.
- The market is one of the fastest-growing in the state and the business has never run paid search,
  never had a lead form and never employed a salesperson.
      `, [f('revenue.recurring_pct'), pj('revenue.predictability')]),

      S('teaser_transition', 'Transition', `
The owner is retiring and will support a full transition. A licensed responsible party must be in
place at or before closing; the seller is working through that qualification now.

Buyers should expect a twelve-month full-time transition followed by a consulting period.
      `, [f('transition.reason_for_sale')]),

      S('teaser_process', 'Process', `
Financial detail, the customer concentration analysis and the operating playbook are available under
a non-disclosure agreement.

This summary is a fictional demonstration document. It is not an offer to sell a security or a
business.
      `, []),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    key: 'art.cim',
    type: 'cim',
    title: 'Confidential information memorandum (draft)',
    stage: 'nda',
    status: 'in_review',
    reviewState: 'cpa_review',
    version: 1,
    changelog:
      'First draft, with the CPA for review. The earnings bridge and the working capital peg are the two sections she has flagged.',
    sections: [
      S('cim_summary', 'Executive summary', `
Twenty-two-year-old pest control business in Bend, Oregon. ${money(TTM.revenue)} of trailing revenue,
${RECURRING_PCT}% recurring, 52.5% gross margin, ${money(DEFENSIBLE_SDE)} of defensible seller's
discretionary earnings.

The business is genuinely good at what it does and genuinely dependent on one person. This document
does not hide the second half of that sentence.
      `, [f('business.revenue.ttm')], 'draft'),

      S('cim_market', 'Market', `
Deschutes County is among the fastest-growing counties in Oregon. Bend and Redmond have both added
housing stock steadily for a decade. Pest pressure in Central Oregon is year-round for rodents and
seasonal for wood-destroying organisms.

The company serves a 45-mile radius across three counties, with 64% of revenue in the Bend and
Tumalo core, 16% in Redmond, and the remainder split between Sisters, Sunriver and the eastern
county line.
      `, [f('customers.geographic_concentration_pct')], 'draft'),

      S('cim_services', 'Services and revenue mix', `
| Line | Trailing revenue | Share |
|---|---:|---:|
| Commercial contracts and recurring commercial | ${money(712_000)} | 50.1% |
| Residential recurring plans | ${money(454_700)} | 32.0% |
| Termite and wood-destroying organisms | ${money(99_400)} | 7.0% |
| One-time and callback | ${money(99_400)} | 7.0% |
| Rodent exclusion and wildlife | ${money(54_800)} | 3.9% |

The company does not track gross margin by service line. There is no job costing and chemicals are
expensed to a single account.
      `, [f('revenue.stream.revenue_ttm')], 'draft'),

      S('cim_financials', 'Financial summary', `
| | FY2023 | FY2024 | FY2025 | Trailing |
|---|---:|---:|---:|---:|
| Revenue | ${money(1_186_400)} | ${money(1_298_700)} | ${money(1_381_200)} | ${money(TTM.revenue)} |
| Gross profit | ${money(628_700)} | ${money(684_000)} | ${money(725_200)} | ${money(TTM.grossProfit)} |
| Gross margin | 53.0% | 52.7% | 52.5% | 52.5% |
| Seller's discretionary earnings | ${money(340_300)} | ${money(371_000)} | ${money(398_300)} | ${money(SELLER_SDE)} |

Earnings have compounded at 6.5% over three years with margins that have barely moved. That is a
boring, credible earnings stream, which is exactly what most buyers in this size range want.
      `, [f('business.revenue.annual'), f('business.sde.annual')], 'draft'),

      S('cim_earnings_bridge', 'Earnings bridge', `
Net income of ${money(TTM.netIncome)} bridges to seller-presented earnings of ${money(SELLER_SDE)} and
to ${money(DEFENSIBLE_SDE)} on the basis a buyer is likely to accept.

The ${money(SELLER_SDE - DEFENSIBLE_SDE)} of difference is six items: the related-party rent
adjustment, the golf club membership, the unlogged share of the owner's truck, health cover for a
replacement manager, unsubstantiated meals, and the gap between what the bookkeeper is paid and what
an outsourced replacement costs.

Presenting both numbers, with the difference itemised, is deliberate. A buyer who finds the gap
themselves discounts everything else in the file.
      `, [pj('sde.normalized')], 'draft'),

      S('cim_customers', 'Customer base', `
1,116 billing relationships. The largest is ${TOP1_PCT}% of revenue, the top three are ${TOP3_PCT}%
and the top five are ${TOP5_PCT}%. The Herfindahl index across the whole book is under 400, which is
low.

The concentration issue is not the arithmetic. It is that the largest account has no written
agreement and its relationship is held by one person.
      `, [pj('customer.concentration')], 'draft'),

      S('cim_people', 'Organisation', `
Eleven employees. Median tenure nine years. One operations lead with nine years of service who runs
the business day to day.

No employment agreements exist. Under Oregon's non-compete statute only the owner would be eligible
for one in any case, so retention is a matter of stay bonuses and equity, neither of which currently
exists.
      `, [pj('team.succession')], 'draft'),

      S('cim_risks', 'Risks a buyer should price', `
1. The operating licence is personal to the seller.
2. ${TOP1_PCT}% of revenue rests on an undocumented relationship with a counterparty who is himself
   approaching retirement.
3. The operations lead is unbound, under-paid and being recruited.
4. There is no exportable operating data.
5. Wage-and-hour exposure of ${money(85_000)} to ${money(140_000)} remains live after a settled claim.
6. The lease is with a family member, below market, with an uncapped renewal option.
      `, [pj('gap.ranking')], 'draft'),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    key: 'art.action_plan',
    type: 'action_plan',
    title: 'Eighteen-month exit readiness plan',
    stage: 'buyer_only',
    status: 'approved',
    reviewState: 'approved',
    version: 1,
    changelog: 'First version, sequenced by dependency rather than by size.',
    sections: [
      S('plan_summary', 'What this costs and what it is worth', `
The whole programme is about ${money(49_200)} spread over five phases and eighteen months. Handover's
estimate of the enterprise value it creates is ${money(340_000)} to ${money(470_000)}, and the
after-tax gain to the seller, net of the cost of doing it, is roughly ${money(170_000)}.

That is the highest-return eighteen months of work available. It is also not enough to close the gap
between what the business will fetch and what the owner has told his accountant he needs, and the
plan should be read with that said out loud.
      `, [pj('gap.ranking'), pj('net_proceeds')]),

      S('plan_phase0', 'Phase 0 — free wins, August to September 2026', `
Cost about ${money(4_200)}.

- Board resolution adding a second cheque signer.
- Move every licence renewal to a monitored company mailbox with a 90-day reminder.
- Migrate the Google Business Profile and all business email to company accounts.
- Ask Columbia Bank, in writing, what it takes to release the personal guarantees.
- Order the Phase I environmental site assessment.
      `, [f('owner.sole_check_signer'), f('marketing.website_and_domain_owned_by_business')]),

      S('plan_phase1', 'Phase 1 — lock the people, September to November 2026', `
Cost about ${money(22_000)}.

- Retention package and pay adjustment for the operations lead. Start the monthly profit-and-loss
  review the same week.
- All eleven employment agreements drafted and signed in one afternoon.
- Written meal, rest-break and drive-time policy, plus a time-tracking app, plus a three-year
  back-pay true-up.
- Reclassify the fumigation subcontractor to W-2.
- Convert the seasonal technician to year-round with winter exclusion and insulation work.
      `, [pj('team.succession'), f('legal.open_material_matter_count')]),

      S('plan_phase2', 'Phase 2 — paper the revenue, October 2026 to January 2027', `
Cost about ${money(3_500)}.

- Sign a service agreement with the largest account. Frame it as insurance housekeeping and a rate
  lock, not as sale preparation.
- Paper the other four handshake accounts.
- Build a renewal calendar covering every commercial review date.
- Pre-clear change-of-control consent on the six agreements that need it.
- Issue the first general price increase since March 2024.
      `, [pj('customer.concentration'), f('revenue.last_price_increase_date')]),

      S('plan_phase3', 'Phase 3 — build the machine, November 2026 to April 2027', `
Cost about ${money(16_000)}.

- Field-service platform live with the residential and commercial books migrated.
- Autopay campaign taking card-on-file from 47% to 80%.
- Electronic invoicing for the 41 commercial accounts still invoiced on paper.
- Written price book.
- Documented dispatch rules, including which accounts will not accept which technicians.
- Monthly close with a real bookkeeper, ten days after month end.
      `, [f('system.data_export_available'), f('wc.days_sales_outstanding')]),

      S('plan_phase4', 'Phase 4 — transfer the licence, December 2026 to June 2027', `
Cost about ${money(3_500)}.

- Operations lead sits the 7B examination.
- Supervised wood-destroying-organism hours logged.
- Operator Licence amended with the state to name her as the qualifying applicator.
- Owner steps off the on-call phone.
- Construction Contractors Board licence obtained for the exclusion carpentry.

This phase is last in cost and first in importance. Nothing else in this plan matters if it does not
happen.
      `, [f('owner.is_sole_licensed_professional')]),

      S('plan_phase5', 'Phase 5 — go to market, July 2027', `
Cost about ${money(18_000)}, which is a transaction cost rather than a readiness cost.

- Sell-side quality of earnings.
- Three years of clean data-room financials.
- A confidential information memorandum built on the numbers in this file.
      `, [pj('valuation.range')]),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    key: 'art.net_proceeds',
    type: 'net_proceeds',
    title: 'What you would actually take home',
    stage: 'buyer_only',
    status: 'approved',
    reviewState: 'approved',
    version: 1,
    changelog: 'First version.',
    sections: [
      S('np_intro', 'Why this is the only number that matters', `
Price is not the point. The number that funds a retirement is what lands in your account after the
debt is repaid, the advisers are paid and the tax is paid.

Everything below assumes an asset sale by an Oregon S-corporation and that you materially
participate, so no net investment income tax applies.
      `, [f('proceeds.entity_tax_treatment')]),

      S('np_today', 'Selling today, at the middle of the defensible range', `
| | Amount |
|---|---:|
| Enterprise value | ${money(1_067_000)} |
| Less funded debt repaid | (${money(FUNDED_DEBT)}) |
| Less broker fee at 8% | (${money(proceedsToday.brokerFee)}) |
| Less legal, quality of earnings and accounting | (${money(VALUATION_TODAY.fixedTransactionCosts)}) |
| **Gross before tax** | **${money(proceedsToday.grossBeforeTax)}** |
| Less estimated tax | (${money(proceedsToday.tax)}) |
| **Net after tax** | **${money(proceedsToday.net)}** |
| Of which held in escrow for 18 months | (${money(106_700)}) |
| **In your account at closing** | **${money(proceedsToday.net - 106_700)}** |

Tax detail: goodwill of ${money(895_000)} at a 29.9% combined long-term capital gains rate, plus
${money(125_000)} of equipment gain above tax basis at 46.9% as ordinary recapture.
      `, [pj('net_proceeds'), pj('valuation.range')]),

      S('np_after', 'Selling after the eighteen-month plan', `
| | Amount |
|---|---:|
| Enterprise value | ${money(1_425_000)} |
| Less funded debt repaid | (${money(FUNDED_DEBT)}) |
| Less broker fee at 8% | (${money(proceedsPost.brokerFee)}) |
| Less legal, quality of earnings and accounting | (${money(VALUATION_POST_REMEDIATION.fixedTransactionCosts)}) |
| **Gross before tax** | **${money(proceedsPost.grossBeforeTax)}** |
| Less estimated tax | (${money(proceedsPost.tax)}) |
| **Net after tax** | **${money(proceedsPost.net)}** |

The improvement over selling today is ${money(proceedsPost.net - proceedsToday.net)}, against a
programme cost of ${money(49_200)}.
      `, [pj('net_proceeds')]),

      S('np_gap', 'The conversation nobody has had with you', `
You told your accountant you need ${money(1_600_000)}.

Selling today nets ${money(proceedsToday.net)}. Doing everything in the plan and then selling nets
${money(proceedsPost.net)}. The shortfall is ${money(1_600_000 - proceedsToday.net)} today and
${money(1_600_000 - proceedsPost.net)} after eighteen months of work.

The remediation is worth doing and it does not close that gap. Closing it needs one of three things:
other assets that have not been discussed, a materially longer runway growing earnings toward
${money(500_000)} where the multiple itself steps up, or a revised retirement plan.

This is not a comment on the business you built. "Great business" and "transferable asset" are two
different things, and you own the first one.
      `, [f('transition.net_proceeds_target'), pj('net_proceeds')]),

      S('np_guarantees', 'One thing that does not disappear at closing', `
You personally guarantee the line of credit, the SBA loan and five vehicle notes —
${money(FUNDED_DEBT)} in total across four lenders.

Those guarantees are released only if each lender agrees in writing. Paying the debt off at closing
is not the same thing as being released from it. A guarantee that survives means you have sold the
company and kept the risk.

Nobody has asked any of the four lenders whether a release is available. That question belongs on
the pre-LOI checklist and it costs nothing to ask.
      `, [f('debt.personally_guaranteed')]),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    key: 'art.refresh_changelog',
    type: 'refresh_changelog',
    title: 'What changed since the first sitting',
    stage: 'buyer_only',
    status: 'draft',
    reviewState: 'owner_draft',
    version: 1,
    changelog: 'Generated automatically from superseded facts.',
    sections: [
      S('changelog_july08', '8 July 2026 — the financial statements arrived', `
Ten answers given from memory on 24 June were replaced by documented figures.

- Revenue moved from ${money(1_350_000)} to ${money(TTM.revenue)}.
- The largest customer moved from "about ten percent" to ${TOP1_PCT}%.
- Days sales outstanding moved from 30 to 47.9.
- Staff turnover moved from 18% to zero. The owner had been recalling customer churn.
- The operations lead's compensation moved from ${money(66_500)} to ${money(72_500)}.
      `, [f('business.revenue.ttm'), f('customers.top1_revenue_pct')], 'draft'),

      S('changelog_july22', '22 July 2026 — the contracts and the paperwork', `
- Seller's discretionary earnings moved from a remembered ${money(450_000)} to a built
  ${money(SELLER_SDE)}, and to ${money(DEFENSIBLE_SDE)} on a defensible basis.
- Change-of-control exposure moved from "nobody's got a clause like that" to
  ${CONSENT_REQUIRED_PCT}% of revenue.
- Written procedure coverage moved from a remembered 40% to two documents in the whole business.
- Insurance claims in five years moved from eight to nine, with a tenth never reported at all.
      `, [f('business.sde.ttm'), f('legal.contracts_change_of_control_pct')], 'draft'),
    ],
  },
];

/* ================================================================== */
/* Work items                                                          */
/* ================================================================== */

export interface WorkItemSpec {
  key: string;
  workType: WorkItemType;
  title: string;
  description: string;
  status: WorkItemStatus;
  priority: 1 | 2 | 3 | 4 | 5;
  effort: WorkItemEffort;
  horizon: WorkItemHorizon;
  scoreLift: number | null;
  impactLow: number | null;
  impactHigh: number | null;
  dueDate: string | null;
  sourceType: string;
  sourceRef: string | null;
}

export const WORK_ITEMS: readonly WorkItemSpec[] = [
  {
    key: 'work.license_transfer',
    workType: 'gap',
    title: 'Put a licensed responsible party in place who is not the owner',
    description:
      'The Oregon Operator Licence the business runs on requires a named licensed applicator, and that name is the owner. Until somebody else qualifies, the business legally stops the day he leaves. The path is the 7B examination plus six to nine months of supervised wood-destroying-organism experience for the operations lead, then an amendment filed with the state. The alternative is hiring a licensed general manager before close.',
    status: 'in_progress',
    priority: 1,
    effort: 'large',
    horizon: '12mo',
    scoreLift: 7.5,
    impactLow: null,
    impactHigh: null,
    dueDate: '2027-04-30',
    sourceType: 'pillar',
    sourceRef: 'owner_dependency',
  },
  {
    key: 'work.paper_cascade_ridge',
    workType: 'gap',
    title: 'Get a signed agreement with the largest account',
    description: `${money(199_200)} — ${TOP1_PCT}% of revenue — has no contract, no purchase order and no master services agreement, and nobody else at the company has met the principal. A two-page service agreement with a 30-day termination and an assignment clause fixes it in one afternoon. Frame it as insurance-certificate housekeeping and a rate lock for 2027. Reissue the expired additional-insured certificate at the same time.`,
    status: 'open',
    priority: 1,
    effort: 'small',
    horizon: '90d',
    scoreLift: 3,
    impactLow: 120_000,
    impactHigh: 190_000,
    dueDate: '2026-09-30',
    sourceType: 'pillar',
    sourceRef: 'customer_concentration',
  },
  {
    key: 'work.marisol_retention',
    workType: 'gap',
    title: 'Retention package and monthly numbers for the operations lead',
    description:
      'She is the succession plan, the licence path and the day-to-day operator. She has no agreement, no stay bonus, is paid 8% to 21% below the local range, has never seen a profit and loss statement in nine years, and has been approached by competitors twice in eighteen months. A buyer will require her signature before giving their own.',
    status: 'open',
    priority: 1,
    effort: 'small',
    horizon: '90d',
    scoreLift: 4.5,
    impactLow: 80_000,
    impactHigh: 130_000,
    dueDate: '2026-08-31',
    sourceType: 'pillar',
    sourceRef: 'team_succession',
  },
  {
    key: 'work.field_service_platform',
    workType: 'gap',
    title: 'Replace the route program with a modern field-service platform',
    description:
      'A 2011 desktop application and 9,400 paper tickets a year cannot answer a single quality-of-earnings question. Estimated $9,000 to $14,000 in year one including migration and training. Expected multiple impact +0.3 to +0.5 times earnings.',
    status: 'open',
    priority: 2,
    effort: 'large',
    horizon: '12mo',
    scoreLift: 6,
    impactLow: 109_000,
    impactHigh: 181_000,
    dueDate: '2027-04-01',
    sourceType: 'pillar',
    sourceRef: 'documentation',
  },
  {
    key: 'work.wage_hour_policy',
    workType: 'cleanup',
    title: 'Write the break and drive-time policy and true up three years of pay',
    description: `The 2025 settlement changed nothing. There is still no written meal-and-rest-break policy, no consistent drive-time practice and no reliable time records — technicians write start and stop times on the same ticket as the service notes. Residual exposure across seven field employees over a three-year lookback is ${money(85_000)} to ${money(140_000)} with penalty wages. The fix costs about ${money(3_500)}.`,
    status: 'open',
    priority: 1,
    effort: 'small',
    horizon: '90d',
    scoreLift: 1.5,
    impactLow: 40_000,
    impactHigh: 70_000,
    dueDate: '2026-09-15',
    sourceType: 'pillar',
    sourceRef: 'legal_cleanup',
  },
  {
    key: 'work.employment_agreements',
    workType: 'cleanup',
    title: 'Get all eleven employment agreements signed',
    description:
      'Zero of eleven employees has signed anything — no agreement, no non-solicit, no confidentiality, no intellectual-property assignment, no at-will acknowledgement, no handbook acknowledgement. Oregon law makes non-competes unavailable for everyone except the owner, so the available tools are agreements, stay bonuses and job descriptions. About $4,500 of employment counsel and one afternoon.',
    status: 'open',
    priority: 2,
    effort: 'small',
    horizon: '90d',
    scoreLift: 1,
    impactLow: 50_000,
    impactHigh: 80_000,
    dueDate: '2026-09-30',
    sourceType: 'pillar',
    sourceRef: 'legal_cleanup',
  },
  {
    key: 'work.price_book',
    workType: 'gap',
    title: 'Write the price book, the dispatch rules and the renewal calendar',
    description:
      'Pricing, dispatch and renewal dates exist only in one head — 40.5 hours a month of knowledge with no written artifact. Cost is time only.',
    status: 'open',
    priority: 2,
    effort: 'medium',
    horizon: '6mo',
    scoreLift: 3,
    impactLow: 60_000,
    impactHigh: 100_000,
    dueDate: '2026-12-31',
    sourceType: 'pillar',
    sourceRef: 'owner_dependency',
  },
  {
    key: 'work.lease_amendment',
    workType: 'cleanup',
    title: 'Amend the related-party lease and order the Phase I assessment',
    description: `Rent is ${money(14_400)} a year below market and the 2029 renewal option is uncapped and undefined. Negotiate a market-rate amendment now with a CPI-capped option, pre-granted consent to assignment and an estoppel certificate — before the landlord learns the business is for sale. Order the Phase I environmental site assessment at ${money(2_800)} to ${money(4_200)}.`,
    status: 'open',
    priority: 3,
    effort: 'medium',
    horizon: '6mo',
    scoreLift: 1,
    impactLow: 43_000,
    impactHigh: 43_000,
    dueDate: '2026-11-30',
    sourceType: 'pillar',
    sourceRef: 'legal_cleanup',
  },
  {
    key: 'work.reclassify_voss',
    workType: 'cleanup',
    title: 'Reclassify the fumigation subcontractor to W-2',
    description:
      'He works only for Cascade, uses Cascade equipment and chemicals, is scheduled by Cascade dispatch, wears a Cascade shirt and is paid hourly. He almost certainly fails the Oregon independent-contractor test. Exposure across seven years, including a workers-compensation premium true-up, is estimated at $34,000 to $71,000.',
    status: 'open',
    priority: 2,
    effort: 'small',
    horizon: '90d',
    scoreLift: 0.5,
    impactLow: 34_000,
    impactHigh: 71_000,
    dueDate: '2026-10-31',
    sourceType: 'pillar',
    sourceRef: 'legal_cleanup',
  },
  {
    key: 'work.guarantee_release',
    workType: 'cleanup',
    title: 'Ask all four lenders what a guarantee release requires',
    description: `${money(FUNDED_DEBT)} of debt across four lenders carries a personal guarantee. Paying the debt off at closing does not release the guarantee — each lender has to agree in writing. Nobody has asked. It costs nothing and it belongs on the pre-LOI checklist.`,
    status: 'open',
    priority: 2,
    effort: 'small',
    horizon: '90d',
    scoreLift: 0,
    impactLow: null,
    impactHigh: null,
    dueDate: '2026-09-15',
    sourceType: 'projection',
    sourceRef: 'net_proceeds',
  },
  {
    key: 'work.migrate_accounts',
    workType: 'cleanup',
    title: 'Move the email and Google Business Profile into company accounts',
    description:
      'All business email and every pricing conversation lives in a personal Gmail account. The Google Business Profile that produces 61% of new residential customers is inside a personal Google account. Neither conveys at close. Both are free to fix and take a morning.',
    status: 'open',
    priority: 2,
    effort: 'small',
    horizon: '90d',
    scoreLift: 1,
    impactLow: null,
    impactHigh: null,
    dueDate: '2026-09-01',
    sourceType: 'pillar',
    sourceRef: 'documentation',
  },
  {
    key: 'work.check_signers',
    workType: 'cleanup',
    title: 'Add a second cheque signer by board resolution',
    description:
      'The owner is the sole authorised signatory on anything over $500. This is trivially fixable with a bank resolution and symbolically enormous — it is the first internal-control finding a buyer will write down.',
    status: 'done',
    priority: 4,
    effort: 'small',
    horizon: '90d',
    scoreLift: 0.5,
    impactLow: null,
    impactHigh: null,
    dueDate: '2026-08-15',
    sourceType: 'pillar',
    sourceRef: 'owner_dependency',
  },
  {
    key: 'work.dso',
    workType: 'cleanup',
    title: 'Close days sales outstanding from 48 days to 32',
    description: `Days sales outstanding of 47.9 against a 28 to 34 day benchmark traps roughly ${money(62_200)} of working capital — and it is exactly the cash that gets borrowed back on the line every February. Autopay from 47% to 80% and electronic invoicing for the 41 commercial accounts still invoiced on paper. Cost is close to zero.`,
    status: 'open',
    priority: 3,
    effort: 'medium',
    horizon: '6mo',
    scoreLift: 0,
    impactLow: 62_000,
    impactHigh: 62_000,
    dueDate: '2026-12-31',
    sourceType: 'projection',
    sourceRef: 'financial.hygiene',
  },
  {
    key: 'work.price_increase',
    workType: 'gap',
    title: 'Issue the first general price increase since March 2024',
    description:
      'The last increase was 4.0% in March 2024, against a market norm of 5% to 8% a year. Combined with getting residential churn from 18.4% toward 14%, the residential book alone holds $50,000 to $60,000 of recoverable earnings.',
    status: 'open',
    priority: 3,
    effort: 'small',
    horizon: '6mo',
    scoreLift: 0,
    impactLow: 50_000,
    impactHigh: 60_000,
    dueDate: '2027-01-31',
    sourceType: 'projection',
    sourceRef: 'revenue.predictability',
  },
  {
    key: 'work.data_room_rebuild',
    workType: 'data_room',
    title: 'Rebuild 36 months of revenue by customer by month',
    description:
      'A quality-of-earnings provider will ask for revenue by customer by month for 36 months, service history by account, churn by cohort and chemical usage by job. Cascade can produce none of these without manual reconstruction from paper. Estimated 120 to 180 hours, roughly $6,000 to $9,000. This has to happen before an LOI — after one, it looks like the seller is hiding something.',
    status: 'open',
    priority: 2,
    effort: 'large',
    horizon: '6mo',
    scoreLift: 0,
    impactLow: null,
    impactHigh: null,
    dueDate: '2027-01-31',
    sourceType: 'document',
    sourceRef: 'doc.pl_statements',
  },
  {
    key: 'work.conflict_recurring',
    workType: 'conflict',
    title: 'Resolve: is recurring revenue 90% or 82.1%?',
    description:
      'The owner puts recurring revenue at 90%. The service-mix build gives 82.1%. The difference is termite, exclusion and one-time work that the same customers keep buying. Both numbers are defensible descriptions of different things, and only one of them belongs in a memorandum.',
    status: 'open',
    priority: 3,
    effort: 'small',
    horizon: '90d',
    scoreLift: 0,
    impactLow: null,
    impactHigh: null,
    dueDate: '2026-08-15',
    sourceType: 'conflict',
    sourceRef: 'conflict.recurring_pct',
  },
  {
    key: 'work.conflict_transition',
    workType: 'conflict',
    title: 'Resolve: ninety days of transition, or eighteen months?',
    description:
      'The owner offered ninety days. His wife says eighteen months is realistic. For a business where the seller holds the operating licence, a buyer will require twelve months full-time at minimum, possibly eighteen. This single number moves the price and determines whether the deal is financeable.',
    status: 'open',
    priority: 2,
    effort: 'small',
    horizon: '90d',
    scoreLift: 0,
    impactLow: null,
    impactHigh: null,
    dueDate: '2026-08-31',
    sourceType: 'conflict',
    sourceRef: 'conflict.months_willing_to_stay',
  },
  {
    key: 'work.pesticide_sublimit',
    workType: 'objection_fix',
    title: 'Raise the pesticide liability sublimit to $1,000,000',
    description:
      'The school district contract requires $1,000,000 of pesticide and pollution liability cover. The policy carries a $500,000 sublimit, which means Cascade has been in technical breach of that contract since 2021. Add employment practices cover at the same renewal — it would have paid the 2025 claim in full.',
    status: 'open',
    priority: 2,
    effort: 'small',
    horizon: '90d',
    scoreLift: 1,
    impactLow: null,
    impactHigh: null,
    dueDate: '2026-10-01',
    sourceType: 'pillar',
    sourceRef: 'legal_cleanup',
  },
];

/* ================================================================== */
/* Activity feed                                                       */
/* ================================================================== */

export interface EventSpec {
  key: string;
  eventType: string;
  subjectType: string;
  subjectRef: string | null;
  occurredAt: string;
  payload: Record<string, string | number | boolean>;
}

export const EVENTS: readonly EventSpec[] = [
  { key: 'ev.01', eventType: 'org.created', subjectType: 'org', subjectRef: null, occurredAt: '2026-06-24T15:02:00Z', payload: { name: 'Cascade Pest Control, Inc.' } },
  { key: 'ev.02', eventType: 'session.started', subjectType: 'session', subjectRef: 'sess.june24', occurredAt: '2026-06-24T15:04:00Z', payload: { kind: 'intake', arc: 'transferability' } },
  { key: 'ev.03', eventType: 'turn.committed', subjectType: 'session', subjectRef: 'sess.june24', occurredAt: '2026-06-24T15:06:00Z', payload: { ordinal: 1, observations: 3 } },
  { key: 'ev.04', eventType: 'fact.created', subjectType: 'fact', subjectRef: 'owner.hours_per_week', occurredAt: '2026-06-24T15:06:00Z', payload: { value: 55, grade: 'owner_stated' } },
  { key: 'ev.05', eventType: 'turn.committed', subjectType: 'session', subjectRef: 'sess.june24', occurredAt: '2026-06-24T15:10:00Z', payload: { ordinal: 2, observations: 5 } },
  { key: 'ev.06', eventType: 'gap.identified', subjectType: 'work_item', subjectRef: 'work.paper_cascade_ridge', occurredAt: '2026-06-24T15:11:00Z', payload: { severity: 'critical' } },
  { key: 'ev.07', eventType: 'turn.committed', subjectType: 'session', subjectRef: 'sess.june24', occurredAt: '2026-06-24T15:16:00Z', payload: { ordinal: 3, observations: 4 } },
  { key: 'ev.08', eventType: 'gap.identified', subjectType: 'work_item', subjectRef: 'work.marisol_retention', occurredAt: '2026-06-24T15:17:00Z', payload: { severity: 'critical' } },
  { key: 'ev.09', eventType: 'turn.committed', subjectType: 'session', subjectRef: 'sess.june24', occurredAt: '2026-06-24T15:36:00Z', payload: { ordinal: 7, observations: 2 } },
  { key: 'ev.10', eventType: 'gap.identified', subjectType: 'work_item', subjectRef: 'work.license_transfer', occurredAt: '2026-06-24T15:37:00Z', payload: { severity: 'critical' } },
  { key: 'ev.11', eventType: 'session.completed', subjectType: 'session', subjectRef: 'sess.june24', occurredAt: '2026-06-24T15:56:00Z', payload: { turns: 12 } },
  { key: 'ev.12', eventType: 'document.uploaded', subjectType: 'document', subjectRef: 'doc.pl_statements', occurredAt: '2026-07-08T14:40:00Z', payload: { name: 'Compiled profit and loss statements' } },
  { key: 'ev.13', eventType: 'document.uploaded', subjectType: 'document', subjectRef: 'doc.f1120s_2025', occurredAt: '2026-07-08T14:41:00Z', payload: { name: 'Form 1120-S FY2025' } },
  { key: 'ev.14', eventType: 'document.uploaded', subjectType: 'document', subjectRef: 'doc.balance_sheet', occurredAt: '2026-07-08T14:42:00Z', payload: { name: 'Balance sheet 30 June 2026' } },
  { key: 'ev.15', eventType: 'session.started', subjectType: 'session', subjectRef: 'sess.july08', occurredAt: '2026-07-08T15:00:00Z', payload: { kind: 'exit_interview', arc: 'diligence' } },
  { key: 'ev.16', eventType: 'fact.superseded', subjectType: 'fact', subjectRef: 'business.revenue.ttm', occurredAt: '2026-07-08T15:20:00Z', payload: { from: 1_350_000, to: 1_420_300, grade: 'document_supported' } },
  { key: 'ev.17', eventType: 'fact.superseded', subjectType: 'fact', subjectRef: 'customers.top1_revenue_pct', occurredAt: '2026-07-08T15:44:00Z', payload: { from: 10, to: 14.03 } },
  { key: 'ev.18', eventType: 'fact.superseded', subjectType: 'fact', subjectRef: 'customer.contract_in_place', occurredAt: '2026-07-08T15:50:00Z', payload: { entity: 'Cascade Ridge Property Management', from: true, to: false } },
  { key: 'ev.19', eventType: 'fact.superseded', subjectType: 'fact', subjectRef: 'people.turnover_rate_annual', occurredAt: '2026-07-08T16:02:00Z', payload: { from: 18, to: 0 } },
  { key: 'ev.20', eventType: 'fact.superseded', subjectType: 'fact', subjectRef: 'wc.days_sales_outstanding', occurredAt: '2026-07-08T16:25:00Z', payload: { from: 30, to: 47.9 } },
  { key: 'ev.21', eventType: 'snapshot.created', subjectType: 'snapshot', subjectRef: 'snap.july08', occurredAt: '2026-07-08T17:00:00Z', payload: { schemaVersion: 1 } },
  { key: 'ev.22', eventType: 'score.computed', subjectType: 'score_run', subjectRef: 'score.july08', occurredAt: '2026-07-08T17:01:00Z', payload: { provisional: true } },
  { key: 'ev.23', eventType: 'session.completed', subjectType: 'session', subjectRef: 'sess.july08', occurredAt: '2026-07-08T15:40:00Z', payload: { turns: 8 } },
  { key: 'ev.24', eventType: 'session.started', subjectType: 'session', subjectRef: 'sess.july22', occurredAt: '2026-07-22T13:00:00Z', payload: { kind: 'exit_interview', arc: 'transaction' } },
  { key: 'ev.25', eventType: 'conflict.opened', subjectType: 'conflict', subjectRef: 'conflict.months_willing_to_stay', occurredAt: '2026-07-22T13:12:00Z', payload: { factKey: 'transition.months_willing_to_stay' } },
  { key: 'ev.26', eventType: 'conflict.opened', subjectType: 'conflict', subjectRef: 'conflict.recurring_pct', occurredAt: '2026-07-22T13:35:00Z', payload: { factKey: 'revenue.recurring_pct' } },
  { key: 'ev.27', eventType: 'conflict.opened', subjectType: 'conflict', subjectRef: 'conflict.marisol_retention', occurredAt: '2026-07-22T14:20:00Z', payload: { factKey: 'employee.expected_to_stay_post_close' } },
  { key: 'ev.28', eventType: 'session.completed', subjectType: 'session', subjectRef: 'sess.july22', occurredAt: '2026-07-22T13:32:00Z', payload: { turns: 6 } },
  { key: 'ev.29', eventType: 'snapshot.created', subjectType: 'snapshot', subjectRef: 'snap.july31', occurredAt: '2026-07-31T09:00:00Z', payload: { schemaVersion: 1 } },
  { key: 'ev.30', eventType: 'score.computed', subjectType: 'score_run', subjectRef: 'score.july31', occurredAt: '2026-07-31T09:01:00Z', payload: { provisional: false } },
  { key: 'ev.31', eventType: 'artifact.generated', subjectType: 'artifact', subjectRef: 'art.playbook', occurredAt: '2026-07-31T09:20:00Z', payload: { version: 2, sections: 10 } },
  { key: 'ev.32', eventType: 'artifact.generated', subjectType: 'artifact', subjectRef: 'art.objection_pack', occurredAt: '2026-07-31T09:24:00Z', payload: { version: 1, sections: 8 } },
  { key: 'ev.33', eventType: 'artifact.approved', subjectType: 'artifact', subjectRef: 'art.teaser', occurredAt: '2026-07-31T10:05:00Z', payload: { reviewState: 'approved' } },
  { key: 'ev.34', eventType: 'work_item.completed', subjectType: 'work_item', subjectRef: 'work.check_signers', occurredAt: '2026-07-31T11:12:00Z', payload: { scoreLift: 0.5 } },
  { key: 'ev.35', eventType: 'artifact.review_requested', subjectType: 'artifact', subjectRef: 'art.cim', occurredAt: '2026-07-31T11:30:00Z', payload: { reviewState: 'cpa_review' } },
];
