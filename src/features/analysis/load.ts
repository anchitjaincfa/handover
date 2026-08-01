import 'server-only';

import { cache } from 'react';

import type { EntityType, EvidenceGrade } from '@/contracts/domain';
import type { JsonObject, JsonValue } from '@/contracts/facts';
import { createClient } from '@/lib/supabase/server';
import {
  buildAnalysis,
  createFactSnapshot,
  type AddbackRecord,
  type AnalysisBundle,
  type AnalysisSnapshot,
  type CoverageRequirementRecord,
  type DealInputs,
  type DebtItemRecord,
  type FactQuote,
  type FinancialPeriodRecord,
  type FinancialPeriodType,
  type RequirementStateRecord,
  type RequirementStatus,
  type SnapshotEntityInput,
  type SnapshotFactInput,
  type ValuationRunRecord,
  type WorkItemRecord,
} from '@/projections';

/**
 * Reading one organization's world into a `FactSnapshot`.
 *
 * Everything the analysis and financials screens show is computed from this
 * snapshot by `src/projections/**`. No page, component or route handler does
 * arithmetic of its own (AGENTS.md rule 8).
 *
 * The client is the request-scoped one from `@/lib/supabase/server`, so every
 * query runs under the caller's row-level security. A seat that cannot see a
 * table simply gets no rows, and the projections report the affected metrics
 * as not established rather than as zero.
 */

export interface AnalysisContext {
  orgId: string;
  snapshot: AnalysisSnapshot;
  bundle: AnalysisBundle;
}

export interface LoadSnapshotOptions {
  /** Override the last stored cutoff when building a new live snapshot. */
  cutoff?: string;
  /** A temporary identity for an analysis run that has not been stored yet. */
  snapshotId?: string;
  /** Persistence must never turn a failed table read into an empty result. */
  strict?: boolean;
}

/** Cached per request: seven screens share one read. */
export const loadAnalysis = cache(
  async (orgId: string): Promise<AnalysisContext> => {
    const snapshot = await loadSnapshot(orgId);

    return { orgId, snapshot, bundle: buildAnalysis(snapshot) };
  },
);

