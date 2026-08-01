import 'server-only';

/**
 * The generation packet: everything a writer is allowed to know, assembled
 * once per request from the fact store and the deterministic projections.
 *
 * Two rules are enforced here rather than in a prompt:
 *
 * 1. **Every number comes from a projection or a canonical fact.** Projection
 *    outputs are read from `er_projection_result` — the rows the projections
 *    package writes. Nothing in this file computes a business metric.
 * 2. **Disclosure stage filters the packet, not the prose.** A teaser-stage
 *    packet never contains a restricted fact, so the model cannot leak one
 *    even if it tries.
 */

import type { DisclosureStage, EvidenceGrade } from '@/contracts/domain';
import type { JsonValue } from '@/contracts/facts';
import type { ProjectionKey } from '@/contracts/projections';
import { PROJECTION_KEYS } from '@/contracts/projections';
import { createClient } from '@/lib/supabase/server';

import { buildIdentifierList } from './teaser-guard';
import type {
  GenerationPacket,
  PacketDocument,
  PacketEntity,
  PacketFact,
  PacketFinancialPeriod,
  PacketProjection,
  PacketScore,
  PacketWorkItem,
} from './types';

const STAGE_ORDER: Record<DisclosureStage, number> = {
  teaser: 0,
  nda: 1,
  loi: 2,
  buyer_only: 3,
};

const PROJECTION_KEY_SET = new Set<string>(PROJECTION_KEYS);

export interface LoadPacketOptions {
  orgId: string;
  orgName: string;
  /** Facts above this stage are dropped from the packet entirely. */
  disclosureStage?: DisclosureStage;
  /** Pin to a specific snapshot. Defaults to the most recent one. */
  snapshotId?: string | null;
}

interface EntityRow {
  id: string;
  entity_type: string;
  name: string;
  attributes: unknown;
}

interface FactRow {
  id: string;
  entity_id: string;
  value: JsonValue;
  evidence_grade: string;
  confidence: number;
  as_of_date: string | null;
  derived_from_observation_id: string | null;
  er_fact_definition: {
    key: string;
    label: string;
    data_type: string;
    unit: string | null;
    sensitivity: string;
  } | null;
}

interface ObservationRow {
  id: string;
  quote: string | null;
  observed_at: string;
  source_message_id: string | null;
  source_document_id: string | null;
}

function asRecord(value: unknown): Record<string, JsonValue> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, JsonValue>;
  }
  return {};
}

function numeric(value: unknown): number {
  const parsed = typeof value === 'string' ? Number(value) : value;
  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : 0;
}

function nullableNumeric(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'string' ? Number(value) : value;
  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : null;
}

/**
 * Assemble the packet. Returns an empty-but-valid packet when the org has no
 * data at all, so every screen renders rather than throwing.
 */
