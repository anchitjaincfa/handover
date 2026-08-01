/**
 * Landing-page copy, kept out of JSX so it can be read and edited as prose.
 *
 * Written for a 63-year-old owner of an established business. Plain sentences,
 * no jargon, no hype, no exclamation marks. Where a claim about the market is
 * made, it is made by a `BenchmarkRecord`, not by a sentence in this file.
 */

export interface DealKiller {
  key: 'owner_dependency' | 'messy_financials' | 'unpredictable_revenue';
  /** The problem, as a buyer would say it out loud. */
  title: string;
  /** What it looks like from the inside, where it does not feel like a problem. */
  symptom: string;
  /** Why a buyer walks. */
  buyerView: string;
  /** What Handover actually does about it. Specific, or leave it out. */
  response: string;
}

export const DEAL_KILLERS: readonly DealKiller[] = [
  {
    key: 'owner_dependency',
    title: 'The business depends on you.',
    symptom:
      'You price the big jobs. You know which technician can go to which customer. The licence is in your name. None of it is written down, because none of it needed to be — you were always going to be there.',
    buyerView:
      'A buyer is not buying a job that only you can do. Everything that lives in your head is either a training obligation they have to price in, or a risk that the business stops working the day you stop answering the phone.',
    response:
      'Handover asks the questions a buyer would, one area of the business at a time, and builds an inventory of every task, decision and relationship that runs through you alone. Then it writes down the ones that can be written down, and tells you plainly which ones have to be transferred to a person instead.',
  },
  {
    key: 'messy_financials',
    title: 'The financials are messy.',
    symptom:
      'The books are honest and they have always been good enough. They are also compiled, not reviewed; the close takes a few weeks; the truck, the boat and your spouse’s salary are all in there somewhere.',
    buyerView:
      'A buyer’s accountant will not argue with you about whether an add-back is fair. They will strike the ones that are not documented and re-price the business on what is left, and you will find out at the worst possible moment.',
    response:
      'Handover walks from net income to seller’s discretionary earnings one line at a time, rates every add-back for how well it will survive scrutiny, and shows you the defensible number next to the one you were planning to present. The gap between them is the argument you would otherwise have had in diligence.',
  },
  {
    key: 'unpredictable_revenue',
    title: 'The revenue is unpredictable.',
    symptom:
      'Some months carry the year and some months you get through. You have run it that way for two decades and it has never been a problem, because you know when to hire and when to stop spending.',
    buyerView:
      'A buyer with a loan payment does not know that. What they see is a business whose worst month cannot cover its own payroll, and they will either discount the price for it or ask you to carry part of it yourself.',
    response:
      'Handover measures the month-to-month variation from your actual monthly figures, builds a seasonality calendar showing where the cash and staffing pressure lands, and separates the revenue that recurs from the revenue that has to be won again. It is the difference between "it is a seasonal business" and a number a lender can underwrite.',
  },
];

export interface HowItWorksStep {
  key: 'interview' | 'facts' | 'score' | 'playbook';
  ordinal: number;
  title: string;
  duration: string;
  body: string;
  /** The one thing that makes this step different from a form. */
  detail: string;
}

export const HOW_IT_WORKS: readonly HowItWorksStep[] = [
  {
    key: 'interview',
    ordinal: 1,
    title: 'You are interviewed the way a buyer would interview you',
    duration: 'About two hours, in as many sittings as you like',
    body: 'Handover asks about fourteen areas of the business, in the order a buyer works through them. It follows up when an answer is thin, and it moves on when it has what it needs. You can stop mid-sentence and come back next week.',
    detail:
      'Every question comes with the reason a buyer asks it. "I don’t know" is a valid answer and is recorded as a gap, not counted against you.',
  },
  {
    key: 'facts',
    ordinal: 2,
    title: 'Your answers become facts with a source attached',
    duration: 'While you talk',
    body: 'Each answer is turned into a specific, checkable fact about the business — one figure, one date, one name — with the sentence you said it in kept alongside it.',
    detail:
      'Every fact carries an evidence grade: you said it, someone else confirmed it, a document supports it, or an outside party verified it. Nothing is upgraded quietly.',
  },
  {
    key: 'score',
    ordinal: 3,
    title: 'The facts are scored, the same way every time',
    duration: 'Immediately',
    body: 'Eight pillars, fixed weights, published bands. The same answers always produce the same score, and you can click any number to see the facts and the quotes it was built from.',
    detail:
      'How much we know is reported separately from how ready you are, so a business with honest gaps is never confused with a business that is genuinely in bad shape.',
  },
  {
    key: 'playbook',
    ordinal: 4,
    title: 'The facts are written up as documents a buyer will accept',
    duration: 'Same day',
    body: 'An operating playbook a competent stranger could run the business from, the procedures that were only in your head, the objections a buyer will raise with answers already prepared, and a sequenced plan for what to fix first.',
    detail:
      'Every claim in every document links back to the answer it came from. Nothing is invented to fill a page.',
  },
];

