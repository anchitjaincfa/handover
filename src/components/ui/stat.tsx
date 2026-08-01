import type { HTMLAttributes, ReactNode } from 'react';

import { cx } from './cx';
import { TONE_TEXT, type Tone } from './tone';

export type TrendDirection = 'up' | 'down' | 'flat';

export interface StatTrend {
  direction: TrendDirection;
  /** Already-formatted magnitude, e.g. "+4.2 pts" or "$18,400". */
  label: string;
  /**
   * Whether this movement is good news. Up is not always good — owner hours
   * going up is bad, recurring revenue going up is good.
   */
  sentiment?: 'positive' | 'negative' | 'neutral';
  /** e.g. "vs. last refresh". */
  comparison?: string;
}

export interface StatProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  label: ReactNode;
  /** Pre-formatted. Use `formatMoney` / `formatPct` — never raw numbers. */
  value: ReactNode;
  sub?: ReactNode;
  trend?: StatTrend;
  tone?: Tone;
  size?: 'sm' | 'md' | 'lg';
  /** Slot for an EvidenceBadge or a provenance affordance. */
  meta?: ReactNode;
  align?: 'start' | 'end';
}

const VALUE_SIZE = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-4xl',
} as const;

export function Stat({
  label,
  value,
  sub,
  trend,
  tone = 'neutral',
  size = 'md',
  meta,
  align = 'start',
  className,
  ...rest
}: StatProps) {
  return (
    <div
      {...rest}
      className={cx(
        'flex min-w-0 flex-col gap-1',
        align === 'end' && 'items-end text-right',
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
          {label}
        </span>
        {meta}
      </div>

      <span
        data-numeric=""
        className={cx(
          'font-medium tracking-tight',
          VALUE_SIZE[size],
          tone === 'neutral' ? 'text-ink-strong' : TONE_TEXT[tone],
        )}
      >
        {value}
      </span>

      {trend ? <StatTrendLine {...trend} /> : null}

      {sub ? <span className="text-xs text-ink-muted">{sub}</span> : null}
    </div>
  );
}

function StatTrendLine({
  direction,
  label,
  sentiment = 'neutral',
  comparison,
}: StatTrend) {
  const toneClass =
    sentiment === 'positive'
      ? 'text-accent'
      : sentiment === 'negative'
        ? 'text-critical'
        : 'text-ink-muted';

  return (
    <span className={cx('inline-flex items-center gap-1 text-xs', toneClass)}>
      <TrendGlyph direction={direction} />
      <span data-numeric="">{label}</span>
      {comparison ? (
        <span className="text-ink-faint">{comparison}</span>
      ) : null}
    </span>
  );
}

function TrendGlyph({ direction }: { direction: TrendDirection }) {
  if (direction === 'flat') {
    return (
      <svg viewBox="0 0 10 10" aria-hidden="true" className="h-2.5 w-2.5">
        <path d="M1 5h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" className="h-2.5 w-2.5">
      <path
        d={direction === 'up' ? 'M5 8.5V1.5M5 1.5 1.8 4.7M5 1.5l3.2 3.2' : 'M5 1.5v7M5 8.5 1.8 5.3M5 8.5l3.2-3.2'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/** A row of Stats with hairline dividers. Responsive down to one column. */
export function StatGroup({
  columns = 4,
  className,
  children,
  ...rest
}: { columns?: 2 | 3 | 4 | 5 } & HTMLAttributes<HTMLDivElement>) {
  const gridClass =
    columns === 2
      ? 'sm:grid-cols-2'
      : columns === 3
        ? 'sm:grid-cols-2 lg:grid-cols-3'
        : columns === 5
          ? 'sm:grid-cols-2 lg:grid-cols-5'
          : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div
      {...rest}
      className={cx(
        'grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line',
        gridClass,
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A single cell inside a StatGroup — supplies the surface behind the hairline. */
export function StatCell({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx('bg-surface px-5 py-4', className)}>
      {children}
    </div>
  );
}
