/**
 * `net_proceeds` — the only number that actually matters to a retiring owner:
 * what lands in their account.
 *
 *   enterprise value
 *   + excess cash
 *   − debt repaid at close
 *   − broker and transaction costs
 *   − estimated tax
 *   = net proceeds
 *   − escrow held back
 *   = cash at closing
 *
 * The tax line is an estimate at a stated blended rate. It is not tax advice
 * and the interface says so.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  NetProceedsOutput,
  ProjectionResult,
} from '@/contracts/projections';

import { roundOrNull, sum } from '../math';
import { readOwnerNumber } from '../read';
import { asNumber, ledger, type DebtItemRecord } from '../snapshot';
import { computeValuationRange } from './valuation';

export const NET_PROCEEDS_VERSION = 1;

export const NET_PROCEEDS_DISCLAIMER =
  'An estimate, not tax advice and not a settlement statement. The tax line uses a single blended rate; your actual tax depends on how the price is allocated, your basis, your state, and how the deal is structured. Show this to your accountant before you plan around it.';

export interface WaterfallStep {
  key:
    | 'enterprise_value'
    | 'excess_cash'
    | 'debt'
    | 'transaction_costs'
    | 'estimated_taxes'
    | 'net_proceeds';
  label: string;
  low: number | null;
  high: number | null;
  /** `positive` adds, `negative` subtracts, `total` is a subtotal. */
  kind: 'positive' | 'negative' | 'total';
  note: string | null;
}

export interface NetProceedsDetail extends NetProceedsOutput {
  waterfall: WaterfallStep[];
  escrowPct: number;
  escrowLow: number | null;
  escrowHigh: number | null;
  cashAtCloseLow: number | null;
  cashAtCloseHigh: number | null;
  /** What the owner said they need, after tax. */
  netProceedsTarget: number | null;
  shortfallLow: number | null;
  shortfallHigh: number | null;
  debtLines: DebtItemRecord[];
  hasEnterpriseValue: boolean;
  assumptions: string[];
}

/** Default escrow when none is recorded. Stated everywhere it is used. */
export const DEFAULT_ESCROW_PCT = 10;

