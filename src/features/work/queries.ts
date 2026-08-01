import 'server-only';

import type {
  WorkItemEffort,
  WorkItemHorizon,
  WorkItemStatus,
  WorkItemType,
} from '@/contracts/domain';
import type {
  GapRankingOutput,
  NormalizedSdeOutput,
  RankedGap,
  ValuationRangeOutput,
} from '@/contracts/projections';
import type { Json } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';
import {
  COMMENT_TARGET,
  countOpenComments,
  freshnessFrom,
  isKnowledgeDomain,
  listOrgPeople,
  type KnowledgeDomain,
  type OrgPerson,
  type WorkspaceContext,
} from '@/features/collaboration';

import { DOMAIN_TO_PILLAR } from './copy';
import {
  DATA_ROOM_BY_KEY,
  DATA_ROOM_BY_TYPE,
  DATA_ROOM_CATALOG,
  isDocumentStatus,
  type DataRoomCatalogItem,
  type DocumentStatus,
} from './data-room-catalog';
import {
  DEFAULT_WORK_FILTERS,
  WORK_SORTS,
  WORK_VIEWS,
  type WorkFilters,
  type WorkItemRecord,
  type WorkSort,
  type WorkSummary,
  type WorkView,
} from './types';

const WORK_ITEM_COLUMNS =
  'id, org_id, work_type, title, description, status, priority, effort, horizon, score_lift, impact_low, impact_high, assignee_user_id, due_date, source_type, source_id, completed_at, created_at, updated_at';

/** Columns an `employee` is allowed to receive. No money, ever. */
const WORK_ITEM_COLUMNS_SCOPED =
  'id, org_id, work_type, title, description, status, priority, effort, horizon, assignee_user_id, due_date, source_type, source_id, completed_at, created_at, updated_at';

type RawWorkItem = {
  id: string;
  org_id: string;
  work_type: string;
  title: string;
  description: string | null;
  status: string;
  priority: number;
  effort: string | null;
  horizon: string | null;
  score_lift?: number | null;
  impact_low?: number | null;
  impact_high?: number | null;
  assignee_user_id: string | null;
  due_date: string | null;
  source_type: string | null;
  source_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

function asWorkType(value: string): WorkItemType {
  switch (value) {
    case 'gap':
    case 'cleanup':
    case 'data_room':
    case 'conflict':
    case 'refresh':
    case 'objection_fix':
      return value;
    default:
      return 'cleanup';
  }
}

function asStatus(value: string): WorkItemStatus {
  switch (value) {
    case 'open':
    case 'in_progress':
    case 'blocked':
    case 'done':
    case 'dismissed':
      return value;
    default:
      return 'open';
  }
}

function asEffort(value: string | null): WorkItemEffort | null {
  return value === 'small' || value === 'medium' || value === 'large'
    ? value
    : null;
}

function asHorizon(value: string | null): WorkItemHorizon | null {
  return value === '90d' || value === '6mo' || value === '12mo'
    ? value
    : null;
}

function daysBetween(from: Date, iso: string): number | null {
  const target = new Date(`${iso}T00:00:00`).getTime();
  if (Number.isNaN(target)) return null;
  return Math.round((target - from.getTime()) / 86_400_000);
}

// ---------------------------------------------------------------------------
// Domain derivation — used for employee scoping and for pillar navigation
// ---------------------------------------------------------------------------

/**
 * `er_work_item` has no domain column, so the domain is derived from what the
 * item came from:
 *   `coverage_requirement` -> `er_coverage_requirement.domain`
 *   `conflict`             -> `er_conflict` -> `er_fact_definition.domain`
 *   `document`             -> the data-room catalog entry for that document
 * Anything we cannot place stays `null`, and a scoped employee never sees it.
 */
async function deriveDomains(
  orgId: string,
  rows: readonly RawWorkItem[],
): Promise<Map<string, KnowledgeDomain>> {
  const byItem = new Map<string, KnowledgeDomain>();
  if (rows.length === 0) return byItem;

  const supabase = await createClient();

  const requirementIds = rows
    .filter((row) => row.source_type === 'coverage_requirement' && row.source_id)
    .map((row) => row.source_id as string);

  const conflictIds = rows
    .filter((row) => row.source_type === 'conflict' && row.source_id)
    .map((row) => row.source_id as string);

  const documentIds = rows
    .filter((row) => row.source_type === 'document' && row.source_id)
    .map((row) => row.source_id as string);

  const requirementDomain = new Map<string, string>();
  if (requirementIds.length > 0) {
    const { data } = await supabase
      .from('er_coverage_requirement')
      .select('id, domain')
      .in('id', requirementIds);

    for (const row of data ?? []) requirementDomain.set(row.id, row.domain);
  }

  const conflictDomain = new Map<string, string>();
  if (conflictIds.length > 0) {
    const { data: conflicts } = await supabase
      .from('er_conflict')
      .select('id, fact_definition_id')
      .eq('org_id', orgId)
      .in('id', conflictIds);

    const definitionIds = [
      ...new Set((conflicts ?? []).map((row) => row.fact_definition_id)),
    ];

    const definitionDomain = new Map<string, string>();
    if (definitionIds.length > 0) {
      const { data: definitions } = await supabase
        .from('er_fact_definition')
        .select('id, domain')
        .in('id', definitionIds);

      for (const row of definitions ?? []) {
        definitionDomain.set(row.id, row.domain);
      }
    }

    for (const row of conflicts ?? []) {
      const domain = definitionDomain.get(row.fact_definition_id);
      if (domain) conflictDomain.set(row.id, domain);
    }
  }

  const documentDomain = new Map<string, KnowledgeDomain>();
  if (documentIds.length > 0) {
    const { data } = await supabase
      .from('er_document')
      .select('id, document_type, metadata')
      .eq('org_id', orgId)
      .in('id', documentIds);

    for (const row of data ?? []) {
      const catalogItem = catalogItemFor(row.document_type, row.metadata);
      if (catalogItem) documentDomain.set(row.id, catalogItem.domain);
    }
  }

  for (const row of rows) {
    if (!row.source_id) continue;

    const raw =
      row.source_type === 'coverage_requirement'
        ? requirementDomain.get(row.source_id)
        : row.source_type === 'conflict'
          ? conflictDomain.get(row.source_id)
          : row.source_type === 'document'
            ? documentDomain.get(row.source_id)
            : undefined;

    if (isKnowledgeDomain(raw)) byItem.set(row.id, raw);
  }

  return byItem;
}

function catalogItemFor(
  documentType: string,
  metadata: Json,
): DataRoomCatalogItem | null {
  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    const key = (metadata as Record<string, Json>).checklist_key;
    if (typeof key === 'string' && DATA_ROOM_BY_KEY[key]) {
      return DATA_ROOM_BY_KEY[key];
    }
  }

  return DATA_ROOM_BY_TYPE[documentType] ?? null;
}

