'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Divider,
  PillarBar,
  ScoreDial,
  buttonClasses,
  scoreLabel,
  scoreTone,
} from '@/components/ui';
import { formatPct } from '@/lib/format';

import { ScorecardEmailCapture } from './email-capture';
import { MAX_METRIC_WEIGHT_COVERAGE, type ScorecardResult } from './scoring';

/**
 * The result of the free scorecard.
 *
 * Three things it must do, in this order: give the owner a straight answer,
 * be honest about how little twelve questions can know, and make the next step
 * obvious. The band and the tone come from the shared `scoreLabel`/`scoreTone`
 * helpers, so the reading here matches the reading in the full product.
 */
export function ScorecardResultPanel({
  result,
  onReview,
  onStartOver,
}: {
  result: ScorecardResult;
  onReview: () => void;
  onStartOver: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const { overall, atRisk, pillars } = result;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <Card elevation="raised">
        <CardBody padding="roomy">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <ScoreDial
              score={overall}
              size="md"
              provisional
              caption="Estimate from 12 answers"
              className="shrink-0"
            />

            <div className="min-w-0 flex-1">
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl outline-none"
              >
                {overall === null
                  ? 'Not enough answered to give you a number'
                  : scoreLabel(overall)}
              </h2>

              {overall === null ? (
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  Too many answers were left at &ldquo;I am not sure&rdquo; to
                  put a number on this. That is not a failure of the scorecard —
                  it is the finding. A buyer will ask these same questions, and
                  &ldquo;I am not sure&rdquo; is the answer that costs the most
                  time in diligence. The pillars below still show what was
                  answered.
                </p>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  This is an estimate, and it will move. It rests on{' '}
                  <span data-numeric className="font-medium text-ink">
                    {formatPct(result.metricWeightCovered, { decimals: 0 })}
                  </span>{' '}
                  of the measurement behind a full Handover score — twelve
                  questions can reach about{' '}
                  <span data-numeric>
                    {formatPct(MAX_METRIC_WEIGHT_COVERAGE, { decimals: 0 })}
                  </span>{' '}
                  of it at best, against the 36 measures the full interview
                  works through. Treat it as a direction, not a verdict.
                </p>
              )}

              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs text-ink-muted">Answered</dt>
                  <dd data-numeric className="font-medium text-ink-strong">
                    {result.answeredCount} of {result.questionCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">
                    Answered &ldquo;not sure&rdquo;
                  </dt>
                  <dd data-numeric className="font-medium text-ink-strong">
                    {result.unsureCount}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  href="/login"
                  className={buttonClasses({ variant: 'primary' })}
                >
                  Start the full exit interview
                </Link>
                <Link
                  href="/demo"
                  className={buttonClasses({ variant: 'secondary' })}
                >
                  See a finished example
                </Link>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      <Alert tone="info" title="What this number is, and what it is not">
        <p>
          Handover never scores a missing answer as a zero, so nothing here is
          held against you for not knowing it. The full interview asks about 36
          measures across the same eight pillars, weighted the same way, and it
          will not publish a pillar at all until it knows at least 60% of it.
          This teaser reports on less than that, which is why it is labelled an
          estimate everywhere it appears.
        </p>
      </Alert>

      {atRisk.length > 0 ? (
        <section aria-labelledby="at-risk-heading">
          <h2 id="at-risk-heading" className="text-xl">
            The three that will cost you the most
          </h2>
          <p className="measure mt-2 text-sm text-ink-muted">
            Ranked by how much each one drags on the total, taking the published
            pillar weights into account — not just by which score is lowest.
          </p>

          <div className="mt-5 space-y-4">
            {atRisk.map((pillar, index) => (
              <Card key={pillar.pillarKey}>
                <CardHeader
                  level={3}
                  title={
                    <span className="flex items-center gap-2.5">
                      <span
                        data-numeric
                        aria-hidden="true"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-sunken text-xs text-ink-muted"
                      >
                        {index + 1}
                      </span>
                      {pillar.label}
                    </span>
                  }
                  actions={
                    <Badge tone={scoreTone(pillar.points)}>
                      {pillar.points === null
                        ? 'Not scored'
                        : `${Math.round(pillar.points)} / 100`}
                    </Badge>
                  }
                />
                <CardBody>
                  <p className="text-sm leading-relaxed text-ink">
                    {pillar.exitCost}
                  </p>

                  <p className="mt-3 text-xs text-ink-faint">
                    Carries{' '}
                    <span data-numeric>{pillar.publishedWeight}</span> of the
                    100 points in a Handover score. This estimate is based on{' '}
                    <span data-numeric>
                      {formatPct(pillar.inputCoverage, { decimals: 0 })}
                    </span>{' '}
                    of what the full score measures in this pillar.
                  </p>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="all-pillars-heading">
        <h2 id="all-pillars-heading" className="text-xl">
          All eight pillars
        </h2>
        <p className="measure mt-2 text-sm text-ink-muted">
          The same eight pillars and the same weights the full product uses.
        </p>

        <Card className="mt-5">
          <CardBody>
            <div className="divide-y divide-line">
              {pillars.map((pillar) => (
                <PillarBar
                  key={pillar.pillarKey}
                  label={pillar.label}
                  points={pillar.points}
                  weight={pillar.publishedWeight}
                  inputCoverage={pillar.inputCoverage / 100}
                />
              ))}
            </div>
          </CardBody>
        </Card>
      </section>

      <Card>
        <CardHeader
          level={2}
          title="What the full interview does next"
          description="The scorecard tells you roughly where you stand. It cannot tell you what to do about it."
        />
        <CardBody>
          <ul className="space-y-2.5 text-sm text-ink">
            <li>
              Works through fourteen areas of the business, one question at a
              time, and follows up where an answer is thin.
            </li>
            <li>
              Turns each answer into a specific fact with the sentence you said
              it in kept alongside it, so every number can be traced back.
            </li>
            <li>
              Produces the operating playbook, the objection pack, the diligence
              answers and a sequenced plan for what to fix first.
            </li>
            <li>
              Puts a dollar range against each gap, from your own normalized
              earnings — which is the part the scorecard genuinely cannot do,
              because it never asked what the business earns.
            </li>
          </ul>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/login"
              className={buttonClasses({ variant: 'primary' })}
            >
              Start the full exit interview
            </Link>
            <Link
              href="/pricing"
              className={buttonClasses({ variant: 'ghost' })}
            >
              See what it costs
            </Link>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody padding="roomy">
          <ScorecardEmailCapture />
        </CardBody>
      </Card>

      <Divider />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" onClick={onReview}>
          Go back and change an answer
        </Button>
        <Button variant="ghost" onClick={onStartOver}>
          Clear my answers and start over
        </Button>
      </div>
    </div>
  );
}
