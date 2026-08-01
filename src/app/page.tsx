import type { Metadata } from 'next';
import Link from 'next/link';

import {
  Accordion,
  AccordionItem,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EvidenceBadge,
  ProvenanceQuote,
  ScoreDial,
  SourceNote,
  buttonClasses,
} from '@/components/ui';
import {
  BENCHMARKS,
  FINANCING_GAP_PAIR,
  PREPARATION_GAP_PAIR,
} from '@/data/benchmarks';
import {
  AUDIENCES,
  BenchmarkFigure,
  BenchmarkStatement,
  CardGrid,
  DEAL_KILLERS,
  DELIVERABLES,
  DEMO_OWNER_DEPENDENCY_ITEM,
  DEMO_PEEK,
  DEMO_PROVENANCE_QUOTE,
  Eyebrow,
  HOW_IT_WORKS,
  LANDING_FAQ,
  LiquidityGapChart,
  MarketingShell,
  PLANS,
  Section,
  SectionIntro,
  benchmarkPeriodLine,
} from '@/features/marketing';
import {
  formatCompactMoney,
  formatCount,
  formatMoney,
  formatPct,
} from '@/lib/format';

export const metadata: Metadata = {
  title: 'Handover — the exit interview that turns a business into a playbook',
  description:
    'Most small businesses listed for sale never sell. Handover interviews you the way a buyer would, scores how ready your business is to change hands, and writes the documents a buyer will ask for.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Handover — the exit interview that turns a business into a playbook',
    description:
      'An exit-readiness assessment and buyer-ready operating playbook for owners of established US small businesses. Free 12-question scorecard, no account needed.',
    url: '/',
  },
};

const NEVER_SELL = BENCHMARKS.listed_businesses_never_sell_pct;

export default function HomePage() {
  return (
    <MarketingShell>
      <Hero />
      <DealKillers />
      <MarketReality />
      <HowItWorks />
      <ProductPeek />
      <WhoItIsFor />
      <Deliverables />
      <PricingSummary />
      <Faq />
    </MarketingShell>
  );
}

// ---------------------------------------------------------------------------

