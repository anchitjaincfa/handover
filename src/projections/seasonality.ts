/**
 * `seasonality.calendar` — the twelve-month shape of the business, the
 * trough, and the months where cash gets tight.
 *
 * Seasonality is not a curiosity. It sets the working capital a buyer has to
 * bring, and it is where a thinly capitalised buyer fails.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  ProjectionResult,
  SeasonalityCalendarOutput,
} from '@/contracts/projections';

import {
  detrendedCoefficientOfVariation,
  mean,
  monthOf,
  roundOrNull,
  safeDivide,
} from './math';
import { readBusinessNumber, readBusinessSeries, readBusinessString } from './read';
import { ledger, type TimeSeriesPoint } from './snapshot';

export const SEASONALITY_VERSION = 1;

/** A month at or above this index is a peak. */
export const PEAK_INDEX = 115;
/** A month at or below this index is a trough. */
export const TROUGH_INDEX = 85;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const MONTH_ABBREVIATIONS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
] as const;

export interface SeasonalityMonth {
  month: number;
  label: string;
  shortLabel: string;
  averageRevenue: number | null;
  index: number | null;
  /** 0–1 for a heat ramp. Null when there is no data for the month. */
  intensity: number | null;
  observations: number;
  isPeak: boolean;
  isTrough: boolean;
  /** True when average revenue does not cover average cost in this month. */
  operatingLoss: boolean | null;
  averageOperatingIncome: number | null;
  staffingNote: string | null;
  cashNote: string | null;
}

export interface SeasonalityCalendarDetail
  extends SeasonalityCalendarOutput {
  calendar: SeasonalityMonth[];
  monthsOfHistory: number;
  peakToTroughRatio: number | null;
  peakMonth: number | null;
  troughMonth: number | null;
  /** Months where average revenue does not cover average cost. */
  cashSqueezeMonths: number[];
  staffingFlexModel: string | null;
  cashLowBalance: number | null;
  usesSeasonalLineOfCredit: boolean | null;
  hasMonthlyCosts: boolean;
}

function monthIndexFromEnum(value: string | null): number | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase().slice(0, 3);
  const index = MONTH_ABBREVIATIONS.indexOf(
    normalized as (typeof MONTH_ABBREVIATIONS)[number],
  );
  return index === -1 ? null : index + 1;
}