// ---------------------------------------------------------------------------
// Filters
// ---------------------------------------------------------------------------

export function parseWorkFilters(
  params: Record<string, string | string[] | undefined>,
): WorkFilters {
  const read = (key: string): string | null => {
    const value = params[key];
    if (Array.isArray(value)) return value[0] ?? null;
    return value ?? null;
  };

  const type = read('type');
  const severity = read('severity');
  const owner = read('owner');
  const horizon = read('horizon');
  const status = read('status');
  const sort = read('sort');
  const view = read('view');

  const validTypes: readonly string[] = [
    'gap',
    'cleanup',
    'data_room',
    'conflict',
    'refresh',
    'objection_fix',
  ];

  const validStatuses: readonly string[] = [
    'open',
    'in_progress',
    'blocked',
    'done',
    'dismissed',
    'open_only',
  ];

  const severityNumber = severity ? Number.parseInt(severity, 10) : Number.NaN;

  return {
    type: type && validTypes.includes(type) ? (type as WorkItemType) : 'all',
    severity:
      Number.isInteger(severityNumber) &&
      severityNumber >= 1 &&
      severityNumber <= 5
        ? severityNumber
        : 'all',
    owner: owner && owner.length > 0 ? owner : 'all',
    horizon:
      horizon === '90d' || horizon === '6mo' || horizon === '12mo'
        ? horizon
        : 'all',
    status:
      status && validStatuses.includes(status)
        ? (status as WorkFilters['status'])
        : DEFAULT_WORK_FILTERS.status,
    sort: (WORK_SORTS as readonly string[]).includes(sort ?? '')
      ? (sort as WorkSort)
      : DEFAULT_WORK_FILTERS.sort,
    view: (WORK_VIEWS as readonly string[]).includes(view ?? '')
      ? (view as WorkView)
      : DEFAULT_WORK_FILTERS.view,
  };
}

export function workFiltersToQuery(filters: WorkFilters): string {
  const params = new URLSearchParams();

  if (filters.type !== 'all') params.set('type', filters.type);
  if (filters.severity !== 'all') params.set('severity', String(filters.severity));
  if (filters.owner !== 'all') params.set('owner', filters.owner);
  if (filters.horizon !== 'all') params.set('horizon', filters.horizon);
  if (filters.status !== DEFAULT_WORK_FILTERS.status) {
    params.set('status', filters.status);
  }
  if (filters.sort !== DEFAULT_WORK_FILTERS.sort) params.set('sort', filters.sort);
  if (filters.view !== DEFAULT_WORK_FILTERS.view) params.set('view', filters.view);

  const query = params.toString();
  return query ? `?${query}` : '';
}

