/**
 * Building a `FactSnapshot`, and the ledger tables that sit beside it.
 *
 * `FactSnapshot` (contracts/facts.ts) is the resolved view of canonical facts
 * a projection reads. Several projections also need rows that are not facts —
 * add-backs, financial periods, debts, coverage requirements, work items, the
 * stored valuation run. Those are ledger tables, not taxonomy facts, so they
 * hang off an `AnalysisSnapshot` that extends the frozen interface rather than
 * being smuggled in as fact keys.
 *
 * Nothing in this file touches the database, React, or the network. It takes
 * plain rows and gives back an immutable, queryable snapshot.
 */

import type {
  EntityType,
  EvidenceGrade,
  FactStatus,
  WorkItemStatus,
} from '@/contracts/domain';
import type {
  FactSnapshot,
  FactValue,
  JsonObject,
  JsonValue,
  SnapshotEntity,
  SnapshotFact,
} from '@/contracts/facts';

import { isNumber } from './math';

// ---------------------------------------------------------------------------
// Ledger rows
// ---------------------------------------------------------------------------

export type AddbackAdvisorStatus =
  | 'unreviewed'
  | 'accepted'
  | 'rejected'
  | 'adjusted';

export type BuyerDefensibility = 'high' | 'medium' | 'low';

/** One line of the SDE bridge. Mirrors `er_addback`. Amounts are DOLLARS. */
export interface AddbackRecord {
  id: string;
  category: string;
  description: string;
  /** As presented by the seller. May be negative (a required reduction). */
  amount: number;
  /** The advisor's revised figure, when `advisorStatus` is `adjusted`. */
  advisorAmount: number | null;
  advisorStatus: AddbackAdvisorStatus;
  buyerDefensibility: BuyerDefensibility;
  /** True when this cost repeats. A recurring "one-time" cost is not one. */
  recurring: boolean;
  evidenceGrade: EvidenceGrade;
  /** The document that proves it, when one exists. */
  evidenceDocumentId: string | null;
  evidenceDocumentName: string | null;
  financialPeriodId: string | null;
  periodLabel: string | null;
  notes: string | null;
}

export type FinancialPeriodType = 'month' | 'quarter' | 'year' | 'ttm';

/** One row of `er_financial_period`. All amounts are DOLLARS. */
export interface FinancialPeriodRecord {
  id: string;
  periodType: FinancialPeriodType;
  /** ISO date, first day of the period. */
  periodStart: string;
  /** ISO date, last day of the period. */
  periodEnd: string;
  basis: string;
  revenue: number;
  cogs: number;
  operatingExpense: number;
  ownerComp: number;
  depreciationAmortization: number;
  interest: number;
  taxes: number;
  sourceDocumentId: string | null;
}

export interface DebtItemRecord {
  id: string;
  lender: string;
  debtType: string;
  balance: number;
  monthlyPayment: number | null;
  interestRate: number | null;
  maturityDate: string | null;
  payoffAtClose: boolean;
  lienOn: string | null;
}

/** The stored valuation assumptions for this org. Mirrors `er_valuation_run`. */
export interface ValuationRunRecord {
  id: string;
  method: 'sde_multiple' | 'ebitda_multiple' | 'revenue_multiple';
  normalizedEarnings: number;
  multipleLow: number;
  multipleHigh: number;
  enterpriseValueLow: number;
  enterpriseValueHigh: number;
  askingPrice: number | null;
  debt: number;
  excessCash: number;
  transactionCostPct: number;
  taxRatePct: number;
  netProceedsLow: number | null;
  netProceedsHigh: number | null;
  /**
   * Free-form assumptions recorded with the run. Recognised keys:
   * `multipleSourceLabel`, `multipleSource`, `multipleSourceDate`,
   * `multipleSampleSize`, `escrowPct`, `notes` (string[]).
   */
  assumptions: JsonObject;
}

export interface CoverageRequirementRecord {
  id: string;
  intentKey: string;
  domain: string;
  /** 1–5. Doubles as the requirement's weight in evidence completeness. */
  importance: number;
  active: boolean;
  factKey: string | null;
  label: string | null;
}

export type RequirementStatus =
  | 'missing'
  | 'partial'
  | 'satisfied'
  | 'disputed'
  | 'not_applicable';

export interface RequirementStateRecord {
  id: string;
  requirementId: string;
  entityId: string;
  status: RequirementStatus;
  /** 0–1. */
  coverage: number;
  bestEvidenceGrade: EvidenceGrade | null;
  updatedAt: string | null;
}

