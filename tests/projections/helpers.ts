/**
 * Snapshot builders for the projection tests.
 *
 * Deliberately tiny and explicit: a test that has to read a fixture file to
 * understand what it asserts is a test nobody trusts.
 */

import {
  createFactSnapshot,
  type AddbackRecord,
  type AnalysisSnapshot,
  type CoverageRequirementRecord,
  type CreateSnapshotInput,
  type DebtItemRecord,
  type FinancialPeriodRecord,
  type RequirementStateRecord,
  type SnapshotEntityInput,
  type SnapshotFactInput,
  type ValuationRunRecord,
  type WorkItemRecord,
} from '@/projections';

export const CUTOFF = '2026-07-31';

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

export function resetIds(): void {
  counter = 0;
}

export function entity(
  id: string,
  type: SnapshotEntityInput['type'],
  name: string,
  parentId: string | null = null,
): SnapshotEntityInput {
  return { id, type, name, parentId };
}

export function fact(
  entityId: string,
  key: string,
  value: SnapshotFactInput['value'],
  overrides: Partial<SnapshotFactInput> = {},
): SnapshotFactInput {
  return {
    id: overrides.id ?? nextId('fact'),
    entityId,
    key,
    value,
    status: 'current',
    evidenceGrade: 'owner_stated',
    confidence: 1,
    asOfDate: null,
    effectiveAt: `${CUTOFF}T00:00:00Z`,
    ...overrides,
  };
}

export function snapshot(
  input: Partial<CreateSnapshotInput> = {},
): AnalysisSnapshot {
  return createFactSnapshot({
    snapshotId: 'test-snapshot',
    orgId: 'test-org',
    cutoff: CUTOFF,
    entities: [],
    facts: [],
    ...input,
  });
}

/** A snapshot with just a business entity, ready to hang facts off. */
export function businessSnapshot(
  facts: readonly SnapshotFactInput[],
  extra: Partial<CreateSnapshotInput> = {},
): AnalysisSnapshot {
  return snapshot({
    entities: [entity('biz', 'business', 'Test Business'), ...(extra.entities ?? [])],
    facts: [...facts],
    ...extra,
    ledger: { businessEntityId: 'biz', ...(extra.ledger ?? {}) },
  });
}

export function addback(
  overrides: Partial<AddbackRecord> & { amount: number },
): AddbackRecord {
  return {
    id: nextId('addback'),
    category: 'owner_compensation',
    description: 'Owner compensation',
    advisorAmount: null,
    advisorStatus: 'unreviewed',
    buyerDefensibility: 'high',
    recurring: false,
    evidenceGrade: 'document_supported',
    evidenceDocumentId: 'doc-1',
    evidenceDocumentName: 'Payroll register',
    financialPeriodId: null,
    periodLabel: 'TTM',
    notes: null,
    ...overrides,
  };
}

export function monthPeriod(
  period: string,
  revenue: number,
  overrides: Partial<FinancialPeriodRecord> = {},
): FinancialPeriodRecord {
  const [year, month] = period.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();

  return {
    id: nextId('period'),
    periodType: 'month',
    periodStart: `${period}-01`,
    periodEnd: `${period}-${String(lastDay).padStart(2, '0')}`,
    basis: 'accrual',
    revenue,
    cogs: 0,
    operatingExpense: 0,
    ownerComp: 0,
    depreciationAmortization: 0,
    interest: 0,
    taxes: 0,
    sourceDocumentId: null,
    ...overrides,
  };
}

export function debt(
  overrides: Partial<DebtItemRecord> & { balance: number },
): DebtItemRecord {
  return {
    id: nextId('debt'),
    lender: 'Test Bank',
    debtType: 'bank_term_loan',
    monthlyPayment: null,
    interestRate: null,
    maturityDate: null,
    payoffAtClose: true,
    lienOn: null,
    ...overrides,
  };
}

export function valuationRun(
  overrides: Partial<ValuationRunRecord> = {},
): ValuationRunRecord {
  return {
    id: 'valuation-1',
    method: 'sde_multiple',
    normalizedEarnings: 0,
    multipleLow: 2.6,
    multipleHigh: 3.3,
    enterpriseValueLow: 0,
    enterpriseValueHigh: 0,
    askingPrice: null,
    debt: 0,
    excessCash: 0,
    transactionCostPct: 8,
    taxRatePct: 30,
    netProceedsLow: null,
    netProceedsHigh: null,
    assumptions: {
      multipleSourceLabel: 'Test multiple band',
      multipleSource: 'Test source',
      multipleSourceDate: '2026-01',
    },
    ...overrides,
  };
}

