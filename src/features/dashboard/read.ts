import 'server-only';

import type { InterviewArc } from '@/contracts/domain';
import type {
  EvidenceCompletenessOutput,
  GapRankingOutput,
  PillarKey,
  PillarProjectionOutput,
  ProjectionKey,
  ProjectionOutputByKey,
  ReadinessScoreOutput,
  ValuationRangeOutput,
} from '@/contracts/projections';
import { createClient } from '@/lib/supabase/server';
import { formatMoney, formatNumber, formatPct } from '@/lib/format';

import {
  ARC_ORDER,
  PILLAR_ORDER,
  type ArcProgress,
  type DashboardActivityEntry,
  type DashboardLinks,
  type DashboardModel,
  type DashboardWorkItem,
  type DomainProgress,
  type FreshnessSubject,
  type HeadlineFigure,
  type InterviewProgressModel,
} from './model';
import { STALE_AFTER_DAYS } from './staleness';
import {
  buildTrace,
  toEvidenceState,
  type TraceFact,
  type TraceIndex,
  type TraceRecord,
} from './trace';

/**
 * The authenticated dashboard's read path.
 *
 * Everything here is a read of records other agents wrote: the score run, the
 * persisted projection outputs, work items, sessions and events. No business
 * metric is computed in this file — pillar points, gaps, valuation and SDE all
 * come out of `er_projection_result` and `er_score_pillar` exactly as the
 * projections left them.
 *
 * Staleness is the one derivation, and it is a derivation about time, not
 * about money: there is no cron, so a record's age is worked out on read.
 */

export const APP_LINKS: DashboardLinks = {
  pillarBase: '/analysis/pillars',
  readiness: '/analysis/readiness',
  interview: '/interview',
  work: '/work/action-plan',
  activity: '/activity',
  priceGap: '/financials/price-gap',
  valuation: '/financials/valuation',
  artifacts: '/artifacts',
};

export interface DashboardReadOutcome {
  model: DashboardModel | null;
  /** Set when there is no organization for the signed-in user. */
  noOrganization: boolean;
  traceIndex: TraceIndex;
}

const PILLAR_PROJECTION: Record<PillarKey, ProjectionKey> = {
  owner_dependency: 'owner.dependency',
  financial_hygiene: 'financial.hygiene',
  revenue_quality: 'revenue.predictability',
  customer_concentration: 'customer.concentration',
  team_succession: 'team.succession',
  documentation: 'documentation.coverage',
  growth_story: 'growth.story',
  legal_cleanup: 'legal.cleanliness',
};

