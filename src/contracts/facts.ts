import type {
  EntityType,
  EvidenceGrade,
  FactStatus,
} from '@/contracts/domain';

export type JsonPrimitive = string | number | boolean | null;
export type JsonObject = { [key: string]: JsonValue };
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];

export type FactValue =
  | string
  | number
  | boolean
  | null
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

/**
 * SCORE METRICS — these are PROJECTION OUTPUTS, not facts.
 *
 * Nothing writes these to `er_fact`, extraction may never emit them, and they do
 * not exist in the taxonomy. Each one is computed by a projection from the
 * `SCORE_INPUT_FACT_KEYS` below. Treating them as facts was the single largest
 * consistency defect caught in review — do not reintroduce it.
 */
export const SCORE_METRIC_KEYS = [
  'owner.hours_per_week',
  'owner.exclusive_critical_process_count',
  'owner.owner_only_decision_pct',
  'owner.relationship_owned_revenue_pct',

  'financial.monthly_close_days',
  'financial.statement_completeness_pct',
  'financial.clean_reconciled_years',
  'financial.addback_documented_pct',
  'financial.book_tax_variance_pct',

  'revenue.recurring_pct',
  'revenue.contracted_pct',
  'revenue.gross_retention_pct',
  'revenue.monthly_cv',
  'revenue.gross_margin_cv',

  'customer.top1_revenue_pct',
  'customer.top3_revenue_pct',
  'customer.revenue_hhi',
  'customer.transferable_contract_revenue_pct',

  'team.key_roles_with_backup_pct',
  'team.manager_unattended_days',
  'team.high_retention_risk_count',
  'team.voluntary_turnover_pct',
  'team.median_tenure_years',

  'documentation.critical_sop_coverage_pct',
  'documentation.tested_sop_pct',
  'documentation.system_transfer_plan_pct',
  'documentation.current_within_12m_pct',

  'growth.revenue_cagr_3y_pct',
  'growth.qualified_pipeline_to_revenue_pct',
  'growth.lead_source_hhi',
  'growth.validated_initiative_pct',

  'legal.assignability_known_pct',
  'legal.permits_insurance_current_pct',
  'legal.open_material_matter_count',
  'legal.unresolved_lien_count',
  'legal.ip_employee_assignment_pct',
] as const;

export type ScoreMetricKey = (typeof SCORE_METRIC_KEYS)[number];

/**
 * SCORE INPUTS — real taxonomy fact keys, and the ONLY keys extraction may emit
 * for scoring purposes. Every one of these exists in `er_fact_definition`.
 * Projections read these and produce the `SCORE_METRIC_KEYS` above.
 */
export const SCORE_INPUT_FACT_KEYS = [
  'owner.hours_per_week',
  'owner.longest_consecutive_days_away_12m',
  'owner.task.hours_per_week',
  'owner.task.criticality',
  'owner.task.delegable_today',
  'owner.task.documented',
  'owner.performs_sales_pct',
  'owner.customer_relationships_pct_revenue',
  'owner.is_sole_licensed_professional',
  'owner.decision_authority_delegated',

  'financials.tax_returns_available_years',
  'financials.pl_ties_to_tax_return',
  'financials.interim_current_through',
  'financials.statement_basis',
  'financials.prepared_by',
  'financials.monthly_close_days',
  'financials.gross_margin.monthly',
  'addback.total',
  'business.revenue.ttm',
  'business.revenue.annual',
  'business.revenue.monthly',
  'business.gross_margin_pct',
  'business.net_income.ttm',
  'business.revenue.trend_direction',

  'revenue.recurring_pct',
  'revenue.contracted_pct',
  'revenue.stream.gross_margin_pct',
  'customers.revenue_retention_pct',
  'customers.top1_revenue_pct',
  'customers.top3_revenue_pct',
  'customer.revenue.ttm',
  'customer.contract_in_place',
  'customer.contract_assignable',
  'customer.relationship_owner_person',

  'employee.is_key_person',
  'employee.expected_to_stay_post_close',
  'employee.tenure_years',
  'employee.role',
  'employee.holds_required_license',
  'employee.has_written_agreement',
  'employee.ip_assignment_signed',
  'people.turnover_rate_annual',

  'ops.core_process.documented',
  'ops.sop_coverage_pct',
  'ops.sop.tested_within_12m',
  'system.is_business_critical',
  'system.access_transfer_procedure_documented',
  'system.transferable_at_close',
  'system.data_export_available',

  'sales.pipeline_value',
  'sales.lead_source_mix',
  'initiative.validation_state',

  'legal.contracts_change_of_control_pct',
  'supplier.contract_assignable',
  'lease.assignability',
  'license.transferability',
  'license.expiration_date',
  'insurance.policy_type',
  'legal.litigation_open_count',
  'legal.liens_or_judgments_outstanding',
  'legal.liens_or_judgments_count',
] as const;

export type ScoreInputFactKey = (typeof SCORE_INPUT_FACT_KEYS)[number];

/**
 * What extraction is allowed to emit. Deliberately equal to the INPUT keys:
 * the LLM proposes observations against real taxonomy facts and never against
 * a derived metric.
 */
export const SCORE_ELIGIBLE_FACT_KEYS = SCORE_INPUT_FACT_KEYS;

export type ScoreEligibleFactKey = ScoreInputFactKey;

export const EVIDENCE_GRADE_WEIGHT = {
  owner_stated: 0.4,
  collaborator_stated: 0.6,
  document_supported: 0.85,
  third_party_verified: 1,
} as const satisfies Record<EvidenceGrade, number>;

export const REQUIREMENT_COVERAGE_FACTOR = {
  missing: 0,
  partial: 0.75,
  satisfied: 1,
  disputed: 0.25,
  not_applicable: 0,
} as const;

export interface SnapshotEntity {
  id: string;
  type: EntityType;
  name: string;
  parentId: string | null;
  attributes: Readonly<Record<string, JsonValue>>;
}

export interface SnapshotFact<T extends FactValue = FactValue> {
  id: string;
  entityId: string;
  key: string;
  value: T;
  status: FactStatus;
  evidenceGrade: EvidenceGrade;
  confidence: number;
  asOfDate: string | null;
  effectiveAt: string;
}

export interface FactSnapshot {
  readonly snapshotId: string;
  readonly orgId: string;
  readonly cutoff: string;

  entity(entityId: string): SnapshotEntity | undefined;
  entities(type?: EntityType): readonly SnapshotEntity[];

  fact(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): SnapshotFact | undefined;

  facts(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): readonly SnapshotFact[];

  all(key: ScoreEligibleFactKey | string): readonly SnapshotFact[];

  string(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): string | undefined;

  number(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): number | undefined;

  integer(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): number | undefined;

  money(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): number | undefined;

  percent(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): number | undefined;

  boolean(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): boolean | undefined;

  date(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): string | undefined;

  object<T extends JsonObject = JsonObject>(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): T | undefined;

  array<T extends JsonValue = JsonValue>(
    entityId: string,
    key: ScoreEligibleFactKey | string,
  ): readonly T[] | undefined;
}