function Hero() {
  return (
    <Section space="roomy" aria-labelledby="hero-heading">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <Eyebrow>Exit readiness for established small businesses</Eyebrow>

          <h1
            id="hero-heading"
            className="mt-4 text-3xl leading-tight text-balance sm:text-4xl lg:text-5xl"
          >
            Find out whether your business can be sold without you in it.
          </h1>

          <p className="measure mt-5 text-lg leading-relaxed text-ink-muted">
            Handover interviews you the way a buyer would, scores how ready the
            business really is to change hands, and turns what is in your head
            into a playbook a stranger could run it from.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/scorecard"
              className={buttonClasses({ variant: 'primary', size: 'lg' })}
            >
              Get your readiness score
            </Link>
            <Link
              href="/demo"
              className={buttonClasses({ variant: 'secondary', size: 'lg' })}
            >
              Try the demo
            </Link>
          </div>

          <p className="mt-4 text-sm text-ink-muted">
            Twelve questions, about five minutes. No account, nothing to
            install, and nothing is sent anywhere.
          </p>
        </div>

        <div className="lg:col-span-5">
          <Card elevation="raised" className="h-full">
            <CardBody padding="roomy">
              <BenchmarkFigure record={NEVER_SELL} size="lg" />

              <p className="mt-6 border-t border-line pt-5 text-sm leading-relaxed text-ink">
                They fail for three reasons, and they are the same three every
                time: the business depends on the owner, the financials are
                messy, and the revenue is unpredictable.
              </p>

              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                All three are fixable. None of them is fixable in the six weeks
                after a buyer finds them.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------

function DealKillers() {
  return (
    <Section id="deal-killers" tone="sunken" aria-labelledby="deal-killers-heading">
      <SectionIntro
        id="deal-killers-heading"
        eyebrow="The three deal-killers"
        title="Why a business that makes money still does not sell"
        lede="A buyer is not evaluating whether the business is good. They are evaluating whether it keeps working after you hand over the keys. These are the three answers that decide it."
      />

      <div className="mt-10 space-y-4">
        {DEAL_KILLERS.map((killer, index) => (
          <Card key={killer.key}>
            <CardBody padding="roomy">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <div className="flex items-baseline gap-3">
                    <span
                      data-numeric
                      aria-hidden="true"
                      className="text-2xs font-semibold text-ink-faint"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-xl">{killer.title}</h3>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {killer.symptom}
                  </p>
                </div>

                <div className="lg:col-span-7">
                  <div className="rounded-md border border-line bg-surface-sunken px-4 py-3.5">
                    <Eyebrow>What the buyer sees</Eyebrow>
                    <p className="mt-2 text-sm leading-relaxed text-ink">
                      {killer.buyerView}
                    </p>
                  </div>

                  <div className="mt-4 px-4">
                    <Eyebrow>What Handover does about it</Eyebrow>
                    <p className="mt-2 text-sm leading-relaxed text-ink">
                      {killer.response}
                    </p>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------

function MarketReality() {
  return (
    <Section id="market" aria-labelledby="market-heading">
      <SectionIntro
        id="market-heading"
        eyebrow="The market you are selling into"
        title="A great many businesses need a buyer. Very few of them find one."
        lede="These are two separate published figures, from two separate sources, measuring two different things. Read them side by side and the shape of the problem is hard to miss."
      />

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LiquidityGapChart />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader
              level={3}
              title="Owners are further behind than they think"
              description="Both figures come from the same survey, in the same quarter."
            />
            <CardBody>
              <div className="space-y-5">
                {PREPARATION_GAP_PAIR.map((record) => (
                  <BenchmarkStatement key={record.key} record={record} />
                ))}
              </div>
              <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-ink-muted">
                Having a plan and knowing what the business is worth are not the
                same thing. Most plans are a date and a number the owner would
                like.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              level={3}
              title="And the financing expectation does not match"
              description="Buyers and sellers, surveyed at the same time."
            />
            <CardBody>
              <div className="space-y-5">
                {FINANCING_GAP_PAIR.map((record) => (
                  <BenchmarkStatement key={record.key} record={record} />
                ))}
              </div>
              <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-ink-muted">
                If you will not carry any of the price yourself, most of the
                people looking cannot buy your business. That is worth knowing
                before you list it, not after.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------

function HowItWorks() {
  return (
    <Section id="how-it-works" tone="sunken" aria-labelledby="how-it-works-heading">
      <SectionIntro
        id="how-it-works-heading"
        eyebrow="How it works"
        title="Interview, facts, score, playbook"
        lede="Four steps, in that order, and nothing skips ahead. The score cannot move until the facts change, and the documents cannot say anything the facts do not support."
      />

      <ol className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-4">
        {HOW_IT_WORKS.map((step) => (
          <li key={step.key}>
            <Card className="h-full">
              <CardBody padding="roomy" className="flex h-full flex-col">
                <div className="flex items-center gap-3">
                  <span
                    data-numeric
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent-soft text-xs font-medium text-accent-ink"
                  >
                    {step.ordinal}
                  </span>
                  <span className="text-2xs tracking-wide text-ink-faint uppercase">
                    Step {step.ordinal}
                  </span>
                </div>

                <h3 className="mt-4 text-base leading-snug">{step.title}</h3>

                <p className="mt-2 text-xs text-ink-faint">{step.duration}</p>

                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  {step.body}
                </p>

                <p className="mt-auto border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">
                  {step.detail}
                </p>
              </CardBody>
            </Card>
          </li>
        ))}
      </ol>
    </Section>
  );
}

// ---------------------------------------------------------------------------

function ProductPeek() {
  return (
    <Section id="peek" aria-labelledby="peek-heading">
      <SectionIntro
        id="peek-heading"
        eyebrow="A look at the real thing"
        title="What it looks like when the interview is done"
        lede={`Cascade Pest Control is the worked example that ships with Handover — ${formatCount(
          DEMO_PEEK.yearsOwned,
          'year',
        )} old, ${formatCount(
          DEMO_PEEK.employeeCount,
          'employee',
        )}, ${formatCompactMoney(
          DEMO_PEEK.ttmRevenue,
        )} of revenue, and a full set of the problems this product exists to find. Everything below is taken straight from it.`}
      />

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Card elevation="raised" className="h-full">
            <CardBody padding="roomy" className="flex h-full flex-col items-center text-center">
              <ScoreDial
                score={DEMO_PEEK.readinessScore}
                size="md"
                caption={`${DEMO_PEEK.businessName}, ${DEMO_PEEK.location}`}
              />

              <p className="mt-6 text-sm leading-relaxed text-ink-muted">
                Sellable, but not on the owner&rsquo;s terms. The business will
                find a buyer. The buyer will set the price, the structure and
                the length of the transition.
              </p>

              <Link
                href={DEMO_PEEK.href}
                className={buttonClasses({
                  variant: 'secondary',
                  size: 'sm',
                  className: 'mt-6',
                })}
              >
                Open the full demo
              </Link>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader
              level={3}
              title="One item from the owner-dependency map"
              actions={<Badge tone="critical">Critical</Badge>}
            />
            <CardBody>
              <p className="text-sm font-medium text-ink-strong">
                {DEMO_OWNER_DEPENDENCY_ITEM.title}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                {DEMO_OWNER_DEPENDENCY_ITEM.consequence}
              </p>
              <SourceNote
                className="mt-4"
                source={`${DEMO_PEEK.businessName} demo — owner dependency`}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              level={3}
              title="And the sentence behind a number"
              description="Every figure in Handover can be opened up to show the answer it came from."
            />
            <CardBody>
              <p className="text-sm leading-relaxed text-ink">
                The largest customer is{' '}
                <span data-numeric className="font-medium text-ink-strong">
                  {formatPct(DEMO_PEEK.topCustomerRevenuePct)}
                </span>{' '}
                of revenue, on no written agreement at all.
              </p>

              <div className="mt-4 rounded-md border-l-2 border-accent/40 bg-surface-sunken px-4 py-3.5">
                <blockquote className="text-sm leading-relaxed text-ink italic">
                  &ldquo;{DEMO_PROVENANCE_QUOTE.quote}&rdquo;
                </blockquote>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-2xs text-ink-faint">
                  <cite className="not-italic">
                    {DEMO_PROVENANCE_QUOTE.speaker} ·{' '}
                    {DEMO_PROVENANCE_QUOTE.source}
                  </cite>
                  <EvidenceBadge
                    grade={DEMO_PROVENANCE_QUOTE.grade}
                    explain={false}
                  />
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                {DEMO_PROVENANCE_QUOTE.supports}
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
                <span>This is what the affordance looks like in the product:</span>
                <ProvenanceQuote
                  quote={DEMO_PROVENANCE_QUOTE.quote}
                  speaker={DEMO_PROVENANCE_QUOTE.speaker}
                  source={DEMO_PROVENANCE_QUOTE.source}
                  grade={DEMO_PROVENANCE_QUOTE.grade}
                  supports={DEMO_PROVENANCE_QUOTE.supports}
                />
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <p className="mt-8 measure text-xs leading-relaxed text-ink-faint">
        Cascade Pest Control is a complete demo business built for this product,
        not a customer. Its financials reconcile line by line across three years
        and it is the same data the live demo runs on. Figures shown here are
        that business&rsquo;s own; published market statistics on this page are
        cited separately, above.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------

function WhoItIsFor() {
  return (
    <Section id="who-its-for" tone="sunken" aria-labelledby="who-heading">
      <SectionIntro
        id="who-heading"
        eyebrow="Who it is for"
        title="Three people are usually in the room"
        lede="The owner who is thinking about stopping, the broker who has to sell it, and the accountant who has to defend the numbers. They need the same facts, presented differently."
      />

      <CardGrid className="mt-10">
        {AUDIENCES.map((audience) => (
          <Card key={audience.key} className="flex flex-col">
            <CardBody padding="roomy" className="flex h-full flex-col">
              <h3 className="text-base">{audience.who}</h3>

              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {audience.situation}
              </p>

              <p className="mt-3 border-t border-line pt-3 text-sm leading-relaxed text-ink">
                {audience.value}
              </p>

              <Link
                href={audience.ctaHref}
                className={buttonClasses({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'mt-5 self-start',
                })}
              >
                {audience.ctaLabel}
              </Link>
            </CardBody>
          </Card>
        ))}
      </CardGrid>
    </Section>
  );
}

// ---------------------------------------------------------------------------

function Deliverables() {
  return (
    <Section id="deliverables" aria-labelledby="deliverables-heading">
      <SectionIntro
        id="deliverables-heading"
        eyebrow="What you get"
        title="Nine documents, and every claim in them is traceable"
        lede="Not a report. The actual set of things a buyer, a lender and your own advisors will ask for, written from your answers and cross-referenced back to them."
      />

      <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {DELIVERABLES.map((deliverable) => (
          <div key={deliverable.key} className="border-t border-line pt-4">
            <h3 className="text-sm font-medium text-ink-strong">
              {deliverable.name}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              {deliverable.description}
            </p>
          </div>
        ))}
      </div>

      <p className="measure mt-8 text-sm leading-relaxed text-ink-muted">
        Every document prints properly, every version is kept, and you can share
        any of them at a specific disclosure stage — teaser, after an NDA, after
        a letter of intent — with a passcode, an expiry date and a log of who
        opened it.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------

function PricingSummary() {
  return (
    <Section id="pricing" tone="sunken" aria-labelledby="pricing-heading">
      <SectionIntro
        id="pricing-heading"
        eyebrow="Pricing"
        title="One price for the interview. A subscription only if you want it kept current."
        lede="You own everything the interview produces, whether or not you ever sell, and whether or not you continue."
      />

      <CardGrid className="mt-10">
        {PLANS.map((plan) => (
          <Card
            key={plan.key}
            elevation={plan.recommended ? 'raised' : 'flat'}
            className="flex flex-col"
          >
            <CardBody padding="roomy" className="flex h-full flex-col">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-base">{plan.name}</h3>
                {plan.recommended ? (
                  <Badge tone="positive">Start here</Badge>
                ) : null}
              </div>

              <p
                data-numeric
                className="mt-4 text-3xl font-medium tracking-tight text-ink-strong"
              >
                {formatMoney(plan.price)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">{plan.periodLabel}</p>

              <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                {plan.summary}
              </p>

              <Link
                href="/pricing"
                className={buttonClasses({
                  variant: plan.recommended ? 'primary' : 'secondary',
                  size: 'sm',
                  className: 'mt-6 self-start',
                })}
              >
                What is included
              </Link>
            </CardBody>
          </Card>
        ))}
      </CardGrid>

      <p className="mt-6 text-xs text-ink-faint">
        Prices in US dollars. No card is collected anywhere in this build.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------

function Faq() {
  return (
    <Section id="faq" divided={false} aria-labelledby="faq-heading">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionIntro
            id="faq-heading"
            eyebrow="Common questions"
            title="The things owners actually ask"
          />

          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/scorecard"
              className={buttonClasses({ variant: 'primary' })}
            >
              Get your readiness score
            </Link>
            <Link
              href="/demo"
              className={buttonClasses({ variant: 'secondary' })}
            >
              Try the demo
            </Link>
          </div>

          <div className="mt-8 border-t border-line pt-5">
            <BenchmarkStatement record={NEVER_SELL} showCaveat />
          </div>
        </div>

        <div className="lg:col-span-8">
          <Card>
            <CardBody>
              <Accordion>
                {LANDING_FAQ.map((entry) => (
                  <AccordionItem
                    key={entry.key}
                    title={entry.question}
                    group="landing-faq"
                  >
                    <p className="measure leading-relaxed text-ink-muted">
                      {entry.answer}
                    </p>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardBody>
          </Card>

          <p className="mt-4 text-2xs text-ink-faint">
            Market figures on this page are published third-party statistics,
            each shown with its source, the period it describes and the sample
            size when the source states one. Last checked{' '}
            {benchmarkPeriodLine(NEVER_SELL)}.
          </p>
        </div>
      </div>
    </Section>
  );
}