export interface WorkItemRecord {
  id: string;
  title: string;
  description: string | null;
  workType: string;
  status: WorkItemStatus;
  /** 1 = most urgent. */
  priority: number;
  effort: 'small' | 'medium' | 'large' | null;
  horizon: '90d' | '6mo' | '12mo' | null;
  scoreLift: number | null;
  impactLow: number | null;
  impactHigh: number | null;
  sourceType: string | null;
  sourceId: string | null;
  dueDate: string | null;
}

/**
 * A verbatim owner statement behind a fact — the "where did this number come
 * from" affordance. Sourced from `er_observation.quote`.
 */
export interface FactQuote {
  factId: string;
  entityId: string;
  factKey: string;
  quote: string;
  speaker: string | null;
  source: string;
  sourceDate: string | null;
  evidenceGrade: EvidenceGrade;
}

/**
 * Deal-side inputs that are facts in the taxonomy but are read as a group.
 * Every field is optional: a snapshot with none of them still renders.
 */
export interface DealInputs {
  /** `transition.price_expectation` — what the owner is asking. */
  askingPrice: number | null;
  /** `transition.net_proceeds_target` — what they say they need. */
  netProceedsTarget: number | null;
  /** `proceeds.broker_fee_pct`. */
  brokerFeePct: number | null;
  /** `proceeds.transaction_costs_estimate`. */
  transactionCostsEstimate: number | null;
  /** `proceeds.debt_payoff_at_close`. */
  debtPayoffOverride: number | null;
  /** `proceeds.tax_basis_in_business`. */
  taxBasis: number | null;
}

export const EMPTY_DEAL_INPUTS: DealInputs = {
  askingPrice: null,
  netProceedsTarget: null,
  brokerFeePct: null,
  transactionCostsEstimate: null,
  debtPayoffOverride: null,
  taxBasis: null,
};

/**
 * A `FactSnapshot` plus the ledger tables. Projections accept the frozen
 * `FactSnapshot` type and narrow with `ledger()`, so a caller that only has
 * facts still gets a correct answer — with the ledger-backed metrics reported
 * as missing rather than as zero.
 */
export interface AnalysisSnapshot extends FactSnapshot {
  readonly addbacks: readonly AddbackRecord[];
  readonly financialPeriods: readonly FinancialPeriodRecord[];
  readonly debtItems: readonly DebtItemRecord[];
  readonly valuationRun: ValuationRunRecord | null;
  readonly requirements: readonly CoverageRequirementRecord[];
  readonly requirementStates: readonly RequirementStateRecord[];
  readonly workItems: readonly WorkItemRecord[];
  readonly quotes: readonly FactQuote[];
  readonly deal: DealInputs;
  /** The entity id of the business itself, when one exists. */
  readonly businessEntityId: string | null;
  /** The entity id of the departing owner, when one has been identified. */
  readonly ownerEntityId: string | null;
  /**
   * Look a fact up by id. Projections report the fact ids behind every
   * number; this is how the interface turns one of those ids back into an
   * evidence grade and a date without a second database round trip.
   */
  factById(factId: string): SnapshotFact | undefined;
  /** Every current fact, for the rare consumer that needs the whole set. */
  allFacts(): readonly SnapshotFact[];
}

export interface SnapshotLedger {
  addbacks: readonly AddbackRecord[];
  financialPeriods: readonly FinancialPeriodRecord[];
  debtItems: readonly DebtItemRecord[];
  valuationRun: ValuationRunRecord | null;
  requirements: readonly CoverageRequirementRecord[];
  requirementStates: readonly RequirementStateRecord[];
  workItems: readonly WorkItemRecord[];
  quotes: readonly FactQuote[];
  deal: DealInputs;
  businessEntityId: string | null;
  ownerEntityId: string | null;
}

const EMPTY_LEDGER: SnapshotLedger = {
  addbacks: [],
  financialPeriods: [],
  debtItems: [],
  valuationRun: null,
  requirements: [],
  requirementStates: [],
  workItems: [],
  quotes: [],
  deal: EMPTY_DEAL_INPUTS,
  businessEntityId: null,
  ownerEntityId: null,
};

/**
 * Read the ledger off a snapshot. A plain `FactSnapshot` yields empty
 * collections, which is exactly right: no data is not zero data, and every
 * caller downstream treats an empty collection as "not established".
 */
