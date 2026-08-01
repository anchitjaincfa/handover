import type { HTMLAttributes, ReactNode } from 'react';

import { cx } from './cx';
import {
  TONE_TEXT,
  TONE_VAR,
  scoreGrade,
  scoreLabel,
  scoreTone,
  type Tone,
} from './tone';

// ---------------------------------------------------------------------------
// ScoreDial — the readiness number, 0–100
// ---------------------------------------------------------------------------

export interface ScoreDialProps {
  /** 0–100, or `null` when the org has not been scored yet. */
  score: number | null;
  size?: 'sm' | 'md' | 'lg';
  /** Show the A–F grade under the number. Default true. */
  showGrade?: boolean;
  /** Plain-language reading under the grade. Default true. */
  showLabel?: boolean;
  /**
   * Set when the score is computed on partial evidence. The dial says so
   * rather than pretending the number is final.
   */
  provisional?: boolean;
  /** Overrides the derived caption entirely. */
  caption?: ReactNode;
  className?: string;
}

const DIAL_SIZE = {
  sm: { box: 96, thickness: 7, value: 'text-2xl', grade: 'text-2xs' },
  md: { box: 148, thickness: 9, value: 'text-4xl', grade: 'text-xs' },
  lg: { box: 208, thickness: 12, value: 'text-5xl', grade: 'text-sm' },
} as const;

/**
 * A 240° arc gauge. Not a full circle: a partial arc reads as a measurement
 * instrument rather than a completion ring, which is the honest metaphor for
 * a score that is never really "done".
 */
export function ScoreDial({
  score,
  size = 'md',
  showGrade = true,
  showLabel = true,
  provisional = false,
  caption,
  className,
}: ScoreDialProps) {
  const dims = DIAL_SIZE[size];
  const measured = score !== null && Number.isFinite(score);
  const value = measured ? Math.min(100, Math.max(0, score)) : 0;
  const tone = scoreTone(score);
  const grade = scoreGrade(score);

  const box = dims.box;
  const radius = (box - dims.thickness) / 2 - 2;
  const centre = box / 2;
  const sweep = 240; // degrees
  const start = 150; // degrees, measured clockwise from +x axis

  const arc = (fromPct: number, toPct: number) => {
    const a0 = ((start + (sweep * fromPct) / 100) * Math.PI) / 180;
    const a1 = ((start + (sweep * toPct) / 100) * Math.PI) / 180;
    const x0 = centre + radius * Math.cos(a0);
    const y0 = centre + radius * Math.sin(a0);
    const x1 = centre + radius * Math.cos(a1);
    const y1 = centre + radius * Math.sin(a1);
    const large = (sweep * (toPct - fromPct)) / 100 > 180 ? 1 : 0;
    return `M ${x0} ${y0} A ${radius} ${radius} 0 ${large} 1 ${x1} ${y1}`;
  };

  return (
    <figure className={cx('inline-flex flex-col items-center', className)}>
      <div className="relative" style={{ width: box, height: box * 0.82 }}>
        <svg
          viewBox={`0 0 ${box} ${box}`}
          width={box}
          height={box}
          className="absolute inset-x-0 top-0"
          role="img"
          aria-label={
            measured
              ? `Exit readiness score ${Math.round(value)} out of 100. ${scoreLabel(score)}.`
              : 'Exit readiness score not yet calculated.'
          }
        >
          <path
            d={arc(0, 100)}
            fill="none"
            stroke="var(--viz-track)"
            strokeWidth={dims.thickness}
            strokeLinecap="round"
            strokeDasharray={measured ? undefined : '2 6'}
          />
          {measured && value > 0 ? (
            <path
              d={arc(0, value)}
              fill="none"
              stroke={TONE_VAR[tone]}
              strokeWidth={dims.thickness}
              strokeLinecap="round"
            />
          ) : null}
        </svg>

        <div className="absolute inset-x-0 top-0 flex h-full flex-col items-center justify-center pt-2">
          <span
            data-numeric=""
            className={cx(
              'font-medium tracking-tight tabular-nums',
              dims.value,
              measured ? TONE_TEXT[tone] : 'text-ink-faint',
            )}
          >
            {measured ? Math.round(value) : '—'}
          </span>
          {showGrade && grade ? (
            <span
              className={cx(
                'mt-0.5 font-semibold tracking-widest text-ink-muted uppercase',
                dims.grade,
              )}
            >
              Grade {grade}
            </span>
          ) : null}
        </div>
      </div>

      {showLabel || caption || provisional ? (
        <figcaption className="mt-1 max-w-[22ch] text-center">
          {showLabel ? (
            <span className="block text-sm font-medium text-ink-strong">
              {scoreLabel(score)}
            </span>
          ) : null}
          {caption ? (
            <span className="mt-0.5 block text-xs text-ink-muted">{caption}</span>
          ) : null}
          {provisional ? (
            <span className="mt-1 block text-2xs text-ink-faint">
              Provisional — based on the evidence gathered so far.
            </span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

// ---------------------------------------------------------------------------
// PillarBar — one weighted pillar of the readiness score
// ---------------------------------------------------------------------------

export interface PillarBarProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  /** 0–100, or `null` when there is not enough evidence to score the pillar. */
  points: number | null;
  /** Published weight, in points of the 100-point total. */
  weight: number;
  /** 0–1 share of the pillar's inputs that are present. */
  inputCoverage?: number;
  /** Short reason, shown under the bar. Plain language. */
  rationale?: string;
  /** Renders as an anchor-like row when the pillar has a detail page. */
  href?: string;
  tone?: Tone;
}

export function PillarBar({
  label,
  points,
  weight,
  inputCoverage,
  rationale,
  tone,
  className,
  ...rest
}: PillarBarProps) {
  const measured = points !== null && Number.isFinite(points);
  const value = measured ? Math.min(100, Math.max(0, points)) : 0;
  const resolvedTone = tone ?? scoreTone(points);

  return (
    <div {...rest} className={cx('py-3', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate text-sm font-medium text-ink-strong">
          {label}
        </span>
        <span className="shrink-0 text-xs text-ink-muted">
          <span data-numeric="" className="font-medium text-ink">
            {measured ? Math.round(value) : 'Not scored'}
          </span>
          {measured ? ' / 100' : null}
          <span className="ml-2 text-ink-faint">
            weight <span data-numeric="">{weight}</span>
          </span>
        </span>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-viz-track">
        {measured ? (
          <div
            className="h-full rounded-full"
            style={{
              width: `${value}%`,
              backgroundColor: TONE_VAR[resolvedTone],
            }}
          />
        ) : (
          <div className="h-full w-full bg-[repeating-linear-gradient(135deg,var(--line)_0_4px,transparent_4px_8px)]" />
        )}
      </div>

      {rationale || inputCoverage !== undefined ? (
        <p className="mt-1.5 text-xs text-ink-muted">
          {rationale}
          {inputCoverage !== undefined ? (
            <span className="text-ink-faint">
              {rationale ? ' ' : ''}
              <span data-numeric="">{Math.round(inputCoverage * 100)}%</span> of
              this pillar&rsquo;s inputs are answered.
            </span>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