export interface Audience {
  key: 'owner' | 'broker' | 'cpa';
  who: string;
  situation: string;
  value: string;
  ctaLabel: string;
  ctaHref: string;
}

export const AUDIENCES: readonly Audience[] = [
  {
    key: 'owner',
    who: 'If you own the business',
    situation:
      'You are somewhere between two and ten years from stopping, and you would rather find out now what a buyer will object to than find out during diligence.',
    value:
      'You get an honest read on whether the business can be sold without you, a list of what to fix in the order that matters, and the documents ready before anyone asks for them.',
    ctaLabel: 'Take the free scorecard',
    ctaHref: '/scorecard',
  },
  {
    key: 'broker',
    who: 'If you are a business broker',
    situation:
      'You take on listings that are not ready, spend six months preparing them by hand, and watch most of them fail to close anyway.',
    value:
      'You get a standard way to assess a seller before you sign them, a preparation plan the seller can execute themselves, and a teaser and information memorandum built from facts you can point at.',
    ctaLabel: 'See advisor seats',
    ctaHref: '/pricing',
  },
  {
    key: 'cpa',
    who: 'If you are a CPA or exit planner',
    situation:
      'Your client asks what the business is worth. You can model it, but nobody has ever written down how the business actually runs, and the add-backs are a conversation you have every year.',
    value:
      'You get the operational picture beside the numbers, add-backs already documented and rated for defensibility, and a review workflow where your judgement on each one is recorded and kept.',
    ctaLabel: 'See advisor seats',
    ctaHref: '/pricing',
  },
];

export interface LandingFaq {
  key: string;
  question: string;
  answer: string;
}

export const LANDING_FAQ: readonly LandingFaq[] = [
  {
    key: 'how_long',
    question: 'How long does this actually take?',
    answer:
      'The interview is about two hours of talking. Most people do it across three or four sittings over a couple of weeks, because the good answers come after you have gone and looked something up. You can stop at any point; nothing is lost.',
  },
  {
    key: 'not_ready',
    question: 'I am not selling for another five years. Is it too early?',
    answer:
      'Five years out is the useful time to do this. Almost everything that lowers a price takes twelve to twenty-four months to fix — getting a licence into someone else’s name, putting a real agreement behind a handshake, building two clean years of properly closed books. Finding out about them six weeks before a buyer does is the expensive version.',
  },
  {
    key: 'valuation',
    question: 'Is this a valuation?',
    answer:
      'No, and it will never say it is. Handover produces an indicative range from your own figures and a published multiple framework, and labels it as an illustrative scenario. An appraisal is a different thing, done by a credentialed appraiser, and if you need one for a legal or tax purpose you should get one.',
  },
  {
    key: 'ai',
    question: 'Is an AI deciding what my business is worth?',
    answer:
      'No. The model asks the questions and writes the prose. It never calculates a number. Every figure in the product — the score, the concentration, the earnings, the range — is computed by fixed code from your facts, using published weights and bands, and the same answers always produce the same result. If a number ever looks wrong you can click it and see exactly what it was built from.',
  },
  {
    key: 'confidential',
    question: 'Who can see what I tell it?',
    answer:
      'You, and only the people you invite. You can invite someone to answer one area — your bookkeeper for the financials, your operations lead for the procedures — without giving them the rest. When you are ready to show a buyer, you share a specific document at a specific disclosure stage, with a passcode, an expiry date and a log of who opened it.',
  },
  {
    key: 'honest',
    question: 'What if the answer is that my business is not sellable?',
    answer:
      'Then it will say so, in that many words, and show you what would have to change. That is the whole point. A number that flatters you costs you a year.',
  },
  {
    key: 'demo',
    question: 'Can I see what the output looks like before I pay?',
    answer:
      'Yes. There is a complete worked example in the product — a real-sized pest control business with twenty-two years of history, eleven employees, and a full set of problems. You can read every document it produced and click through to the answers behind them, without an account.',
  },
];
