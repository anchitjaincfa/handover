import 'server-only';

import { createHash } from 'node:crypto';

import type { Json } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';
import {
  PROJECTION_LIST,
  READINESS_SCORE_VERSION,
  computeReadinessScore,
  ledger,
  type AnalysisSnapshot,
} from '@/projections';

import { loadSnapshot } from './load';

const SNAPSHOT_SCHEMA_VERSION = 1;

export type AnalysisRefreshSource =
  | 'intake'
  | 'interview'
  | 'conflict_resolution';

export interface StoredAnalysisBundle {
  snapshotId: string;
  scoreRunId: string;
  hash: string;
  reused: boolean;
}

export type SafeAnalysisRefreshResult =
  | { ok: true; bundle: StoredAnalysisBundle }
  | { ok: false; reason: 'analysis_refresh_failed' };

interface ProjectionPayload {
  projection_key: string;
  projection_version: number;
  value: Json;
  used_fact_ids: string[];
  missing_fact_keys: string[];
}

/**
 * Rebuild and atomically store the complete deterministic analysis state.
 *
 * The canonical write has already committed by the time this runs. This
 * function is therefore allowed to fail, but it is never allowed to make the
 * answer look unsaved. Callers that process user input should use
 * `refreshAnalysisAfterCanonicalWrite`, which catches and safely reports a
 * persistence failure.
 */
export async function persistCurrentAnalysis(
  orgId: string,
): Promise<StoredAnalysisBundle> {
  const cutoff = new Date().toISOString();
  const snapshot = await loadSnapshot(orgId, {
    cutoff,
    snapshotId: `pending:${orgId}`,
    strict: true,
  });
  const hash = analysisHash(snapshot);
  const supabase = await createClient();

  // A replay of the same committed state should not append a second
  // analysis.stored event. The hash also includes every projection version,
  // so deploying changed deterministic math still creates a fresh run.
  const { data: existingSnapshot, error: existingSnapshotError } =
    await supabase
      .from('er_snapshot')
      .select('id')
      .eq('org_id', orgId)
      .eq('hash', hash)
      .maybeSingle();

  if (existingSnapshotError) throw existingSnapshotError;

  if (existingSnapshot) {
    const { data: existingScore, error: existingScoreError } = await supabase
      .from('er_score_run')
      .select('id')
      .eq('org_id', orgId)
      .eq('snapshot_id', existingSnapshot.id)
      .eq('algorithm_version', READINESS_SCORE_VERSION)
      .maybeSingle();

    if (existingScoreError) throw existingScoreError;

    if (existingScore) {
      return {
        snapshotId: existingSnapshot.id,
        scoreRunId: existingScore.id,
        hash,
        reused: true,
      };
    }
  }

  const score = computeReadinessScore(snapshot);
  const projections: ProjectionPayload[] = PROJECTION_LIST.map((entry) => {
    const result =
      entry.key === 'score.readiness'
        ? score
        : entry.compute(snapshot);

    return {
      projection_key: entry.key,
      projection_version: entry.version,
      value: toJson(result.value),
      used_fact_ids: [...new Set(result.usedFactIds)].sort(),
      missing_fact_keys: [...new Set(result.missingFactKeys)].sort(),
    };
  });

  const snapshotPayload = {
    schema_version: SNAPSHOT_SCHEMA_VERSION,
    fact_cutoff: cutoff,
    fact_manifest: snapshot
      .allFacts()
      .map((fact) => fact.id)
      .sort(),
    hash,
  };

  const scorePayload = {
    algorithm_version: READINESS_SCORE_VERSION,
    readiness_score: score.value.readinessScore,
    evidence_completeness: score.value.evidenceCompleteness,
    available_weight: score.value.availableWeight,
    is_provisional: score.value.provisional,
  };

  const pillarPayload = score.value.pillars.map((pillar) => ({
    pillar_key: pillar.pillarKey,
    weight: pillar.publishedWeight,
    points: pillar.points,
    // Projection internals use 0–1. er_score_pillar stores a percentage.
    input_coverage: Number((pillar.inputCoverage * 100).toFixed(2)),
    rationale: pillar.rationale,
    used_fact_ids: [...new Set(pillar.usedFactIds)].sort(),
    missing_fact_keys: [...new Set(pillar.missingFactKeys)].sort(),
  }));

  const { data, error } = await supabase.rpc('er_store_analysis_bundle', {
    p_org_id: orgId,
    p_snapshot: toJson(snapshotPayload),
    p_projections: toJson(projections),
    p_score: toJson(scorePayload),
    p_pillars: toJson(pillarPayload),
  });

  if (error) throw error;

  const stored = readStoredResult(data);

  return { ...stored, hash, reused: false };
}

