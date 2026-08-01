/**
 * `valuation.range` — normalized earnings times a multiple band, and the
 * gap between that and what the owner is asking.
 *
 * This is illustrative, not an appraisal, and it says so on every surface
 * that renders it.
 *
 * **The multiple band is never invented here.** It comes from the org's
 * stored valuation run (`er_valuation_run`), which carries the band, its
 * source and its date. If no band has been recorded, the range is `null` and
 * the interface says a multiple has not been established — which is the
 * honest answer, and a great deal more useful than a made-up one.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  ProjectionResult,
  ValuationRangeOutput,
} from '@/contracts/projections';

import { percentOf, roundOrNull } from '../math';
import { readBusinessNumber, readOwnerNumber } from '../read';
import { asNumber, asString, ledger } from '../snapshot';
import { computeNormalizedSde } from './sde';

export const VALUATION_RANGE_VERSION = 1;

export const VALUATION_DISCLAIMER =
  'This is an illustrative range, not an appraisal and not a formal valuation. It multiplies your defensible earnings by a multiple band recorded for businesses like yours. A buyer will run their own numbers, and a lender will run theirs.';

export interface ValuationRangeDetail extends ValuationRangeOutput {
  /** The seller's own number run through the same band, for comparison. */
  sellerPresentedEarnings: number | null;
  sellerValueLow: number | null;
  sellerValueHigh: number | null;
  midpoint: number | null;
  askingMultiple: number | null;
  /** Positive means the asking price is above the top of the range. */
  gapToHigh: number | null;
  gapToMidpoint: number | null;
  hasMultipleBand: boolean;
  disclaimer: string;
}

