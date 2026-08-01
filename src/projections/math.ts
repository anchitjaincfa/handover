/**
 * Arithmetic primitives for the projection registry.
 *
 * Everything here is pure, total (never throws), and returns `null` rather
 * than NaN/Infinity when the inputs cannot support an answer. A missing
 * answer is a first-class result in this product: it is never zero.
 */

/** Finite-number guard. `NaN`, `Infinity` and non-numbers are all rejected. */
export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Division that refuses to divide by zero, or by a missing denominator. */
export function safeDivide(
  numerator: number | null | undefined,
  denominator: number | null | undefined,
): number | null {
  if (!isNumber(numerator) || !isNumber(denominator)) return null;
  if (denominator === 0) return null;

  const result = numerator / denominator;
  return Number.isFinite(result) ? result : null;
}

/** `share(199_200, 1_420_300)` → `14.02` — a percentage on the 0–100 scale. */
export function percentOf(
  part: number | null | undefined,
  whole: number | null | undefined,
): number | null {
  const ratio = safeDivide(part, whole);
  return ratio === null ? null : ratio * 100;
}

export function sum(values: readonly number[]): number {
  let total = 0;
  for (const value of values) {
    if (isNumber(value)) total += value;
  }
  return total;
}

export function mean(values: readonly number[]): number | null {
  const finite = values.filter(isNumber);
  if (finite.length === 0) return null;
  return sum(finite) / finite.length;
}

export function median(values: readonly number[]): number | null {
  const finite = values.filter(isNumber).slice().sort((a, b) => a - b);
  if (finite.length === 0) return null;

  const middle = Math.floor(finite.length / 2);

  return finite.length % 2 === 0
    ? (finite[middle - 1] + finite[middle]) / 2
    : finite[middle];
}

/**
 * Population standard deviation (divides by n, not n−1).
 *
 * We are describing the twelve or twenty-four months that actually happened,
 * not inferring a parameter from a sample of a larger population, so the
 * population form is the correct one and it keeps the figure stable when a
 * short window is all the owner has.
 */
export function standardDeviation(values: readonly number[]): number | null {
  const finite = values.filter(isNumber);
  if (finite.length < 2) return null;

  const average = mean(finite);
  if (average === null) return null;

  const variance =
    sum(finite.map((value) => (value - average) ** 2)) / finite.length;

  return Math.sqrt(variance);
}

/** Coefficient of variation: σ / |mean|. Null when the mean is zero. */
export function coefficientOfVariation(
  values: readonly number[],
): number | null {
  const average = mean(values);
  const deviation = standardDeviation(values);

  if (average === null || deviation === null) return null;
  if (average === 0) return null;

  return deviation / Math.abs(average);
}

export interface LinearFit {
  slope: number;
  intercept: number;
}

/**
 * Ordinary least squares over `(index, value)`. Used to strip the growth
 * trend out of a monthly series before measuring volatility — otherwise a
 * business that simply grew every month looks unpredictable.
 */
export function linearFit(values: readonly number[]): LinearFit | null {
  const finite = values.filter(isNumber);
  if (finite.length < 2) return null;

  const n = finite.length;
  const meanX = (n - 1) / 2;
  const meanY = sum(finite) / n;

  let covariance = 0;
  let varianceX = 0;

  for (let index = 0; index < n; index += 1) {
    const dx = index - meanX;
    covariance += dx * (finite[index] - meanY);
    varianceX += dx * dx;
  }

  if (varianceX === 0) return null;

  const slope = covariance / varianceX;

  return { slope, intercept: meanY - slope * meanX };
}

/**
 * Coefficient of variation of the residuals left after removing a linear
 * trend, divided by the mean of the original series.
 *
 * This is the `revenue.monthly_cv` definition in `docs/score-spec.md` §6:
 * "standard deviation(monthly revenue) / mean(monthly revenue) over the
 * latest 24 complete months after removing trend".
 */
export function detrendedCoefficientOfVariation(
  values: readonly number[],
): number | null {
  const finite = values.filter(isNumber);
  if (finite.length < 3) return null;

  const average = mean(finite);
  if (average === null || average === 0) return null;

  const fit = linearFit(finite);
  if (fit === null) return null;

  const residuals = finite.map(
    (value, index) => value - (fit.intercept + fit.slope * index),
  );

  const deviation = standardDeviation(residuals);
  if (deviation === null) return null;

  return deviation / Math.abs(average);
}

/**
 * Herfindahl–Hirschman index on the 0–10,000 scale, from shares already
 * expressed as percentages: HHI = Σ(share%²).
 *
 * `docs/score-spec.md` §6: "HHI uses percentage shares squared, so its range
 * is 0–10,000."
 */
export function herfindahlFromPercentShares(
  sharesPct: readonly number[],
): number | null {
  const finite = sharesPct.filter(isNumber);
  if (finite.length === 0) return null;

  return sum(finite.map((share) => share * share));
}

/** HHI computed from raw values against an explicit whole. */
export function herfindahlFromValues(
  values: readonly number[],
  whole: number | null,
): number | null {
  if (!isNumber(whole) || whole <= 0) return null;

  const shares = values
    .filter(isNumber)
    .map((value) => (value / whole) * 100);

  return herfindahlFromPercentShares(shares);
}

/**
 * Compound annual growth rate as a percentage, from an ordered series of
 * annual figures. `periods = values.length − 1`.
 */
export function compoundAnnualGrowthPct(
  values: readonly number[],
): number | null {
  const finite = values.filter(isNumber);
  if (finite.length < 2) return null;

  const first = finite[0];
  const last = finite[finite.length - 1];

  if (first <= 0 || last <= 0) return null;

  const periods = finite.length - 1;

  return ((last / first) ** (1 / periods) - 1) * 100;
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/** Round to `places` decimals without float dust. `round(72.4999, 1)` → 72.5 */
export function round(value: number, places = 2): number {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/** Rounds only when the input is a real number; passes `null` straight on. */
export function roundOrNull(
  value: number | null | undefined,
  places = 2,
): number | null {
  return isNumber(value) ? round(value, places) : null;
}

/** Whole months between two ISO dates, floored at zero. */
export function monthsBetween(
  fromIso: string | null | undefined,
  toIso: string | null | undefined,
): number | null {
  if (!fromIso || !toIso) return null;

  const from = new Date(`${fromIso.slice(0, 10)}T00:00:00`);
  const to = new Date(`${toIso.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null;

  const months =
    (to.getFullYear() - from.getFullYear()) * 12 +
    (to.getMonth() - from.getMonth());

  return months - (to.getDate() < from.getDate() ? 1 : 0);
}

/** Days between two ISO dates. Negative when `toIso` precedes `fromIso`. */
export function daysBetween(
  fromIso: string | null | undefined,
  toIso: string | null | undefined,
): number | null {
  if (!fromIso || !toIso) return null;

  const from = new Date(`${fromIso.slice(0, 10)}T00:00:00`);
  const to = new Date(`${toIso.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null;

  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

/** 1-indexed calendar month from an ISO date, or null. */
export function monthOf(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})/.exec(iso);
  if (!match) return null;

  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? month : null;
}