export async function loadSnapshot(
  orgId: string,
  options: LoadSnapshotOptions = {},
): Promise<AnalysisSnapshot> {
  const supabase = await createClient();

  const [
    entities,
    facts,
    addbacks,
    periods,
    debts,
    valuation,
    requirements,
    requirementStates,
    workItems,
    observations,
    documents,
    latestSnapshot,
  ] = await Promise.all([
    supabase
      .from('er_entity')
      .select('id, entity_type, name, parent_id, attributes, active')
      .eq('org_id', orgId)
      .eq('active', true),
    supabase
      .from('er_fact')
      .select(
        'id, entity_id, value, status, evidence_grade, confidence, as_of_date, effective_at, er_fact_definition(key)',
      )
      .eq('org_id', orgId)
      .neq('status', 'superseded'),
    supabase
      .from('er_addback')
      .select(
        'id, category, description, amount, advisor_amount, advisor_status, buyer_defensibility, recurring, evidence_grade, evidence_document_id, financial_period_id, notes',
      )
      .eq('org_id', orgId),
    supabase
      .from('er_financial_period')
      .select(
        'id, period_type, period_start, period_end, basis, revenue, cogs, operating_expense, owner_comp, depreciation_amortization, interest, taxes, source_document_id',
      )
      .eq('org_id', orgId)
      .order('period_start', { ascending: true }),
    supabase
      .from('er_debt_item')
      .select(
        'id, lender, debt_type, balance, monthly_payment, interest_rate, maturity_date, payoff_at_close, lien_on',
      )
      .eq('org_id', orgId),
    supabase
      .from('er_valuation_run')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('er_coverage_requirement')
      .select(
        'id, intent_key, domain, importance, active, question_prompt, er_fact_definition(key, label)',
      )
      .eq('active', true),
    supabase
      .from('er_requirement_state')
      .select(
        'id, requirement_id, entity_id, status, coverage, best_evidence_grade, updated_at',
      )
      .eq('org_id', orgId),
    supabase
      .from('er_work_item')
      .select(
        'id, title, description, work_type, status, priority, effort, horizon, score_lift, impact_low, impact_high, source_type, source_id, due_date',
      )
      .eq('org_id', orgId),
    supabase
      .from('er_observation')
      .select(
        'id, entity_id, quote, observed_at, evidence_grade, status, er_fact_definition(key)',
      )
      .eq('org_id', orgId)
      .not('quote', 'is', null),
    supabase.from('er_document').select('id, name').eq('org_id', orgId),
    supabase
      .from('er_snapshot')
      .select('id, fact_cutoff')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false })
      .limit(1),
  ]);

  if (options.strict) {
    assertReadSucceeded('entities', entities.error);
    assertReadSucceeded('facts', facts.error);
    assertReadSucceeded('add-backs', addbacks.error);
    assertReadSucceeded('financial periods', periods.error);
    assertReadSucceeded('debts', debts.error);
    assertReadSucceeded('valuation assumptions', valuation.error);
    assertReadSucceeded('coverage requirements', requirements.error);
    assertReadSucceeded('requirement states', requirementStates.error);
    assertReadSucceeded('work items', workItems.error);
    assertReadSucceeded('observations', observations.error);
    assertReadSucceeded('documents', documents.error);
    assertReadSucceeded('latest snapshot', latestSnapshot.error);
  }

  const documentNames = new Map(
    (documents.data ?? []).map((row) => [row.id, row.name]),
  );

  const entityRows: SnapshotEntityInput[] = (entities.data ?? []).map((row) => ({
    id: row.id,
    type: row.entity_type as EntityType,
    name: row.name,
    parentId: row.parent_id,
    attributes: (row.attributes ?? {}) as Record<string, JsonValue>,
  }));

  const cutoff =
    options.cutoff ??
    latestSnapshot.data?.[0]?.fact_cutoff ??
    new Date().toISOString();

  const factRows: SnapshotFactInput[] = (facts.data ?? [])
    .map((row): SnapshotFactInput | null => {
      const key = factKeyOf(row.er_fact_definition);
      if (!key) return null;

      return {
        id: row.id,
        entityId: row.entity_id,
        key,
        value: row.value as SnapshotFactInput['value'],
        status: row.status as SnapshotFactInput['status'],
        evidenceGrade: row.evidence_grade as EvidenceGrade,
        confidence: row.confidence,
        asOfDate: row.as_of_date,
        effectiveAt: row.effective_at,
      };
    })
    .filter((row): row is SnapshotFactInput => row !== null);

  const factIdByEntityKey = new Map(
    factRows.map((row) => [`${row.entityId} ${row.key}`, row.id]),
  );

  const quotes: FactQuote[] = (observations.data ?? [])
    .map((row): FactQuote | null => {
      const key = factKeyOf(row.er_fact_definition);
      if (!key || !row.quote) return null;

      const factId = factIdByEntityKey.get(`${row.entity_id} ${key}`);
      if (!factId) return null;

      return {
        factId,
        entityId: row.entity_id,
        factKey: key,
        quote: row.quote,
        speaker: null,
        source: 'Exit interview',
        sourceDate: row.observed_at?.slice(0, 10) ?? null,
        evidenceGrade: row.evidence_grade as EvidenceGrade,
      };
    })
    .filter((row): row is FactQuote => row !== null);

  const periodRows: FinancialPeriodRecord[] = (periods.data ?? []).map((row) => ({
    id: row.id,
    periodType: row.period_type as FinancialPeriodType,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    basis: row.basis,
    revenue: Number(row.revenue),
    cogs: Number(row.cogs),
    operatingExpense: Number(row.operating_expense),
    ownerComp: Number(row.owner_comp),
    depreciationAmortization: Number(row.depreciation_amortization),
    interest: Number(row.interest),
    taxes: Number(row.taxes),
    sourceDocumentId: row.source_document_id,
  }));

  const periodLabels = new Map(
    periodRows.map((period) => [
      period.id,
      period.periodType === 'ttm'
        ? 'Trailing 12 months'
        : period.periodStart.slice(0, 7),
    ]),
  );

  const addbackRows: AddbackRecord[] = (addbacks.data ?? []).map((row) => ({
    id: row.id,
    category: row.category,
    description: row.description,
    amount: Number(row.amount),
    advisorAmount: row.advisor_amount === null ? null : Number(row.advisor_amount),
    advisorStatus: row.advisor_status as AddbackRecord['advisorStatus'],
    buyerDefensibility:
      row.buyer_defensibility as AddbackRecord['buyerDefensibility'],
    recurring: row.recurring,
    evidenceGrade: row.evidence_grade as EvidenceGrade,
    evidenceDocumentId: row.evidence_document_id,
    evidenceDocumentName: row.evidence_document_id
      ? (documentNames.get(row.evidence_document_id) ?? null)
      : null,
    financialPeriodId: row.financial_period_id,
    periodLabel: row.financial_period_id
      ? (periodLabels.get(row.financial_period_id) ?? null)
      : null,
    notes: row.notes,
  }));

  const debtRows: DebtItemRecord[] = (debts.data ?? []).map((row) => ({
    id: row.id,
    lender: row.lender,
    debtType: row.debt_type,
    balance: Number(row.balance),
    monthlyPayment:
      row.monthly_payment === null ? null : Number(row.monthly_payment),
    interestRate: row.interest_rate === null ? null : Number(row.interest_rate),
    maturityDate: row.maturity_date,
    payoffAtClose: row.payoff_at_close,
    lienOn: row.lien_on,
  }));

  const valuationRow = valuation.data?.[0] ?? null;

  const valuationRun: ValuationRunRecord | null = valuationRow
    ? {
        id: valuationRow.id,
        method: valuationRow.method as ValuationRunRecord['method'],
        normalizedEarnings: Number(valuationRow.normalized_earnings),
        multipleLow: Number(valuationRow.multiple_low),
        multipleHigh: Number(valuationRow.multiple_high),
        enterpriseValueLow: Number(valuationRow.enterprise_value_low),
        enterpriseValueHigh: Number(valuationRow.enterprise_value_high),
        askingPrice:
          valuationRow.asking_price === null
            ? null
            : Number(valuationRow.asking_price),
        debt: Number(valuationRow.debt),
        excessCash: Number(valuationRow.excess_cash),
        transactionCostPct: Number(valuationRow.transaction_cost_pct),
        taxRatePct: Number(valuationRow.tax_rate_pct),
        netProceedsLow:
          valuationRow.net_proceeds_low === null
            ? null
            : Number(valuationRow.net_proceeds_low),
        netProceedsHigh:
          valuationRow.net_proceeds_high === null
            ? null
            : Number(valuationRow.net_proceeds_high),
        assumptions: (valuationRow.assumptions ?? {}) as JsonObject,
      }
    : null;

  const requirementRows: CoverageRequirementRecord[] = (
    requirements.data ?? []
  ).map((row) => ({
    id: row.id,
    intentKey: row.intent_key,
    domain: row.domain,
    importance: row.importance,
    active: row.active,
    factKey: factKeyOf(row.er_fact_definition),
    label: factLabelOf(row.er_fact_definition) ?? row.question_prompt,
  }));

  const requirementStateRows: RequirementStateRecord[] = (
    requirementStates.data ?? []
  ).map((row) => ({
    id: row.id,
    requirementId: row.requirement_id,
    entityId: row.entity_id,
    status: row.status as RequirementStatus,
    coverage: Number(row.coverage),
    bestEvidenceGrade: row.best_evidence_grade as EvidenceGrade | null,
    updatedAt: row.updated_at,
  }));

  const workItemRows: WorkItemRecord[] = (workItems.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    workType: row.work_type,
    status: row.status as WorkItemRecord['status'],
    priority: row.priority,
    effort: row.effort as WorkItemRecord['effort'],
    horizon: row.horizon as WorkItemRecord['horizon'],
    scoreLift: row.score_lift === null ? null : Number(row.score_lift),
    impactLow: row.impact_low === null ? null : Number(row.impact_low),
    impactHigh: row.impact_high === null ? null : Number(row.impact_high),
    sourceType: row.source_type,
    sourceId: row.source_id,
    dueDate: row.due_date,
  }));

  const businessEntityId =
    entityRows.find((row) => row.type === 'business')?.id ?? null;

  const ownerEntityId = findOwnerEntityId(entityRows, factRows);

  return createFactSnapshot({
    snapshotId:
      options.snapshotId ?? latestSnapshot.data?.[0]?.id ?? `live:${orgId}`,
    orgId,
    cutoff,
    entities: entityRows,
    facts: factRows,
    ledger: {
      addbacks: addbackRows,
      financialPeriods: periodRows,
      debtItems: debtRows,
      valuationRun,
      requirements: requirementRows,
      requirementStates: requirementStateRows,
      workItems: workItemRows,
      quotes,
      deal: readDealInputs(factRows),
      businessEntityId,
      ownerEntityId,
    },
  });
}

