import { SourceNote, cx } from '@/components/ui';
import { LIQUIDITY_GAP_PAIR } from '@/data/benchmarks';

import { benchmarkPeriodLine, benchmarkValue } from './benchmark-figure';

/**
 * The market reality, drawn to scale.
 *
 * Every square is one thousand businesses. The top block is how many need to
 * change hands in a year; the bottom block is how many actually closed a sale
 * on the largest marketplace. They are drawn at the same scale and stacked, not
 * overlaid — `src/data/benchmarks.ts` is explicit that these two figures come
 * from different sources with different methodologies and must never be
 * subtracted from one another. So this chart does no arithmetic at all: it
 * divides each figure by the same unit and draws that many squares.
 *
 * Hand-rolled SVG. No chart library, no dependency.
 */

const [NEEDING_TRANSFER, ACTUALLY_SOLD] = LIQUIDITY_GAP_PAIR;

/** One square = 1,000 businesses. */
const UNIT = 1_000;
const COLUMNS = 23;
const SQUARE = 10;
const GAP = 3;
const PITCH = SQUARE + GAP;

interface SquareFieldProps {
  /** How many squares to draw. Fractional values draw a partial last square. */
  units: number;
  fill: string;
  stroke?: string;
  title: string;
}

function SquareField({ units, fill, stroke, title }: SquareFieldProps) {
  const whole = Math.floor(units);
  const remainder = units - whole;
  const total = whole + (remainder > 0 ? 1 : 0);
  const rows = Math.max(1, Math.ceil(total / COLUMNS));

  const width = COLUMNS * PITCH - GAP;
  const height = rows * PITCH - GAP;

  const squares = Array.from({ length: total }, (_, index) => {
    const partial = index === whole;

    return {
      key: index,
      x: (index % COLUMNS) * PITCH,
      y: Math.floor(index / COLUMNS) * PITCH,
      w: partial ? Math.max(1.5, SQUARE * remainder) : SQUARE,
    };
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      role="img"
      aria-label={title}
      className="block h-auto w-full"
      preserveAspectRatio="xMinYMin meet"
    >
      {squares.map((square) => (
        <rect
          key={square.key}
          x={square.x}
          y={square.y}
          width={square.w}
          height={SQUARE}
          rx={1.5}
          fill={fill}
          stroke={stroke}
          strokeWidth={stroke ? 0.75 : undefined}
        />
      ))}
    </svg>
  );
}

export function LiquidityGapChart({ className }: { className?: string }) {
  return (
    <figure className={cx('min-w-0', className)}>
      <div className="space-y-8">
        <div>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-sm font-medium text-ink-strong">
              Businesses that need to change hands, each year
            </h3>
            <p
              data-numeric
              className="text-2xl font-medium tracking-tight text-ink-strong"
            >
              {benchmarkValue(NEEDING_TRANSFER)}
            </p>
          </div>

          <SquareField
            units={NEEDING_TRANSFER.value / UNIT}
            fill="var(--viz-track)"
            stroke="var(--line-strong)"
            title={`${NEEDING_TRANSFER.statement} Drawn as ${Math.round(
              NEEDING_TRANSFER.value / UNIT,
            )} squares, one square for every ${UNIT.toLocaleString('en-US')} businesses.`}
          />

          <SourceNote
            className="mt-2.5"
            source={NEEDING_TRANSFER.source}
            asOf={benchmarkPeriodLine(NEEDING_TRANSFER)}
            sampleSize={NEEDING_TRANSFER.sampleSize}
          />
        </div>

        <div>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-sm font-medium text-ink-strong">
              Businesses that actually closed a sale, on the largest marketplace,
              in a year
            </h3>
            <p
              data-numeric
              className="text-2xl font-medium tracking-tight text-accent"
            >
              {benchmarkValue(ACTUALLY_SOLD)}
            </p>
          </div>

          <SquareField
            units={ACTUALLY_SOLD.value / UNIT}
            fill="var(--accent)"
            title={`${ACTUALLY_SOLD.statement} Drawn at the same scale as the block above: one square for every ${UNIT.toLocaleString(
              'en-US',
            )} businesses.`}
          />

          <SourceNote
            className="mt-2.5"
            source={ACTUALLY_SOLD.source}
            asOf={benchmarkPeriodLine(ACTUALLY_SOLD)}
            sampleSize={ACTUALLY_SOLD.sampleSize}
          />
        </div>
      </div>

      <figcaption className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-ink-muted">
        Both blocks are drawn at the same scale. One square is{' '}
        {UNIT.toLocaleString('en-US')} businesses.
      </figcaption>

      <div className="mt-3 space-y-1.5">
        {LIQUIDITY_GAP_PAIR.map((record) =>
          record.caveat ? (
            <p
              key={record.key}
              className="text-2xs leading-relaxed text-ink-faint"
            >
              <span className="text-ink-muted">{record.source}:</span>{' '}
              {record.caveat}
            </p>
          ) : null,
        )}
        <p className="text-2xs leading-relaxed text-ink-faint">
          These are two different sources measuring two different things — a
          need, and a set of reported closings on one marketplace. Do not
          subtract one from the other. Read them as two facts about the same
          decade.
        </p>
      </div>
    </figure>
  );
}