const EFFORT_RANK: Record<string, number> = {
  small: 0,
  medium: 1,
  large: 2,
};

function sortItems(
  items: WorkItemRecord[],
  sort: WorkSort,
  canSeeMoney: boolean,
): WorkItemRecord[] {
  const byValue = (a: WorkItemRecord, b: WorkItemRecord) => {
    const left = a.impactHigh ?? a.impactLow ?? -1;
    const right = b.impactHigh ?? b.impactLow ?? -1;
    if (left !== right) return right - left;
    return (b.scoreLift ?? -1) - (a.scoreLift ?? -1);
  };

  const bySeverity = (a: WorkItemRecord, b: WorkItemRecord) =>
    a.priority - b.priority;

  const byDue = (a: WorkItemRecord, b: WorkItemRecord) => {
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return 0;
  };

  const comparators: Record<
    WorkSort,
    (a: WorkItemRecord, b: WorkItemRecord) => number
  > = {
    // An employee gets no money columns, so "biggest value" degrades to
    // severity rather than silently sorting by nothing.
    value: canSeeMoney ? byValue : bySeverity,
    severity: bySeverity,
    due: byDue,
    recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
    effort: (a, b) =>
      (EFFORT_RANK[a.effort ?? 'medium'] ?? 1) -
      (EFFORT_RANK[b.effort ?? 'medium'] ?? 1),
  };

  return [...items].sort((a, b) => {
    const primary = comparators[sort](a, b);
    if (primary !== 0) return primary;
    return bySeverity(a, b) || byDue(a, b);
  });
}

export interface WorkBoardData {
  items: WorkItemRecord[];
  /** Every item before the filters were applied — used for the counters. */
  summary: WorkSummary;
  people: OrgPerson[];
  filters: WorkFilters;
  scopedToDomain: KnowledgeDomain | null;
}

function summarize(items: readonly WorkItemRecord[]): WorkSummary {
  const summary: WorkSummary = {
    total: items.length,
    open: 0,
    inProgress: 0,
    blocked: 0,
    done: 0,
    dismissed: 0,
    overdue: 0,
    scoreLiftAvailable: null,
    impactLowAvailable: null,
    impactHighAvailable: null,
    scoreLiftBanked: null,
    byType: {
      gap: 0,
      cleanup: 0,
      data_room: 0,
      conflict: 0,
      refresh: 0,
      objection_fix: 0,
    },
    byHorizon: { '90d': 0, '6mo': 0, '12mo': 0 },
  };

  let liftAvailable = 0;
  let liftBanked = 0;
  let lowAvailable = 0;
  let highAvailable = 0;
  let sawLift = false;
  let sawImpact = false;

  for (const item of items) {
    summary.byType[item.workType] += 1;
    if (item.horizon) summary.byHorizon[item.horizon] += 1;

    if (item.status === 'open') summary.open += 1;
    if (item.status === 'in_progress') summary.inProgress += 1;
    if (item.status === 'blocked') summary.blocked += 1;
    if (item.status === 'done') summary.done += 1;
    if (item.status === 'dismissed') summary.dismissed += 1;
    if (item.overdue) summary.overdue += 1;

    const outstanding =
      item.status !== 'done' && item.status !== 'dismissed';

    if (item.scoreLift !== null) {
      sawLift = true;
      if (outstanding) liftAvailable += item.scoreLift;
      if (item.status === 'done') liftBanked += item.scoreLift;
    }

    if (outstanding && (item.impactLow !== null || item.impactHigh !== null)) {
      sawImpact = true;
      lowAvailable += item.impactLow ?? item.impactHigh ?? 0;
      highAvailable += item.impactHigh ?? item.impactLow ?? 0;
    }
  }

  if (sawLift) {
    summary.scoreLiftAvailable = Math.round(liftAvailable * 10) / 10;
    summary.scoreLiftBanked = Math.round(liftBanked * 10) / 10;
  }

  if (sawImpact) {
    summary.impactLowAvailable = lowAvailable;
    summary.impactHighAvailable = highAvailable;
  }

  return summary;
}