export function computeValuationRange(
  snapshot: FactSnapshot,
): ProjectionResult<ValuationRangeDetail> {
  const { valuationRun, deal } = ledger(snapshot);
  const sde = computeNormalizedSde(snapshot);

  const normalizedEarnings =
    sde.value.defensibleSde ?? valuationRun?.normalizedEarnings ?? null;

  const sellerEarnings = sde.value.sellerPresentedSde;

  const hasBand =
    valuationRun !== null &&
    Number.isFinite(valuationRun.multipleLow) &&
    Number.isFinite(valuationRun.multipleHigh) &&
    valuationRun.multipleHigh > 0;

  const multipleLow = hasBand ? valuationRun.multipleLow : 0;
  const multipleHigh = hasBand ? valuationRun.multipleHigh : 0;

  const enterpriseValueLow =
    hasBand && normalizedEarnings !== null
      ? roundOrNull(normalizedEarnings * multipleLow, 2)
      : null;

  const enterpriseValueHigh =
    hasBand && normalizedEarnings !== null
      ? roundOrNull(normalizedEarnings * multipleHigh, 2)
      : null;

  const midpoint =
    enterpriseValueLow !== null && enterpriseValueHigh !== null
      ? roundOrNull((enterpriseValueLow + enterpriseValueHigh) / 2, 2)
      : null;

  // -- Asking price -------------------------------------------------------
  const askingFact = readOwnerNumber(snapshot, 'transition.price_expectation');
  const askingPrice =
    valuationRun?.askingPrice ?? deal.askingPrice ?? askingFact.value ?? null;

  const expectationGapLowPct =
    askingPrice !== null && enterpriseValueLow !== null && enterpriseValueLow > 0
      ? roundOrNull(percentOf(askingPrice - enterpriseValueLow, enterpriseValueLow), 1)
      : null;

  const expectationGapHighPct =
    askingPrice !== null &&
    enterpriseValueHigh !== null &&
    enterpriseValueHigh > 0
      ? roundOrNull(
          percentOf(askingPrice - enterpriseValueHigh, enterpriseValueHigh),
          1,
        )
      : null;

  const askingMultiple =
    askingPrice !== null && normalizedEarnings !== null && normalizedEarnings > 0
      ? roundOrNull(askingPrice / normalizedEarnings, 2)
      : null;

  // -- Provenance of the band ----------------------------------------------
  const assumptions = valuationRun?.assumptions ?? {};

  const sourceLabel =
    asString(assumptions.multipleSourceLabel) ??
    'Recorded multiple band for this industry and earnings size';
  const source = asString(assumptions.multipleSource) ?? null;
  const sourceDate = asString(assumptions.multipleSourceDate) ?? null;
  const sampleSize = asNumber(assumptions.multipleSampleSize) ?? null;

  const benchmark =
    hasBand && source !== null
      ? {
          label: sourceLabel,
          source,
          sourceDate: sourceDate ?? 'Date not recorded',
          sampleSize,
        }
      : null;

  const notes = Array.isArray(assumptions.notes)
    ? assumptions.notes
        .map((note) => asString(note))
        .filter((note): note is string => Boolean(note))
    : [];

  const assumptionLines: string[] = [];

  if (!hasBand) {
    assumptionLines.push(
      'No multiple band has been recorded for this business, so no range is shown. A range without a sourced multiple would be a guess.',
    );
  } else {
    assumptionLines.push(
      `Applied to defensible earnings, not to the seller-presented figure. Defensible earnings here are ${normalizedEarnings === null ? 'not established' : formatUsd(normalizedEarnings)}.`,
    );
    assumptionLines.push(
      `Multiple band ${multipleLow}x to ${multipleHigh}x${source ? `, sourced from ${source}${sourceDate ? ` (${sourceDate})` : ''}` : ', source not recorded'}.`,
    );
    assumptionLines.push(
      'Cash-free and debt-free: the range is what the business is worth before your debt is repaid and before fees and tax.',
    );
    if (sellerEarnings !== null && normalizedEarnings !== null && sellerEarnings !== normalizedEarnings) {
      assumptionLines.push(
        `On the seller-presented earnings of ${formatUsd(sellerEarnings)}, the same band would give ${formatUsd(sellerEarnings * multipleLow)} to ${formatUsd(sellerEarnings * multipleHigh)} — which is the argument a buyer will have with you.`,
      );
    }
  }

  assumptionLines.push(...notes);

  const value: ValuationRangeDetail = {
    method: valuationRun?.method ?? 'sde_multiple',
    normalizedEarnings: roundOrNull(normalizedEarnings, 2),
    multipleLow,
    multipleHigh,
    enterpriseValueLow,
    enterpriseValueHigh,
    askingPrice: roundOrNull(askingPrice, 2),
    expectationGapLowPct,
    expectationGapHighPct,
    benchmark,
    assumptions: assumptionLines,
    sellerPresentedEarnings: sellerEarnings,
    sellerValueLow:
      hasBand && sellerEarnings !== null
        ? roundOrNull(sellerEarnings * multipleLow, 2)
        : null,
    sellerValueHigh:
      hasBand && sellerEarnings !== null
        ? roundOrNull(sellerEarnings * multipleHigh, 2)
        : null,
    midpoint,
    askingMultiple,
    gapToHigh:
      askingPrice !== null && enterpriseValueHigh !== null
        ? roundOrNull(askingPrice - enterpriseValueHigh, 2)
        : null,
    gapToMidpoint:
      askingPrice !== null && midpoint !== null
        ? roundOrNull(askingPrice - midpoint, 2)
        : null,
    hasMultipleBand: hasBand,
    disclaimer: VALUATION_DISCLAIMER,
  };

  const missingFactKeys = [...sde.missingFactKeys];
  if (!hasBand) missingFactKeys.push('valuation.multiple_band');
  if (askingPrice === null) missingFactKeys.push('transition.price_expectation');

  return {
    value,
    usedFactIds: [
      ...sde.usedFactIds,
      ...(askingFact.factId ? [askingFact.factId] : []),
    ],
    missingFactKeys,
  };
}

