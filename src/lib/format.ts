/**
 * Display formatting for Handover.
 *
 * UNITS — from `docs/taxonomy.md` "Conventions", and they are not negotiable:
 *   - money      : USD DOLLARS as a number (numeric(14,2) in Postgres).
 *                 NOT cents. This overrides the taxonomy draft; the schema,
 *                 the fixture and the UI all agree on dollars.
 *   - percentage : 0–100 scale with one decimal. NOT 0–1.
 *   - dates      : ISO `YYYY-MM-DD` (fact `as_of_date`) or full ISO timestamps.
 *
 * Every function is pure, locale-fixed to `en-US`, and safe to call from a
 * Server Component. Nothing here computes a business metric — that lives in
 * `src/projections/**` only.
 */

const LOCALE = 'en-US';

/** What to show when a value is genuinely unknown. Never show 0 or "—" alone. */
export const UNKNOWN_DISPLAY = 'Not established';

export type Nullish = null | undefined;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

// ---------------------------------------------------------------------------
// Money — input is always DOLLARS
// ---------------------------------------------------------------------------

export interface FormatMoneyOptions {
  /** Show cents. Default false: main-street figures read better whole. */
  cents?: boolean;
  /** Render a leading `$`. Default true. */
  symbol?: boolean;
  /** Wrap negatives in parentheses, accounting style. Default true. */
  accountingNegatives?: boolean;
  /** Always show an explicit `+` for positive values. Default false. */
  signed?: boolean;
  /** Text used when the value is null/undefined/NaN. */
  fallback?: string;
}

/**
 * Format a USD dollar amount.
 *
 * `formatMoney(124_500)` → `"$124,500"`
 * `formatMoney(-4_250)`  → `"($4,250)"`
 * `formatMoney(1_234.56, { cents: true })` → `"$1,234.56"`
 */
