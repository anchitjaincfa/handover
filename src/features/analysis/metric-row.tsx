import { Badge, EvidenceBadge, ProvenanceQuote, cx } from '@/components/ui';
import { UNKNOWN_DISPLAY, formatPct } from '@/lib/format';
import type { AnalysisSnapshot, MetricScoreDetail } from '@/projections';
import { quotesForFacts } from '@/projections';

/**
 * One banded metric, shown the way a buyer would read it: the figure, where
 * it falls on the ladder, the facts underneath, and what would move it.
 *
 * A metric with no answer renders as "Not established", never as zero. That
 * distinction is the whole reason the score has two numbers.
 */

function formatMetricValue(metric: MetricScoreDetail): string {
  if (metric.value === null) return UNKNOWN_DISPLAY;

  switch (metric.definition.band.unit) {
    case 'percent':
      return formatPct(metric.value);
    case 'hours':
      return `${metric.value} hrs/week`;
    case 'days':
      return `${Math.round(metric.value)} days`;
    case 'years':
      return `${metric.value} years`;
    case 'ratio':
      return metric.value.toFixed(2);
    case 'index':
    case 'count':
    default:
      return String(Math.round(metric.value));
  }
}

function pointsTone(points: number | null) {
  if (points === null) return 'neutral' as const;
  if (points >= 75) return 'positive' as const;
  if (points >= 50) return 'info' as const;
  if (points >= 25) return 'caution' as const;
  return 'critical' as const;
}

/** The five rungs, with the business's own position marked. */
export function BandLadderStrip({ metric }: { metric: MetricScoreDetail }) {
  const rungs = [...metric.definition.band.rungs].sort(
    (a, b) => a.points - b.points,
  );

  return (
    <ol className="mt-3 space-y-1">
      {rungs.map((rung) => {
        const here = metric.placement?.points === rung.points;

        return (
          <li
            key={rung.points}
            className={cx(
              'flex items-baseline justify-between gap-3 rounded-sm px-2 py-1 text-xs',
              here
                ? 'bg-surface-sunken font-medium text-ink-strong'
                : 'text-ink-muted',
            )}
          >
            <span className="min-w-0 truncate">
              {here ? 'You are here: ' : ''}
              {rung.label}
            </span>
            <span data-numeric="" className="shrink-0">
              {rung.points}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export interface MetricRowProps {
  metric: MetricScoreDetail;
  snapshot: AnalysisSnapshot;
  /** Show the full band ladder underneath. Off in dense lists. */
  showLadder?: boolean;
}

export function MetricRow({
  metric,
  snapshot,
  showLadder = true,
}: MetricRowProps) {
  const quotes = quotesForFacts(snapshot, metric.factIds);
  const facts = metric.factIds
    .map((id) => snapshot.factById(id))
    .filter((fact): fact is NonNullable<typeof fact> => fact !== undefined);

  return (
    <div className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h4 className="text-sm font-medium text-ink-strong">
          {metric.definition.label}
        </h4>

        <div className="flex items-center gap-3">
          <span
            data-numeric=""
            className={cx(
              'text-sm font-medium',
              metric.value === null ? 'text-ink-faint' : 'text-ink-strong',
            )}
          >
            {formatMetricValue(metric)}
          </span>
          <Badge tone={pointsTone(metric.points)} size="sm">
            {metric.points === null ? 'Not scored' : `${metric.points} / 100`}
          </Badge>
          <span className="text-2xs text-ink-faint">
            weight <span data-numeric="">{metric.weight}</span>
          </span>
        </div>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
        {metric.rationale}
      </p>

      <p className="mt-1.5 text-xs leading-relaxed text-ink">
        <span className="text-ink-muted">Why a buyer asks: </span>
        {metric.definition.buyerReason}
      </p>

      {metric.unavailable ? (
        <p className="mt-1.5 text-xs text-ink-muted">
          <span className="text-ink-faint">Still needed: </span>
          {metric.missingInputs.join(', ')}
        </p>
      ) : null}

      {quotes.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {quotes.slice(0, 2).map((quote) => (
            <ProvenanceQuote
              key={`${quote.factId}-${quote.quote.slice(0, 12)}`}
              quote={quote.quote}
              source={quote.source}
              sourceDate={quote.sourceDate}
              grade={quote.evidenceGrade}
              supports={metric.definition.label}
            >
              <span className="text-2xs underline decoration-dotted">
                What you told us
              </span>
            </ProvenanceQuote>
          ))}
        </div>
      ) : null}

      {facts.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="text-2xs text-ink-faint">
            Behind this figure:{' '}
            <span data-numeric="">{metric.factIds.length}</span>{' '}
            {metric.factIds.length === 1 ? 'answer' : 'answers'}
          </span>
          {facts.slice(0, 4).map((fact) => (
            <EvidenceBadge
              key={fact.id}
              grade={fact.status === 'disputed' ? 'disputed' : fact.evidenceGrade}
            />
          ))}
        </div>
      ) : null}

      {showLadder ? <BandLadderStrip metric={metric} /> : null}
    </div>
  );
}
