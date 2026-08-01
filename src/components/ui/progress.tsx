import type { HTMLAttributes, ReactNode } from 'react';

import { cx } from './cx';
import { TONE_FILL, TONE_VAR, type Tone } from './tone';

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

// ---------------------------------------------------------------------------
// ProgressBar
// ---------------------------------------------------------------------------

export interface ProgressBarProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 0–100. `null` renders an explicit "not measured" track. */
  value: number | null;
  tone?: Tone;
  size?: 'xs' | 'sm' | 'md';
  /** Accessible name. Required unless `aria-labelledby` is supplied. */
  label?: string;
  /** Right-aligned formatted figure shown above the track. */
  valueLabel?: ReactNode;
  /** A reference marker on the track, 0–100 (e.g. a benchmark). */
  marker?: { value: number; label: string } | null;
}

const BAR_HEIGHT = { xs: 'h-1', sm: 'h-1.5', md: 'h-2.5' } as const;

export function ProgressBar({
  value,
  tone = 'positive',
  size = 'sm',
  label,
  valueLabel,
  marker = null,
  className,
  ...rest
}: ProgressBarProps) {
  const measured = value !== null && Number.isFinite(value);
  const pct = measured ? clampPct(value) : 0;

  return (
    <div {...rest} className={cx('w-full', className)}>
      {label || valueLabel ? (
        <div className="mb-1 flex items-baseline justify-between gap-3">
          {label ? (
            <span className="truncate text-xs text-ink-muted">{label}</span>
          ) : (
            <span />
          )}
          {valueLabel ? (
            <span data-numeric="" className="text-xs font-medium text-ink">
              {valueLabel}
            </span>
          ) : null}
        </div>
      ) : null}

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={measured ? Math.round(pct) : undefined}
        aria-valuetext={measured ? `${Math.round(pct)}%` : 'Not measured'}
        className={cx(
          'relative w-full overflow-hidden rounded-full bg-viz-track',
          BAR_HEIGHT[size],
        )}
      >
        {measured ? (
          <div
            className={cx('h-full rounded-full', TONE_FILL[tone])}
            style={{ width: `${pct}%` }}
          />
        ) : (
          <div className="h-full w-full bg-[repeating-linear-gradient(135deg,var(--line)_0_4px,transparent_4px_8px)]" />
        )}

        {marker ? (
          <span
            aria-hidden="true"
            title={marker.label}
            className="absolute top-0 h-full w-px bg-ink-muted"
            style={{ left: `${clampPct(marker.value)}%` }}
          />
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ProgressRing
// ---------------------------------------------------------------------------

export interface ProgressRingProps {
  /** 0–100. `null` renders an empty dashed ring. */
  value: number | null;
  size?: number;
  thickness?: number;
  tone?: Tone;
  label: string;
  /** Content rendered at the centre. Defaults to the rounded percentage. */
  children?: ReactNode;
  className?: string;
}

export function ProgressRing({
  value,
  size = 56,
  thickness = 5,
  tone = 'positive',
  label,
  children,
  className,
}: ProgressRingProps) {
  const measured = value !== null && Number.isFinite(value);
  const pct = measured ? clampPct(value) : 0;
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (pct / 100) * circumference;

  return (
    <div
      className={cx('relative inline-flex shrink-0', className)}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        role="img"
        aria-label={`${label}: ${measured ? `${Math.round(pct)}%` : 'not measured'}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--viz-track)"
          strokeWidth={thickness}
          strokeDasharray={measured ? undefined : '3 4'}
        />
        {measured ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={TONE_VAR[tone]}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference - dash}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </svg>

      <span
        data-numeric=""
        className="absolute inset-0 flex items-center justify-center text-xs font-medium text-ink-strong"
      >
        {children ?? (measured ? `${Math.round(pct)}%` : '—')}
      </span>
    </div>
  );
}
