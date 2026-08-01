import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  Badge,
  EvidenceBadge,
  EvidenceLegend,
  cx,
} from '@/components/ui';
import { formatDate, formatRatioAsPct, humanizeKey } from '@/lib/format';

import {
  traceFactLabel,
  weakestGrade,
  type TraceFact,
  type TraceRecord,
} from '../trace';

/**
 * Score traceability — the interface side.
 *
 * Everything here is a Server Component built on `<details>`, deliberately:
 * provenance has to work without JavaScript, has to survive a print, and has
 * to be droppable into any table cell any other feature owns.
 *
 * Three shapes, same panel underneath:
 *   - `TracedFigure`  — a headline number with its own disclosure.
 *   - `TraceDisclosure` — a small "why" affordance for dense tables.
 *   - `TracePanel`    — the body alone, for a Drawer or a print route.
 */

// ---------------------------------------------------------------------------
// TracePanel
// ---------------------------------------------------------------------------

export function TracePanel({
  record,
  compact = false,
  className,
}: {
  record: TraceRecord;
  /** Drops the legend and tightens the spacing for in-table use. */
  compact?: boolean;
  className?: string;
}) {
  const weakest = weakestGrade(record.facts);
  const missing = record.missing ?? [];
  const unresolved = record.unresolvedFactIds ?? [];

  return (
    <div
      data-print="block"
      className={cx(
        'rounded-md border border-line bg-surface-sunken',
        compact ? 'px-3 py-3' : 'px-4 py-4',
        className,
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-2xs font-semibold tracking-wide text-ink-muted uppercase">
          Where {record.label} comes from
        </p>
        <p data-numeric="" className="text-sm font-medium text-ink-strong">
          {record.display}
        </p>
      </div>

      {record.method ? (
        <p className="measure mt-2 text-xs text-ink-muted">{record.method}</p>
      ) : null}

      {record.provisional ? (
        <p className="mt-2 text-xs text-caution-ink">
          This figure is provisional. It is calculated on the evidence gathered
          so far, and it will move as more of the file is answered.
        </p>
      ) : null}

      {record.facts.length > 0 ? (
        <ul className="mt-3 space-y-2.5">
          {record.facts.map((fact) => (
            <li key={fact.id}>
              <TraceFactRow fact={fact} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-ink-muted">
          No canonical fact is recorded behind this figure yet. Until one is,
          treat the number as a placeholder rather than as evidence.
        </p>
      )}

      {missing.length > 0 ? (
        <div className="mt-3 border-t border-line pt-3">
          <p className="text-2xs font-semibold tracking-wide text-ink-muted uppercase">
            Still missing
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
            {missing.map((key) => (
              <li key={key} className="text-xs text-ink-muted">
                {humanizeKey(key)}
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-2xs text-ink-faint">
            A missing answer is never scored as a zero. It reduces how much of
            the score we can publish, not the score itself.
          </p>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-ink-faint">
          {record.projection ? (
            <span>
              Calculated by {record.projection.key} v{record.projection.version}
            </span>
          ) : (
            <span>Recorded directly from an answer or a document</span>
          )}
          {record.computedAt ? (
            <span>Last calculated {formatDate(record.computedAt, 'medium')}</span>
          ) : null}
          {weakest ? (
            <span className="inline-flex items-center gap-1.5">
              Weakest input
              <EvidenceBadge grade={weakest} />
            </span>
          ) : null}
          {unresolved.length > 0 ? (
            <span>
              {unresolved.length} further input
              {unresolved.length === 1 ? '' : 's'} not shown here
            </span>
          ) : null}
        </div>

        {record.href ? (
          <Link
            href={record.href}
            className="text-xs font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
          >
            {record.hrefLabel ?? 'Open the full analysis'}
          </Link>
        ) : null}
      </div>

      {compact ? null : (
        <EvidenceLegend className="mt-3 border-t border-line pt-3" />
      )}
    </div>
  );
}

function TraceFactRow({ fact }: { fact: TraceFact }) {
  return (
    <div className="rounded-sm border border-line bg-surface px-3 py-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 text-xs font-medium text-ink-strong">
          {traceFactLabel(fact)}
          {fact.subject ? (
            <span className="font-normal text-ink-muted"> · {fact.subject}</span>
          ) : null}
        </span>
        <span
          data-numeric=""
          className="shrink-0 text-xs font-medium text-ink-strong"
        >
          {fact.display}
        </span>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-ink-faint">
        <EvidenceBadge grade={fact.grade} variant="full" asOf={fact.asOf} />
        <span className="font-mono">{fact.factKey}</span>
        {typeof fact.confidence === 'number' ? (
          <span>Confidence {formatRatioAsPct(fact.confidence)}</span>
        ) : null}
      </div>

      {fact.quote ? (
        <blockquote className="mt-2 border-l-2 border-accent/40 pl-3 text-xs leading-relaxed text-ink italic">
          &ldquo;{fact.quote}&rdquo;
          <cite className="mt-1 block text-2xs text-ink-faint not-italic">
            {[
              fact.quoteSource ?? 'Exit interview',
              fact.quoteDate ? formatDate(fact.quoteDate, 'medium') : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </cite>
        </blockquote>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TraceDisclosure — the small affordance
// ---------------------------------------------------------------------------

export function TraceDisclosure({
  record,
  label = 'Where this comes from',
  compact = true,
  className,
}: {
  record: TraceRecord;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <details className={cx('group/tr', className)}>
      <summary
        className={cx(
          'inline-flex cursor-pointer list-none items-center gap-1 rounded-xs text-2xs font-medium text-ink-faint',
          'marker:hidden hover:text-accent [&::-webkit-details-marker]:hidden',
        )}
      >
        <svg
          viewBox="0 0 12 12"
          aria-hidden="true"
          className="h-3 w-3 shrink-0 transition-transform duration-150 group-open/tr:rotate-90"
          fill="none"
        >
          <path
            d="M4.5 2.5 8 6l-3.5 3.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {label}
      </summary>

      <TracePanel record={record} compact={compact} className="mt-2" />
    </details>
  );
}

// ---------------------------------------------------------------------------
// TracedFigure — a headline number that explains itself
// ---------------------------------------------------------------------------

const FIGURE_SIZE = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-4xl',
} as const;

export function TracedFigure({
  record,
  size = 'md',
  sub,
  badge,
  className,
}: {
  record: TraceRecord;
  size?: 'sm' | 'md' | 'lg';
  sub?: ReactNode;
  /** A Badge rendered beside the label — "Provisional", "Stale", etc. */
  badge?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('min-w-0', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
          {record.label}
        </span>
        {badge}
      </div>

      <p
        data-numeric=""
        className={cx(
          'mt-1 font-medium tracking-tight text-ink-strong',
          FIGURE_SIZE[size],
        )}
      >
        {record.display}
      </p>

      {sub ? <p className="mt-1 text-xs text-ink-muted">{sub}</p> : null}

      <TraceDisclosure record={record} className="mt-2" />
    </div>
  );
}

/**
 * A one-line provenance summary for places with no room to expand — a table
 * cell, a chart footer. Says how strong the evidence is and nothing else.
 */
export function TraceStrength({
  record,
  className,
}: {
  record: TraceRecord;
  className?: string;
}) {
  const weakest = weakestGrade(record.facts);

  if (!weakest) {
    return (
      <Badge tone="caution" className={className}>
        No evidence recorded
      </Badge>
    );
  }

  return (
    <span className={cx('inline-flex items-center gap-1.5', className)}>
      <EvidenceBadge grade={weakest} />
      <span className="text-2xs text-ink-faint">
        {record.facts.length} fact{record.facts.length === 1 ? '' : 's'} behind
        this
      </span>
    </span>
  );
}