export function requirement(
  overrides: Partial<CoverageRequirementRecord> & { importance: number },
): CoverageRequirementRecord {
  return {
    id: nextId('req'),
    intentKey: 'test.requirement',
    domain: 'financials',
    active: true,
    factKey: null,
    label: 'Test requirement',
    ...overrides,
  };
}

export function requirementState(
  requirementId: string,
  overrides: Partial<RequirementStateRecord> = {},
): RequirementStateRecord {
  return {
    id: nextId('reqstate'),
    requirementId,
    entityId: 'biz',
    status: 'satisfied',
    coverage: 1,
    bestEvidenceGrade: 'third_party_verified',
    updatedAt: `${CUTOFF}T00:00:00Z`,
    ...overrides,
  };
}

export function workItem(
  overrides: Partial<WorkItemRecord> & { title: string },
): WorkItemRecord {
  return {
    id: nextId('work'),
    description: null,
    workType: 'gap',
    status: 'open',
    priority: 3,
    effort: 'small',
    horizon: '90d',
    scoreLift: null,
    impactLow: null,
    impactHigh: null,
    sourceType: null,
    sourceId: null,
    dueDate: null,
    ...overrides,
  };
}

/**
 * A snapshot that scores every pillar, so tests can vary one thing at a time
 * without every pillar collapsing to unavailable. The numbers are arbitrary
 * and are NOT tuned to reach any particular headline score.
 */
