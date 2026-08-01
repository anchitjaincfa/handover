/**
 * `financial.hygiene` — can a buyer and a lender believe the numbers?
 *
 * Two of the five metrics have no direct numeric input in the taxonomy and
 * are derived here. Both derivations are stated in full in the metric's
 * rationale, because a score the owner cannot follow is a score they will not
 * act on.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  FinancialHygieneOutput,
  ProjectionResult,
} from '@/contracts/projections';

import { daysBetween, percentOf, roundOrNull, sum } from '../math';
import {
  assemblePillar,
  type MetricComputation,
  type PillarDetail,
} from '../pillar-kit';
import {
  businessEntityId,
  readBusinessNumber,
  readBusinessSeries,
  readBusinessString,
} from '../read';
import { includedAddbackAmount } from '../money/sde';
import { ledger } from '../snapshot';

export const FINANCIAL_HYGIENE_VERSION = 1;

/** Interim statements older than this are not "current" for completeness. */
export const INTERIM_CURRENT_DAYS = 60;

export type PlTaxTieStatus =
  | 'yes'
  | 'minor_differences'
  | 'material_differences'
  | 'not_checked';

/**
 * The book-to-tax gap has no numeric fact anywhere in the taxonomy — the only
 * input is `financials.pl_ties_to_tax_return`, an enum. Rather than invent a
 * percentage, each enum value is mapped onto the band it plainly describes and
 * the metric reports a null value with the reason written out.
 */
const TIE_STATUS_TO_BAND_VALUE: Record<PlTaxTieStatus, number | null> = {
  yes: 0.5,
  minor_differences: 2,
  material_differences: 7,
  not_checked: 25,
};

const TIE_STATUS_NOTE: Record<PlTaxTieStatus, string> = {
  yes: 'Your accountant confirms the profit and loss ties to the tax returns. Banded as a gap of 1% or less.',
  minor_differences:
    'Minor differences between the books and the returns. Banded as a gap of 3% or less.',
  material_differences:
    'Material differences between the books and the returns. Banded as a gap of 5% to 10% — a buyer will want the bridge in writing before they go further.',
  not_checked:
    'Nobody has ever reconciled the books to the tax returns. That is a known answer, not a missing one, and it bands at the bottom: the first thing a lender does is compare the two.',
};

export interface CompletenessComponent {
  key: string;
  label: string
  satisfied: boolean;
  detail: string;
  factIds: string[];
}

export interface FinancialHygieneDetail
  extends FinancialHygieneOutput,
    Omit<PillarDetail, 'pillarKey' | 'metrics'> {
  pillarKey: 'financial_hygiene';
  metrics: PillarDetail['metrics'];
  completenessComponents: CompletenessComponent[];
  addbackCount: number;
  documentedAddbackCount: number;
  statementBasis: string | null;
  preparedBy: string | null;
  monthlyPeriodCount: number;
  annualPeriodCount: number;
}

function toTieStatus(value: string | null): PlTaxTieStatus | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  return normalized === 'yes' ||
    normalized === 'minor_differences' ||
    normalized === 'material_differences' ||
    normalized === 'not_checked'
    ? (normalized as PlTaxTieStatus)
    : null;
}