export async function loadGenerationPacket(
  options: LoadPacketOptions,
): Promise<GenerationPacket> {
  const supabase = await createClient();
  const stage = options.disclosureStage ?? 'buyer_only';
  const maxSensitivity = STAGE_ORDER[stage] >= STAGE_ORDER.loi;

  const [entityResult, factResult, financialResult, documentResult, workResult] =
    await Promise.all([
      supabase
        .from('er_entity')
        .select('id, entity_type, name, attributes')
        .eq('org_id', options.orgId)
        .eq('active', true)
        .order('name', { ascending: true }),
      supabase
        .from('er_fact')
        .select(
          'id, entity_id, value, evidence_grade, confidence, as_of_date, derived_from_observation_id, er_fact_definition!inner(key, label, data_type, unit, sensitivity)',
        )
        .eq('org_id', options.orgId)
        .eq('status', 'current'),
      supabase
        .from('er_financial_period')
        .select(
          'period_start, period_end, period_type, basis, revenue, cogs, operating_expense, owner_comp, interest, taxes, depreciation_amortization',
        )
        .eq('org_id', options.orgId)
        .order('period_start', { ascending: true }),
      supabase
        .from('er_document')
        .select('id, name, document_type, status, disclosure_stage, external_url')
        .eq('org_id', options.orgId),
      supabase
        .from('er_work_item')
        .select(
          'id, work_type, title, description, status, priority, effort, horizon, score_lift, impact_low, impact_high',
        )
        .eq('org_id', options.orgId)
        .neq('status', 'dismissed')
        .order('priority', { ascending: true }),
    ]);

  const entities: PacketEntity[] = (
    (entityResult.data ?? []) as EntityRow[]
  ).map((row) => ({
    id: row.id,
    type: row.entity_type,
    name: row.name,
    attributes: asRecord(row.attributes),
  }));

  const entityById = new Map(entities.map((entity) => [entity.id, entity]));

  const factRows = (factResult.data ?? []) as unknown as FactRow[];

  // Owner quotes hang off the observation a fact was promoted from.
  const observationIds = factRows
    .map((row) => row.derived_from_observation_id)
    .filter((id): id is string => Boolean(id));

  const observationById = new Map<string, ObservationRow>();

  if (observationIds.length > 0) {
    const { data: observationRows } = await supabase
      .from('er_observation')
      .select('id, quote, observed_at, source_message_id, source_document_id')
      .eq('org_id', options.orgId)
      .in('id', [...new Set(observationIds)]);

    for (const row of (observationRows ?? []) as ObservationRow[]) {
      observationById.set(row.id, row);
    }
  }

  const facts: PacketFact[] = [];

  for (const row of factRows) {
    const definition = row.er_fact_definition;
    if (!definition) continue;

    const sensitivity =
      definition.sensitivity === 'restricted' ? 'restricted' : 'normal';

    // Restricted facts never enter a teaser- or NDA-stage packet.
    if (sensitivity === 'restricted' && !maxSensitivity) continue;

    const entity = entityById.get(row.entity_id);
    const observation = row.derived_from_observation_id
      ? observationById.get(row.derived_from_observation_id)
      : undefined;

    facts.push({
      id: row.id,
      entityId: row.entity_id,
      entityName: entity?.name ?? 'Unknown',
      entityType: entity?.type ?? 'business',
      key: definition.key,
      label: definition.label,
      value: row.value,
      unit: definition.unit,
      dataType: definition.data_type,
      sensitivity,
      evidenceGrade: row.evidence_grade as EvidenceGrade,
      confidence: numeric(row.confidence),
      asOfDate: row.as_of_date,
      quote: observation?.quote ?? null,
      quoteSource: observation?.source_document_id
        ? 'Supporting document'
        : observation
          ? 'Exit interview'
          : null,
      quoteDate: observation?.observed_at?.slice(0, 10) ?? row.as_of_date,
    });
  }

  const { snapshotId, projections } = await loadProjections(
    supabase,
    options.orgId,
    options.snapshotId ?? null,
  );

  const score = await loadScore(supabase, options.orgId, snapshotId);

  const financialPeriods: PacketFinancialPeriod[] = (
    (financialResult.data ?? []) as Array<Record<string, unknown>>
  ).map((row) => ({
    periodStart: String(row.period_start),
    periodEnd: String(row.period_end),
    periodType: row.period_type as 'month' | 'quarter' | 'year',
    basis: row.basis as 'cash' | 'accrual',
    revenue: numeric(row.revenue),
    cogs: numeric(row.cogs),
    operatingExpense: numeric(row.operating_expense),
    ownerComp: numeric(row.owner_comp),
    interest: numeric(row.interest),
    taxes: numeric(row.taxes),
    depreciationAmortization: numeric(row.depreciation_amortization),
  }));

  const documents: PacketDocument[] = (
    (documentResult.data ?? []) as Array<Record<string, unknown>>
  ).map((row) => ({
    id: String(row.id),
    name: String(row.name),
    documentType: String(row.document_type),
    status: String(row.status),
    disclosureStage: row.disclosure_stage as DisclosureStage,
    externalUrl: (row.external_url as string | null) ?? null,
  }));

  const workItems: PacketWorkItem[] = (
    (workResult.data ?? []) as Array<Record<string, unknown>>
  ).map((row) => ({
    id: String(row.id),
    workType: String(row.work_type),
    title: String(row.title),
    description: (row.description as string | null) ?? null,
    status: String(row.status),
    priority: numeric(row.priority),
    effort: (row.effort as string | null) ?? null,
    horizon: (row.horizon as string | null) ?? null,
    scoreLift: nullableNumeric(row.score_lift),
    impactLow: nullableNumeric(row.impact_low),
    impactHigh: nullableNumeric(row.impact_high),
  }));

  const { count: conflictCount } = await supabase
    .from('er_conflict')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', options.orgId)
    .eq('status', 'open');

  const missingRequirementKeys = [
    ...new Set(projections.flatMap((entry) => entry.missingFactKeys)),
  ].sort();

  const packet: GenerationPacket = {
    orgId: options.orgId,
    orgName: options.orgName,
    businessEntityId:
      entities.find((entity) => entity.type === 'business')?.id ?? null,
    snapshotId,
    generatedAt: new Date().toISOString(),
    disclosureStage: stage,
    entities,
    facts,
    projections,
    financialPeriods,
    score,
    workItems,
    documents,
    openConflictCount: conflictCount ?? 0,
    missingRequirementKeys,
    identifiers: [],
  };

  packet.identifiers = buildIdentifierList(packet);

  return packet;
}

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