export async function readDashboard(
  userId: string,
): Promise<DashboardReadOutcome> {
  const supabase = await createClient();

  const { data: memberships } = await supabase
    .from('er_member')
    .select('org_id, role')
    .eq('user_id', userId)
    .limit(5);

  const orgId = memberships?.[0]?.org_id ?? null;

  if (!orgId) {
    return { model: null, noOrganization: true, traceIndex: new Map() };
  }

  const { data: org } = await supabase
    .from('er_org')
    .select('id, name, slug')
    .eq('id', orgId)
    .maybeSingle();

  if (!org) {
    return { model: null, noOrganization: true, traceIndex: new Map() };
  }

  const { data: scoreRun } = await supabase
    .from('er_score_run')
    .select(
      'id, snapshot_id, readiness_score, evidence_completeness, available_weight, is_provisional, created_at',
    )
    .eq('org_id', orgId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const [
    pillarRows,
    projectionRows,
    workRows,
    eventRows,
    sessionRows,
    requirementRows,
    conflictRows,
    factRows,
    definitionRows,
    entityRows,
    observationRows,
    periodRows,
    documentRows,
    artifactRows,
  ] = await Promise.all([
    scoreRun
      ? supabase
          .from('er_score_pillar')
          .select(
            'pillar_key, points, weight, input_coverage, rationale, used_fact_ids, missing_fact_keys',
          )
          .eq('org_id', orgId)
          .eq('score_run_id', scoreRun.id)
      : Promise.resolve({ data: null }),
    supabase
      .from('er_projection_result')
      .select(
        'projection_key, projection_version, value, used_fact_ids, missing_fact_keys, computed_at',
      )
      .eq('org_id', orgId)
      .order('computed_at', { ascending: false }),
    supabase
      .from('er_work_item')
      .select('*')
      .eq('org_id', orgId)
      .order('priority', { ascending: true })
      .order('updated_at', { ascending: false })
      .limit(50),
    supabase
      .from('er_event')
      .select('id, event_type, occurred_at, payload, subject_type')
      .eq('org_id', orgId)
      .order('occurred_at', { ascending: false })
      .limit(12),
    supabase
      .from('er_session')
      .select('id, title, kind, status, turn_count, started_at, updated_at')
      .eq('org_id', orgId)
      .order('updated_at', { ascending: false })
      .limit(10),
    supabase
      .from('er_requirement_state')
      .select('requirement_id, status, coverage')
      .eq('org_id', orgId),
    supabase
      .from('er_conflict')
      .select('id')
      .eq('org_id', orgId)
      .eq('status', 'open'),
    supabase
      .from('er_fact')
      .select(
        'id, entity_id, fact_definition_id, value, evidence_grade, confidence, as_of_date, derived_from_observation_id',
      )
      .eq('org_id', orgId)
      .eq('status', 'current')
      .limit(600),
    supabase.from('er_fact_definition').select('id, key, label, unit'),
    supabase.from('er_entity').select('id, name').eq('org_id', orgId),
    supabase
      .from('er_observation')
      .select('id, quote, observed_at')
      .eq('org_id', orgId)
      .not('quote', 'is', null)
      .limit(400),
    supabase
      .from('er_financial_period')
      .select('id, period_end, created_at')
      .eq('org_id', orgId)
      .order('period_end', { ascending: false })
      .limit(1),
    supabase
      .from('er_document')
      .select('id, name, updated_at')
      .eq('org_id', orgId)
      .order('updated_at', { ascending: false })
      .limit(1),
    supabase
      .from('er_artifact')
      .select('id, title, updated_at')
      .eq('org_id', orgId)
      .order('updated_at', { ascending: false })
      .limit(1),
  ]);

  const requirementCatalogue = await readRequirementCatalogue(supabase);

  const traceIndex = buildTraceIndex({
    facts: factRows.data ?? [],
    definitions: definitionRows.data ?? [],
    entities: entityRows.data ?? [],
    observations: observationRows.data ?? [],
  });

  const projections = new Map(
    (projectionRows.data ?? []).map((row) => [row.projection_key, row]),
  );

  const pick = <K extends ProjectionKey>(
    key: K,
  ): ProjectionOutputByKey[K] | null => {
    const row = projections.get(key);
    if (!row) return null;
    // why: `er_projection_result.value` is `Json` in the generated database
    // types. Its shape is frozen per projection key in
    // `src/contracts/projections.ts`, so the assertion is made once, here.
    return row.value as unknown as ProjectionOutputByKey[K];
  };

  const missingFor = (key: ProjectionKey): readonly string[] =>
    projections.get(key)?.missing_fact_keys ?? [];

  const score = buildScore(scoreRun, pillarRows.data ?? [], pick);
  const evidence = pick('evidence.completeness');
  const gaps = pick('gap.ranking');
  const sde = pick('sde.normalized');
  const valuation = pick('valuation.range');

  const workItems = buildWorkItems(workRows.data ?? [], gaps, traceIndex);

  const model: DashboardModel = {
    org: { id: org.id, name: org.name, slug: org.slug },
    readOnly: false,
    links: APP_LINKS,

    score,
    scoreComputedAt: scoreRun?.created_at ?? null,
    evidence,
    gaps,
    valuation,
    sde,

    interview: buildInterviewProgress(
      requirementRows.data ?? [],
      requirementCatalogue,
      sessionRows.data ?? [],
      conflictRows.data?.length ?? 0,
    ),
    workItems,
    activity: buildActivity(eventRows.data ?? []),
    freshness: buildFreshness({
      period: periodRows.data?.[0] ?? null,
      document: documentRows.data?.[0] ?? null,
      artifact: artifactRows.data?.[0] ?? null,
      scoreCreatedAt: scoreRun?.created_at ?? null,
    }),
    headline: buildHeadline(score, evidence, pick),

    traces: {
      readiness: readinessTrace(score, scoreRun?.created_at ?? null, traceIndex, missingFor),
      evidence: evidenceTrace(evidence),
      askingPrice: null,
      defensibleRange: valuationTrace(valuation, traceIndex, missingFor),
      pillars: pillarTraces(score, traceIndex),
    },

    isEmpty:
      score === null &&
      (factRows.data?.length ?? 0) === 0 &&
      (sessionRows.data?.length ?? 0) === 0,
  };

  return { model, noOrganization: false, traceIndex };
}

// ---------------------------------------------------------------------------
// Requirement catalogue (arc / domain per requirement)
// ---------------------------------------------------------------------------

interface RequirementMeta {
  arc: InterviewArc;
  domain: string;
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

async function readRequirementCatalogue(
  supabase: SupabaseClient,
): Promise<ReadonlyMap<string, RequirementMeta>> {
  const { data } = await supabase
    .from('er_coverage_requirement')
    .select('id, arc, domain')
    .eq('active', true);

  return new Map(
    (data ?? []).map((row) => [
      row.id,
      {
        arc: (ARC_ORDER as readonly string[]).includes(row.arc)
          ? (row.arc as InterviewArc)
          : 'transferability',
        domain: row.domain,
      },
    ]),
  );
}

// ---------------------------------------------------------------------------
// Trace index
// ---------------------------------------------------------------------------

interface RawFact {
  id: string;
  entity_id: string;
  fact_definition_id: string;
  value: unknown;
  evidence_grade: string;
  confidence: number;
  as_of_date: string | null;
  derived_from_observation_id: string | null;
}

function buildTraceIndex(input: {
  facts: readonly RawFact[];
  definitions: readonly {
    id: string;
    key: string;
    label: string;
    unit: string | null;
  }[];
  entities: readonly { id: string; name: string }[];
  observations: readonly {
    id: string;
    quote: string | null;
    observed_at: string;
  }[];
}): TraceIndex {
  const definitionById = new Map(
    input.definitions.map((definition) => [definition.id, definition]),
  );
  const entityById = new Map(
    input.entities.map((entity) => [entity.id, entity.name]),
  );
  const observationById = new Map(
    input.observations.map((observation) => [observation.id, observation]),
  );

  const index = new Map<string, TraceFact>();

  for (const fact of input.facts) {
    const definition = definitionById.get(fact.fact_definition_id);
    const observation = fact.derived_from_observation_id
      ? observationById.get(fact.derived_from_observation_id)
      : undefined;

    index.set(fact.id, {
      id: fact.id,
      factKey: definition?.key ?? fact.fact_definition_id,
      label: definition?.label,
      display: displayValue(fact.value, definition?.unit ?? null),
      grade: toEvidenceState(fact.evidence_grade),
      confidence: fact.confidence,
      asOf: fact.as_of_date,
      subject: entityById.get(fact.entity_id) ?? null,
      quote: observation?.quote ?? null,
      quoteSource: observation ? 'Exit interview' : null,
      quoteDate: observation?.observed_at ?? null,
    });
  }

  return index;
}

/**
 * Format a stored fact value using the unit the taxonomy recorded for it.
 * Presentation only — nothing is converted or recalculated.
 */
function displayValue(value: unknown, unit: string | null): string {
  if (value === null || value === undefined) return 'Not established';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';

  if (typeof value === 'number') {
    if (unit === 'percent') return formatPct(value);
    if (unit === 'usd' || unit === 'money') return formatMoney(value);
    if (unit === 'days') return `${formatNumber(value)} days`;
    if (unit === 'years') return `${formatNumber(value, { decimals: 1 })} years`;
    if (unit === 'hours') return `${formatNumber(value, { decimals: 1 })} hours`;
    return formatNumber(value, { decimals: 2 });
  }

  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return `${formatNumber(value.length)} entries`;

  return 'Recorded';
}

// ---------------------------------------------------------------------------
// Score
// ---------------------------------------------------------------------------

interface RawScoreRun {
  id: string;
  snapshot_id: string;
  readiness_score: number | null;
  evidence_completeness: number;
  available_weight: number;
  is_provisional: boolean;
  created_at: string;
}

interface RawPillar {
  pillar_key: string;
  points: number | null;
  weight: number;
  input_coverage: number;
  rationale: string;
  used_fact_ids: string[];
  missing_fact_keys: string[];
}

function buildScore(
  run: RawScoreRun | null,
  rows: readonly RawPillar[],
  pick: <K extends ProjectionKey>(key: K) => ProjectionOutputByKey[K] | null,
): ReadinessScoreOutput | null {
  if (!run) return null;

  const rowByKey = new Map(rows.map((row) => [row.pillar_key, row]));

  const pillars: PillarProjectionOutput[] = PILLAR_ORDER.flatMap(
    (pillarKey) => {
      const projected = pick(PILLAR_PROJECTION[pillarKey]);
      if (projected && 'pillarKey' in projected) {
        return [projected as PillarProjectionOutput];
      }

      const row = rowByKey.get(pillarKey);
      if (!row) return [];

      return [
        {
          pillarKey,
          publishedWeight: row.weight,
          points: row.points,
          available: row.points !== null,
          inputCoverage: row.input_coverage,
          rationale: row.rationale,
          metrics: [],
        } satisfies PillarProjectionOutput,
      ];
    },
  );

  return {
    readinessScore: run.readiness_score,
    evidenceCompleteness: run.evidence_completeness,
    availableWeight: run.available_weight,
    provisional: run.is_provisional,
    pillars,
  };
}

// ---------------------------------------------------------------------------
// Work items
// ---------------------------------------------------------------------------

interface RawWorkItem {
  id: string;
  title: string;
  description: string | null;
  work_type: string;
  status: string;
  priority: number;
  effort: string | null;
  horizon: string | null;
  score_lift: number | null;
  impact_low: number | null;
  impact_high: number | null;
  due_date: string | null;
  updated_at: string;
}

function buildWorkItems(
  rows: readonly RawWorkItem[],
  gaps: GapRankingOutput | null,
  traceIndex: TraceIndex,
): DashboardWorkItem[] {
  const gapByTitle = new Map(
    (gaps?.gaps ?? []).map((gap) => [gap.title.toLowerCase(), gap]),
  );

  return rows.map((row) => {
    const gap = gapByTitle.get(row.title.toLowerCase());

    return {
      id: row.id,
      title: row.title,
      description: row.description,
      workType: row.work_type as DashboardWorkItem['workType'],
      status: row.status as DashboardWorkItem['status'],
      priority: row.priority,
      effort: row.effort as DashboardWorkItem['effort'],
      horizon: row.horizon as DashboardWorkItem['horizon'],
      scoreLift: row.score_lift,
      impactLow: row.impact_low,
      impactHigh: row.impact_high,
      dueDate: row.due_date,
      updatedAt: row.updated_at,
      pillarKey: gap?.pillarKey ?? null,
      href: `/work?item=${row.id}`,
      trace: gap
        ? buildTrace({
            label: gap.title,
            display:
              gap.scoreLift === null ? '—' : `+${gap.scoreLift} points`,
            method: gap.description,
            projection: { key: 'gap.ranking', version: 1 },
            factIds: gap.sourceFactIds,
            index: traceIndex,
          })
        : null,
    };
  });
}

// ---------------------------------------------------------------------------
// Interview progress
// ---------------------------------------------------------------------------

interface RawRequirementState {
  requirement_id: string;
  status: string;
  coverage: number;
}

interface RawSession {
  id: string;
  title: string | null;
  kind: string;
  status: string;
  turn_count: number;
  started_at: string;
  updated_at: string;
}

function buildInterviewProgress(
  states: readonly RawRequirementState[],
  catalogue: ReadonlyMap<string, RequirementMeta>,
  sessions: readonly RawSession[],
  openConflicts: number,
): InterviewProgressModel | null {
  if (catalogue.size === 0 && states.length === 0 && sessions.length === 0) {
    return null;
  }

  const domains = new Map<
    string,
    { arc: InterviewArc; counts: Omit<DomainProgress, 'key' | 'label'> }
  >();

  const ensure = (requirementId: string) => {
    const meta = catalogue.get(requirementId);
    if (!meta) return null;

    const existing = domains.get(meta.domain);
    if (existing) return existing;

    const created = {
      arc: meta.arc,
      counts: {
        applicable: 0,
        satisfied: 0,
        partial: 0,
        disputed: 0,
        missing: 0,
      },
    };
    domains.set(meta.domain, created);
    return created;
  };

  // Every active requirement is applicable until a state says otherwise.
  for (const [requirementId] of catalogue) {
    const bucket = ensure(requirementId);
    if (bucket) bucket.counts.applicable += 1;
  }

  for (const state of states) {
    const bucket = ensure(state.requirement_id);
    if (!bucket) continue;

    if (state.status === 'satisfied') bucket.counts.satisfied += 1;
    else if (state.status === 'partial') bucket.counts.partial += 1;
    else if (state.status === 'disputed') bucket.counts.disputed += 1;
    else if (state.status === 'not_applicable') {
      bucket.counts.applicable = Math.max(0, bucket.counts.applicable - 1);
    }
  }

  const arcs: ArcProgress[] = ARC_ORDER.map((arc) => {
    const rows: DomainProgress[] = [];

    for (const [domain, bucket] of domains) {
      if (bucket.arc !== arc) continue;
      if (bucket.counts.applicable === 0) continue;

      rows.push({
        key: domain,
        label: domain,
        applicable: bucket.counts.applicable,
        satisfied: bucket.counts.satisfied,
        partial: bucket.counts.partial,
        disputed: bucket.counts.disputed,
        missing: Math.max(
          0,
          bucket.counts.applicable -
            bucket.counts.satisfied -
            bucket.counts.partial -
            bucket.counts.disputed,
        ),
      });
    }

    return {
      arc,
      applicable: rows.reduce((sum, row) => sum + row.applicable, 0),
      satisfied: rows.reduce((sum, row) => sum + row.satisfied, 0),
      partial: rows.reduce((sum, row) => sum + row.partial, 0),
      disputed: rows.reduce((sum, row) => sum + row.disputed, 0),
      missing: rows.reduce((sum, row) => sum + row.missing, 0),
      domains: rows,
    };
  }).filter((arc) => arc.applicable > 0);

  const openSession = sessions.find(
    (session) => session.status === 'active' || session.status === 'paused',
  );

  return {
    arcs,
    resume: {
      sessionId: openSession?.id ?? null,
      href: openSession ? `/interview/${openSession.id}` : '/interview',
      label: openSession ? 'Pick up where you stopped' : 'Start the interview',
      note: openSession
        ? `${openSession.status === 'paused' ? 'Paused' : 'Open'} after ${formatNumber(openSession.turn_count)} questions.`
        : sessions.length > 0
          ? 'Your last sitting is finished. The next one opens a new conversation.'
          : null,
    },
    sittings: sessions.map((session) => ({
      id: session.id,
      title: session.title ?? sessionTitle(session.kind),
      status: session.status,
      turnCount: session.turn_count,
      startedAt: session.started_at,
      updatedAt: session.updated_at,
    })),
    openConflicts,
  };
}

function sessionTitle(kind: string): string {
  if (kind === 'intake') return 'Business basics';
  if (kind === 'refresh') return 'Refresh';
  if (kind === 'objection') return 'Buyer grilling';
  return 'Exit interview';
}

// ---------------------------------------------------------------------------
// Activity
// ---------------------------------------------------------------------------

const EVENT_TITLE: Record<string, string> = {
  'turn.committed': 'Answer recorded',
  'fact.created': 'Fact recorded',
  'fact.superseded': 'Fact replaced',
  'conflict.opened': 'Two answers disagree',
  'conflict.resolved': 'Conflict resolved',
  'document.uploaded': 'Document uploaded',
  'artifact.generated': 'Document generated',
  'artifact.approved': 'Document approved',
  'score.computed': 'Readiness score recalculated',
  'work_item.completed': 'Work item completed',
  'share_link.created': 'Share link created',
  'share_link.accessed': 'Shared document opened',
};

const EVENT_TONE: Record<string, DashboardActivityEntry['tone']> = {
  'conflict.opened': 'critical',
  'conflict.resolved': 'positive',
  'work_item.completed': 'positive',
  'artifact.approved': 'positive',
  'score.computed': 'info',
  'share_link.accessed': 'caution',
};

function buildActivity(
  rows: readonly {
    id: string;
    event_type: string;
    occurred_at: string;
    payload: unknown;
    subject_type: string | null;
  }[],
): DashboardActivityEntry[] {
  return rows.map((row) => ({
    id: row.id,
    occurredAt: row.occurred_at,
    title: EVENT_TITLE[row.event_type] ?? humanEvent(row.event_type),
    description: describeEvent(row.payload),
    actor: null,
    tone: EVENT_TONE[row.event_type] ?? 'neutral',
  }));
}

function humanEvent(eventType: string): string {
  return eventType
    .replace(/[._]/g, ' ')
    .replace(/^./, (character) => character.toUpperCase());
}

function describeEvent(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;

  const record = payload as Record<string, unknown>;
  const summary = record.summary ?? record.title ?? record.name;

  return typeof summary === 'string' ? summary : null;
}

// ---------------------------------------------------------------------------
// Freshness
// ---------------------------------------------------------------------------

function buildFreshness(input: {
  period: { id: string; period_end: string; created_at: string } | null;
  document: { id: string; name: string; updated_at: string } | null;
  artifact: { id: string; title: string; updated_at: string } | null;
  scoreCreatedAt: string | null;
}): FreshnessSubject[] {
  const subjects: FreshnessSubject[] = [
    {
      id: 'score',
      label: 'Readiness score',
      kind: 'Analysis',
      updatedAt: input.scoreCreatedAt,
      staleAfterDays: STALE_AFTER_DAYS.score,
      href: APP_LINKS.readiness,
    },
    {
      id: 'financials',
      label: input.period
        ? `Financials through ${input.period.period_end}`
        : 'Financial statements',
      kind: 'Financial statements',
      updatedAt: input.period?.created_at ?? null,
      staleAfterDays: STALE_AFTER_DAYS.financials,
      href: '/financials',
    },
    {
      id: 'documents',
      label: input.document?.name ?? 'Data room documents',
      kind: 'Documents',
      updatedAt: input.document?.updated_at ?? null,
      staleAfterDays: STALE_AFTER_DAYS.compliance,
      href: '/work/data-room',
    },
    {
      id: 'artifacts',
      label: input.artifact?.title ?? 'Generated documents',
      kind: 'Buyer-facing documents',
      updatedAt: input.artifact?.updated_at ?? null,
      staleAfterDays: STALE_AFTER_DAYS.artifacts,
      href: APP_LINKS.artifacts,
    },
  ];

  return subjects;
}

// ---------------------------------------------------------------------------
// Headline
// ---------------------------------------------------------------------------

function buildHeadline(
  score: ReadinessScoreOutput | null,
  evidence: EvidenceCompletenessOutput | null,
  pick: <K extends ProjectionKey>(key: K) => ProjectionOutputByKey[K] | null,
): HeadlineFigure[] {
  const concentration = pick('customer.concentration');
  const owner = pick('owner.dependency');

  return [
    {
      key: 'readiness',
      label: 'Exit readiness',
      display:
        score?.readinessScore != null
          ? `${formatNumber(Math.round(score.readinessScore))} / 100`
          : null,
      sub: score?.provisional ? 'Provisional' : 'All eight pillars published',
    },
    {
      key: 'evidence',
      label: 'Evidence completeness',
      display:
        evidence != null ? formatPct(evidence.percentage, { decimals: 0 }) : null,
      sub: 'Measured separately from the score, always',
    },
    {
      key: 'top1',
      label: 'Largest customer',
      display:
        concentration?.top1RevenuePct != null
          ? formatPct(concentration.top1RevenuePct)
          : null,
      sub: 'Share of trailing revenue',
    },
    {
      key: 'owner-hours',
      label: 'Hours only you can do',
      display:
        owner?.ownerHoursPerWeek != null
          ? `${formatNumber(owner.ownerHoursPerWeek, { decimals: 1 })} a week`
          : null,
      sub: 'Work with nobody else to hand it to',
    },
  ];
}

// ---------------------------------------------------------------------------
// Traces
// ---------------------------------------------------------------------------

function readinessTrace(
  score: ReadinessScoreOutput | null,
  computedAt: string | null,
  index: TraceIndex,
  missingFor: (key: ProjectionKey) => readonly string[],
): TraceRecord | null {
  if (!score) return null;

  return buildTrace({
    label: 'the readiness score',
    display:
      score.readinessScore === null
        ? 'Not published'
        : `${formatNumber(Math.round(score.readinessScore))} / 100`,
    method:
      'Eight pillars, each weighted out of 100. Every pillar is the weighted average of metrics that band to 0, 25, 50, 75 or 100. A pillar with under 60% of its inputs answered is left out rather than scored low, and no overall score is published below 70% of available weight.',
    projection: { key: 'score.readiness', version: 1 },
    computedAt,
    factIds: score.pillars.flatMap((pillar) =>
      pillar.metrics.flatMap((metric) => metric.factIds),
    ),
    index,
    missing: missingFor('score.readiness'),
    provisional: score.provisional,
    href: APP_LINKS.readiness,
    hrefLabel: 'Open the full breakdown',
    limit: 10,
  });
}

function evidenceTrace(
  evidence: EvidenceCompletenessOutput | null,
): TraceRecord | null {
  if (!evidence) return null;

  return buildTrace({
    label: 'evidence completeness',
    display: formatPct(evidence.percentage, { decimals: 0 }),
    method:
      'Every requirement a buyer will ask about, weighted by how much it matters and by how strongly it is evidenced. An honest "I do not know" lowers this figure and leaves the readiness score alone.',
    projection: { key: 'evidence.completeness', version: 1 },
    missing: evidence.weakRequirements.map(
      (requirement) => requirement.intentKey,
    ),
  });
}

function valuationTrace(
  valuation: ValuationRangeOutput | null,
  index: TraceIndex,
  missingFor: (key: ProjectionKey) => readonly string[],
): TraceRecord | null {
  if (!valuation) return null;

  const low = valuation.enterpriseValueLow;
  const high = valuation.enterpriseValueHigh;

  return buildTrace({
    label: 'the defensible range',
    display:
      low !== null && high !== null
        ? `${formatMoney(low)} – ${formatMoney(high)}`
        : 'Not established',
    method: `A multiple range for this size and segment applied to normalized earnings of ${formatMoney(valuation.normalizedEarnings)}.`,
    projection: { key: 'valuation.range', version: 1 },
    index,
    missing: missingFor('valuation.range'),
    href: APP_LINKS.valuation,
    hrefLabel: 'Open the valuation',
  });
}

function pillarTraces(
  score: ReadinessScoreOutput | null,
  index: TraceIndex,
): Partial<Record<PillarKey, TraceRecord>> {
  if (!score) return {};

  const traces: Partial<Record<PillarKey, TraceRecord>> = {};

  for (const pillar of score.pillars) {
    traces[pillar.pillarKey] = buildTrace({
      label: 'this pillar',
      display:
        pillar.points === null || !pillar.available
          ? 'Not scored'
          : `${formatNumber(Math.round(pillar.points))} / 100`,
      method: pillar.rationale,
      projection: { key: PILLAR_PROJECTION[pillar.pillarKey], version: 1 },
      factIds: pillar.metrics.flatMap((metric) => metric.factIds),
      index,
      missing: pillar.metrics
        .filter((metric) => metric.points === null)
        .map((metric) => metric.metricKey),
      href: `${APP_LINKS.pillarBase}/${pillar.pillarKey}`,
      hrefLabel: 'Open this pillar',
      limit: 6,
    });
  }

  return traces;
}
