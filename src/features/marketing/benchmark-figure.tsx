import type { ReactNode } from 'react';

import { SourceNote, cx } from '@/components/ui';
import {
  formatBenchmarkPeriod,
  formatBenchmarkSource,
  type BenchmarkRecord,
} from '@/data/benchmarks';
import {
  formatMoney,
  formatMultiple,
  formatNumber,
  formatPct,
} from '@/lib/format';

/**
 * The only sanctioned way for a public page to put an external statistic on
 * screen. It takes the whole `BenchmarkRecord`, so the figure cannot be shown
 * without the source, the date it describes, and the sample size when the
 * source states one. No public page may hardcode a number in JSX.
 */

/** The bare figure, formatted according to the record's own unit. */
export function benchmarkValue(record: BenchmarkRecord): string {
  switch (record.unit) {
    case 'percent':
      return formatPct(record.value, { decimals: 0 });
    case 'money_cents':
      // `benchmarks.ts` stores money records in cents; `formatMoney` takes
      // dollars (docs/DECISIONS.md D2). Convert at the display boundary.
      return formatMoney(record.value / 100);
    case 'multiple':
      return formatMultiple(record.value);
    case 'days':
      return `${formatNumber(record.value)} days`;
    case 'months':
      return `${formatNumber(record.value)} months`;
    case 'years':
      return `${formatNumber(record.value)} years`;
    case 'count':
    default:
      return formatNumber(record.value);
  }
}

/** "BizBuySell Insight Report, January 2026, n = 9,586" */
export function benchmarkAttribution(record: BenchmarkRecord): string {
  return formatBenchmarkSource(record);
}

/**
 * The two dates that matter, kept apart: the period the figure describes, and
 * when the source published it. They are frequently not the same year.
 */
export function benchmarkPeriodLine(record: BenchmarkRecord): string {
  const describes = formatBenchmarkPeriod(record.asOf);
  const published = formatBenchmarkPeriod(record.publishedAt);

  return describes === published
    ? describes
    : `${describes}, published ${published}`;
}

export interface BenchmarkFigureProps {
  record: BenchmarkRecord;
  /** Overrides the record's own label. Keep it short. */
  label?: ReactNode;
  size?: 'md' | 'lg';
  /** Show what the figure does not establish. On by default. */
  showCaveat?: boolean;
  className?: string;
}

/** A large figure, its label, its source line, and its caveat. */
export function BenchmarkFigure({
  record,
  label,
  size = 'md',
  showCaveat = true,
  className,
}: BenchmarkFigureProps) {
  return (
    <div className={cx('min-w-0', className)}>
      <p
        data-numeric
        className={cx(
          'font-medium tracking-tight text-ink-strong',
          size === 'lg' ? 'text-4xl sm:text-5xl' : 'text-3xl',
        )}
      >
        {benchmarkValue(record)}
      </p>

      <p className="mt-1.5 text-sm text-ink">{label ?? record.label}</p>

      <SourceNote
        className="mt-2"
        source={record.source}
        asOf={benchmarkPeriodLine(record)}
        sampleSize={record.sampleSize}
      />

      {showCaveat && record.caveat ? (
        <p className="mt-1.5 text-2xs leading-relaxed text-ink-faint">
          {record.caveat}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The record's own one-sentence statement, plus attribution. Use this in prose
 * where a giant number would break the reading rhythm.
 */
export function BenchmarkStatement({
  record,
  className,
  showCaveat = false,
}: {
  record: BenchmarkRecord;
  className?: string;
  showCaveat?: boolean;
}) {
  return (
    <div className={cx('min-w-0', className)}>
      <p className="text-sm leading-relaxed text-ink">{record.statement}</p>
      <SourceNote
        className="mt-1.5"
        source={record.source}
        asOf={benchmarkPeriodLine(record)}
        sampleSize={record.sampleSize}
      />
      {showCaveat && record.caveat ? (
        <p className="mt-1 text-2xs leading-relaxed text-ink-faint">
          {record.caveat}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Two figures from two different sources, side by side.
 *
 * `benchmarks.ts` is explicit that these pairs are never to be subtracted or
 * merged — different populations, different methodologies. So each half keeps
 * its own attribution and the component renders no derived arithmetic.
 */
export function BenchmarkPair({
  pair,
  labels,
  className,
}: {
  pair: readonly [BenchmarkRecord, BenchmarkRecord];
  labels?: readonly [ReactNode, ReactNode];
  className?: string;
}) {
  return (
    <div className={cx('grid grid-cols-1 gap-6 sm:grid-cols-2', className)}>
      {pair.map((record, index) => (
        <BenchmarkFigure
          key={record.key}
          record={record}
          label={labels?.[index]}
        />
      ))}
    </div>
  );
}