export function ledger(snapshot: FactSnapshot): SnapshotLedger {
  const candidate = snapshot as Partial<AnalysisSnapshot>;

  return {
    addbacks: candidate.addbacks ?? EMPTY_LEDGER.addbacks,
    financialPeriods:
      candidate.financialPeriods ?? EMPTY_LEDGER.financialPeriods,
    debtItems: candidate.debtItems ?? EMPTY_LEDGER.debtItems,
    valuationRun: candidate.valuationRun ?? null,
    requirements: candidate.requirements ?? EMPTY_LEDGER.requirements,
    requirementStates:
      candidate.requirementStates ?? EMPTY_LEDGER.requirementStates,
    workItems: candidate.workItems ?? EMPTY_LEDGER.workItems,
    quotes: candidate.quotes ?? EMPTY_LEDGER.quotes,
    deal: candidate.deal ?? EMPTY_DEAL_INPUTS,
    businessEntityId: candidate.businessEntityId ?? null,
    ownerEntityId: candidate.ownerEntityId ?? null,
  };
}

// ---------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------

export interface SnapshotEntityInput {
  id: string;
  type: EntityType;
  name: string;
  parentId?: string | null;
  attributes?: Readonly<Record<string, JsonValue>>;
}

export interface SnapshotFactInput {
  id: string;
  entityId: string;
  key: string;
  value: FactValue;
  status?: FactStatus;
  evidenceGrade?: EvidenceGrade;
  confidence?: number;
  asOfDate?: string | null;
  effectiveAt?: string;
}

export interface CreateSnapshotInput {
  snapshotId: string;
  orgId: string;
  /** ISO timestamp the snapshot was resolved at. */
  cutoff: string;
  entities: readonly SnapshotEntityInput[];
  facts: readonly SnapshotFactInput[];
  ledger?: Partial<SnapshotLedger>;
}

/**
 * Build an immutable, indexed snapshot.
 *
 * Superseded facts are kept out of every accessor: a projection must never
 * accidentally read an answer the owner has already corrected. Disputed facts
 * ARE kept — a disputed figure is a finding, and the scorer needs to see it in
 * order to say so.
 */
export function createFactSnapshot(
  input: CreateSnapshotInput,
): AnalysisSnapshot {
  const entities: SnapshotEntity[] = input.entities.map((entity) => ({
    id: entity.id,
    type: entity.type,
    name: entity.name,
    parentId: entity.parentId ?? null,
    attributes: entity.attributes ?? {},
  }));

  const entityById = new Map(entities.map((entity) => [entity.id, entity]));

  const facts: SnapshotFact[] = input.facts
    .filter((fact) => (fact.status ?? 'current') !== 'superseded')
    .map((fact) => ({
      id: fact.id,
      entityId: fact.entityId,
      key: fact.key,
      value: fact.value,
      status: fact.status ?? 'current',
      evidenceGrade: fact.evidenceGrade ?? 'owner_stated',
      confidence: fact.confidence ?? 1,
      asOfDate: fact.asOfDate ?? null,
      effectiveAt: fact.effectiveAt ?? input.cutoff,
    }));

  const byEntityAndKey = new Map<string, SnapshotFact[]>();
  const byKey = new Map<string, SnapshotFact[]>();

  for (const fact of facts) {
    const scoped = `${fact.entityId} ${fact.key}`;
    const scopedList = byEntityAndKey.get(scoped);
    if (scopedList) scopedList.push(fact);
    else byEntityAndKey.set(scoped, [fact]);

    const keyList = byKey.get(fact.key);
    if (keyList) keyList.push(fact);
    else byKey.set(fact.key, [fact]);
  }

  // Newest effective fact first, so `fact()` returns the live answer.
  const newestFirst = (a: SnapshotFact, b: SnapshotFact) =>
    b.effectiveAt.localeCompare(a.effectiveAt);

  for (const list of byEntityAndKey.values()) list.sort(newestFirst);
  for (const list of byKey.values()) list.sort(newestFirst);

  const one = (entityId: string, key: string): SnapshotFact | undefined =>
    byEntityAndKey.get(`${entityId} ${key}`)?.[0];

  const byId = new Map(facts.map((fact) => [fact.id, fact]));

  const resolvedLedger: SnapshotLedger = {
    ...EMPTY_LEDGER,
    ...input.ledger,
    deal: { ...EMPTY_DEAL_INPUTS, ...(input.ledger?.deal ?? {}) },
  };

  const businessEntityId =
    resolvedLedger.businessEntityId ??
    entities.find((entity) => entity.type === 'business')?.id ??
    null;

  const snapshot: AnalysisSnapshot = {
    snapshotId: input.snapshotId,
    orgId: input.orgId,
    cutoff: input.cutoff,

    ...resolvedLedger,
    businessEntityId,

    factById: (factId) => byId.get(factId),
    allFacts: () => facts,

    entity: (entityId) => entityById.get(entityId),

    entities: (type) =>
      type === undefined
        ? entities
        : entities.filter((entity) => entity.type === type),

    fact: one,

    facts: (entityId, key) =>
      byEntityAndKey.get(`${entityId} ${key}`) ?? [],

    all: (key) => byKey.get(key) ?? [],

    string: (entityId, key) => asString(one(entityId, key)?.value),
    number: (entityId, key) => asNumber(one(entityId, key)?.value),
    integer: (entityId, key) => {
      const value = asNumber(one(entityId, key)?.value);
      return value === undefined ? undefined : Math.trunc(value);
    },
    money: (entityId, key) => asNumber(one(entityId, key)?.value),
    percent: (entityId, key) => asNumber(one(entityId, key)?.value),
    boolean: (entityId, key) => asBoolean(one(entityId, key)?.value),
    date: (entityId, key) => asString(one(entityId, key)?.value),
    object: <T extends JsonObject = JsonObject>(
      entityId: string,
      key: string,
    ) => asObject<T>(one(entityId, key)?.value),
    array: <T extends JsonValue = JsonValue>(entityId: string, key: string) =>
      asArray<T>(one(entityId, key)?.value),
  };

  return snapshot;
}