async function hydrate(
  context: WorkspaceContext,
  rows: readonly RawWorkItem[],
  people: readonly OrgPerson[],
): Promise<WorkItemRecord[]> {
  const domains = await deriveDomains(context.org.id, rows);
  const comments = await countOpenComments(
    context.org.id,
    COMMENT_TARGET.WORK_ITEM,
    rows.map((row) => row.id),
  );

  const now = new Date();

  return rows.map((row) => {
    const domain = domains.get(row.id) ?? null;
    const status = asStatus(row.status);
    const days = row.due_date ? daysBetween(now, row.due_date) : null;

    return {
      id: row.id,
      orgId: row.org_id,
      workType: asWorkType(row.work_type),
      title: row.title,
      description: row.description,
      status,
      priority: row.priority,
      effort: asEffort(row.effort),
      horizon: asHorizon(row.horizon),
      scoreLift: context.canSeeMoney ? (row.score_lift ?? null) : null,
      impactLow: context.canSeeMoney ? (row.impact_low ?? null) : null,
      impactHigh: context.canSeeMoney ? (row.impact_high ?? null) : null,
      assigneeUserId: row.assignee_user_id,
      assigneeName: row.assignee_user_id
        ? (people.find((p) => p.userId === row.assignee_user_id)?.displayName ??
          'Someone who has left')
        : null,
      dueDate: row.due_date,
      sourceType: row.source_type,
      sourceId: row.source_id,
      completedAt: row.completed_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      domain,
      pillarKey: domain ? DOMAIN_TO_PILLAR[domain] : null,
      openComments: comments[row.id] ?? 0,
      freshness: freshnessFrom(row.updated_at, now),
      overdue:
        days !== null &&
        days < 0 &&
        status !== 'done' &&
        status !== 'dismissed',
      daysUntilDue: days,
    };
  });
}

/**
 * Loads the work surface.
 *
 * Employee scoping is applied HERE, not in the components: the column list
 * drops the money columns, and any item whose domain is not the employee's
 * assigned domain is removed before it ever reaches React.
 */
export async function loadWorkBoard(
  context: WorkspaceContext,
  filters: WorkFilters,
): Promise<WorkBoardData> {
  const supabase = await createClient();
  const people = await listOrgPeople(context.org.id);

  const { data } = await supabase
    .from('er_work_item')
    .select(
      context.canSeeMoney ? WORK_ITEM_COLUMNS : WORK_ITEM_COLUMNS_SCOPED,
    )
    .eq('org_id', context.org.id)
    .order('priority', { ascending: true })
    .limit(500);

  const rows = (data ?? []) as unknown as RawWorkItem[];
  let items = await hydrate(context, rows, people);

  if (context.role === 'employee') {
    const scope = context.employeeDomain;
    items = scope ? items.filter((item) => item.domain === scope) : [];
  }

  const summary = summarize(items);

  let visible = items;

  if (filters.status === 'open_only') {
    visible = visible.filter(
      (item) => item.status !== 'done' && item.status !== 'dismissed',
    );
  } else if (filters.status !== 'all') {
    visible = visible.filter((item) => item.status === filters.status);
  }

  if (filters.type !== 'all') {
    visible = visible.filter((item) => item.workType === filters.type);
  }

  if (filters.severity !== 'all') {
    visible = visible.filter((item) => item.priority === filters.severity);
  }

  if (filters.horizon !== 'all') {
    visible = visible.filter((item) => item.horizon === filters.horizon);
  }

  if (filters.owner === 'unassigned') {
    visible = visible.filter((item) => item.assigneeUserId === null);
  } else if (filters.owner !== 'all') {
    visible = visible.filter((item) => item.assigneeUserId === filters.owner);
  }

  return {
    items: sortItems(visible, filters.sort, context.canSeeMoney),
    summary,
    people,
    filters,
    scopedToDomain:
      context.role === 'employee' ? context.employeeDomain : null,
  };
}

// ---------------------------------------------------------------------------
// One item, in full
// ---------------------------------------------------------------------------

export interface EvidenceLine {
  label: string;
  detail: string;
}

export interface DollarScenario {
  scoreLift: number | null;
  impactLow: number | null;
  impactHigh: number | null;
  /** Every assumption behind the figures, stated in full. */
  assumptions: string[];
  normalizedSde: number | null;
  multipleLow: number | null;
  multipleHigh: number | null;
  computedAt: string | null;
  projectionVersions: string[];
  available: boolean;
  unavailableReason: string | null;
}

export interface WorkItemDetail {
  item: WorkItemRecord;
  people: OrgPerson[];
  evidence: EvidenceLine[];
  scenario: DollarScenario;
  relatedGap: RankedGap | null;
}

async function readProjection(
  orgId: string,
  key: string,
): Promise<{
  value: Json;
  version: number;
  computedAt: string;
  missing: string[];
} | null> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('er_projection_result')
    .select('value, projection_version, computed_at, missing_fact_keys')
    .eq('org_id', orgId)
    .eq('projection_key', key)
    .order('computed_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) return null;

  return {
    value: data.value,
    version: data.projection_version,
    computedAt: data.computed_at,
    missing: data.missing_fact_keys ?? [],
  };
}