function assertReadSucceeded(
  label: string,
  error: { message: string } | null,
): void {
  if (error) {
    throw new Error(`Could not read ${label} for analysis: ${error.message}`);
  }
}

/**
 * Supabase types an embedded one-to-one relation as either an object or an
 * array depending on how it infers the foreign key. Both shapes are handled
 * rather than asserted away.
 */
function factKeyOf(relation: unknown): string | null {
  const record = unwrapRelation(relation);
  const key = record?.key;
  return typeof key === 'string' ? key : null;
}

function factLabelOf(relation: unknown): string | null {
  const record = unwrapRelation(relation);
  const label = record?.label;
  return typeof label === 'string' ? label : null;
}

function unwrapRelation(
  relation: unknown,
): Record<string, unknown> | null {
  if (Array.isArray(relation)) {
    const first = relation[0];
    return first && typeof first === 'object'
      ? (first as Record<string, unknown>)
      : null;
  }

  return relation && typeof relation === 'object'
    ? (relation as Record<string, unknown>)
    : null;
}

/** The deal-side facts, read as a group so the money screens ask once. */
function readDealInputs(facts: readonly SnapshotFactInput[]): DealInputs {
  const numberFor = (key: string): number | null => {
    const match = facts.find((row) => row.key === key);
    const value = match?.value;
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  };

  return {
    askingPrice: numberFor('transition.price_expectation'),
    netProceedsTarget: numberFor('transition.net_proceeds_target'),
    brokerFeePct: numberFor('proceeds.broker_fee_pct'),
    transactionCostsEstimate: numberFor('proceeds.transaction_costs_estimate'),
    debtPayoffOverride: numberFor('proceeds.debt_payoff_at_close'),
    taxBasis: numberFor('proceeds.tax_basis_in_business'),
  };
}

/** The person carrying owner-domain facts is the departing owner. */
function findOwnerEntityId(
  entities: readonly SnapshotEntityInput[],
  facts: readonly SnapshotFactInput[],
): string | null {
  const people = new Set(
    entities.filter((row) => row.type === 'person').map((row) => row.id),
  );

  const marker = facts.find(
    (row) => row.key.startsWith('owner.') && people.has(row.entityId),
  );

  return marker?.entityId ?? null;
}