export function computeFinancialHygiene(
  snapshot: FactSnapshot,
): ProjectionResult<FinancialHygieneDetail> {
  const businessId = businessEntityId(snapshot);
  const { addbacks, financialPeriods } = ledger(snapshot);

  const closeDays = readBusinessNumber(
    snapshot,
    'financials.monthly_close_days',
  );
  const taxYears = readBusinessNumber(
    snapshot,
    'financials.tax_returns_available_years',
  );
  const interimThrough = readBusinessString(
    snapshot,
    'financials.interim_current_through',
  );
  const basis = readBusinessString(snapshot, 'financials.statement_basis');
  const preparedBy = readBusinessString(snapshot, 'financials.prepared_by');
  const tieRaw = readBusinessString(snapshot, 'financials.pl_ties_to_tax_return');
  const annualSeries = readBusinessSeries(snapshot, 'business.revenue.annual');
  const monthlySeries = readBusinessSeries(snapshot, 'business.revenue.monthly');

  const tieStatus = toTieStatus(tieRaw.value);

  const monthlyPeriodCount = Math.max(
    monthlySeries.value?.length ?? 0,
    financialPeriods.filter((period) => period.periodType === 'month').length,
  );

  const annualPeriodCount = Math.max(
    annualSeries.value?.length ?? 0,
    financialPeriods.filter((period) => period.periodType === 'year').length,
  );

  const interimAgeDays = daysBetween(interimThrough.value, snapshot.cutoff);

  // -- Statement completeness -------------------------------------------
  /**
   * Five equally weighted components. This measures whether the record is
   * COMPLETE, not whether it is good — quality is what the other four metrics
   * in this pillar are for.
   */
  const components: CompletenessComponent[] = [
    {
      key: 'tax_returns',
      label: 'Three years of business tax returns',
      satisfied: (taxYears.value ?? 0) >= 3,
      detail:
        taxYears.value === null
          ? 'Not established.'
          : `${taxYears.value} ${taxYears.value === 1 ? 'year' : 'years'} on file. Three is the SBA minimum.`,
      factIds: taxYears.factId ? [taxYears.factId] : [],
    },
    {
      key: 'interim_current',
      label: 'Interim statements closed within 60 days',
      satisfied:
        interimAgeDays !== null &&
        interimAgeDays >= 0 &&
        interimAgeDays <= INTERIM_CURRENT_DAYS,
      detail:
        interimAgeDays === null
          ? 'Not established.'
          : `Closed through ${interimThrough.value}, which is ${interimAgeDays} days before this assessment.`,
      factIds: interimThrough.factId ? [interimThrough.factId] : [],
    },
    {
      key: 'basis',
      label: 'The accounting basis is stated',
      satisfied: basis.value !== null,
      detail: basis.value ? `Prepared on a ${basis.value.replace(/_/g, ' ')} basis.` : 'Not established.',
      factIds: basis.factId ? [basis.factId] : [],
    },
    {
      key: 'prepared_by',
      label: 'Who prepares the statements is known',
      satisfied: preparedBy.value !== null,
      detail: preparedBy.value
        ? `Prepared by: ${preparedBy.value.replace(/_/g, ' ')}.`
        : 'Not established.',
      factIds: preparedBy.factId ? [preparedBy.factId] : [],
    },
    {
      key: 'series',
      label: 'Three years of annual and monthly figures',
      satisfied: annualPeriodCount >= 3 && monthlyPeriodCount >= 36,
      detail: `${annualPeriodCount} annual ${annualPeriodCount === 1 ? 'period' : 'periods'} and ${monthlyPeriodCount} monthly ${monthlyPeriodCount === 1 ? 'period' : 'periods'} on file.`,
      factIds: [
        ...(annualSeries.factId ? [annualSeries.factId] : []),
        ...(monthlySeries.factId ? [monthlySeries.factId] : []),
      ],
    },
  ];

  const anyCompletenessEvidence = components.some(
    (component) => component.factIds.length > 0,
  );

  const completenessPct = anyCompletenessEvidence
    ? roundOrNull(
        percentOf(
          components.filter((component) => component.satisfied).length,
          components.length,
        ),
        1,
      )
    : null;

  // -- Clean reconciled years -------------------------------------------
  /**
   * Years of books that tie. `0.5` is the spec's "partial current year" rung.
   */
  let cleanYears: number | null = null;

  if (tieStatus !== null) {
    const available = taxYears.value ?? annualPeriodCount;

    if (tieStatus === 'yes') cleanYears = Math.min(available, 3);
    else if (tieStatus === 'minor_differences') {
      cleanYears = Math.max(0, Math.min(available, 3) - 1);
    } else if (tieStatus === 'material_differences') cleanYears = 0.5;
    else cleanYears = 0;
  }

  // -- Add-back documentation --------------------------------------------
  const documentedAddbacks = addbacks.filter(
    (addback) =>
      addback.evidenceDocumentId !== null ||
      addback.evidenceGrade === 'document_supported' ||
      addback.evidenceGrade === 'third_party_verified',
  );

  const addbackTotal = sum(
    addbacks.map((addback) => Math.abs(addback.amount)),
  );

  const documentedTotal = sum(
    documentedAddbacks.map((addback) => Math.abs(addback.amount)),
  );

  const addbackDocumentedPct =
    addbacks.length > 0 && addbackTotal > 0
      ? roundOrNull(percentOf(documentedTotal, addbackTotal), 1)
      : null;

  const metrics: MetricComputation[] = [
    {
      key: 'financial.monthly_close_days',
      value: roundOrNull(closeDays.value, 0),
      factIds: closeDays.factId ? [closeDays.factId] : [],
      missingInputs: ['financials.monthly_close_days'],
    },
    {
      key: 'financial.statement_completeness_pct',
      value: completenessPct,
      factIds: components.flatMap((component) => component.factIds),
      missingInputs: [
        'financials.tax_returns_available_years',
        'financials.interim_current_through',
        'financials.statement_basis',
        'financials.prepared_by',
      ],
      note:
        completenessPct === null
          ? undefined
          : `${components.filter((component) => component.satisfied).length} of ${components.length} parts of a complete financial record are in place.`,
    },
    {
      key: 'financial.clean_reconciled_years',
      value: cleanYears,
      factIds: [
        ...(tieRaw.factId ? [tieRaw.factId] : []),
        ...(taxYears.factId ? [taxYears.factId] : []),
      ],
      missingInputs: ['financials.pl_ties_to_tax_return'],
      note:
        tieStatus === null
          ? undefined
          : `${TIE_STATUS_NOTE[tieStatus]} Against ${taxYears.value ?? annualPeriodCount} ${(taxYears.value ?? annualPeriodCount) === 1 ? 'year' : 'years'} of returns, that is ${cleanYears} clean ${cleanYears === 1 ? 'year' : 'years'}.`,
    },
    {
      key: 'financial.addback_documented_pct',
      value: addbackDocumentedPct,
      factIds: [],
      missingInputs: ['addback.total'],
      note:
        addbackDocumentedPct === null
          ? 'No add-backs have been entered, so there is nothing to document yet.'
          : `${documentedAddbacks.length} of ${addbacks.length} add-backs have a document behind them, covering ${addbackDocumentedPct}% of the dollars claimed.`,
    },
    {
      key: 'financial.book_tax_variance_pct',
      value: tieStatus === null ? null : TIE_STATUS_TO_BAND_VALUE[tieStatus],
      factIds: tieRaw.factId ? [tieRaw.factId] : [],
      missingInputs: ['financials.pl_ties_to_tax_return'],
      note: tieStatus === null ? undefined : TIE_STATUS_NOTE[tieStatus],
    },
  ];

  const pillar = assemblePillar('financial_hygiene', metrics);

  const value: FinancialHygieneDetail = {
    ...pillar,
    pillarKey: 'financial_hygiene',
    monthlyCloseDays: roundOrNull(closeDays.value, 0),
    statementCompletenessPct: completenessPct,
    cleanReconciledYears: cleanYears,
    addbackDocumentedPct,
    bookTaxVariancePct:
      tieStatus === null ? null : TIE_STATUS_TO_BAND_VALUE[tieStatus],
    interimCurrentThrough: interimThrough.value,
    taxReturnsAvailableYears: roundOrNull(taxYears.value, 0),
    plTaxTieStatus: tieStatus,
    completenessComponents: components,
    addbackCount: addbacks.length,
    documentedAddbackCount: documentedAddbacks.length,
    statementBasis: basis.value,
    preparedBy: preparedBy.value,
    monthlyPeriodCount,
    annualPeriodCount,
  };

  return {
    value,
    usedFactIds: pillar.usedFactIds,
    missingFactKeys: pillar.missingFactKeys,
  };
}

/** Re-exported so the SDE worksheet and this pillar agree on one rule. */
export { includedAddbackAmount };