/**
 * The dollar scenario is READ, never computed. `score_lift`, `impact_low` and
 * `impact_high` are written by Agent D's projections; the assumptions come out
 * of `valuation.range` and `sde.normalized`. If those projections have not run,
 * we say so instead of showing a number nobody can trace.
 */
async function buildScenario(
  context: WorkspaceContext,
  item: WorkItemRecord,
): Promise<DollarScenario> {
  const base: DollarScenario = {
    scoreLift: item.scoreLift,
    impactLow: item.impactLow,
    impactHigh: item.impactHigh,
    assumptions: [],
    normalizedSde: null,
    multipleLow: null,
    multipleHigh: null,
    computedAt: null,
    projectionVersions: [],
    available: false,
    unavailableReason: null,
  };

  if (!context.canSeeMoney) {
    return {
      ...base,
      unavailableReason:
        'Money figures are hidden from contributor logins. Ask the owner if you need them.',
    };
  }

  const [valuation, sde] = await Promise.all([
    readProjection(context.org.id, 'valuation.range'),
    readProjection(context.org.id, 'sde.normalized'),
  ]);

  const assumptions: string[] = [];
  const versions: string[] = [];
  let normalizedSde: number | null = null;
  let multipleLow: number | null = null;
  let multipleHigh: number | null = null;
  let computedAt: string | null = null;

  if (sde) {
    const value = sde.value as unknown as NormalizedSdeOutput;
    normalizedSde =
      typeof value?.normalizedSde === 'number' ? value.normalizedSde : null;
    versions.push(`sde.normalized v${sde.version}`);
    computedAt = sde.computedAt;

    if (value?.defensibility) {
      assumptions.push(
        `Add-back defensibility on the current bridge is rated ${value.defensibility}.`,
      );
    }
  }

  if (valuation) {
    const value = valuation.value as unknown as ValuationRangeOutput;
    multipleLow =
      typeof value?.multipleLow === 'number' ? value.multipleLow : null;
    multipleHigh =
      typeof value?.multipleHigh === 'number' ? value.multipleHigh : null;
    versions.push(`valuation.range v${valuation.version}`);
    computedAt = computedAt ?? valuation.computedAt;

    for (const assumption of value?.assumptions ?? []) {
      if (typeof assumption === 'string') assumptions.push(assumption);
    }

    if (value?.benchmark) {
      assumptions.push(
        `Multiple range is anchored to ${value.benchmark.label} (${value.benchmark.source}, ${value.benchmark.sourceDate}).`,
      );
    }
  }

  const hasFigures = item.impactLow !== null || item.impactHigh !== null;

  if (!hasFigures) {
    return {
      ...base,
      assumptions,
      normalizedSde,
      multipleLow,
      multipleHigh,
      computedAt,
      projectionVersions: versions,
      available: false,
      unavailableReason:
        'No dollar scenario has been calculated for this job yet. It appears once the readiness score has run against a complete enough set of answers.',
    };
  }

  assumptions.unshift(
    'The dollar range is a scenario, not an offer: it is the change in enterprise value implied by moving this one input, holding everything else constant.',
  );

  if (normalizedSde !== null) {
    assumptions.push(
      'It is calculated as normalized seller’s discretionary earnings multiplied by the change in multiple that fixing this item supports.',
    );
  }

  return {
    scoreLift: item.scoreLift,
    impactLow: item.impactLow,
    impactHigh: item.impactHigh,
    assumptions,
    normalizedSde,
    multipleLow,
    multipleHigh,
    computedAt,
    projectionVersions: versions,
    available: true,
    unavailableReason: null,
  };
}

async function buildEvidence(
  context: WorkspaceContext,
  item: WorkItemRecord,
): Promise<EvidenceLine[]> {
  const supabase = await createClient();
  const lines: EvidenceLine[] = [];

  if (item.sourceType === 'coverage_requirement' && item.sourceId) {
    const { data } = await supabase
      .from('er_coverage_requirement')
      .select('intent_key, question_prompt, importance, domain, arc')
      .eq('id', item.sourceId)
      .maybeSingle();

    if (data) {
      lines.push({
        label: 'The question behind this',
        detail: data.question_prompt,
      });
      lines.push({
        label: 'How much it matters to a buyer',
        detail: `Rated ${data.importance} out of 5 on the diligence checklist, in the ${data.arc} stage of the interview.`,
      });
    }
  }

  if (item.sourceType === 'conflict' && item.sourceId) {
    const { data } = await supabase
      .from('er_conflict')
      .select('current_value, proposed_value, status, created_at')
      .eq('org_id', context.org.id)
      .eq('id', item.sourceId)
      .maybeSingle();

    if (data) {
      lines.push({
        label: 'The answer on file',
        detail: JSON.stringify(data.current_value ?? 'nothing recorded'),
      });
      lines.push({
        label: 'The answer that came later',
        detail: JSON.stringify(data.proposed_value),
      });
    }
  }

  if (item.sourceType === 'document' && item.sourceId) {
    const { data } = await supabase
      .from('er_document')
      .select('name, document_type, status, external_url, disclosure_stage')
      .eq('org_id', context.org.id)
      .eq('id', item.sourceId)
      .maybeSingle();

    if (data) {
      lines.push({
        label: 'Document on the register',
        detail: `${data.name} — ${data.status}${data.external_url ? ', link on file' : ', no link yet'}`,
      });
    }
  }

  if (lines.length === 0) {
    lines.push({
      label: 'Where this came from',
      detail:
        item.sourceType && item.sourceId
          ? `Recorded against ${item.sourceType.replace(/_/g, ' ')} ${item.sourceId}.`
          : 'Added by hand rather than generated from an answer, so there is no source record behind it.',
    });
  }

  return lines;
}

