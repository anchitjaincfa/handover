/**
 * `revenue.predictability` — recurring, contracted, retained, and how much
 * the monthly line moves once the growth trend is taken out of it.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  ProjectionResult,
  RevenuePredictabilityOutput,
} from '@/contracts/projections';

import {
  detrendedCoefficientOfVariation,
  percentOf,
  roundOrNull,
  sum,
} from '../math';
import {
  assemblePillar,
  type MetricComputation,
  type PillarDetail,
} from '../pillar-kit';
import {
  businessEntityId,
  readBusinessNumber,
  readBusinessSeries,
} from '../read';
import { asBoolean, asNumber, ledger, type TimeSeriesPoint } from '../snapshot';

export const REVENUE_PREDICTABILITY_VERSION = 1;

/** The window the score spec bands on: "the latest 24 complete months". */
export const CV_WINDOW_MONTHS = 24;

/** Below this many months a coefficient of variation is not worth stating. */
export const CV_MINIMUM_MONTHS = 12;

export interface RevenuePredictabilityDetail
  extends RevenuePredictabilityOutput,
    Omit<PillarDetail, 'pillarKey' | 'metrics'> {
  pillarKey: 'revenue_quality';
  metrics: PillarDetail['metrics'];
  /** The monthly series actually used, oldest first. */
  monthlyRevenue: TimeSeriesPoint[];
  grossMarginMonths: number;
  recurringRevenueTtm: number | null;
  contractedRevenueTtm: number | null;
  cvWindowMonths: number;
}

/** The latest N complete months of a series, oldest first. */
export function latestMonths(
  points: readonly TimeSeriesPoint[],
  months: number,
): TimeSeriesPoint[] {
  if (points.length <= months) return [...points];
  return points.slice(points.length - months);
}