async function loadProjections(
  supabase: SupabaseServerClient,
  orgId: string,
  requestedSnapshotId: string | null,
): Promise<{ snapshotId: string | null; projections: PacketProjection[] }> {
  let snapshotId = requestedSnapshotId;

  if (!snapshotId) {
    const { data } = await supabase
      .from('er_snapshot')
      .select('id')
      .eq('org_id', orgId)
      .order('fact_cutoff', { ascending: false })
      .limit(1)
      .maybeSingle();

    snapshotId = (data?.id as string | undefined) ?? null;
  }

  if (!snapshotId) return { snapshotId: null, projections: [] };

  const { data } = await supabase
    .from('er_projection_result')
    .select(
      'projection_key, projection_version, value, used_fact_ids, missing_fact_keys',
    )
    .eq('org_id', orgId)
    .eq('snapshot_id', snapshotId)
    .order('projection_version', { ascending: false });

  const seen = new Set<string>();
  const projections: PacketProjection[] = [];

  for (const row of (data ?? []) as Array<Record<string, unknown>>) {
    const key = String(row.projection_key);

    // Only the highest version of each projection makes it into the packet.
    if (seen.has(key) || !PROJECTION_KEY_SET.has(key)) continue;
    seen.add(key);

    projections.push({
      key: key as ProjectionKey,
      version: numeric(row.projection_version),
      value: (row.value ?? null) as JsonValue,
      usedFactIds: Array.isArray(row.used_fact_ids)
        ? (row.used_fact_ids as string[])
        : [],
      missingFactKeys: Array.isArray(row.missing_fact_keys)
        ? (row.missing_fact_keys as string[])
        : [],
    });
  }

  return { snapshotId, projections };
}

async function loadScore(
  supabase: SupabaseServerClient,
  orgId: string,
  snapshotId: string | null,
): Promise<PacketScore | null> {
  if (!snapshotId) return null;

  const { data: runRow } = await supabase
    .from('er_score_run')
    .select(
      'id, readiness_score, evidence_completeness, available_weight, is_provisional',
    )
    .eq('org_id', orgId)
    .eq('snapshot_id', snapshotId)
    .order('algorithm_version', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!runRow) return null;

  const { data: pillarRows } = await supabase
    .from('er_score_pillar')
    .select('pillar_key, points, weight, input_coverage, rationale')
    .eq('org_id', orgId)
    .eq('score_run_id', runRow.id as string);

  return {
    readinessScore: nullableNumeric(runRow.readiness_score),
    evidenceCompleteness: numeric(runRow.evidence_completeness),
    availableWeight: numeric(runRow.available_weight),
    provisional: Boolean(runRow.is_provisional),
    pillars: ((pillarRows ?? []) as Array<Record<string, unknown>>).map(
      (row) => ({
        key: String(row.pillar_key),
        points: nullableNumeric(row.points),
        weight: numeric(row.weight),
        inputCoverage: numeric(row.input_coverage),
        rationale: String(row.rationale ?? ''),
      }),
    ),
  };
}

