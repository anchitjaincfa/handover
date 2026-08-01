import type { Metadata } from 'next';
import Link from 'next/link';

import {
  Accordion,
  AccordionItem,
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  TBody,
  THead,
  Table,
  Td,
  Th,
  Tr,
  buttonClasses,
} from '@/components/ui';
import {
  BILLING_DISCLOSURE,
  COMPARISON_ROWS,
  DELIVERABLES,
  PLANS,
  PRICING_FAQ,
  Section,
  SectionIntro,
  type Plan,
} from '@/features/marketing';
import { formatMoney } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'The Exit Interview is $499 once, per business. Keep Current is $99 a month. Advisor seats are $1,499 a year. You own everything the interview produces.',
  alternates: { canonical: '/pricing' },
  openGraph: {
    title: 'Pricing — Handover',
    description:
      '$499 once for the exit interview, $99 a month to keep it current, $1,499 a year per advisor seat.',
    url: '/pricing',
  },
};

export default function PricingPage() {
  return (
    <>
      <Section space="roomy" aria-labelledby="pricing-heading">
        <SectionIntro
          id="pricing-heading"
          eyebrow="Pricing"
          title="Pay once for the interview. Subscribe only if you want it kept current."
          lede="Everything the interview produces is yours — the score, the facts, the nine documents — whether or not you ever sell, and whether or not you continue paying."
        />

        <Alert
          tone="info"
          title="No card is collected in this build"
          className="mt-8"
        >
          <p>{BILLING_DISCLOSURE}</p>
        </Alert>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <PlanCard key={plan.key} plan={plan} />
          ))}
        </div>

        <p className="mt-6 text-xs text-ink-faint">
          Prices are in US dollars and exclude any sales tax that may apply
          where you are.
        </p>
      </Section>

      <Section
        id="comparison"
        tone="sunken"
        aria-labelledby="comparison-heading"
      >
        <SectionIntro
          id="comparison-heading"
          eyebrow="Side by side"
          title="What each plan actually does"
          lede="Kept deliberately short. A comparison table with forty rows is a way of hiding the four that matter."
        />

        <Card className="mt-8" flush>
          <Table
            caption="Handover plan comparison"
            density="default"
            wrapperClassName="rounded-lg"
          >
            <THead>
              <Tr>
                <Th scope="col">Feature</Th>
                {PLANS.map((plan) => (
                  <Th key={plan.key} scope="col" align="center">
                    {plan.name}
                  </Th>
                ))}
              </Tr>
            </THead>
            <TBody>
              {COMPARISON_ROWS.map((row) => (
                <Tr key={row.key}>
                  <Th scope="row" className="normal-case">
                    <span className="text-sm font-normal text-ink normal-case">
                      {row.feature}
                    </span>
                  </Th>
                  {PLANS.map((plan) => {
                    const value = row.values[plan.key];

                    return (
                      <Td key={plan.key} align="center">
                        {value === true ? (
                          <>
                            <span aria-hidden="true" className="text-accent">
                              &#10003;
                            </span>
                            <span className="sr-only">Included</span>
                          </>
                        ) : value === false ? (
                          <>
                            <span aria-hidden="true" className="text-ink-faint">
                              &ndash;
                            </span>
                            <span className="sr-only">Not included</span>
                          </>
                        ) : (
                          <span className="text-xs text-ink-muted">{value}</span>
                        )}
                      </Td>
                    );
                  })}
                </Tr>
              ))}
            </TBody>
          </Table>
        </Card>
      </Section>

      <Section id="included" aria-labelledby="included-heading">
        <SectionIntro
          id="included-heading"
          eyebrow="What is included"
          title="Every plan, line by line"
        />

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <Card key={plan.key}>
              <CardHeader
                level={3}
                title={plan.name}
                description={plan.audience}
              />
              <CardBody>
                <ul className="space-y-2.5 text-sm text-ink">
                  {plan.includes.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent"
                      />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 border-t border-line pt-4">
                  <h4 className="text-2xs font-semibold tracking-[0.09em] text-ink-faint uppercase">
                    What it is not
                  </h4>
                  <ul className="mt-2 space-y-2 text-xs text-ink-muted">
                    {plan.excludes.map((item) => (
                      <li key={item} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>

        <Card className="mt-8">
          <CardHeader
            level={3}
            title="The nine documents in the Exit Interview"
            description="Produced from your own answers, versioned, printable, and cited back to the sentence each claim came from."
          />
          <CardBody>
            <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              {DELIVERABLES.map((deliverable) => (
                <div key={deliverable.key}>
                  <h4 className="text-sm font-medium text-ink-strong">
                    {deliverable.name}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {deliverable.description}
                  </p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </Section>

      <Section id="pricing-faq" tone="sunken" aria-labelledby="pricing-faq-heading">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionIntro
              id="pricing-faq-heading"
              eyebrow="Refunds, ownership, renewals"
              title="Questions about the money and your data"
            />

            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                href="/scorecard"
                className={buttonClasses({ variant: 'secondary' })}
              >
                Try the free scorecard first
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8">
            <Card>
              <CardBody>
                <Accordion>
                  {PRICING_FAQ.map((entry) => (
                    <AccordionItem
                      key={entry.key}
                      title={entry.question}
                      group="pricing-faq"
                    >
                      <p className="measure leading-relaxed text-ink-muted">
                        {entry.answer}
                      </p>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardBody>
            </Card>
          </div>
        </div>
      </Section>

      <Section space="default" divided={false} aria-labelledby="pricing-cta-heading">
        <Card elevation="raised">
          <CardBody padding="roomy">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div className="measure">
                <h2 id="pricing-cta-heading" className="text-xl">
                  Not sure yet
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Take the twelve-question scorecard, or read the finished
                  documents for the demo business. Both are free, and neither
                  needs an account.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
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
            </div>
          </CardBody>
        </Card>
      </Section>
    </>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  return (
    <Card
      elevation={plan.recommended ? 'raised' : 'flat'}
      className="flex flex-col"
    >
      <CardBody padding="roomy" className="flex h-full flex-col">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-base">{plan.name}</h2>
          {plan.recommended ? <Badge tone="positive">Start here</Badge> : null}
        </div>

        <p className="mt-1 text-xs text-ink-muted">{plan.audience}</p>

        <p
          data-numeric
          className="mt-5 text-4xl font-medium tracking-tight text-ink-strong"
        >
          {formatMoney(plan.price)}
        </p>
        <p className="mt-1 text-xs text-ink-muted">{plan.periodLabel}</p>

        <p className="mt-4 text-sm leading-relaxed text-ink-muted">
          {plan.summary}
        </p>

        {plan.requiresInterview ? (
          <p className="mt-3 text-xs text-caution-ink">
            Requires a completed Exit Interview.
          </p>
        ) : null}

        <div className="mt-auto pt-6">
          <Link
            href={plan.ctaHref}
            className={buttonClasses({
              variant: plan.recommended ? 'primary' : 'secondary',
              block: true,
            })}
          >
            {plan.ctaLabel}
          </Link>
          <p className="mt-2 text-center text-2xs text-ink-faint">
            Takes you to sign in. No card, no charge.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}