async function findRelatedGap(
  orgId: string,
  item: WorkItemRecord,
): Promise<RankedGap | null> {
  const projection = await readProjection(orgId, 'gap.ranking');
  if (!projection) return null;

  const value = projection.value as unknown as GapRankingOutput;
  const gaps = Array.isArray(value?.gaps) ? value.gaps : [];

  return (
    gaps.find(
      (gap) =>
        gap.title === item.title ||
        (item.sourceId !== null && gap.key === item.sourceId),
    ) ?? null
  );
}

export async function loadWorkItem(
  context: WorkspaceContext,
  workItemId: string,
): Promise<WorkItemDetail | null> {
  const supabase = await createClient();
  const people = await listOrgPeople(context.org.id);

  const { data } = await supabase
    .from('er_work_item')
    .select(
      context.canSeeMoney ? WORK_ITEM_COLUMNS : WORK_ITEM_COLUMNS_SCOPED,
    )
    .eq('org_id', context.org.id)
    .eq('id', workItemId)
    .maybeSingle();

  if (!data) return null;

  const [item] = await hydrate(
    context,
    [data as unknown as RawWorkItem],
    people,
  );
  if (!item) return null;

  // An employee reaching a work item by URL is refused here, in the query,
  // not by hiding a link.
  if (
    context.role === 'employee' &&
    (context.employeeDomain === null || item.domain !== context.employeeDomain)
  ) {
    return null;
  }

  const [evidence, scenario, relatedGap] = await Promise.all([
    buildEvidence(context, item),
    buildScenario(context, item),
    findRelatedGap(context.org.id, item),
  ]);

  return { item, people, evidence, scenario, relatedGap };
}

// ---------------------------------------------------------------------------
// Gap register — coverage requirements that are not satisfied
// ---------------------------------------------------------------------------

export interface GapRegisterRow {
  requirementId: string;
  intentKey: string;
  domain: KnowledgeDomain | null;
  question: string;
  importance: number;
  arc: string;
  state: 'missing' | 'partial' | 'disputed' | 'unanswered';
  coverage: number;
  /** The `er_work_item` already tracking this gap, if one exists. */
  workItemId: string | null;
  workItemStatus: WorkItemStatus | null;
}

export interface GapRegister {
  rows: GapRegisterRow[];
  totalApplicable: number;
  unsatisfied: number;
  ranked: RankedGap[];
  rankedComputedAt: string | null;
  scoreLiftAvailable: number | null;
}

/**
 * Gaps are missing coverage requirements, ranked by how much a buyer cares.
 * The ranking itself (`gap.ranking`) is a projection; when it has not run we
 * fall back to the requirement's own importance, which is a stored figure, not
 * something invented here.
 */
