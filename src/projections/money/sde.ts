/**
 * `sde.normalized` — the bridge from book net income to seller's discretionary
 * earnings, split into the part a buyer will accept and the part they will
 * argue about.
 *
 * Two numbers come out of here and they are never merged:
 *   - **Seller-presented SDE**: net income plus every add-back as claimed.
 *   - **Defensible SDE**: net income plus only what survives review.
 *
 * The difference is the contested spread, and it is the number that gets
 * negotiated. Showing one figure would be doing the owner a disservice.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  NormalizedSdeOutput,
  ProjectionResult,
} from '@/contracts/projections';

import { percentOf, roundOrNull, sum } from '../math';
import { readBusinessNumber } from '../read';
import { ledger, type AddbackRecord } from '../snapshot';

export const NORMALIZED_SDE_VERSION = 1;

/**
 * How much of a claimed add-back survives review.
 *
 * `unreviewed` deliberately passes the full amount through: nobody has looked
 * at it yet, and assuming a haircut nobody applied would be inventing a
 * number. The line is still flagged as contested when its buyer-defensibility
 * is anything other than high, so the interface can say so.
 */
export function includedAddbackAmount(addback: AddbackRecord): number {
  switch (addback.advisorStatus) {
    case 'rejected':
      return 0;
    case 'adjusted':
      return addback.advisorAmount ?? addback.amount;
    case 'accepted':
    case 'unreviewed':
    default:
      return addback.amount;
  }
}

/** True when a buyer is likely to challenge this line as presented. */
export function isContested(addback: AddbackRecord): boolean {
  if (addback.advisorStatus === 'rejected') return true;
  if (addback.advisorStatus === 'adjusted') return true;
  if (addback.advisorStatus === 'accepted') return false;

  return (
    addback.buyerDefensibility !== 'high' ||
    addback.evidenceDocumentId === null ||
    addback.recurring
  );
}

export interface SdeBridgeLine {
  id: string;
  label: string;
  category: string;
  /** As presented by the seller. Negative for a required reduction. */
  amount: number;
  /** What survives review. */
  includedAmount: number;
  /** `amount − includedAmount`. Positive means the seller loses this much. */
  contestedAmount: number;
  advisorStatus: AddbackRecord['advisorStatus'];
  buyerDefensibility: AddbackRecord['buyerDefensibility'];
  recurring: boolean;
  evidenceGrade: AddbackRecord['evidenceGrade'];
  evidenceDocumentId: string | null;
  evidenceDocumentName: string | null;
  periodLabel: string | null;
  notes: string | null;
  contested: boolean;
  /** Plain-language reason this line is or is not defensible. */
  reason: string;
}

export interface NormalizedSdeDetail extends NormalizedSdeOutput {
  /** Seller-presented SDE: net income plus every add-back as claimed. */
  sellerPresentedSde: number | null;
  /** Defensible SDE: net income plus what survives review. */
  defensibleSde: number | null;
  /** Seller-presented minus defensible. */
  contestedSpread: number;
  contestedSpreadPctOfSeller: number | null;
  revenueTtm: number | null;
  sellerSdeMarginPct: number | null;
  defensibleSdeMarginPct: number | null;
  interest: number | null;
  depreciationAmortization: number | null;
  ebitda: number | null;
  lines: SdeBridgeLine[];
  contestedLines: SdeBridgeLine[];
  hasAddbacks: boolean;
}

function lineReason(addback: AddbackRecord, included: number): string {
  if (addback.advisorStatus === 'rejected') {
    return 'Reviewed and disallowed. A buyer will treat this as a real cost of running the business.';
  }
  if (addback.advisorStatus === 'adjusted') {
    return `Reviewed and reduced to ${included.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}. The rest is not supportable as presented.`;
  }
  if (addback.advisorStatus === 'accepted') {
    return 'Reviewed and accepted in full.';
  }

  const problems: string[] = [];
  if (addback.evidenceDocumentId === null) {
    problems.push('there is no supporting document on file');
  }
  if (addback.recurring) {
    problems.push('it recurs, so it is not a one-off');
  }
  if (addback.buyerDefensibility === 'low') {
    problems.push('buyers routinely disallow this category');
  } else if (addback.buyerDefensibility === 'medium') {
    problems.push('buyers accept this category only with substantiation');
  }

  if (problems.length === 0) {
    return 'Not yet reviewed, but documented and in a category buyers accept.';
  }

  return `Not yet reviewed, and ${problems.join('; ')}.`;
}

