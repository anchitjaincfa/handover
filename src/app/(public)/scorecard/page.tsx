import type { Metadata } from 'next';
import Link from 'next/link';

import { Card, CardBody, buttonClasses } from '@/components/ui';
import { SCORE_METRIC_KEYS } from '@/contracts/facts';
import { PILLAR_WEIGHT } from '@/contracts/projections';
import { Section, SectionIntro } from '@/features/marketing';
import {
  MAX_METRIC_WEIGHT_COVERAGE,
  PILLAR_LABEL,
  PILLAR_ORDER,
  SCORECARD_QUESTIONS,
  ScorecardFlow,
} from '@/features/scorecard';
import { formatPct } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Free exit readiness scorecard',
  description:
    'Twelve questions, about five minutes, no account. An honest estimate of how ready your business is to be sold, scored on the same eight pillars the full Handover interview uses.',
  alternates: { canonical: '/scorecard' },
  openGraph: {
    title: 'Free exit readiness scorecard — Handover',
    description:
      'Twelve questions, about five minutes, no account. Nothing is sent anywhere.',
    url: '/scorecard',
  },
};

export default function ScorecardPage() {
  return (
    <>
      <Section space="tight" aria-labelledby="scorecard-heading">
        <SectionIntro
          id="scorecard-heading"
          eyebrow="Free, no account"
          title="Exit readiness scorecard"
          lede={`${SCORECARD_QUESTIONS.length} questions about how the business actually runs. Each one is one of the ${SCORE_METRIC_KEYS.length} measures behind a full Handover score, using the same published bands — so what you get here is consistent with the real thing, just far less complete.`}
        />

        <div className="measure mt-5 space-y-2 text-sm text-ink-muted">
          <p>
            Nothing is sent anywhere. There is no account, no sign-up, and no AI
            involved — the scoring runs in your browser, and your answers stay
            in it.
          </p>
          <p>
            &ldquo;I am not sure&rdquo; is a real answer. It is recorded as
            something you do not yet know, and it is never counted as a zero.
          </p>
        </div>
      </Section>

      <Section space="roomy" tone="sunken" aria-label="The scorecard">
        <ScorecardFlow />
      </Section>

      <Section
        space="default"
        divided={false}
        aria-labelledby="scorecard-method-heading"
      >
        <SectionIntro
          id="scorecard-method-heading"
          eyebrow="How it is scored"
          title="The same eight pillars, the same weights"
          lede="No separate marketing scale. The scorecard uses the published pillar weights from the full product, and answers land on the published bands."
        />

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Card>
              <CardBody>
                <dl className="divide-y divide-line text-sm">
                  {PILLAR_ORDER.map((pillarKey) => (
                    <div
                      key={pillarKey}
                      className="flex items-baseline justify-between gap-4 py-2.5"
                    >
                      <dt className="text-ink">{PILLAR_LABEL[pillarKey]}</dt>
                      <dd
                        data-numeric
                        className="shrink-0 font-medium text-ink-strong"
                      >
                        {PILLAR_WEIGHT[pillarKey]}
                      </dd>
                    </div>
                  ))}
                  <div className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="font-medium text-ink-strong">Total</dt>
                    <dd
                      data-numeric
                      className="shrink-0 font-medium text-ink-strong"
                    >
                      100
                    </dd>
                  </div>
                </dl>
              </CardBody>
            </Card>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-ink-muted lg:col-span-7">
            <p>
              Each of the twelve questions stands in for one measure, and each
              answer lands on one of five bands: 0, 25, 50, 75 or 100. A pillar
              is the weighted average of the measures within it that you
              answered. Measures you did not answer are removed from the
              average, never scored as zero.
            </p>
            <p>
              Twelve questions can reach about{' '}
              <span data-numeric className="font-medium text-ink">
                {formatPct(MAX_METRIC_WEIGHT_COVERAGE, { decimals: 0 })}
              </span>{' '}
              of the measurement behind a full score. The full interview works
              through all <span data-numeric>{SCORE_METRIC_KEYS.length}</span>{' '}
              measures, and it refuses to publish a pillar at all
              until it knows at least 60% of it. The scorecard reports on less
              than that, which is why every number it produces is labelled an
              estimate.
            </p>
            <p>
              If you leave too much unanswered, the scorecard will decline to
              give you an overall number rather than make one up. That is the
              same rule the full product follows.
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              <Link
                href="/demo"
                className={buttonClasses({ variant: 'secondary', size: 'sm' })}
              >
                See a finished example
              </Link>
              <Link
                href="/pricing"
                className={buttonClasses({ variant: 'ghost', size: 'sm' })}
              >
                What the full interview costs
              </Link>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