export async function loadGapRegister(
  context: WorkspaceContext,
): Promise<GapRegister> {
  const supabase = await createClient();

  const { data: requirements } = await supabase
    .from('er_coverage_requirement')
    .select('id, intent_key, domain, question_prompt, importance, arc, active')
    .eq('active', true)
    .order('importance', { ascending: false })
    .limit(400);

  const { data: states } = await supabase
    .from('er_requirement_state')
    .select('requirement_id, status, coverage, updated_at')
    .eq('org_id', context.org.id);

  const { data: gapItems } = await supabase
    .from('er_work_item')
    .select('id, status, source_id, source_type')
    .eq('org_id', context.org.id)
    .eq('source_type', 'coverage_requirement');

  const stateByRequirement = new Map<
    string,
    { status: string; coverage: number }
  >();
  for (const row of states ?? []) {
    const existing = stateByRequirement.get(row.requirement_id);
    if (!existing || row.coverage > existing.coverage) {
      stateByRequirement.set(row.requirement_id, {
        status: row.status,
        coverage: row.coverage,
      });
    }
  }

  const itemByRequirement = new Map<
    string,
    { id: string; status: WorkItemStatus }
  >();
  for (const row of gapItems ?? []) {
    if (row.source_id) {
      itemByRequirement.set(row.source_id, {
        id: row.id,
        status: asStatus(row.status),
      });
    }
  }

  const rows: GapRegisterRow[] = [];
  let totalApplicable = 0;

  for (const requirement of requirements ?? []) {
    const state = stateByRequirement.get(requirement.id);

    if (state?.status === 'not_applicable') continue;
    totalApplicable += 1;

    const resolved: GapRegisterRow['state'] = !state
      ? 'unanswered'
      : state.status === 'missing'
        ? 'missing'
        : state.status === 'partial'
          ? 'partial'
          : state.status === 'disputed'
            ? 'disputed'
            : 'unanswered';

    if (state?.status === 'satisfied') continue;

    const domain = isKnowledgeDomain(requirement.domain)
      ? requirement.domain
      : null;

    if (
      context.role === 'employee' &&
      (context.employeeDomain === null || domain !== context.employeeDomain)
    ) {
      continue;
    }

    const tracked = itemByRequirement.get(requirement.id) ?? null;

    rows.push({
      requirementId: requirement.id,
      intentKey: requirement.intent_key,
      domain,
      question: requirement.question_prompt,
      importance: requirement.importance,
      arc: requirement.arc,
      state: resolved,
      coverage: state?.coverage ?? 0,
      workItemId: tracked?.id ?? null,
      workItemStatus: tracked?.status ?? null,
    });
  }

  rows.sort((a, b) => {
    if (a.importance !== b.importance) return b.importance - a.importance;
    return a.question.localeCompare(b.question);
  });

  const projection = context.canSeeMoney
    ? await readProjection(context.org.id, 'gap.ranking')
    : null;

  const ranking = projection
    ? (projection.value as unknown as GapRankingOutput)
    : null;

  return {
    rows,
    totalApplicable,
    unsatisfied: rows.length,
    ranked: Array.isArray(ranking?.gaps) ? ranking.gaps : [],
    rankedComputedAt: projection?.computedAt ?? null,
    scoreLiftAvailable:
      typeof ranking?.estimatedScoreLiftAvailable === 'number'
        ? ranking.estimatedScoreLiftAvailable
        : null,
  };
}

// ---------------------------------------------------------------------------
// Score trajectory
// ---------------------------------------------------------------------------

export interface TrajectoryPoint {
  label: string;
  score: number | null;
  kind: 'recorded' | 'projected';
  note: string;
}

export interface ScoreTrajectory {
  currentScore: number | null;
  provisional: boolean;
  recordedAt: string | null;
  history: Array<{ score: number | null; createdAt: string }>;
  points: TrajectoryPoint[];
  bankedLift: number | null;
  availableLift: number | null;
  projectedScore: number | null;
  /** True when nothing has been scored yet. */
  empty: boolean;
}

/**
 * The trajectory shows two different things and never mixes them: what the
 * scorer has actually recorded (`er_score_run`), and what the stored
 * `score_lift` values on completed and outstanding work would add.
 *
 * The projected figure is explicitly labelled. Handover cannot re-run the
 * scorer from a browser session — `er_score_run` is append-only through the
 * analysis path — so completing an item records the completion and shows the
 * projection until the next real score run lands.
 */
export async function loadScoreTrajectory(
  context: WorkspaceContext,
  summary: WorkSummary,
): Promise<ScoreTrajectory> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('er_score_run')
    .select('readiness_score, is_provisional, created_at')
    .eq('org_id', context.org.id)
    .order('created_at', { ascending: false })
    .limit(12);

  const runs = data ?? [];
  const latest = runs[0] ?? null;

  const history = [...runs]
    .reverse()
    .map((row) => ({ score: row.readiness_score, createdAt: row.created_at }));

  const current = latest?.readiness_score ?? null;
  const banked = summary.scoreLiftBanked;
  const available = summary.scoreLiftAvailable;

  const points: TrajectoryPoint[] = [];

  if (current !== null) {
    points.push({
      label: 'Where you are now',
      score: current,
      kind: 'recorded',
      note: latest?.is_provisional
        ? 'Recorded by the scorer. Marked provisional because some pillars do not have enough answers yet.'
        : 'Recorded by the scorer against the answers on file.',
    });

    if (banked !== null && banked > 0) {
      points.push({
        label: 'Already earned, not yet re-scored',
        score: Math.min(100, current + banked),
        kind: 'projected',
        note: `Projected from the ${banked} points of lift on jobs already marked done. It becomes real at the next score run.`,
      });
    }

    if (available !== null && available > 0) {
      const base = current + (banked ?? 0);
      points.push({
        label: 'If you finish the whole plan',
        score: Math.min(100, base + available),
        kind: 'projected',
        note: `Projected from the ${available} points of lift across everything still outstanding.`,
      });
    }
  }

  const projected =
    current === null
      ? null
      : Math.min(100, current + (banked ?? 0) + (available ?? 0));

  return {
    currentScore: current,
    provisional: latest?.is_provisional ?? false,
    recordedAt: latest?.created_at ?? null,
    history,
    points,
    bankedLift: banked,
    availableLift: available,
    projectedScore: projected,
    empty: runs.length === 0,
  };
}