export function computeNormalizedSde(
  snapshot: FactSnapshot,
): ProjectionResult<NormalizedSdeDetail> {
  const { addbacks, financialPeriods } = ledger(snapshot);

  const netIncomeFact = readBusinessNumber(snapshot, 'business.net_income.ttm');
  const revenueFact = readBusinessNumber(snapshot, 'business.revenue.ttm');

  const ttmPeriod = financialPeriods.find(
    (period) => period.periodType === 'ttm',
  );

  const netIncome =
    netIncomeFact.value ??
    (ttmPeriod
      ? ttmPeriod.revenue -
        ttmPeriod.cogs -
        ttmPeriod.operatingExpense -
        ttmPeriod.interest -
        ttmPeriod.taxes
      : null);

  const revenueTtm = revenueFact.value ?? ttmPeriod?.revenue ?? null;

  const lines: SdeBridgeLine[] = addbacks.map((addback) => {
    const included = includedAddbackAmount(addback);

    return {
      id: addback.id,
      label: addback.description,
      category: addback.category,
      amount: addback.amount,
      includedAmount: included,
      contestedAmount: roundOrNull(addback.amount - included, 2) ?? 0,
      advisorStatus: addback.advisorStatus,
      buyerDefensibility: addback.buyerDefensibility,
      recurring: addback.recurring,
      evidenceGrade: addback.evidenceGrade,
      evidenceDocumentId: addback.evidenceDocumentId,
      evidenceDocumentName: addback.evidenceDocumentName,
      periodLabel: addback.periodLabel,
      notes: addback.notes,
      contested: isContested(addback),
      reason: lineReason(addback, included),
    };
  });

  const proposedAddbacks = roundOrNull(sum(lines.map((line) => line.amount)), 2) ?? 0;
  const acceptedAddbacks =
    roundOrNull(sum(lines.map((line) => line.includedAmount)), 2) ?? 0;

  const hasAddbacks = lines.length > 0;

  const sellerPresentedSde =
    netIncome === null ? null : roundOrNull(netIncome + proposedAddbacks, 2);

  const defensibleSde =
    netIncome === null ? null : roundOrNull(netIncome + acceptedAddbacks, 2);

  const contestedSpread =
    roundOrNull(proposedAddbacks - acceptedAddbacks, 2) ?? 0;

  const contestedSpreadPct =
    sellerPresentedSde !== null && sellerPresentedSde !== 0
      ? roundOrNull(percentOf(contestedSpread, sellerPresentedSde), 2)
      : null;

  /**
   * How much of the seller's number a buyer is likely to accept without a
   * fight. Below 5% contested is high confidence; past 20% every line gets
   * read out loud in a conference room.
   */
  let defensibility: 'low' | 'medium' | 'high' | null = null;
  if (sellerPresentedSde !== null && hasAddbacks) {
    const share = Math.abs(contestedSpreadPct ?? 0);
    defensibility = share <= 5 ? 'high' : share <= 20 ? 'medium' : 'low';
  }

  const interestAddback = lines.find((line) =>
    line.category.toLowerCase().includes('interest'),
  );
  const daAddback = lines.find(
    (line) =>
      line.category.toLowerCase().includes('depreciation') ||
      line.category.toLowerCase().includes('amortization'),
  );

  const interest = interestAddback?.amount ?? ttmPeriod?.interest ?? null;
  const depreciation =
    daAddback?.amount ?? ttmPeriod?.depreciationAmortization ?? null;

  const ebitda =
    netIncome === null
      ? null
      : roundOrNull(netIncome + (interest ?? 0) + (depreciation ?? 0), 2);

  const value: NormalizedSdeDetail = {
    netIncome: roundOrNull(netIncome, 2),
    reportedSde: sellerPresentedSde,
    proposedAddbacks,
    advisorAcceptedAddbacks: acceptedAddbacks,
    normalizedSde: defensibleSde,
    defensibility,
    bridge: lines.map((line) => ({
      label: line.label,
      amount: line.amount,
      evidenceGrade: line.evidenceGrade,
      advisorStatus: line.advisorStatus,
      includedAmount: line.includedAmount,
    })),
    sellerPresentedSde,
    defensibleSde,
    contestedSpread,
    contestedSpreadPctOfSeller: contestedSpreadPct,
    revenueTtm,
    sellerSdeMarginPct:
      sellerPresentedSde === null
        ? null
        : roundOrNull(percentOf(sellerPresentedSde, revenueTtm), 2),
    defensibleSdeMarginPct:
      defensibleSde === null
        ? null
        : roundOrNull(percentOf(defensibleSde, revenueTtm), 2),
    interest: roundOrNull(interest, 2),
    depreciationAmortization: roundOrNull(depreciation, 2),
    ebitda,
    lines,
    contestedLines: lines.filter((line) => line.contested),
    hasAddbacks,
  };

  const missingFactKeys: string[] = [];
  if (netIncome === null) missingFactKeys.push('business.net_income.ttm');
  if (!hasAddbacks) missingFactKeys.push('addback.total');
  if (revenueTtm === null) missingFactKeys.push('business.revenue.ttm');

  return {
    value,
    usedFactIds: [
      ...(netIncomeFact.factId ? [netIncomeFact.factId] : []),
      ...(revenueFact.factId ? [revenueFact.factId] : []),
    ],
    missingFactKeys,
  };
}
