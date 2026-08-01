import Link from 'next/link';

import {
  Card,
  CardBody,
  CardHeader,
  Stat,
  StatGroup,
  buttonClasses,
} from '@/components/ui';
import { formatDurationMinutes, formatPct } from '@/lib/format';
import {
  domainLabel,
  type CapturedItemView,
  type CoverageSnapshot,
  type GapView,
} from '@/features/interview/client';

interface SessionSummaryProps {
  captured: CapturedItemView[];
  coverage: CoverageSnapshot;
  gaps: GapView[];
  elapsedSeconds: number;
  turns: number;
  openConflicts: number;
}

/**
 * What the owner sees when a sitting ends.
 *
 * Counts only — nothing here computes a business metric. The readiness score
 * lives on the analysis pages, from the projections, over the facts this
 * sitting just committed.
 */
export function SessionSummary({
  captured,
  coverage,
  gaps,
  elapsedSeconds,
  turns,
  openConflicts,
}: SessionSummaryProps) {
  const scoreEligible = captured.filter((item) => item.scoreEligible).length;

  return (
    <Card elevation="raised">
      <CardHeader
        title="What this sitting got done"
        description="All of it is saved. You can stop here or carry straight on."
      />
      <CardBody>
        <StatGroup>
          <Stat label="Questions answered" value={String(turns)} />
          <Stat
            label="Things written down"
            value={String(captured.length)}
            sub={`${scoreEligible} of them count towards your score`}
          />
          <Stat
            label="Question list covered"
            value={formatPct(coverage.coveragePct, { decimals: 0 })}
            sub={`${coverage.satisfied + coverage.partial} of ${coverage.totalRequirements}`}
          />
          <Stat
            label="Time in this sitting"
            value={formatDurationMinutes(Math.round(elapsedSeconds / 60))}
          />
        </StatGroup>

        {gaps.length > 0 ? (
          <div className="mt-6">
            <h3 className="text-sm font-medium">
              Written down as things to find
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              You will not be asked these again. They become work items with a
              named next step.
            </p>
            <ul className="mt-3 space-y-2">
              {gaps.slice(0, 8).map((gap) => (
                <li
                  key={gap.intentKey}
                  className="rounded-md border border-line px-3 py-2"
                >
                  <p className="text-xs font-medium">{gap.label}</p>
                  <p className="text-2xs text-ink-muted">
                    {domainLabel(gap.domain)} · importance {gap.importance} of 5
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {openConflicts > 0 ? (
          <p className="mt-6 text-xs text-ink-muted">
            {openConflicts} answer{openConflicts === 1 ? '' : 's'} still
            disagree with something recorded earlier.{' '}
            <Link className="underline" href="/interview/conflicts">
              Sort those out
            </Link>
            .
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/analysis/readiness"
            className={buttonClasses({ variant: 'primary' })}
          >
            See what this does to your score
          </Link>
          <Link
            href="/interview/coverage"
            className={buttonClasses({ variant: 'secondary' })}
          >
            See every question
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}
