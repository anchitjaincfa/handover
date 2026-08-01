/**
 * Monthly profit-and-loss arithmetic.
 *
 * Kept here rather than in the financials screen because AGENTS.md rule 8 is
 * absolute: no component computes a business figure. The table renders what
 * this returns.
 */

import { mean, percentOf, roundOrNull, sum } from './math';
import type { FinancialPeriodRecord } from './snapshot';

export interface PnlRow {
  id: string;
  /** `2026-02`. */
  period: string;
  label: string;
  periodStart: string;
  periodEnd: string;
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPct: number | null;
  operatingExpense: number;
  operatingIncome: number;
  operatingMarginPct: number | null;
  ownerComp: number;
  depreciationAmortization: number;
  interest: number;
  taxes: number;
  netIncome: number;
  /** True when this month does not cover its own costs. */
  operatingLoss: boolean;
}

export interface PnlSummary {
  rows: PnlRow[];
  totals: {
    revenue: number;
    cogs: number;
    grossProfit: number;
    grossMarginPct: number | null;
    operatingExpense: number;
    operatingIncome: number;
    netIncome: number;
  };
  averageMonthlyRevenue: number | null;
  bestMonth: PnlRow | null;
  worstMonth: PnlRow | null;
  lossMonths: PnlRow[];
  monthCount: number;
}

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function monthLabel(period: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(period);
  if (!match) return period;

  const index = Number(match[2]) - 1;
  if (index < 0 || index > 11) return period;

  return `${MONTH_LABELS[index]} ${match[1]}`;
}

export function buildMonthlyPnl(
  periods: readonly FinancialPeriodRecord[],
): PnlSummary {
  const rows: PnlRow[] = periods
    .filter((period) => period.periodType === 'month')
    .slice()
    .sort((a, b) => a.periodStart.localeCompare(b.periodStart))
    .map((period) => {
      const grossProfit = period.revenue - period.cogs;
      const operatingIncome = grossProfit - period.operatingExpense;
      const netIncome = operatingIncome - period.interest - period.taxes;
      const key = period.periodStart.slice(0, 7);

      return {
        id: period.id,
        period: key,
        label: monthLabel(key),
        periodStart: period.periodStart,
        periodEnd: period.periodEnd,
        revenue: period.revenue,
        cogs: period.cogs,
        grossProfit: roundOrNull(grossProfit, 2) ?? 0,
        grossMarginPct: roundOrNull(percentOf(grossProfit, period.revenue), 1),
        operatingExpense: period.operatingExpense,
        operatingIncome: roundOrNull(operatingIncome, 2) ?? 0,
        operatingMarginPct: roundOrNull(
          percentOf(operatingIncome, period.revenue),
          1,
        ),
        ownerComp: period.ownerComp,
        depreciationAmortization: period.depreciationAmortization,
        interest: period.interest,
        taxes: period.taxes,
        netIncome: roundOrNull(netIncome, 2) ?? 0,
        operatingLoss: operatingIncome < 0,
      } satisfies PnlRow;
    });

  const revenue = sum(rows.map((row) => row.revenue));
  const cogs = sum(rows.map((row) => row.cogs));
  const grossProfit = sum(rows.map((row) => row.grossProfit));
  const operatingExpense = sum(rows.map((row) => row.operatingExpense));
  const operatingIncome = sum(rows.map((row) => row.operatingIncome));
  const netIncome = sum(rows.map((row) => row.netIncome));

  const best = rows.reduce<PnlRow | null>(
    (found, row) => (found === null || row.revenue > found.revenue ? row : found),
    null,
  );

  const worst = rows.reduce<PnlRow | null>(
    (found, row) => (found === null || row.revenue < found.revenue ? row : found),
    null,
  );

  return {
    rows,
    totals: {
      revenue: roundOrNull(revenue, 2) ?? 0,
      cogs: roundOrNull(cogs, 2) ?? 0,
      grossProfit: roundOrNull(grossProfit, 2) ?? 0,
      grossMarginPct: roundOrNull(percentOf(grossProfit, revenue), 1),
      operatingExpense: roundOrNull(operatingExpense, 2) ?? 0,
      operatingIncome: roundOrNull(operatingIncome, 2) ?? 0,
      netIncome: roundOrNull(netIncome, 2) ?? 0,
    },
    averageMonthlyRevenue: roundOrNull(
      mean(rows.map((row) => row.revenue)),
      2,
    ),
    bestMonth: best,
    worstMonth: worst,
    lossMonths: rows.filter((row) => row.operatingLoss),
    monthCount: rows.length,
  };
}

/** Annual and TTM rows, for the three-year view above the monthly table. */
export interface AnnualPnlRow extends Omit<PnlRow, 'label'> {
  label: string;
  periodType: 'year' | 'ttm' | 'quarter';
  /** Growth on the previous row, when there is one. */
  revenueGrowthPct: number | null;
}

export function buildAnnualPnl(
  periods: readonly FinancialPeriodRecord[],
): AnnualPnlRow[] {
  const ordered = periods
    .filter(
      (
        period,
      ): period is FinancialPeriodRecord & {
        periodType: 'year' | 'ttm' | 'quarter';
      } =>
        period.periodType === 'year' ||
        period.periodType === 'ttm' ||
        period.periodType === 'quarter',
    )
    .slice()
    .sort((a, b) => a.periodStart.localeCompare(b.periodStart));

  return ordered.map((period, index) => {
    const grossProfit = period.revenue - period.cogs;
    const operatingIncome = grossProfit - period.operatingExpense;
    const netIncome = operatingIncome - period.interest - period.taxes;

    const previous = ordered[index - 1];
    const growth =
      previous && previous.periodType === period.periodType && previous.revenue > 0
        ? roundOrNull(
            percentOf(period.revenue - previous.revenue, previous.revenue),
            1,
          )
        : null;

    return {
      id: period.id,
      period: period.periodStart.slice(0, 7),
      label:
        period.periodType === 'ttm'
          ? `Trailing 12 months to ${monthLabel(period.periodEnd.slice(0, 7))}`
          : period.periodType === 'year'
            ? period.periodStart.slice(0, 4)
            : `${period.periodStart.slice(0, 7)} quarter`,
      periodType: period.periodType,
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      revenue: period.revenue,
      cogs: period.cogs,
      grossProfit: roundOrNull(grossProfit, 2) ?? 0,
      grossMarginPct: roundOrNull(percentOf(grossProfit, period.revenue), 1),
      operatingExpense: period.operatingExpense,
      operatingIncome: roundOrNull(operatingIncome, 2) ?? 0,
      operatingMarginPct: roundOrNull(
        percentOf(operatingIncome, period.revenue),
        1,
      ),
      ownerComp: period.ownerComp,
      depreciationAmortization: period.depreciationAmortization,
      interest: period.interest,
      taxes: period.taxes,
      netIncome: roundOrNull(netIncome, 2) ?? 0,
      operatingLoss: operatingIncome < 0,
      revenueGrowthPct: growth,
    } satisfies AnnualPnlRow;
  });
}