// ---------------------------------------------------------------------------
// Packet slicing for a single section
// ---------------------------------------------------------------------------

/**
 * Keep a section's packet small enough to reason over. Facts are filtered to
 * the entity types the section is about; projections to the ones the template
 * declares. Everything else is dropped rather than summarized, so the model
 * never has to guess whether a number was truncated.
 */
export function sliceForSection(
  packet: GenerationPacket,
  options: {
    projectionKeys: readonly ProjectionKey[];
    entityTypes?: readonly string[];
    subjectEntityId?: string | null;
    maxFacts?: number;
  },
): GenerationPacket {
  const maxFacts = options.maxFacts ?? 320;
  const types = options.entityTypes ? new Set(options.entityTypes) : null;

  let facts = packet.facts;

  if (options.subjectEntityId) {
    const subjectFacts = facts.filter(
      (fact) => fact.entityId === options.subjectEntityId,
    );
    const businessFacts = facts.filter(
      (fact) => fact.entityType === 'business',
    );
    facts = [...subjectFacts, ...businessFacts];
  } else if (types) {
    facts = facts.filter((fact) => types.has(fact.entityType));
  }

  // Prefer facts that carry a quote and a strong grade — those are the ones a
  // claim can actually be hung on.
  const ranked = [...facts].sort((a, b) => {
    const quoteDelta = Number(Boolean(b.quote)) - Number(Boolean(a.quote));
    if (quoteDelta !== 0) return quoteDelta;
    return b.confidence - a.confidence;
  });

  const wanted = new Set<string>(options.projectionKeys);

  return {
    ...packet,
    facts: ranked.slice(0, maxFacts),
    projections: packet.projections.filter((entry) => wanted.has(entry.key)),
  };
}

/** The JSON the model actually sees. Compact, and free of anything internal. */
export function serializePacket(packet: GenerationPacket): string {
  return JSON.stringify(
    {
      generatedAt: packet.generatedAt,
      disclosureStage: packet.disclosureStage,
      businessName:
        packet.disclosureStage === 'teaser' ? '[withheld]' : packet.orgName,
      entities: packet.entities.map((entity) => ({
        id: entity.id,
        type: entity.type,
        name:
          packet.disclosureStage === 'teaser' ? '[withheld]' : entity.name,
      })),
      facts: packet.facts.map((fact) => ({
        factId: fact.id,
        key: fact.key,
        label: fact.label,
        entityId: fact.entityId,
        entity:
          packet.disclosureStage === 'teaser' ? '[withheld]' : fact.entityName,
        value: fact.value,
        unit: fact.unit,
        evidenceGrade: fact.evidenceGrade,
        asOf: fact.asOfDate,
        quote: fact.quote,
      })),
      projections: packet.projections.map((entry) => ({
        key: entry.key,
        version: entry.version,
        value: entry.value,
        missingFactKeys: entry.missingFactKeys,
      })),
      financialPeriods: packet.financialPeriods,
      score: packet.score,
      openWorkItems: packet.workItems.filter(
        (item) => item.status !== 'done',
      ),
      documentRegister: packet.documents.map((document) => ({
        type: document.documentType,
        status: document.status,
      })),
      openConflictCount: packet.openConflictCount,
      knownGaps: packet.missingRequirementKeys,
    },
    null,
    0,
  );
}