function formatUsd(amount: number): string {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

// ---------------------------------------------------------------------------
// price_gap
// ---------------------------------------------------------------------------

export type PriceGapVerdict =
  | 'inside_range'
  | 'above_range'
  | 'below_range'
  | 'not_established';

export interface PriceGapDetail {
  askingPrice: number | null;
  rangeLow: number | null;
  rangeHigh: number | null;
  midpoint: number | null;
  verdict: PriceGapVerdict;
  /** Asking price minus the top of the defensible range. */
  gapToHigh: number | null;
  gapToMidpoint: number | null;
  gapToHighPct: number | null;
  askingMultiple: number | null;
  multipleLow: number | null;
  multipleHigh: number | null;
  /** What the owner told us they need to walk away with, after tax. */
  netProceedsTarget: number | null;
  headline: string;
  assumptions: string[];
}

/**
 * `price_gap` — the distance between what the owner is asking and what the
 * numbers support. It is not in the frozen `PROJECTION_KEYS` list; it is a
 * derived view over `valuation.range`, exported for the price-expectation
 * screen and the objection pack.
 */
export function computePriceGap(
  snapshot: FactSnapshot,
): ProjectionResult<PriceGapDetail> {
  const valuation = computeValuationRange(snapshot);
  const { deal } = ledger(snapshot);
  const targetFact = readOwnerNumber(snapshot, 'transition.net_proceeds_target');

  const {
    askingPrice,
    enterpriseValueLow,
    enterpriseValueHigh,
    midpoint,
    askingMultiple,
    multipleLow,
    multipleHigh,
    hasMultipleBand,
  } = valuation.value;

  let verdict: PriceGapVerdict = 'not_established';

  if (
    askingPrice !== null &&
    enterpriseValueLow !== null &&
    enterpriseValueHigh !== null
  ) {
    if (askingPrice > enterpriseValueHigh) verdict = 'above_range';
    else if (askingPrice < enterpriseValueLow) verdict = 'below_range';
    else verdict = 'inside_range';
  }

  const gapToHigh =
    askingPrice !== null && enterpriseValueHigh !== null
      ? roundOrNull(askingPrice - enterpriseValueHigh, 2)
      : null;

  const gapToHighPct =
    askingPrice !== null && enterpriseValueHigh !== null && enterpriseValueHigh > 0
      ? roundOrNull(percentOf(gapToHigh, enterpriseValueHigh), 1)
      : null;

  const headline = (() => {
    switch (verdict) {
      case 'above_range':
        return `Your asking price is ${formatUsd(gapToHigh ?? 0)} above the top of what these earnings currently support.`;
      case 'below_range':
        return 'Your asking price is below the range these earnings support. That is worth a second look before you go to market.';
      case 'inside_range':
        return 'Your asking price sits inside the range these earnings support.';
      case 'not_established':
      default:
        return askingPrice === null
          ? 'You have not told us what you want for the business yet.'
          : 'There is no recorded multiple band to compare your asking price against.';
    }
  })();

  const value: PriceGapDetail = {
    askingPrice,
    rangeLow: enterpriseValueLow,
    rangeHigh: enterpriseValueHigh,
    midpoint,
    verdict,
    gapToHigh,
    gapToMidpoint:
      askingPrice !== null && midpoint !== null
        ? roundOrNull(askingPrice - midpoint, 2)
        : null,
    gapToHighPct,
    askingMultiple,
    multipleLow: hasMultipleBand ? multipleLow : null,
    multipleHigh: hasMultipleBand ? multipleHigh : null,
    netProceedsTarget: deal.netProceedsTarget ?? targetFact.value ?? null,
    headline,
    assumptions: valuation.value.assumptions,
  };

  return {
    value,
    usedFactIds: [
      ...valuation.usedFactIds,
      ...(targetFact.factId ? [targetFact.factId] : []),
    ],
    missingFactKeys: valuation.missingFactKeys,
  };
}