export function computeRevenuePredictability(
  snapshot: FactSnapshot,
): ProjectionResult<RevenuePredictabilityDetail> {
  const businessId = businessEntityId(snapshot);
  const { financialPeriods } = ledger(snapshot);

  const revenueTtm = readBusinessNumber(snapshot, 'business.revenue.ttm');

  // -- Recurring --------------------------------------------------------
  const statedRecurring = readBusinessNumber(snapshot, 'revenue.recurring_pct');

  let recurringPct = roundOrNull(statedRecurring.value, 2);
  let recurringFactIds = statedRecurring.factId ? [statedRecurring.factId] : [];
  let recurringRevenue: number | null = null;

  if (recurringPct === null && businessId) {
    // Derive from the revenue streams when the roll-up was never stated.
    const streams = snapshot.all('revenue.stream.is_recurring');
    if (streams.length > 0 && revenueTtm.value && revenueTtm.value > 0) {
      const recurringTotal = sum(
        streams
          .filter((fact) => asBoolean(fact.value) === true)
          .map(
            (fact) =>
              asNumber(
                snapshot.fact(fact.entityId, 'revenue.stream.revenue_ttm')?.value,
              ) ?? 0,
          ),
      );

      recurringRevenue = recurringTotal;
      recurringPct = roundOrNull(percentOf(recurringTotal, revenueTtm.value), 2);
      recurringFactIds = [
        ...(revenueTtm.factId ? [revenueTtm.factId] : []),
        ...streams.map((fact) => fact.id),
      ];
    }
  } else if (recurringPct !== null && revenueTtm.value !== null) {
    recurringRevenue = (recurringPct / 100) * revenueTtm.value;
  }

  // -- Contracted -------------------------------------------------------
  const statedContracted = readBusinessNumber(
    snapshot,
    'revenue.contracted_pct',
  );

  let contractedPct = roundOrNull(statedContracted.value, 2);
  let contractedFactIds = statedContracted.factId
    ? [statedContracted.factId]
    : [];

  if (contractedPct === null && revenueTtm.value && revenueTtm.value > 0) {
    const contractedCustomers = snapshot
      .entities('customer')
      .filter(
        (entity) =>
          asBoolean(
            snapshot.fact(entity.id, 'customer.contract_in_place')?.value,
          ) === true,
      );

    if (contractedCustomers.length > 0) {
      const contractedRevenue = sum(
        contractedCustomers.map(
          (entity) =>
            asNumber(snapshot.fact(entity.id, 'customer.revenue.ttm')?.value) ??
            0,
        ),
      );

      contractedPct = roundOrNull(
        percentOf(contractedRevenue, revenueTtm.value),
        2,
      );
      contractedFactIds = [
        ...(revenueTtm.factId ? [revenueTtm.factId] : []),
        ...contractedCustomers.flatMap((entity) =>
          [
            snapshot.fact(entity.id, 'customer.contract_in_place')?.id,
            snapshot.fact(entity.id, 'customer.revenue.ttm')?.id,
          ].filter((id): id is string => Boolean(id)),
        ),
      ];
    }
  }

  const contractedRevenueTtm =
    contractedPct !== null && revenueTtm.value !== null
      ? roundOrNull((contractedPct / 100) * revenueTtm.value, 2)
      : null;

  // -- Retention --------------------------------------------------------
  const retention = readBusinessNumber(
    snapshot,
    'customers.revenue_retention_pct',
  );

  // -- Monthly volatility ------------------------------------------------
  const monthlyFact = readBusinessSeries(snapshot, 'business.revenue.monthly');

  const monthlyFromPeriods: TimeSeriesPoint[] = financialPeriods
    .filter((period) => period.periodType === 'month')
    .map((period) => ({
      period: period.periodStart.slice(0, 7),
      value: period.revenue,
    }))
    .sort((a, b) => a.period.localeCompare(b.period));

  const monthlySeries =
    monthlyFact.value && monthlyFact.value.length >= monthlyFromPeriods.length
      ? monthlyFact.value
      : monthlyFromPeriods;

  const cvWindow = latestMonths(monthlySeries, CV_WINDOW_MONTHS);

  const monthlyCv =
    cvWindow.length >= CV_MINIMUM_MONTHS
      ? roundOrNull(
          detrendedCoefficientOfVariation(cvWindow.map((point) => point.value)),
          4,
        )
      : null;

  // -- Gross margin volatility -------------------------------------------
  const marginFact = readBusinessSeries(
    snapshot,
    'financials.gross_margin.monthly',
  );

  const marginFromPeriods: TimeSeriesPoint[] = financialPeriods
    .filter((period) => period.periodType === 'month' && period.revenue > 0)
    .map((period) => ({
      period: period.periodStart.slice(0, 7),
      value: ((period.revenue - period.cogs) / period.revenue) * 100,
    }))
    .sort((a, b) => a.period.localeCompare(b.period));

  const marginSeries =
    marginFact.value && marginFact.value.length >= marginFromPeriods.length
      ? marginFact.value
      : marginFromPeriods;

  const marginWindow = latestMonths(marginSeries, CV_WINDOW_MONTHS);

  const marginCv =
    marginWindow.length >= CV_MINIMUM_MONTHS
      ? roundOrNull(
          detrendedCoefficientOfVariation(
            marginWindow.map((point) => point.value),
          ),
          4,
        )
      : null;

  const monthlyFactIds = monthlyFact.factId ? [monthlyFact.factId] : [];
  const marginFactIds = marginFact.factId ? [marginFact.factId] : [];

  const metrics: MetricComputation[] = [
    {
      key: 'revenue.recurring_pct',
      value: recurringPct,
      factIds: recurringFactIds,
      missingInputs: ['revenue.recurring_pct'],
    },
    {
      key: 'revenue.contracted_pct',
      value: contractedPct,
      factIds: contractedFactIds,
      missingInputs: ['revenue.contracted_pct', 'customer.contract_in_place'],
    },
    {
      key: 'revenue.gross_retention_pct',
      value: roundOrNull(retention.value, 2),
      factIds: retention.factId ? [retention.factId] : [],
      missingInputs: ['customers.revenue_retention_pct'],
    },
    {
      key: 'revenue.monthly_cv',
      value: monthlyCv,
      factIds: monthlyFactIds,
      missingInputs: ['business.revenue.monthly'],
      note:
        monthlyCv === null
          ? `Needs at least ${CV_MINIMUM_MONTHS} months of revenue history. ${cvWindow.length} ${cvWindow.length === 1 ? 'month is' : 'months are'} on file.`
          : `Over the last ${cvWindow.length} months, with the growth trend removed, revenue moves ${Math.round(monthlyCv * 100)}% around its average.`,
    },
    {
      key: 'revenue.gross_margin_cv',
      value: marginCv,
      factIds: marginFactIds,
      missingInputs: ['financials.gross_margin.monthly'],
      note:
        marginCv === null
          ? `Needs at least ${CV_MINIMUM_MONTHS} months of gross margin history. ${marginWindow.length} ${marginWindow.length === 1 ? 'month is' : 'months are'} on file.`
          : `Over the last ${marginWindow.length} months, with the trend removed, gross margin moves ${Math.round(marginCv * 100)}% around its average.`,
    },
  ];

  const pillar = assemblePillar('revenue_quality', metrics);

  const value: RevenuePredictabilityDetail = {
    ...pillar,
    pillarKey: 'revenue_quality',
    recurringRevenuePct: recurringPct,
    contractedRevenuePct: contractedPct,
    grossRetentionPct: roundOrNull(retention.value, 2),
    monthlyRevenueCv: monthlyCv,
    grossMarginCv: marginCv,
    monthsAnalyzed: cvWindow.length,
    trendAdjusted: monthlyCv !== null,
    monthlyRevenue: monthlySeries,
    grossMarginMonths: marginWindow.length,
    recurringRevenueTtm: roundOrNull(recurringRevenue, 2),
    contractedRevenueTtm,
    cvWindowMonths: CV_WINDOW_MONTHS,
  };

  return {
    value,
    usedFactIds: pillar.usedFactIds,
    missingFactKeys: pillar.missingFactKeys,
  };
}