export function fullSnapshot(): AnalysisSnapshot {
  const entities: SnapshotEntityInput[] = [
    entity('biz', 'business', 'Test Business'),
    entity('owner', 'person', 'Owner'),
    entity('emp1', 'person', 'Manager'),
    entity('emp2', 'person', 'Technician A'),
    entity('emp3', 'person', 'Technician B'),
    entity('cust1', 'customer', 'Biggest Customer'),
    entity('cust2', 'customer', 'Second Customer'),
    entity('cust3', 'customer', 'Third Customer'),
    entity('task1', 'process', 'Quoting'),
    entity('task2', 'process', 'Dispatch'),
    entity('proc1', 'process', 'Invoice to cash'),
    entity('sys1', 'system', 'Accounting'),
    entity('init1', 'initiative', 'Second location'),
    entity('lic1', 'contract', 'Operating licence'),
  ];

  const facts: SnapshotFactInput[] = [
    // Business
    fact('biz', 'business.revenue.ttm', 1_000_000),
    fact('biz', 'business.net_income.ttm', 50_000),
    fact('biz', 'business.revenue.annual', [
      { period: '2023', value: 800_000 },
      { period: '2024', value: 900_000 },
      { period: '2025', value: 1_000_000 },
    ]),
    fact('biz', 'business.revenue.monthly', monthlySeries()),
    fact('biz', 'financials.gross_margin.monthly', marginSeries()),
    fact('biz', 'financials.monthly_close_days', 15),
    fact('biz', 'financials.tax_returns_available_years', 3),
    fact('biz', 'financials.interim_current_through', '2026-06-30'),
    fact('biz', 'financials.statement_basis', 'accrual'),
    fact('biz', 'financials.prepared_by', 'cpa_compiled'),
    fact('biz', 'financials.pl_ties_to_tax_return', 'yes'),
    fact('biz', 'revenue.recurring_pct', 82),
    fact('biz', 'revenue.contracted_pct', 45),
    fact('biz', 'customers.revenue_retention_pct', 88),
    fact('biz', 'people.turnover_rate_annual', 18),
    fact('biz', 'sales.pipeline_value', 250_000),
    fact('biz', 'sales.lead_source_mix', { google: 61, referral: 27, signs: 12 }),
    fact('biz', 'legal.litigation_open_count', 0),
    fact('biz', 'legal.liens_or_judgments_count', 1),
    fact('biz', 'insurance.policy_type', 'general_liability'),
    fact('biz', 'seasonality.cash_low_point_month', 'feb'),

    // Owner
    fact('owner', 'owner.hours_per_week', 55),
    fact('owner', 'owner.longest_consecutive_days_away_12m', 5),
    fact('owner', 'owner.customer_relationships_pct_revenue', 40),
    fact('owner', 'owner.performs_sales_pct', 90),
    fact('owner', 'owner.is_sole_licensed_professional', true),

    // Owner tasks
    fact('task1', 'owner.task.hours_per_week', 12),
    fact('task1', 'owner.task.criticality', 'revenue_stops'),
    fact('task1', 'owner.task.delegable_today', 'requires_owner'),
    fact('task1', 'owner.task.documented', false),
    fact('task2', 'owner.task.hours_per_week', 8),
    fact('task2', 'owner.task.criticality', 'quality_slips'),
    fact('task2', 'owner.task.delegable_today', 'yes_with_training'),
    fact('task2', 'owner.task.documented', false),

    // Core process
    fact('proc1', 'ops.core_process.documented', 'written_and_current'),
    fact('proc1', 'ops.sop.tested_within_12m', true),

    // System
    fact('sys1', 'system.is_business_critical', true),
    fact('sys1', 'system.access_transfer_procedure_documented', false),

    // Team
    fact('emp1', 'employee.role', 'Operations manager'),
    fact('emp1', 'employee.tenure_years', 9),
    fact('emp1', 'employee.is_key_person', true),
    fact('emp1', 'employee.expected_to_stay_post_close', 'uncertain'),
    fact('emp1', 'employee.ip_assignment_signed', false),
    fact('emp2', 'employee.role', 'Technician'),
    fact('emp2', 'employee.tenure_years', 5),
    fact('emp2', 'employee.is_key_person', false),
    fact('emp2', 'employee.expected_to_stay_post_close', 'likely'),
    fact('emp2', 'employee.ip_assignment_signed', false),
    fact('emp3', 'employee.role', 'Technician'),
    fact('emp3', 'employee.tenure_years', 3),
    fact('emp3', 'employee.is_key_person', false),
    fact('emp3', 'employee.expected_to_stay_post_close', 'likely'),
    fact('emp3', 'employee.ip_assignment_signed', false),

    // Customers
    fact('cust1', 'customer.revenue.ttm', 140_000),
    fact('cust1', 'customer.contract_in_place', false),
    fact('cust1', 'customer.contract_assignable', 'no_contract'),
    fact('cust1', 'customer.relationship_owner_person', 'owner'),
    fact('cust2', 'customer.revenue.ttm', 90_000),
    fact('cust2', 'customer.contract_in_place', true),
    fact('cust2', 'customer.contract_assignable', 'consent_required'),
    fact('cust2', 'customer.relationship_owner_person', 'owner'),
    fact('cust3', 'customer.revenue.ttm', 60_000),
    fact('cust3', 'customer.contract_in_place', true),
    fact('cust3', 'customer.contract_assignable', 'assignable'),
    fact('cust3', 'customer.relationship_owner_person', 'emp1'),

    // Growth
    fact('init1', 'initiative.validation_state', 'validated'),

    // Legal
    fact('lic1', 'license.expiration_date', '2026-12-31'),
    fact('lic1', 'license.transferability', 'application_required'),
  ];

  return snapshot({
    entities,
    facts,
    ledger: {
      businessEntityId: 'biz',
      ownerEntityId: 'owner',
      addbacks: [
        addback({ amount: 180_000, description: 'Owner salary' }),
        addback({
          amount: 20_000,
          description: 'Personal vehicle',
          advisorStatus: 'adjusted',
          advisorAmount: 8_000,
          buyerDefensibility: 'medium',
          evidenceDocumentId: null,
        }),
        addback({
          amount: 10_000,
          description: 'Club membership',
          advisorStatus: 'rejected',
          buyerDefensibility: 'low',
          evidenceDocumentId: null,
        }),
      ],
      debtItems: [debt({ balance: 200_000 })],
      valuationRun: valuationRun({ askingPrice: 3_000_000 }),
      financialPeriods: [],
    },
  });
}

function monthlySeries() {
  const values = [
    120_000, 118_000, 100_000, 90_000, 70_000, 60_000, 55_000, 52_000, 75_000,
    95_000, 110_000, 118_000, 122_000, 120_000, 102_000, 92_000, 71_000, 61_000,
    56_000, 53_000, 76_000, 96_000, 112_000, 120_000,
  ];

  return values.map((value, index) => {
    const month = (index % 12) + 1;
    const year = 2024 + Math.floor(index / 12);
    return { period: `${year}-${String(month).padStart(2, '0')}`, value };
  });
}

function marginSeries() {
  const values = [
    52.5, 52.4, 52.6, 52.3, 52.7, 52.2, 52.8, 52.1, 52.9, 52.0, 53.0, 52.5,
    52.4, 52.6, 52.3, 52.7, 52.2, 52.8, 52.1, 52.9, 52.0, 53.0, 52.5, 52.4,
  ];

  return values.map((value, index) => {
    const month = (index % 12) + 1;
    const year = 2024 + Math.floor(index / 12);
    return { period: `${year}-${String(month).padStart(2, '0')}`, value };
  });
}
