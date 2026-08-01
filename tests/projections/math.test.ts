/**
 * The arithmetic primitives — especially every way a division can go wrong.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  coefficientOfVariation,
  compoundAnnualGrowthPct,
  daysBetween,
  detrendedCoefficientOfVariation,
  herfindahlFromPercentShares,
  herfindahlFromValues,
  linearFit,
  mean,
  median,
  monthOf,
  monthsBetween,
  percentOf,
  round,
  roundOrNull,
  safeDivide,
  standardDeviation,
  sum,
} from '@/projections';

describe('safeDivide', () => {
  it('divides', () => {
    assert.equal(safeDivide(10, 4), 2.5);
  });

  it('refuses to divide by zero', () => {
    assert.equal(safeDivide(10, 0), null);
    assert.equal(safeDivide(0, 0), null);
    assert.equal(safeDivide(-10, 0), null);
  });

  it('refuses a missing numerator or denominator', () => {
    assert.equal(safeDivide(null, 4), null);
    assert.equal(safeDivide(10, null), null);
    assert.equal(safeDivide(undefined, undefined), null);
  });

  it('refuses NaN and Infinity', () => {
    assert.equal(safeDivide(Number.NaN, 2), null);
    assert.equal(safeDivide(2, Number.NaN), null);
    assert.equal(safeDivide(Number.POSITIVE_INFINITY, 2), null);
  });
});

describe('percentOf', () => {
  it('returns a 0–100 percentage, not a 0–1 ratio', () => {
    assert.equal(round(percentOf(199_200, 1_420_300) ?? 0, 4), 14.0252);
    assert.equal(round(percentOf(199_200, 1_420_300) ?? 0, 2), 14.03);
    assert.equal(percentOf(1, 4), 25);
  });

  it('returns null rather than zero when the whole is zero', () => {
    assert.equal(percentOf(50, 0), null);
  });

  it('handles a zero part honestly', () => {
    assert.equal(percentOf(0, 100), 0);
  });
});

describe('mean, median, sum', () => {
  it('sums, ignoring non-finite entries', () => {
    assert.equal(sum([1, 2, 3]), 6);
    assert.equal(sum([]), 0);
  });

  it('returns null for the mean of nothing', () => {
    assert.equal(mean([]), null);
  });

  it('takes the midpoint of an even-length median', () => {
    assert.equal(median([1, 2, 3, 4]), 2.5);
    assert.equal(median([5, 1, 3]), 3);
    assert.equal(median([]), null);
  });
});

describe('standardDeviation', () => {
  it('uses the population form, dividing by n', () => {
    // Population sigma of [2,4,4,4,5,5,7,9] is exactly 2.
    assert.equal(standardDeviation([2, 4, 4, 4, 5, 5, 7, 9]), 2);
  });

  it('needs at least two observations', () => {
    assert.equal(standardDeviation([5]), null);
    assert.equal(standardDeviation([]), null);
  });

  it('is zero for a flat series', () => {
    assert.equal(standardDeviation([7, 7, 7, 7]), 0);
  });
});

describe('coefficientOfVariation', () => {
  it('is sigma over the mean', () => {
    assert.equal(coefficientOfVariation([2, 4, 4, 4, 5, 5, 7, 9]), 0.4);
  });

  it('refuses a zero mean rather than returning Infinity', () => {
    assert.equal(coefficientOfVariation([-5, 5]), null);
  });

  it('is zero for a perfectly flat series', () => {
    assert.equal(coefficientOfVariation([100, 100, 100]), 0);
  });
});

describe('linearFit and detrending', () => {
  it('recovers a known line exactly', () => {
    const fit = linearFit([10, 20, 30, 40]);
    assert.ok(fit);
    assert.equal(round(fit.slope, 6), 10);
    assert.equal(round(fit.intercept, 6), 10);
  });

  it('reports zero volatility for a perfectly linear series', () => {
    // A business that grew the same amount every month is not volatile.
    const cv = detrendedCoefficientOfVariation([
      100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210,
    ]);
    assert.equal(round(cv ?? 1, 9), 0);
  });

  it('reports real volatility once trend is removed', () => {
    const seasonal = [
      100, 60, 140, 100, 60, 140, 100, 60, 140, 100, 60, 140,
    ];
    const cv = detrendedCoefficientOfVariation(seasonal);
    assert.ok(cv !== null && cv > 0.3, `expected a real CV, got ${cv}`);
  });

  it('needs at least three points', () => {
    assert.equal(detrendedCoefficientOfVariation([1, 2]), null);
  });

  it('refuses a zero mean', () => {
    assert.equal(detrendedCoefficientOfVariation([-10, 0, 10]), null);
  });
});

describe('Herfindahl index', () => {
  it('uses percentage shares squared, giving a 0–10,000 range', () => {
    // One customer taking everything is the maximum.
    assert.equal(herfindahlFromPercentShares([100]), 10_000);
    // Ten equal customers.
    assert.equal(herfindahlFromPercentShares(Array(10).fill(10)), 1000);
  });

  it('computes from raw values against a whole', () => {
    assert.equal(herfindahlFromValues([50, 50], 100), 5000);
  });

  it('refuses a zero or missing whole', () => {
    assert.equal(herfindahlFromValues([50, 50], 0), null);
    assert.equal(herfindahlFromValues([50, 50], null), null);
  });

  it('returns null for an empty roster rather than zero', () => {
    assert.equal(herfindahlFromPercentShares([]), null);
  });
});

describe('compoundAnnualGrowthPct', () => {
  it('compounds over n−1 periods', () => {
    // 100 → 121 over two periods is 10% a year.
    assert.equal(round(compoundAnnualGrowthPct([100, 110, 121]) ?? 0, 4), 10);
  });

  it('reports a decline as a negative rate', () => {
    const cagr = compoundAnnualGrowthPct([100, 90, 81]);
    assert.equal(round(cagr ?? 0, 4), -10);
  });

  it('refuses a zero or negative endpoint', () => {
    assert.equal(compoundAnnualGrowthPct([0, 100]), null);
    assert.equal(compoundAnnualGrowthPct([100, 0]), null);
    assert.equal(compoundAnnualGrowthPct([100]), null);
  });
});

describe('rounding', () => {
  it('rounds without float dust', () => {
    assert.equal(round(1.005, 2), 1.01);
    assert.equal(round(72.4999, 1), 72.5);
  });

  it('passes null straight through', () => {
    assert.equal(roundOrNull(null), null);
    assert.equal(roundOrNull(undefined), null);
    assert.equal(roundOrNull(Number.NaN), null);
    assert.equal(roundOrNull(3.14159, 2), 3.14);
  });
});

describe('dates', () => {
  it('counts whole months', () => {
    assert.equal(monthsBetween('2026-01-15', '2026-07-15'), 6);
    assert.equal(monthsBetween('2026-01-15', '2026-07-14'), 5);
    assert.equal(monthsBetween(null, '2026-07-14'), null);
  });

  it('counts days', () => {
    assert.equal(daysBetween('2026-06-30', '2026-07-31'), 31);
    assert.equal(daysBetween('2026-07-31', '2026-06-30'), -31);
    assert.equal(daysBetween('nonsense', '2026-06-30'), null);
  });

  it('reads a calendar month out of an ISO date', () => {
    assert.equal(monthOf('2026-02-14'), 2);
    assert.equal(monthOf('2026-12'), 12);
    assert.equal(monthOf(null), null);
    assert.equal(monthOf('not a date'), null);
  });
});