/**
 * Best-effort post-commit hook for intake and interview writes.
 *
 * Logs only stable identifiers plus an error class/code. Owner answers, fact
 * values, SQL details and model output are deliberately excluded.
 */
export async function refreshAnalysisAfterCanonicalWrite(
  orgId: string,
  source: AnalysisRefreshSource,
): Promise<SafeAnalysisRefreshResult> {
  try {
    return { ok: true, bundle: await persistCurrentAnalysis(orgId) };
  } catch (error) {
    const report = safeErrorReport(error);

    console.error('[analysis] post-commit refresh failed', {
      orgId,
      source,
      ...report,
    });

    return { ok: false, reason: 'analysis_refresh_failed' };
  }
}

/** Hash every input the projection registry can observe, plus its versions. */
function analysisHash(snapshot: AnalysisSnapshot): string {
  const tables = ledger(snapshot);
  const byId = <T extends { id: string }>(rows: readonly T[]) =>
    [...rows].sort((left, right) => left.id.localeCompare(right.id));

  const state = {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    // Several projections apply freshness/expiry rules at day precision.
    // Include that observable input without making same-day retries unique.
    cutoffDate: snapshot.cutoff.slice(0, 10),
    projectionVersions: Object.fromEntries(
      PROJECTION_LIST.map((entry) => [entry.key, entry.version]),
    ),
    scoreAlgorithmVersion: READINESS_SCORE_VERSION,
    entities: snapshot
      .entities()
      .map((entity) => ({
        id: entity.id,
        type: entity.type,
        name: entity.name,
        parentId: entity.parentId,
        attributes: entity.attributes,
      }))
      .sort((left, right) => left.id.localeCompare(right.id)),
    facts: snapshot
      .allFacts()
      .map((fact) => ({
        id: fact.id,
        entityId: fact.entityId,
        key: fact.key,
        value: fact.value,
        status: fact.status,
        evidenceGrade: fact.evidenceGrade,
        confidence: fact.confidence,
        asOfDate: fact.asOfDate,
        effectiveAt: fact.effectiveAt,
      }))
      .sort((left, right) => left.id.localeCompare(right.id)),
    ledger: {
      addbacks: byId(tables.addbacks),
      financialPeriods: byId(tables.financialPeriods),
      debtItems: byId(tables.debtItems),
      valuationRun: tables.valuationRun,
      requirements: byId(tables.requirements),
      requirementStates: byId(tables.requirementStates),
      workItems: byId(tables.workItems),
      quotes: [...tables.quotes].sort((left, right) =>
        `${left.factId}\u0000${left.quote}`.localeCompare(
          `${right.factId}\u0000${right.quote}`,
        ),
      ),
      deal: tables.deal,
      businessEntityId: tables.businessEntityId,
      ownerEntityId: tables.ownerEntityId,
    },
  };

  return createHash('sha256')
    .update(JSON.stringify(canonicalize(state)))
    .digest('hex');
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);

  if (value !== null && typeof value === 'object') {
    const output: Record<string, unknown> = {};

    for (const key of Object.keys(value).sort()) {
      const entry = (value as Record<string, unknown>)[key];
      if (entry !== undefined) output[key] = canonicalize(entry);
    }

    return output;
  }

  return value;
}

function toJson(value: unknown): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}

function readStoredResult(value: Json): {
  snapshotId: string;
  scoreRunId: string;
} {
  if (value === null || Array.isArray(value) || typeof value !== 'object') {
    throw new Error('Analysis storage returned an invalid result.');
  }

  const snapshotId = value.snapshotId;
  const scoreRunId = value.scoreRunId;

  if (typeof snapshotId !== 'string' || typeof scoreRunId !== 'string') {
    throw new Error('Analysis storage returned incomplete identifiers.');
  }

  return { snapshotId, scoreRunId };
}

function safeErrorReport(error: unknown): {
  errorName: string;
  errorCode: string | null;
} {
  if (error instanceof Error) {
    return { errorName: error.name, errorCode: null };
  }

  if (error !== null && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    return {
      errorName:
        typeof record.name === 'string' ? record.name : 'AnalysisRefreshError',
      errorCode: typeof record.code === 'string' ? record.code : null,
    };
  }

  return { errorName: 'AnalysisRefreshError', errorCode: null };
}
