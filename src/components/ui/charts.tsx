import type { ReactNode } from 'react';

import { cx } from './cx';
import { TONE_VAR, vizColor, type Tone } from './tone';

/**
 * Hand-rolled SVG charts. No chart library, by rule.
 *
 * Shared conventions:
 *   - Every chart is `role="img"` with a written `aria-label`, and ships a
 *     visually hidden data table so the figures are readable without sight.
 *   - Charts scale to their container (`viewBox` + `preserveAspectRatio`),
 *     and wide ones scroll inside their own container, never the page.
 *   - Colour never carries meaning alone: bars are labelled, the donut has a
 *     legend, the heat grid prints its values.
 *   - Values are pre-formatted by the caller. A chart never formats money.
 */

// ---------------------------------------------------------------------------
// Sparkline
// ---------------------------------------------------------------------------

export interface SparklineProps {
  /** Raw series. Nulls create gaps rather than dropping to zero. */
  values: readonly (number | null)[];
  width?: number;
  height?: number;
  tone?: Tone;
  /** Fill under the line. Off by default — restraint. */
  area?: boolean;
  /** Emphasise the final point. */
  showLast?: boolean;
  /** Accessible description, e.g. "Monthly revenue, last 24 months". */
  label: string;
  className?: string;
}

export function Sparkline({
  values,
  width = 96,
  height = 24,
  tone = 'positive',
  area = false,
  showLast = true,
  label,
  className,
}: SparklineProps) {
  const numeric = values.filter(
    (value): value is number => value !== null && Number.isFinite(value),
  );

  if (numeric.length < 2) {
    return (
      <span
        className={cx('inline-block text-2xs text-ink-faint', className)}
        style={{ width, height }}
      >
        Not enough data
      </span>
    );
  }

  const min = Math.min(...numeric);
  const max = Math.max(...numeric);
  const span = max - min || 1;
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const pad = 2;
  const usable = height - pad * 2;

  const points = values.map((value, index) => {
    if (value === null || !Number.isFinite(value)) return null;
    return {
      x: index * step,
      y: pad + usable - ((value - min) / span) * usable,
    };
  });

  // Break the path at gaps rather than interpolating through missing months.
  const segments: string[] = [];
  let current: string[] = [];

  for (const point of points) {
    if (!point) {
      if (current.length > 1) segments.push(current.join(' '));
      current = [];
      continue;
    }
    current.push(`${current.length === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`);
  }
  if (current.length > 1) segments.push(current.join(' '));

  const last = [...points].reverse().find((point) => point !== null);
  const color = TONE_VAR[tone];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className={cx('overflow-visible', className)}
    >
      {area && segments.length === 1 ? (
        <path
          d={`${segments[0]} L ${width} ${height} L 0 ${height} Z`}
          fill={color}
          fillOpacity="0.1"
          stroke="none"
        />
      ) : null}

      {segments.map((segment, index) => (
        <path
          key={index}
          d={segment}
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}

      {showLast && last ? (
        <circle cx={last.x} cy={last.y} r="1.9" fill={color} />
      ) : null}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// BarChart
// ---------------------------------------------------------------------------

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  /** Pre-formatted figure shown at the end of the bar. */
  display: string;
  tone?: Tone;
  /** Overrides the tone with an explicit CSS colour. */
  color?: string;
  /** Secondary line under the label. */
  note?: string;
}

export interface BarChartProps {
  data: readonly BarDatum[];
  /** Accessible name for the whole chart. */
  label: string;
  /**
   * `horizontal` is the default and the right choice almost always: category
   * names are long, and a reader scans a ranked list downward.
   */
  orientation?: 'horizontal' | 'vertical';
  /** Fix the axis maximum, e.g. 100 for a percentage chart. */
  max?: number;
  /** A reference line, e.g. an industry benchmark. */
  reference?: { value: number; label: string } | null;
  /** Colour every bar the same. Default true — categorical colour is noise. */
  monochrome?: boolean;
  height?: number;
  className?: string;
  /** Rendered under the chart. Put the source line here. */
  footer?: ReactNode;
}

export function BarChart({
  data,
  label,
  orientation = 'horizontal',
  max,
  reference = null,
  monochrome = true,
  height = 180,
  className,
  footer,
}: BarChartProps) {
  if (data.length === 0) {
    return (
      <p className={cx('py-6 text-center text-sm text-ink-muted', className)}>
        Nothing to chart yet.
      </p>
    );
  }

  const ceiling =
    max ?? Math.max(...data.map((datum) => datum.value), reference?.value ?? 0) ?? 1;
  const safeCeiling = ceiling > 0 ? ceiling : 1;

  if (orientation === 'horizontal') {
    return (
      <figure className={className}>
        <div role="img" aria-label={label} className="space-y-2.5">
          {data.map((datum, index) => {
            const pct = Math.max(0, Math.min(100, (datum.value / safeCeiling) * 100));
            const color =
              datum.color ??
              (monochrome ? TONE_VAR[datum.tone ?? 'positive'] : vizColor(index));

            return (
              <div key={datum.key}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm text-ink">{datum.label}</span>
                  <span
                    data-numeric=""
                    className="shrink-0 text-sm font-medium text-ink-strong"
                  >
                    {datum.display}
                  </span>
                </div>

                <div className="relative mt-1 h-2 w-full overflow-hidden rounded-xs bg-viz-track">
                  <div
                    className="h-full rounded-xs"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                  {reference ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-full w-px bg-ink-muted"
                      style={{
                        left: `${Math.min(100, (reference.value / safeCeiling) * 100)}%`,
                      }}
                    />
                  ) : null}
                </div>

                {datum.note ? (
                  <p className="mt-0.5 text-xs text-ink-muted">{datum.note}</p>
                ) : null}
              </div>
            );
          })}
        </div>

        <ChartDataTable
          caption={label}
          rows={data.map((datum) => [datum.label, datum.display])}
        />

        {reference ? (
          <p className="mt-3 text-2xs text-ink-faint">
            Vertical rule: {reference.label}
          </p>
        ) : null}

        {footer ? <figcaption className="mt-2">{footer}</figcaption> : null}
      </figure>
    );
  }

  // Vertical: for ordered series (months, years) where sequence matters.
  const barWidth = 100 / (data.length * 1.5);
  const gap = barWidth * 0.5;

  return (
    <figure className={className}>
      <div className="scroll-x">
        <svg
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={label}
          className="h-auto w-full"
          style={{ height }}
        >
          {reference ? (
            <line
              x1="0"
              x2="100"
              y1={height - (reference.value / safeCeiling) * (height - 18)}
              y2={height - (reference.value / safeCeiling) * (height - 18)}
              stroke="var(--ink-faint)"
              strokeWidth="1"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
          ) : null}

          {data.map((datum, index) => {
            const barHeight = Math.max(
              1,
              (Math.max(0, datum.value) / safeCeiling) * (height - 18),
            );
            const x = gap + index * (barWidth + gap);

            return (
              <rect
                key={datum.key}
                x={x}
                y={height - barHeight}
                width={barWidth}
                height={barHeight}
                rx="0.6"
                fill={
                  datum.color ??
                  (monochrome ? TONE_VAR[datum.tone ?? 'positive'] : vizColor(index))
                }
              />
            );
          })}
        </svg>
      </div>

      <div className="mt-1 flex justify-between text-2xs text-ink-faint">
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>

      <ChartDataTable
        caption={label}
        rows={data.map((datum) => [datum.label, datum.display])}
      />

      {footer ? <figcaption className="mt-2">{footer}</figcaption> : null}
    </figure>
  );
}

// ---------------------------------------------------------------------------
// DonutChart
// ---------------------------------------------------------------------------

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  /** Pre-formatted figure for the legend. */
  display: string;
  color?: string;
}