// ---------------------------------------------------------------------------
// Data room
// ---------------------------------------------------------------------------

export interface DataRoomRow {
  catalog: DataRoomCatalogItem;
  documentId: string | null;
  status: DocumentStatus;
  externalUrl: string | null;
  updatedAt: string | null;
  /** The `data_room` work item carrying owner and due date, if created. */
  workItemId: string | null;
  assigneeUserId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  overdue: boolean;
  openComments: number;
}

export interface DataRoomBoard {
  rows: DataRoomRow[];
  people: OrgPerson[];
  produced: number;
  outstanding: number;
  lenderCriticalOutstanding: number;
}

export async function loadDataRoom(
  context: WorkspaceContext,
): Promise<DataRoomBoard> {
  const supabase = await createClient();
  const people = await listOrgPeople(context.org.id);

  const { data: documents } = await supabase
    .from('er_document')
    .select('id, name, document_type, status, external_url, metadata, updated_at')
    .eq('org_id', context.org.id)
    .limit(400);

  const { data: workItems } = await supabase
    .from('er_work_item')
    .select('id, source_id, assignee_user_id, due_date, status')
    .eq('org_id', context.org.id)
    .eq('work_type', 'data_room')
    .limit(400);

  const documentByKey = new Map<
    string,
    {
      id: string;
      status: string;
      externalUrl: string | null;
      updatedAt: string;
    }
  >();

  for (const row of documents ?? []) {
    const catalogItem = catalogItemFor(row.document_type, row.metadata);
    if (!catalogItem) continue;
    if (documentByKey.has(catalogItem.key)) continue;

    documentByKey.set(catalogItem.key, {
      id: row.id,
      status: row.status,
      externalUrl: row.external_url,
      updatedAt: row.updated_at,
    });
  }

  const workByDocument = new Map<
    string,
    {
      id: string;
      assigneeUserId: string | null;
      dueDate: string | null;
      status: WorkItemStatus;
    }
  >();

  for (const row of workItems ?? []) {
    if (!row.source_id) continue;
    workByDocument.set(row.source_id, {
      id: row.id,
      assigneeUserId: row.assignee_user_id,
      dueDate: row.due_date,
      status: asStatus(row.status),
    });
  }

  const commentCounts = await countOpenComments(
    context.org.id,
    COMMENT_TARGET.DOCUMENT,
    [...documentByKey.values()].map((entry) => entry.id),
  );

  const now = new Date();
  const rows: DataRoomRow[] = [];

  for (const catalog of DATA_ROOM_CATALOG) {
    if (
      context.role === 'employee' &&
      (context.employeeDomain === null ||
        catalog.domain !== context.employeeDomain)
    ) {
      continue;
    }

    const document = documentByKey.get(catalog.key) ?? null;
    const work = document ? (workByDocument.get(document.id) ?? null) : null;
    const days = work?.dueDate ? daysBetween(now, work.dueDate) : null;

    rows.push({
      catalog,
      documentId: document?.id ?? null,
      status:
        document && isDocumentStatus(document.status)
          ? document.status
          : 'missing',
      externalUrl: document?.externalUrl ?? null,
      updatedAt: document?.updatedAt ?? null,
      workItemId: work?.id ?? null,
      assigneeUserId: work?.assigneeUserId ?? null,
      assigneeName: work?.assigneeUserId
        ? (people.find((p) => p.userId === work.assigneeUserId)?.displayName ??
          'Someone who has left')
        : null,
      dueDate: work?.dueDate ?? null,
      overdue:
        days !== null && days < 0 && work?.status !== 'done',
      openComments: document ? (commentCounts[document.id] ?? 0) : 0,
    });
  }

  const produced = rows.filter(
    (row) => row.status === 'reviewed' || row.status === 'verified',
  ).length;

  return {
    rows,
    people,
    produced,
    outstanding: rows.length - produced,
    lenderCriticalOutstanding: rows.filter(
      (row) =>
        row.catalog.lenderCritical &&
        row.status !== 'reviewed' &&
        row.status !== 'verified',
    ).length,
  };
}