export function computeSeasonalityCalendar(
  snapshot: FactSnapshot,
): ProjectionResult<SeasonalityCalendarDetail> {
  const { financialPeriods } = ledger(snapshot);

  const monthlyFact = readBusinessSeries(snapshot, 'business.revenue.monthly');

  const monthlyPeriods = financialPeriods
    .filter((period) => period.periodType === 'month')
    .sort((a, b) => a.periodStart.localeCompare(b.periodStart));

  const fromPeriods: TimeSeriesPoint[] = monthlyPeriods.map((period) => ({
    period: period.periodStart.slice(0, 7),
    value: period.revenue,
  }));

  const series =
    monthlyFact.value && monthlyFact.value.length >= fromPeriods.length
      ? monthlyFact.value
      : fromPeriods;

  // -- Group by calendar month -------------------------------------------
  const revenueByMonth = new Map<number, number[]>();

  for (const point of series) {
    const month = monthOf(`${point.period}-01`);
    if (month === null) continue;
    const bucket = revenueByMonth.get(month);
    if (bucket) bucket.push(point.value);
    else revenueByMonth.set(month, [point.value]);
  }

  const overallAverage = mean(series.map((point) => point.value));

  // -- Operating income by calendar month --------------------------------
  const operatingByMonth = new Map<number, number[]>();

  for (const period of monthlyPeriods) {
    const month = monthOf(period.periodStart);
    if (month === null) continue;
    const operating =
      period.revenue - period.cogs - period.operatingExpense;
    const bucket = operatingByMonth.get(month);
    if (bucket) bucket.push(operating);
    else operatingByMonth.set(month, [operating]);
  }

  const hasMonthlyCosts = monthlyPeriods.length > 0;

  const cashLowMonthFact = readBusinessString(
    snapshot,
    'seasonality.cash_low_point_month',
  );
  const cashLowMonth = monthIndexFromEnum(cashLowMonthFact.value);
  const cashLowBalance = readBusinessNumber(
    snapshot,
    'seasonality.cash_low_point_balance',
  );
  const staffingModel = readBusinessString(
    snapshot,
    'seasonality.staffing_flex_model',
  );
  const locFact = snapshot.fact(
    snapshot.entities('business')[0]?.id ?? '',
    'seasonality.line_of_credit_used_seasonally',
  );

  const calendar: SeasonalityMonth[] = MONTH_NAMES.map((name, offset) => {
    const month = offset + 1;
    const values = revenueByMonth.get(month) ?? [];
    const average = values.length > 0 ? mean(values) : null;

    const index =
      average !== null && overallAverage !== null && overallAverage !== 0
        ? roundOrNull((average / overallAverage) * 100, 0)
        : null;

    const operatingValues = operatingByMonth.get(month) ?? [];
    const averageOperating =
      operatingValues.length > 0 ? mean(operatingValues) : null;

    const isPeak = index !== null && index >= PEAK_INDEX;
    const isTrough = index !== null && index <= TROUGH_INDEX;

    const staffingNote =
      isPeak && staffingModel.value
        ? `Busiest stretch. Staffing flexes by ${staffingModel.value.replace(/_/g, ' ')}.`
        : isTrough
          ? 'Slowest stretch. Fixed costs do not fall with revenue.'
          : null;

    const cashNote =
      cashLowMonth === month
        ? cashLowBalance.value !== null
          ? `Lowest bank balance of the year, around ${cashLowBalance.value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}.`
          : 'Lowest bank balance of the year.'
        : averageOperating !== null && averageOperating < 0
          ? 'Average month here runs at an operating loss.'
          : null;

    return {
      month,
      label: name,
      shortLabel: name.slice(0, 3),
      averageRevenue: roundOrNull(average, 2),
      index,
      intensity:
        average !== null && overallAverage !== null && overallAverage > 0
          ? Math.max(
              0,
              Math.min(1, safeDivide(average, overallAverage * 1.6) ?? 0),
            )
          : null,
      observations: values.length,
      isPeak,
      isTrough,
      operatingLoss:
        averageOperating === null ? null : averageOperating < 0,
      averageOperatingIncome: roundOrNull(averageOperating, 2),
      staffingNote,
      cashNote,
    } satisfies SeasonalityMonth;
  });

  const measured = calendar.filter((month) => month.averageRevenue !== null);

  const peak = measured.reduce<SeasonalityMonth | null>(
    (best, month) =>
      best === null ||
      (month.averageRevenue ?? 0) > (best.averageRevenue ?? 0)
        ? month
        : best,
    null,
  );

  const trough = measured.reduce<SeasonalityMonth | null>(
    (worst, month) =>
      worst === null ||
      (month.averageRevenue ?? 0) < (worst.averageRevenue ?? 0)
        ? month
        : worst,
    null,
  );

  const peakToTrough =
    peak?.averageRevenue && trough?.averageRevenue && trough.averageRevenue > 0
      ? roundOrNull(peak.averageRevenue / trough.averageRevenue, 2)
      : null;

  const monthlyCv =
    series.length >= 12
      ? roundOrNull(
          detrendedCoefficientOfVariation(series.map((point) => point.value)),
          4,
        )
      : null;

  const value: SeasonalityCalendarDetail = {
    monthsAnalyzed: series.length,
    monthlyCv,
    peakMonths: calendar
      .filter((month) => month.isPeak)
      .map((month) => month.month),
    troughMonths: calendar
      .filter((month) => month.isTrough)
      .map((month) => month.month),
    cashLowPointMonth: cashLowMonth,
    calendar,
    monthsOfHistory: series.length,
    peakToTroughRatio: peakToTrough,
    peakMonth: peak?.month ?? null,
    troughMonth: trough?.month ?? null,
    cashSqueezeMonths: calendar
      .filter((month) => month.operatingLoss === true)
      .map((month) => month.month),
    staffingFlexModel: staffingModel.value,
    cashLowBalance: cashLowBalance.value,
    usesSeasonalLineOfCredit:
      locFact === undefined
        ? null
        : locFact.value === true || locFact.value === 'true',
    hasMonthlyCosts,
  };

  const missingFactKeys: string[] = [];
  if (series.length === 0) missingFactKeys.push('business.revenue.monthly');
  if (cashLowMonth === null) {
    missingFactKeys.push('seasonality.cash_low_point_month');
  }

  return {
    value,
    usedFactIds: [
      ...(monthlyFact.factId ? [monthlyFact.factId] : []),
      ...(cashLowMonthFact.factId ? [cashLowMonthFact.factId] : []),
      ...(cashLowBalance.factId ? [cashLowBalance.factId] : []),
      ...(staffingModel.factId ? [staffingModel.factId] : []),
    ],
    missingFactKeys,
  };
}

export { MONTH_NAMES };
