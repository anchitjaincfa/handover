import Link from 'next/link';

import {
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EVIDENCE_GRADE_LABEL,
  EmptyState,
  ProgressBar,
  ScoreDial,
  scoreGrade,
  scoreLabel,
} from '@/components/ui';
import type {
  EvidenceCompletenessOutput,
  ReadinessScoreOutput,
} from '@/contracts/projections';
import { formatDate, formatNumber, formatPct } from '@/lib/format';

import type { TraceRecord } from '../trace';
import { TraceDisclosure } from './trace';

/**
 * Readiness and evidence completeness, side by side and never merged.
 *
 * Merging them would reward an owner for inventing answers and punish an
 * honest "I don't know". They measure different things:
 *   - readiness       — how sellable the business is;
 *   - completeness    — how much we actually know, and how well supported.
 */
export function ReadinessSummary({
  score,
  evidence,
  computedAt,
  scoreTrace,
  evidenceTrace,
  readinessHref,
  className,
}: {
  score: ReadinessScoreOutput | null;
  evidence: EvidenceCompletenessOutput | null;
  computedAt: string | null;
  scoreTrace?: TraceRecord | null;
  evidenceTrace?: TraceRecord | null;
  readinessHref: string;
  className?: string;
}) {
  if (!score) {
    return (
      <Card className={className}>
        <CardHeader
          title="Exit readiness"
          description="Two separate figures: how sellable the business is, and how much of it we can actually evidence."
        />
        <CardBody>
          <EmptyState
            bare
            title="Not scored yet"
            description="The readiness score appears once the interview has covered enough of the file to publish at least 70 out of the 100 points of pillar weight. Most owners reach that inside the first sitting."
          />
        </CardBody>
      </Card>
    );
  }

  const scored = score.readinessScore !== null;
  const grade = scoreGrade(score.readinessScore);
  const availablePillars = score.pillars.filter((pillar) => pillar.available);

  return (
    <Card className={className}>
      <CardHeader
        title="Exit readiness"
        description="Two separate figures. One says how sellable the business is. The other says how much of it we can evidence. They are never combined."
        actions={
          score.provisional ? (
            <Badge tone="caution" dot>
              Provisional
            </Badge>
          ) : (
            <Badge tone="positive" dot>
              Full weight published
            </Badge>
          )
        }
      />

      <CardBody padding="roomy">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-3">
            <ScoreDial
              score={score.readinessScore}
              size="lg"
              provisional={score.provisional}
              caption={
                scored
                  ? `Grade ${grade ?? '—'} · ${scoreLabel(score.readinessScore)}`
                  : 'Not enough pillar weight to publish a score yet'
              }
              showLabel={false}
            />

            {scoreTrace ? (
              <TraceDisclosure
                record={scoreTrace}
                label="What moves this number"
                className="w-full max-w-xs"
              />
            ) : null}
          </div>

          <div className="min-w-0 space-y-5">
            <EvidenceCompletenessBlock
              evidence={evidence}
              trace={evidenceTrace}
            />

            <div className="border-t border-line pt-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
                  Input coverage
                </span>
                <span data-numeric="" className="text-sm font-medium text-ink">
                  {formatPct(score.availableWeight, { decimals: 0 })} of the
                  scoring weight is available
                </span>
              </div>

              <ProgressBar
                className="mt-2"
                value={score.availableWeight}
                tone={score.availableWeight >= 100 ? 'positive' : 'caution'}
                size="md"
                label="Share of the 100 points of pillar weight that can currently be scored"
              />

              <p className="measure mt-2 text-xs text-ink-muted">
                {availablePillars.length} of {score.pillars.length} pillars have
                enough answered inputs to be scored. A pillar needs 60% of its
                metric weight before it counts, and no overall score is
                published below 70%.{' '}
                {score.provisional
                  ? 'Because some weight is still unavailable, the score above is marked provisional.'
                  : 'All eight pillars are published, so the score is not provisional.'}
              </p>

              <p className="measure mt-2 text-xs text-ink-muted">
                Missing answers are never scored as zero. They reduce how much
                of the score we are willing to publish, not the score itself.
              </p>
            </div>
          </div>
        </div>
      </CardBody>

      <CardFooter>
        <span>
          {computedAt
            ? `Last calculated ${formatDate(computedAt, 'medium')}`
            : 'Calculated on this page load from the current fact snapshot'}
        </span>
        <Link
          href={readinessHref}
          className="font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
        >
          Open the full readiness breakdown
        </Link>
      </CardFooter>
    </Card>
  );
}

function EvidenceCompletenessBlock({
  evidence,
  trace,
}: {
  evidence: EvidenceCompletenessOutput | null;
  trace?: TraceRecord | null;
}) {
  if (!evidence) {
    return (
      <div>
        <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
          Evidence completeness
        </span>
        <p className="measure mt-1.5 text-sm text-ink-muted">
          Not calculated yet. This figure appears once the interview has
          recorded its first answers, and it tracks how much of the buyer&rsquo;s
          checklist you can actually support.
        </p>
      </div>
    );
  }

  const grades = Object.entries(evidence.byGrade) as [
    keyof typeof evidence.byGrade,
    number,
  ][];

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
          Evidence completeness
        </span>
        <span data-numeric="" className="text-sm font-medium text-ink-strong">
          {formatPct(evidence.percentage, { decimals: 0 })}
        </span>
      </div>

      <ProgressBar
        className="mt-2"
        value={evidence.percentage}
        tone="info"
        size="md"
        label="Evidence completeness"
      />

      <p className="measure mt-2 text-xs text-ink-muted">
        {formatNumber(evidence.applicableRequirementCount)} things a buyer will
        ask for apply to this business.{' '}
        {formatNumber(evidence.byState.satisfied)} are answered and supported,{' '}
        {formatNumber(evidence.byState.partial)} are partly answered,{' '}
        {formatNumber(evidence.byState.missing)} have not been asked yet, and{' '}
        {formatNumber(evidence.byState.disputed)} have two answers that
        disagree.
      </p>

      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5">
        {grades.map(([grade, count]) => (
          <div key={grade} className="flex items-baseline gap-1.5">
            <dt className="text-2xs text-ink-faint">
              {EVIDENCE_GRADE_LABEL[grade]}
            </dt>
            <dd data-numeric="" className="text-xs font-medium text-ink">
              {formatNumber(count)}
            </dd>
          </div>
        ))}
      </dl>

      {trace ? <TraceDisclosure record={trace} className="mt-2.5" /> : null}
    </div>
  );
}