export interface DonutChartProps {
  data: readonly DonutSlice[];
  label: string;
  size?: number;
  thickness?: number;
  /** Big figure in the hole. */
  centerValue?: ReactNode;
  centerLabel?: ReactNode;
  /** `right` beside the ring, `below` under it. */
  legend?: 'right' | 'below' | 'none';
  className?: string;
  footer?: ReactNode;
}

/**
 * Used for one thing in this product: revenue share by customer, where the
 * question is genuinely "how much of the whole is that one slice". Never use
 * it for more than six categories — group the tail into "All others".
 */
export function DonutChart({
  data,
  label,
  size = 140,
  thickness = 22,
  centerValue,
  centerLabel,
  legend = 'right',
  className,
  footer,
}: DonutChartProps) {
  const total = data.reduce((sum, slice) => sum + Math.max(0, slice.value), 0);

  if (total <= 0) {
    return (
      <p className={cx('py-6 text-center text-sm text-ink-muted', className)}>
        Nothing to chart yet.
      </p>
    );
  }

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const centre = size / 2;

  let offset = 0;
  const arcs = data.map((slice, index) => {
    const fraction = Math.max(0, slice.value) / total;
    const dash = fraction * circumference;
    const arc = {
      key: slice.key,
      color: slice.color ?? vizColor(index),
      dash,
      offset,
      pct: fraction * 100,
    };
    offset += dash;
    return arc;
  });

  return (
    <figure
      className={cx(
        legend === 'right'
          ? 'flex flex-wrap items-center gap-6'
          : 'flex flex-col items-center gap-4',
        className,
      )}
    >
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          width={size}
          height={size}
          role="img"
          aria-label={label}
        >
          <circle
            cx={centre}
            cy={centre}
            r={radius}
            fill="none"
            stroke="var(--viz-track)"
            strokeWidth={thickness}
          />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx={centre}
              cy={centre}
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={thickness}
              strokeDasharray={`${arc.dash} ${circumference - arc.dash}`}
              strokeDashoffset={-arc.offset}
              transform={`rotate(-90 ${centre} ${centre})`}
            />
          ))}
        </svg>

        {centerValue || centerLabel ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            {centerValue ? (
              <span
                data-numeric=""
                className="text-xl font-medium tracking-tight text-ink-strong"
              >
                {centerValue}
              </span>
            ) : null}
            {centerLabel ? (
              <span className="mt-0.5 max-w-[9ch] text-2xs leading-tight text-ink-muted">
                {centerLabel}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {legend !== 'none' ? (
        <ul className="min-w-0 flex-1 space-y-1.5">
          {data.map((slice, index) => (
            <li
              key={slice.key}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-xs"
                  style={{ backgroundColor: slice.color ?? vizColor(index) }}
                />
                <span className="truncate text-ink">{slice.label}</span>
              </span>
              <span data-numeric="" className="shrink-0 text-ink-strong">
                {slice.display}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <ChartDataTable
        caption={label}
        rows={data.map((slice) => [slice.label, slice.display])}
      />

      {footer ? <figcaption className="w-full">{footer}</figcaption> : null}
    </figure>
  );
}

// ---------------------------------------------------------------------------
// HeatGrid
// ---------------------------------------------------------------------------

export interface HeatCell {
  key: string;
  row: string;
  column: string;
  /** 0–1 intensity. `null` renders as "no data", not as zero. */
  intensity: number | null;
  /** Pre-formatted value for the cell title and the hidden table. */
  display: string;
}

export interface HeatGridProps {
  cells: readonly HeatCell[];
  rows: readonly string[];
  columns: readonly string[];
  label: string;
  /** Base colour for the ramp. Default is the accent green. */
  tone?: Tone;
  /** Show the formatted value inside each cell. Good for 12-month grids. */
  showValues?: boolean;
  className?: string;
  footer?: ReactNode;
}

/**
 * A month-by-year seasonality grid, mostly. Single-hue sequential ramp — a
 * diverging or rainbow scale would imply a midpoint that does not exist.
 */
export function HeatGrid({
  cells,
  rows,
  columns,
  label,
  tone = 'positive',
  showValues = false,
  className,
  footer,
}: HeatGridProps) {
  const lookup = new Map(cells.map((cell) => [`${cell.row} ${cell.column}`, cell]));
  const base = TONE_VAR[tone];

  return (
    <figure className={className}>
      <div className="scroll-x">
        <table className="w-full border-separate border-spacing-[2px] text-2xs">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-16" />
              {columns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-1 pb-1 text-center font-medium whitespace-nowrap text-ink-muted"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row}>
                <th
                  scope="row"
                  className="pr-2 text-right font-medium whitespace-nowrap text-ink-muted"
                >
                  {row}
                </th>
                {columns.map((column) => {
                  const cell = lookup.get(`${row} ${column}`);
                  const intensity = cell?.intensity ?? null;
                  const measured = intensity !== null && Number.isFinite(intensity);
                  const alpha = measured
                    ? 0.12 + Math.min(1, Math.max(0, intensity)) * 0.78
                    : 0;

                  return (
                    <td
                      key={column}
                      title={cell ? `${row}, ${column}: ${cell.display}` : undefined}
                      className={cx(
                        'h-7 min-w-9 rounded-xs text-center align-middle tabular-nums',
                        measured ? 'text-ink-strong' : 'text-ink-faint',
                        !measured && 'bg-viz-track/40',
                      )}
                      style={
                        measured
                          ? {
                              backgroundColor: base,
                              // Single-hue ramp via alpha keeps the printed
                              // page legible and needs no colour interpolation.
                              opacity: alpha,
                            }
                          : undefined
                      }
                    >
                      {showValues ? (cell?.display ?? '—') : null}
                      {!showValues ? (
                        <span className="sr-only">{cell?.display ?? 'No data'}</span>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {footer ? <figcaption className="mt-2">{footer}</figcaption> : null}
    </figure>
  );
}

/** Legend strip for a HeatGrid. */
export function HeatLegend({
  lowLabel,
  highLabel,
  tone = 'positive',
  className,
}: {
  lowLabel: string;
  highLabel: string;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div className={cx('flex items-center gap-2 text-2xs text-ink-faint', className)}>
      <span>{lowLabel}</span>
      <span aria-hidden="true" className="flex h-2 w-20 overflow-hidden rounded-xs">
        {[0.15, 0.35, 0.55, 0.75, 0.95].map((step) => (
          <span
            key={step}
            className="flex-1"
            style={{ backgroundColor: TONE_VAR[tone], opacity: step }}
          />
        ))}
      </span>
      <span>{highLabel}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared: hidden data table
// ---------------------------------------------------------------------------

function ChartDataTable({
  caption,
  rows,
}: {
  caption: string;
  rows: readonly (readonly [string, string])[];
}) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
