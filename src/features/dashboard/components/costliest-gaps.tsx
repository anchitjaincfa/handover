import Link from 'next/link';

import {
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
} from '@/components/ui';
import type { GapRankingOutput, RankedGap } from '@/contracts/projections';
import { formatMoneyRange, formatNumber } from '@/lib/format';

import { EFFORT_LABEL, PILLAR_LABEL, WORK_TYPE_LABEL } from '../model';

/**
 * "What is costing you the most" — the top three gaps by estimated value
 * impact.
 *
 * The dollar figures are a scenario calculation from the gap projection
 * (normalized SDE multiplied by a multiple delta). They are not a valuation
 * and they are not a promise, and the card says so.
 */
export function CostliestGaps({
  gaps,
  workHref,
  className,
}: {
  gaps: GapRankingOutput | null;
  workHref: string;
  className?: string;
}) {
  const top = (gaps?.gaps ?? [])
    .filter((gap) => gap.impactHigh !== null || gap.impactLow !== null)
    .slice(0, 3);

  return (
    <Card className={className}>
      <CardHeader
        title="What is costing you the most"
        description="The three gaps with the largest effect on what a buyer will pay, ranked by the projection, not by opinion."
      />

      <CardBody padding={top.length > 0 ? 'none' : 'default'}>
        {top.length === 0 ? (
          <EmptyState
            bare
            title="No priced gaps yet"
            description="Once the interview has established your earnings and the eight pillars have inputs, Handover ranks every gap by what it is worth in enterprise value and shows the three most expensive here."
          />
        ) : (
          <ol className="divide-y divide-line">
            {top.map((gap, index) => (
              <li key={gap.key} className="px-5 py-4">
                <GapRow gap={gap} rank={index + 1} />
              </li>
            ))}
          </ol>
        )}
      </CardBody>

      <CardFooter>
        <span>
          {gaps
            ? `${formatNumber(gaps.totalOpen)} open in total · ${formatNumber(gaps.quickWins)} you could finish quickly · up to ${formatNumber(gaps.estimatedScoreLiftAvailable)} points of score available`
            : 'Gap ranking has not run yet.'}
        </span>
        <Link
          href={workHref}
          className="font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
        >
          See every gap
        </Link>
      </CardFooter>
    </Card>
  );
}

function GapRow({ gap, rank }: { gap: RankedGap; rank: number }) {
  const impact = formatMoneyRange(gap.impactLow, gap.impactHigh, {
    fallback: 'Not yet priced',
  });

  return (
    <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
      <span
        aria-hidden="true"
        data-numeric=""
        className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-surface-sunken text-2xs font-semibold text-ink-muted"
      >
        {rank}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink-strong">{gap.title}</p>
        <p className="measure mt-1 text-sm text-ink-muted">{gap.description}</p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{WORK_TYPE_LABEL[gap.workType]}</Badge>
          {gap.pillarKey ? (
            <Badge tone="neutral">{PILLAR_LABEL[gap.pillarKey]}</Badge>
          ) : null}
          <Badge tone={gap.priority <= 2 ? 'critical' : 'caution'}>
            {gap.priority <= 2 ? 'Critical' : `Priority ${gap.priority}`}
          </Badge>
          <span className="text-2xs text-ink-faint">
            {EFFORT_LABEL[gap.effort]}
          </span>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
          Estimated value
        </p>
        <p
          data-numeric=""
          className="mt-0.5 text-lg font-medium tracking-tight text-ink-strong"
        >
          {impact}
        </p>
        {gap.scoreLift !== null ? (
          <p className="mt-0.5 text-xs text-ink-muted">
            <span data-numeric="">+{formatNumber(gap.scoreLift)}</span> points
            of readiness
          </p>
        ) : null}
      </div>
    </div>
  );
}