/** An empty snapshot. Every route must render against this. */
export function emptySnapshot(
  orgId = 'unknown',
  cutoff = new Date().toISOString().slice(0, 10),
): AnalysisSnapshot {
  return createFactSnapshot({
    snapshotId: 'empty',
    orgId,
    cutoff,
    entities: [],
    facts: [],
  });
}

// ---------------------------------------------------------------------------
// Value coercion
// ---------------------------------------------------------------------------

/**
 * Fact values arrive as JSON. A number written by the owner as "48" is still
 * a number; a percentage written as "22.5%" is not, and we refuse it rather
 * than guess. Nothing here silently turns bad data into a figure.
 */
export function asNumber(value: unknown): number | undefined {
  if (isNumber(value)) return value;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return undefined;
    // Only a bare numeric literal. No units, no symbols, no commas.
    if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const inner = (value as Record<string, unknown>).value;
    if (inner !== value) return asNumber(inner);
  }

  return undefined;
}

export function asString(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (isNumber(value)) return String(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const inner = (value as Record<string, unknown>).value;
    if (typeof inner === 'string') return inner;
  }

  return undefined;
}

export function asBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === 'yes') return true;
    if (normalized === 'false' || normalized === 'no') return false;
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const inner = (value as Record<string, unknown>).value;
    if (typeof inner === 'boolean') return inner;
  }

  return undefined;
}

export function asObject<T extends JsonObject = JsonObject>(
  value: unknown,
): T | undefined {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as T;
  }
  return undefined;
}

export function asArray<T extends JsonValue = JsonValue>(
  value: unknown,
): readonly T[] | undefined {
  return Array.isArray(value) ? (value as T[]) : undefined;
}

/**
 * A `time_series` fact value. Two shapes are accepted and nothing else:
 *   `[{ period: '2026-02', value: 63900 }, …]`
 *   `{ '2026-02': 63900, … }`
 */
export interface TimeSeriesPoint {
  period: string;
  value: number;
}

export function asTimeSeries(value: unknown): TimeSeriesPoint[] {
  const points: TimeSeriesPoint[] = [];

  if (Array.isArray(value)) {
    for (const entry of value) {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
        continue;
      }
      const record = entry as Record<string, unknown>;
      const period =
        asString(record.period) ?? asString(record.month) ?? asString(record.key);
      const amount = asNumber(record.value ?? record.amount);
      if (period && amount !== undefined) points.push({ period, value: amount });
    }
  } else if (value !== null && typeof value === 'object') {
    for (const [period, entry] of Object.entries(
      value as Record<string, unknown>,
    )) {
      const amount = asNumber(entry);
      if (amount !== undefined) points.push({ period, value: amount });
    }
  }

  return points.sort((a, b) => a.period.localeCompare(b.period));
}