export function computeNetProceeds(
  snapshot: FactSnapshot,
): ProjectionResult<NetProceedsDetail> {
  const { debtItems, valuationRun, deal } = ledger(snapshot);
  const valuation = computeValuationRange(snapshot);

  const { enterpriseValueLow, enterpriseValueHigh } = valuation.value;
  const hasEnterpriseValue =
    enterpriseValueLow !== null && enterpriseValueHigh !== null;

  const payoffLines = debtItems.filter((debt) => debt.payoffAtClose);

  const debtPayoff =
    deal.debtPayoffOverride ??
    (payoffLines.length > 0
      ? (roundOrNull(sum(payoffLines.map((debt) => debt.balance)), 2) ?? 0)
      : (valuationRun?.debt ?? 0));

  const excessCash = valuationRun?.excessCash ?? 0;

  /**
   * Broker fee plus legal, quality-of-earnings and accounting. When the org
   * has recorded both a broker percentage and a fixed cost estimate, they are
   * combined; the stored `transaction_cost_pct` is the fallback.
   */
  const brokerPct = deal.brokerFeePct;
  const fixedCosts = deal.transactionCostsEstimate;

  const storedCostPct = valuationRun?.transactionCostPct ?? null;

  const costFor = (value: number | null): number | null => {
    if (value === null) return null;

    if (brokerPct !== null || fixedCosts !== null) {
      return roundOrNull(
        value * ((brokerPct ?? 0) / 100) + (fixedCosts ?? 0),
        2,
      );
    }

    if (storedCostPct !== null) {
      return roundOrNull(value * (storedCostPct / 100), 2);
    }

    return null;
  };

  const transactionCostsLow = costFor(enterpriseValueLow);
  const transactionCostsHigh = costFor(enterpriseValueHigh);

  const effectiveCostPct =
    brokerPct !== null || fixedCosts !== null
      ? (brokerPct ?? 0)
      : (storedCostPct ?? 0);

  const taxRatePct = valuationRun?.taxRatePct ?? null;

  /**
   * Tax is applied to the gain the owner realises: price plus excess cash,
   * less debt repaid, less transaction costs, less the owner's tax basis.
   * Where no basis is recorded, basis is treated as zero and the assumption
   * is written out — a zero-basis assumption overstates the tax, which is the
   * safer direction to be wrong in for someone planning a retirement.
   */
  const basis = deal.taxBasis ?? 0;

  const grossFor = (
    enterpriseValue: number | null,
    costs: number | null,
  ): number | null => {
    if (enterpriseValue === null) return null;
    return roundOrNull(
      enterpriseValue + excessCash - debtPayoff - (costs ?? 0),
      2,
    );
  };

  const grossLow = grossFor(enterpriseValueLow, transactionCostsLow);
  const grossHigh = grossFor(enterpriseValueHigh, transactionCostsHigh);

  const taxFor = (
    enterpriseValue: number | null,
    costs: number | null,
  ): number | null => {
    if (enterpriseValue === null || taxRatePct === null) return null;

    const gain = enterpriseValue + excessCash - (costs ?? 0) - basis;
    if (gain <= 0) return 0;

    return roundOrNull(gain * (taxRatePct / 100), 2);
  };

  const taxesLow = taxFor(enterpriseValueLow, transactionCostsLow);
  const taxesHigh = taxFor(enterpriseValueHigh, transactionCostsHigh);

  const netLow =
    grossLow === null ? null : roundOrNull(grossLow - (taxesLow ?? 0), 2);
  const netHigh =
    grossHigh === null ? null : roundOrNull(grossHigh - (taxesHigh ?? 0), 2);

  const escrowPct =
    asNumber(valuationRun?.assumptions?.escrowPct) ?? DEFAULT_ESCROW_PCT;

  const escrowLow =
    enterpriseValueLow === null
      ? null
      : roundOrNull(enterpriseValueLow * (escrowPct / 100), 2);
  const escrowHigh =
    enterpriseValueHigh === null
      ? null
      : roundOrNull(enterpriseValueHigh * (escrowPct / 100), 2);

  const targetFact = readOwnerNumber(snapshot, 'transition.net_proceeds_target');
  const target = deal.netProceedsTarget ?? targetFact.value ?? null;

  const waterfall: WaterfallStep[] = [
    {
      key: 'enterprise_value',
      label: 'Price for the business',
      low: enterpriseValueLow,
      high: enterpriseValueHigh,
      kind: 'positive',
      note: 'Cash-free, debt-free — before anything comes off.',
    },
    {
      key: 'excess_cash',
      label: 'Cash you keep',
      low: excessCash,
      high: excessCash,
      kind: 'positive',
      note:
        excessCash === 0
          ? 'No excess cash has been recorded as staying with you.'
          : null,
    },
    {
      key: 'debt',
      label: 'Debt repaid at close',
      low: debtPayoff === 0 ? null : -debtPayoff,
      high: debtPayoff === 0 ? null : -debtPayoff,
      kind: 'negative',
      note:
        payoffLines.length > 0
          ? `${payoffLines.length} ${payoffLines.length === 1 ? 'loan' : 'loans'} paid off from the proceeds. Personal guarantees are released only if each lender agrees in writing.`
          : 'No debt has been recorded for payoff at close.',
    },
    {
      key: 'transaction_costs',
      label: 'Broker, legal and accounting',
      low: transactionCostsLow === null ? null : -transactionCostsLow,
      high: transactionCostsHigh === null ? null : -transactionCostsHigh,
      kind: 'negative',
      note:
        transactionCostsLow === null
          ? 'No fee assumptions have been recorded.'
          : `${effectiveCostPct}% intermediary fee${fixedCosts ? ` plus ${formatUsd(fixedCosts)} of legal, accounting and closing cost` : ''}.`,
    },
    {
      key: 'estimated_taxes',
      label: 'Estimated tax',
      low: taxesLow === null ? null : -taxesLow,
      high: taxesHigh === null ? null : -taxesHigh,
      kind: 'negative',
      note:
        taxRatePct === null
          ? 'No tax rate has been recorded, so no tax has been estimated. Your net will be materially lower than the line above.'
          : `A single blended rate of ${taxRatePct}%${basis > 0 ? ` on the gain over your recorded basis of ${formatUsd(basis)}` : ', with no tax basis recorded, so the whole amount is treated as gain'}.`,
    },
    {
      key: 'net_proceeds',
      label: 'Net to you, after tax',
      low: netLow,
      high: netHigh,
      kind: 'total',
      note: null,
    },
  ];

  const assumptions: string[] = [];

  if (!hasEnterpriseValue) {
    assumptions.push(
      'No valuation range has been established, so nothing below the first line can be worked out yet.',
    );
  }
  if (taxRatePct === null) {
    assumptions.push(
      'No tax rate has been recorded. The figure shown is before tax.',
    );
  }
  if (deal.taxBasis === null && taxRatePct !== null) {
    assumptions.push(
      'Your tax basis in the business has not been recorded, so the estimate treats the whole gain as taxable. Your real tax will usually be lower.',
    );
  }
  if (payoffLines.length === 0 && (valuationRun?.debt ?? 0) === 0) {
    assumptions.push(
      'No debt has been entered. If you have a line of credit, vehicle notes or an SBA loan, they come off the top.',
    );
  }
  assumptions.push(
    `${escrowPct}% of the price is assumed held in escrow for 12 to 18 months. That is money you are owed, not money you have.`,
  );

  const value: NetProceedsDetail = {
    enterpriseValueLow,
    enterpriseValueHigh,
    debtPayoff,
    excessCash,
    transactionCostPct: effectiveCostPct,
    transactionCostsLow,
    transactionCostsHigh,
    estimatedTaxRatePct: taxRatePct ?? 0,
    estimatedTaxesLow: taxesLow,
    estimatedTaxesHigh: taxesHigh,
    netProceedsLow: netLow,
    netProceedsHigh: netHigh,
    waterfall,
    disclaimer: NET_PROCEEDS_DISCLAIMER,
    escrowPct,
    escrowLow,
    escrowHigh,
    cashAtCloseLow:
      netLow === null ? null : roundOrNull(netLow - (escrowLow ?? 0), 2),
    cashAtCloseHigh:
      netHigh === null ? null : roundOrNull(netHigh - (escrowHigh ?? 0), 2),
    netProceedsTarget: target,
    shortfallLow:
      target !== null && netLow !== null ? roundOrNull(target - netLow, 2) : null,
    shortfallHigh:
      target !== null && netHigh !== null
        ? roundOrNull(target - netHigh, 2)
        : null,
    debtLines: [...debtItems],
    hasEnterpriseValue,
    assumptions,
  };

  const missingFactKeys = [...valuation.missingFactKeys];
  if (taxRatePct === null) missingFactKeys.push('proceeds.entity_tax_treatment');
  if (debtItems.length === 0) missingFactKeys.push('debt.balance');

  return {
    value,
    usedFactIds: [
      ...valuation.usedFactIds,
      ...(targetFact.factId ? [targetFact.factId] : []),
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