export function formatMoney(
  amountInDollars: number | Nullish,
  options: FormatMoneyOptions = {},
): string {
  const {
    cents = false,
    symbol = true,
    accountingNegatives = true,
    signed = false,
    fallback = UNKNOWN_DISPLAY,
  } = options;

  if (!isFiniteNumber(amountInDollars)) return fallback;

  const dollars = amountInDollars;
  const magnitude = Math.abs(dollars);

  const body = new Intl.NumberFormat(LOCALE, {
    style: symbol ? 'currency' : 'decimal',
    currency: 'USD',
    currencyDisplay: 'symbol',
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(magnitude);

  const negative = dollars < 0;

  if (negative) {
    return accountingNegatives ? `(${body})` : `-${body}`;
  }

  return signed && dollars > 0 ? `+${body}` : body;
}

/**
 * Compact money for dense tiles and chart axes. Input is DOLLARS.
 *
 * `formatCompactMoney(1_250_000)` → `"$1.25M"`
 * `formatCompactMoney(84_500)`    → `"$84.5K"`
 */
export function formatCompactMoney(
  amountInDollars: number | Nullish,
  options: { symbol?: boolean; fallback?: string } = {},
): string {
  const { symbol = true, fallback = UNKNOWN_DISPLAY } = options;

  if (!isFiniteNumber(amountInDollars)) return fallback;

  const dollars = amountInDollars;
  const magnitude = Math.abs(dollars);
  const sign = dollars < 0 ? '-' : '';
  const prefix = symbol ? '$' : '';

  const scaled = (divisor: number, suffix: string, digits: number) => {
    const value = magnitude / divisor;
    const decimals = value >= 100 ? 0 : value >= 10 ? Math.min(1, digits) : digits;
    return `${sign}${prefix}${value.toFixed(decimals).replace(/\.0+$/, '')}${suffix}`;
  };

  if (magnitude >= 1_000_000_000) return scaled(1_000_000_000, 'B', 2);
  if (magnitude >= 1_000_000) return scaled(1_000_000, 'M', 2);
  if (magnitude >= 1_000) return scaled(1_000, 'K', 1);

  return `${sign}${prefix}${Math.round(magnitude)}`;
}

/** Format a money RANGE (both in dollars). Collapses when low === high. */
export function formatMoneyRange(
  lowInDollars: number | Nullish,
  highInDollars: number | Nullish,
  options: FormatMoneyOptions & { compact?: boolean } = {},
): string {
  const { compact = false, fallback = UNKNOWN_DISPLAY, ...rest } = options;
  const format = (value: number | Nullish) =>
    compact
      ? formatCompactMoney(value, { symbol: rest.symbol ?? true, fallback })
      : formatMoney(value, { ...rest, fallback });

  if (!isFiniteNumber(lowInDollars) && !isFiniteNumber(highInDollars)) {
    return fallback;
  }

  if (!isFiniteNumber(lowInDollars)) return format(highInDollars);
  if (!isFiniteNumber(highInDollars)) return format(lowInDollars);
  if (lowInDollars === highInDollars) return format(lowInDollars);

  return `${format(lowInDollars)} to ${format(highInDollars)}`;
}

// ---------------------------------------------------------------------------
// Percentages — input is the 0–100 scale
// ---------------------------------------------------------------------------

export interface FormatPctOptions {
  /** Decimal places. Default 1, matching the taxonomy's stored precision. */
  decimals?: number;
  /** Drop a trailing `.0`. Default true. */
  trimTrailingZero?: boolean;
  /** Always show an explicit sign. Useful for deltas. Default false. */
  signed?: boolean;
  fallback?: string;
}

/**
 * `formatPct(22)`   → `"22%"`
 * `formatPct(22.5)` → `"22.5%"`
 * `formatPct(-3.2, { signed: true })` → `"-3.2%"`
 */
export function formatPct(
  value: number | Nullish,
  options: FormatPctOptions = {},
): string {
  const {
    decimals = 1,
    trimTrailingZero = true,
    signed = false,
    fallback = UNKNOWN_DISPLAY,
  } = options;

  if (!isFiniteNumber(value)) return fallback;

  let body = value.toFixed(decimals);

  if (trimTrailingZero && body.includes('.')) {
    body = body.replace(/\.?0+$/, '');
  }

  const sign = signed && value > 0 ? '+' : '';

  return `${sign}${body}%`;
}

/** A ratio on the 0–1 scale (coverage, confidence) rendered as a percentage. */
export function formatRatioAsPct(
  ratio: number | Nullish,
  options: FormatPctOptions = {},
): string {
  if (!isFiniteNumber(ratio)) {
    return options.fallback ?? UNKNOWN_DISPLAY;
  }

  return formatPct(ratio * 100, { decimals: 0, ...options });
}

/** `formatMultiple(3.25)` → `"3.25x"`. Used for SDE/EBITDA multiples. */
export function formatMultiple(
  value: number | Nullish,
  options: { decimals?: number; fallback?: string } = {},
): string {
  const { decimals = 2, fallback = UNKNOWN_DISPLAY } = options;

  if (!isFiniteNumber(value)) return fallback;

  const body = value
    .toFixed(decimals)
    .replace(/(\.\d*?)0+$/, '$1')
    .replace(/\.$/, '');

  return `${body}x`;
}

/** `formatMultipleRange(2.5, 3.25)` → `"2.5x to 3.25x"`. */
export function formatMultipleRange(
  low: number | Nullish,
  high: number | Nullish,
  options: { decimals?: number; fallback?: string } = {},
): string {
  const fallback = options.fallback ?? UNKNOWN_DISPLAY;

  if (!isFiniteNumber(low) && !isFiniteNumber(high)) return fallback;
  if (!isFiniteNumber(low)) return formatMultiple(high, options);
  if (!isFiniteNumber(high)) return formatMultiple(low, options);
  if (low === high) return formatMultiple(low, options);

  return `${formatMultiple(low, options)} to ${formatMultiple(high, options)}`;
}

// ---------------------------------------------------------------------------
// Plain numbers
// ---------------------------------------------------------------------------

export function formatNumber(
  value: number | Nullish,
  options: {
    decimals?: number;
    signed?: boolean;
    fallback?: string;
  } = {},
): string {
  const { decimals = 0, signed = false, fallback = UNKNOWN_DISPLAY } = options;

  if (!isFiniteNumber(value)) return fallback;

  const body = new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);

  return signed && value > 0 ? `+${body}` : body;
}

/** "1 customer" / "4 customers". No emoji, no exclamation marks. */
export function formatCount(
  value: number | Nullish,
  singular: string,
  plural = `${singular}s`,
  options: { fallback?: string } = {},
): string {
  if (!isFiniteNumber(value)) return options.fallback ?? UNKNOWN_DISPLAY;

  return `${formatNumber(value)} ${value === 1 ? singular : plural}`;
}

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

/**
 * Parse an ISO date-only string as a LOCAL calendar date.
 * `new Date('2026-03-01')` is UTC midnight and renders as Feb 28 west of
 * Greenwich; a fact's `as_of_date` must never shift a day in display.
 */
function toDate(value: string | number | Date | Nullish): Date | null {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'number') {
    const fromEpoch = new Date(value);
    return Number.isNaN(fromEpoch.getTime()) ? null : fromEpoch;
  }

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export type DateStyle = 'short' | 'medium' | 'long' | 'iso';

/**
 * `formatDate('2026-03-14')`             → `"Mar 14, 2026"`
 * `formatDate('2026-03-14', 'long')`     → `"March 14, 2026"`
 * `formatDate('2026-03-14', 'short')`    → `"3/14/26"`
 * `formatDate('2026-03-14', 'iso')`      → `"2026-03-14"`
 */
export function formatDate(
  value: string | number | Date | Nullish,
  style: DateStyle = 'medium',
  options: { fallback?: string } = {},
): string {
  const date = toDate(value);

  if (!date) return options.fallback ?? UNKNOWN_DISPLAY;

  if (style === 'iso') {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return new Intl.DateTimeFormat(LOCALE, {
    year: style === 'short' ? '2-digit' : 'numeric',
    month: style === 'long' ? 'long' : style === 'short' ? 'numeric' : 'short',
    day: 'numeric',
  }).format(date);
}

/** `formatDateTime('2026-03-14T18:04:00Z')` → `"Mar 14, 2026, 6:04 PM"` */
export function formatDateTime(
  value: string | number | Date | Nullish,
  options: { fallback?: string } = {},
): string {
  const date = toDate(value);

  if (!date) return options.fallback ?? UNKNOWN_DISPLAY;

  return new Intl.DateTimeFormat(LOCALE, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/**
 * A calendar month.
 *
 * `formatMonth('2026-03-01')` → `"Mar 2026"`
 * `formatMonth(3)`            → `"March"`   (1-indexed month number)
 * `formatMonth(3, { style: 'short' })` → `"Mar"`
 */
export function formatMonth(
  value: string | number | Date | Nullish,
  options: {
    style?: 'short' | 'long' | 'narrow';
    withYear?: boolean;
    fallback?: string;
  } = {},
): string {
  const { style = 'short', fallback = UNKNOWN_DISPLAY } = options;

  // A bare 1–12 is a month-of-year index (seasonality calendars use these).
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12) {
    const reference = new Date(2000, value - 1, 1);
    return new Intl.DateTimeFormat(LOCALE, { month: style }).format(reference);
  }

  const date = toDate(value);
  if (!date) return fallback;

  const withYear = options.withYear ?? true;

  return new Intl.DateTimeFormat(LOCALE, {
    month: style,
    ...(withYear ? { year: 'numeric' as const } : {}),
  }).format(date);
}

/**
 * Age of a piece of evidence, in plain language.
 * `formatRelativeAge('2026-05-01', new Date('2026-08-01'))` → `"3 months ago"`
 */
export function formatRelativeAge(
  value: string | number | Date | Nullish,
  now: Date = new Date(),
  options: { fallback?: string } = {},
): string {
  const date = toDate(value);

  if (!date) return options.fallback ?? UNKNOWN_DISPLAY;

  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.round(diffMs / 86_400_000);
  const absDays = Math.abs(diffDays);

  const relative = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });

  if (absDays < 1) return 'today';
  if (absDays < 30) return relative.format(-diffDays, 'day');
  if (absDays < 365) return relative.format(-Math.round(diffDays / 30), 'month');

  return relative.format(-Math.round(diffDays / 365), 'year');
}

/** `formatDuration(96)` → `"1 hr 36 min"`. Input is minutes. */
export function formatDurationMinutes(
  minutes: number | Nullish,
  options: { fallback?: string } = {},
): string {
  if (!isFiniteNumber(minutes)) return options.fallback ?? UNKNOWN_DISPLAY;

  const whole = Math.round(minutes);
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;

  if (hours === 0) return `${rest} min`;
  if (rest === 0) return `${hours} hr`;

  return `${hours} hr ${rest} min`;
}

// ---------------------------------------------------------------------------
// Small text helpers used across the product
// ---------------------------------------------------------------------------

/** Turn a snake_case or dotted key into a human label. Last resort only. */
export function humanizeKey(key: string): string {
  const tail = key.includes('.') ? key.slice(key.lastIndexOf('.') + 1) : key;

  return tail
    .replace(/_/g, ' ')
    .replace(/\bpct\b/g, 'percent')
    .replace(/^./, (character) => character.toUpperCase());
}

/** Truncate on a word boundary, appending an ellipsis character. */
export function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;

  const cut = value.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(' ');

  return `${(lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/** Initials for an avatar. Never more than two characters. */
export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Oxford-comma list: `["a","b","c"]` → `"a, b, and c"`. */
export function formatList(
  items: readonly string[],
  type: 'conjunction' | 'disjunction' = 'conjunction',
): string {
  return new Intl.ListFormat(LOCALE, { style: 'long', type }).format(items);
}
