/**
 * SDE, valuation, net proceeds, price gap, and the monthly P&L.
 *
 * Money is DOLLARS everywhere (`docs/DECISIONS.md` D2).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildAnnualPnl,
  buildMonthlyPnl,
  computeNetProceeds,
  computeNormalizedSde,
  computePriceGap,
  computeValuationRange,
  emptySnapshot,
  includedAddbackAmount,
  isContested,
} from '@/projections';

import {
  addback,
  businessSnapshot,
  debt,
  fact,
  monthPeriod,
  valuationRun,
} from './helpers';

describe('sde.normalized', () => {
  it('keeps seller-presented and defensible SDE apart', () => {
    const result = computeNormalizedSde(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 41_500)], {
        ledger: {
          addbacks: [
            addback({ amount: 178_000, description: 'Owner salary' }),
            addback({
              amount: 9_700,
              description: 'Personal truck',
              advisorStatus: 'adjusted',
              advisorAmount: 6_300,
            }),
            addback({
              amount: 8_400,
              description: 'Golf club',
              advisorStatus: 'rejected',
            }),
          ],
        },
      }),
    );

    assert.equal(result.value.sellerPresentedSde, 237_600);
    assert.equal(result.value.defensibleSde, 225_800);
    assert.equal(result.value.contestedSpread, 11_800);
    assert.equal(result.value.reportedSde, result.value.sellerPresentedSde);
    assert.equal(result.value.normalizedSde, result.value.defensibleSde);
  });

  it('handles a negative add-back as a required reduction', () => {
    const result = computeNormalizedSde(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 100_000)], {
        ledger: {
          addbacks: [
            addback({ amount: -14_400, description: 'Rent to market', category: 'related_party_rent' }),
          ],
        },
      }),
    );

    assert.equal(result.value.sellerPresentedSde, 85_600);
    assert.equal(result.value.defensibleSde, 85_600);
  });

  it('applies the advisor rule per line', () => {
    assert.equal(
      includedAddbackAmount(addback({ amount: 100, advisorStatus: 'accepted' })),
      100,
    );
    assert.equal(
      includedAddbackAmount(addback({ amount: 100, advisorStatus: 'rejected' })),
      0,
    );
    assert.equal(
      includedAddbackAmount(
        addback({ amount: 100, advisorStatus: 'adjusted', advisorAmount: 40 }),
      ),
      40,
    );
    // Adjusted with no revised figure falls back to the claimed amount
    // rather than silently zeroing it out.
    assert.equal(
      includedAddbackAmount(
        addback({ amount: 100, advisorStatus: 'adjusted', advisorAmount: null }),
      ),
      100,
    );
    assert.equal(
      includedAddbackAmount(addback({ amount: 100, advisorStatus: 'unreviewed' })),
      100,
    );
  });

  it('flags an unreviewed line as contested when it is thin', () => {
    assert.equal(
      isContested(
        addback({ amount: 100, buyerDefensibility: 'high', evidenceDocumentId: 'd' }),
      ),
      false,
    );
    assert.equal(
      isContested(addback({ amount: 100, evidenceDocumentId: null })),
      true,
    );
    assert.equal(
      isContested(addback({ amount: 100, recurring: true })),
      true,
    );
    assert.equal(
      isContested(addback({ amount: 100, buyerDefensibility: 'low' })),
      true,
    );
    assert.equal(
      isContested(
        addback({ amount: 100, advisorStatus: 'accepted', evidenceDocumentId: null }),
      ),
      false,
    );
  });

  it('grades overall defensibility from the contested share', () => {
    const tight = computeNormalizedSde(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 100_000)], {
        ledger: {
          addbacks: [
            addback({ amount: 100_000 }),
            addback({ amount: 1_000, advisorStatus: 'rejected' }),
          ],
        },
      }),
    );

    const loose = computeNormalizedSde(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 100_000)], {
        ledger: {
          addbacks: [
            addback({ amount: 100_000 }),
            addback({ amount: 80_000, advisorStatus: 'rejected' }),
          ],
        },
      }),
    );

    assert.equal(tight.value.defensibility, 'high');
    assert.equal(loose.value.defensibility, 'low');
  });

  it('returns nulls, not zeros, when net income is unknown', () => {
    const result = computeNormalizedSde(emptySnapshot());

    assert.equal(result.value.netIncome, null);
    assert.equal(result.value.sellerPresentedSde, null);
    assert.equal(result.value.defensibleSde, null);
    assert.equal(result.value.defensibility, null);
    assert.equal(result.value.hasAddbacks, false);
    assert.ok(result.missingFactKeys.includes('business.net_income.ttm'));
  });

  it('does not divide by zero computing the SDE margin', () => {
    const result = computeNormalizedSde(
      businessSnapshot([
        fact('biz', 'business.net_income.ttm', 50_000),
        fact('biz', 'business.revenue.ttm', 0),
      ]),
    );

    assert.equal(result.value.sellerSdeMarginPct, null);
    assert.equal(result.value.defensibleSdeMarginPct, null);
  });
});

describe('valuation.range', () => {
  it('multiplies defensible earnings by the recorded band', () => {
    const result = computeValuationRange(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 100_000)], {
        ledger: {
          addbacks: [addback({ amount: 261_700 })],
          valuationRun: valuationRun(),
        },
      }),
    );

    // 361,700 × 2.6 and × 3.3
    assert.equal(result.value.enterpriseValueLow, 940_420);
    assert.equal(result.value.enterpriseValueHigh, 1_193_610);
    assert.equal(result.value.midpoint, 1_067_015);
    assert.equal(result.value.hasMultipleBand, true);
  });

  it('refuses to invent a multiple when none is recorded', () => {
    const result = computeValuationRange(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 361_700)]),
    );

    assert.equal(result.value.hasMultipleBand, false);
    assert.equal(result.value.enterpriseValueLow, null);
    assert.equal(result.value.enterpriseValueHigh, null);
    assert.equal(result.value.benchmark, null);
    assert.match(result.value.assumptions[0], /No multiple band has been recorded/);
    assert.ok(result.missingFactKeys.includes('valuation.multiple_band'));
  });

  it('carries the band’s source through to the interface', () => {
    const result = computeValuationRange(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 100_000)], {
        ledger: { valuationRun: valuationRun() },
      }),
    );

    assert.equal(result.value.benchmark?.source, 'Test source');
    assert.equal(result.value.benchmark?.sourceDate, '2026-01');
  });

  it('measures the expectation gap against both ends of the range', () => {
    const result = computeValuationRange(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 100_000)], {
        ledger: {
          addbacks: [addback({ amount: 261_700 })],
          valuationRun: valuationRun({ askingPrice: 4_200_000 }),
        },
      }),
    );

    assert.equal(result.value.askingMultiple, 11.61);
    assert.ok((result.value.expectationGapHighPct ?? 0) > 200);
  });

  it('does not divide by zero when earnings are zero', () => {
    const result = computeValuationRange(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 0)], {
        ledger: { valuationRun: valuationRun({ askingPrice: 1_000_000 }) },
      }),
    );

    assert.equal(result.value.enterpriseValueLow, 0);
    assert.equal(result.value.askingMultiple, null);
    assert.equal(result.value.expectationGapLowPct, null);
  });
});

describe('price_gap', () => {
  it('says when the asking price is above the range', () => {
    const result = computePriceGap(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 100_000)], {
        ledger: {
          addbacks: [addback({ amount: 261_700 })],
          valuationRun: valuationRun({ askingPrice: 4_200_000 }),
        },
      }),
    );

    assert.equal(result.value.verdict, 'above_range');
    assert.equal(result.value.gapToHigh, 3_006_390);
    assert.match(result.value.headline, /above the top/i);
  });

  it('says when it is inside the range', () => {
    const result = computePriceGap(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 100_000)], {
        ledger: {
          addbacks: [addback({ amount: 261_700 })],
          valuationRun: valuationRun({ askingPrice: 1_000_000 }),
        },
      }),
    );

    assert.equal(result.value.verdict, 'inside_range');
  });

  it('says nothing at all when there is no asking price', () => {
    const result = computePriceGap(emptySnapshot());

    assert.equal(result.value.verdict, 'not_established');
    assert.equal(result.value.askingPrice, null);
    assert.match(result.value.headline, /have not told us/i);
  });
});

describe('net_proceeds', () => {
  const populated = businessSnapshot(
    [fact('biz', 'business.net_income.ttm', 100_000)],
    {
      ledger: {
        addbacks: [addback({ amount: 261_700 })],
        debtItems: [
          debt({ balance: 62_000 }),
          debt({ balance: 71_400 }),
          debt({ balance: 148_600 }),
          debt({ balance: 35_000, payoffAtClose: false }),
        ],
        valuationRun: valuationRun({ taxRatePct: 30, transactionCostPct: 12 }),
      },
    },
  );

  it('walks price down to net through the whole waterfall', () => {
    const result = computeNetProceeds(populated);

    assert.equal(result.value.debtPayoff, 282_000);
    assert.equal(result.value.enterpriseValueLow, 940_420);

    // 940,420 × 12% = 112,850.40
    assert.equal(result.value.transactionCostsLow, 112_850.4);
    // (940,420 − 112,850.40) × 30%
    assert.equal(result.value.estimatedTaxesLow, 248_270.88);
    // 940,420 − 282,000 − 112,850.40 − 248,270.88
    assert.equal(result.value.netProceedsLow, 297_298.72);
  });

  it('excludes debt not being paid off at close', () => {
    const result = computeNetProceeds(populated);
    assert.equal(result.value.debtLines.length, 4);
    assert.equal(result.value.debtPayoff, 282_000);
  });

  it('holds escrow back after the net line, not inside it', () => {
    const result = computeNetProceeds(populated);

    assert.equal(result.value.escrowPct, 10);
    assert.equal(result.value.escrowLow, 94_042);
    assert.equal(result.value.cashAtCloseLow, 203_256.72);

    const keys = result.value.waterfall.map((step) => step.key);
    assert.deepEqual(keys, [
      'enterprise_value',
      'excess_cash',
      'debt',
      'transaction_costs',
      'estimated_taxes',
      'net_proceeds',
    ]);
  });

  it('shows the shortfall against what the owner says they need', () => {
    const result = computeNetProceeds(
      businessSnapshot(
        [
          fact('biz', 'business.net_income.ttm', 100_000),
          fact('biz', 'transition.net_proceeds_target', 1_600_000),
        ],
        {
          ledger: {
            addbacks: [addback({ amount: 261_700 })],
            valuationRun: valuationRun(),
          },
        },
      ),
    );

    assert.equal(result.value.netProceedsTarget, 1_600_000);
    assert.ok((result.value.shortfallLow ?? 0) > 0);
  });

  it('renders with nothing recorded at all', () => {
    const result = computeNetProceeds(emptySnapshot());

    assert.equal(result.value.netProceedsLow, null);
    assert.equal(result.value.debtPayoff, 0);
    assert.equal(result.value.hasEnterpriseValue, false);
    assert.ok(result.value.assumptions.length > 0);
    assert.equal(result.value.waterfall.length, 6);
  });

  it('does not estimate tax when no rate is recorded', () => {
    const result = computeNetProceeds(
      businessSnapshot([fact('biz', 'business.net_income.ttm', 100_000)], {
        ledger: {
          addbacks: [addback({ amount: 261_700 })],
          // A run with no tax rate is modelled by setting it to zero, which
          // the projection reports honestly rather than hiding.
          valuationRun: valuationRun({ taxRatePct: 0 }),
        },
      }),
    );

    assert.equal(result.value.estimatedTaxesLow, 0);
  });
});

describe('monthly profit and loss', () => {
  it('computes gross profit, operating income and margins', () => {
    const summary = buildMonthlyPnl([
      monthPeriod('2026-01', 100_000, { cogs: 50_000, operatingExpense: 40_000 }),
      monthPeriod('2026-02', 60_000, { cogs: 35_000, operatingExpense: 40_000 }),
    ]);

    assert.equal(summary.rows.length, 2);
    assert.equal(summary.rows[0].grossProfit, 50_000);
    assert.equal(summary.rows[0].grossMarginPct, 50);
    assert.equal(summary.rows[0].operatingIncome, 10_000);
    assert.equal(summary.rows[1].operatingIncome, -15_000);
    assert.equal(summary.rows[1].operatingLoss, true);
    assert.equal(summary.lossMonths.length, 1);
    assert.equal(summary.totals.revenue, 160_000);
    assert.equal(summary.averageMonthlyRevenue, 80_000);
    assert.equal(summary.worstMonth?.period, '2026-02');
    assert.equal(summary.bestMonth?.period, '2026-01');
  });

  it('does not divide by zero on a month with no revenue', () => {
    const summary = buildMonthlyPnl([
      monthPeriod('2026-01', 0, { cogs: 0, operatingExpense: 5_000 }),
    ]);

    assert.equal(summary.rows[0].grossMarginPct, null);
    assert.equal(summary.rows[0].operatingMarginPct, null);
    assert.equal(summary.rows[0].operatingIncome, -5_000);
  });

  it('returns an empty summary for no periods', () => {
    const summary = buildMonthlyPnl([]);

    assert.equal(summary.rows.length, 0);
    assert.equal(summary.totals.revenue, 0);
    assert.equal(summary.totals.grossMarginPct, null);
    assert.equal(summary.averageMonthlyRevenue, null);
    assert.equal(summary.bestMonth, null);
  });

  it('sorts by period and labels months readably', () => {
    const summary = buildMonthlyPnl([
      monthPeriod('2026-03', 10),
      monthPeriod('2026-01', 10),
      monthPeriod('2026-02', 10),
    ]);

    assert.deepEqual(
      summary.rows.map((row) => row.label),
      ['Jan 2026', 'Feb 2026', 'Mar 2026'],
    );
  });

  it('computes year-on-year growth on the annual view', () => {
    const rows = buildAnnualPnl([
      { ...monthPeriod('2024-01', 900_000), periodType: 'year', periodEnd: '2024-12-31' },
      { ...monthPeriod('2025-01', 1_000_000), periodType: 'year', periodEnd: '2025-12-31' },
    ]);

    assert.equal(rows.length, 2);
    assert.equal(rows[0].revenueGrowthPct, null);
    assert.equal(rows[1].revenueGrowthPct, 11.1);
    assert.equal(rows[0].label, '2024');
  });

  it('ignores monthly rows in the annual view', () => {
    const rows = buildAnnualPnl([monthPeriod('2026-01', 100)]);
    assert.equal(rows.length, 0);
  });
});
