import 'server-only';

import type { FactValue } from '@/contracts/facts';
import { refreshAnalysisAfterCanonicalWrite } from '@/features/analysis/server';
import type { ConflictResolution } from '@/features/interview/conflict-model';
import { resolveConflict, type Db } from '@/features/interview/rpc';
import {
  displayFactValue,
  factLabel,
  loadTaxonomy,
} from '@/features/interview/taxonomy';
import type { ConflictCardView } from '@/features/interview/types';

/**
 * A material contradiction is the highest-priority thing the interview can
 * ask about, so the resolution card has to show both claims with their dates
 * and the owner's own words. Nothing is overwritten until the owner chooses.
 */
export async function loadOpenConflicts(
  db: Db,
  orgId: string,
): Promise<ConflictCardView[]> {
  const taxonomy = await loadTaxonomy();

  const { data, error } = await db
    .from('er_conflict')
    .select(
      'id,entity_id,fact_definition_id,current_value,proposed_value,created_at,current_fact_id,conflicting_observation_id',
    )
    .eq('org_id', orgId)
    .eq('status', 'open')
    .order('created_at', { ascending: true })
    .limit(100);

  if (error) throw new Error(error.message);

  const rows = data ?? [];
  if (rows.length === 0) return [];

  const entityIds = [...new Set(rows.map((row) => row.entity_id))];
  const factIds = rows
    .map((row) => row.current_fact_id)
    .filter((id): id is string => id !== null);
  const observationIds = rows.map((row) => row.conflicting_observation_id);

  const [entities, facts, observations] = await Promise.all([
    db
      .from('er_entity')
      .select('id,name')
      .eq('org_id', orgId)
      .in('id', entityIds),
    factIds.length > 0
      ? db
          .from('er_fact')
          .select('id,as_of_date,derived_from_observation_id')
          .eq('org_id', orgId)
          .in('id', factIds)
      : Promise.resolve({ data: [], error: null }),
    db
      .from('er_observation')
      .select('id,quote,observed_at')
      .eq('org_id', orgId)
      .in('id', observationIds),
  ]);

  if (entities.error) throw new Error(entities.error.message);
  if (observations.error) throw new Error(observations.error.message);

  const entityNames = new Map(
    (entities.data ?? []).map((row) => [row.id, row.name]),
  );
  const factById = new Map(
    (facts.data ?? []).map((row) => [
      row.id,
      row as { id: string; as_of_date: string | null },
    ]),
  );
  const observationById = new Map(
    (observations.data ?? []).map((row) => [row.id, row]),
  );

  return rows.map((row) => {
    const definition = taxonomy.byFactId.get(row.fact_definition_id);
    const key = definition?.key ?? 'fact';
    const currentFact = row.current_fact_id
      ? factById.get(row.current_fact_id)
      : undefined;
    const observation = observationById.get(row.conflicting_observation_id);

    return {
      id: row.id,
      entityId: row.entity_id,
      entityName: entityNames.get(row.entity_id) ?? 'the business',
      factKey: key,
      factLabel: factLabel(key, definition),
      currentValue: row.current_value as FactValue,
      currentDisplay: displayFactValue(row.current_value as FactValue, definition),
      currentAsOf: currentFact?.as_of_date ?? null,
      currentQuote: null,
      proposedValue: row.proposed_value as FactValue,
      proposedDisplay: displayFactValue(
        row.proposed_value as FactValue,
        definition,
      ),
      proposedAsOf: observation?.observed_at?.slice(0, 10) ?? null,
      proposedQuote: observation?.quote ?? null,
      createdAt: row.created_at,
    };
  });
}

export interface ResolveConflictInput {
  orgId: string;
  conflictId: string;
  resolution: ConflictResolution;
  /** Free text from the owner when neither value is simply "right". */
  explanation?: string | null;
}

/**
 * `er_resolve_conflict` is the only mutation of observations, facts and
 * conflicts outside `er_commit_turn`. `accept_proposed` supersedes the current
 * fact and writes a new one from the disputed observation; `keep_current`
 * rejects the observation; `dismiss` closes the card without touching either.
 */
export async function applyConflictResolution(
  db: Db,
  input: ResolveConflictInput,
): Promise<{ conflictId: string; factId: string | null }> {
  const result = await resolveConflict(db, {
    orgId: input.orgId,
    conflictId: input.conflictId,
    resolution: input.resolution,
  });

  // Accepting either answer may replace the canonical fact. The resolution
  // itself is already committed and must stay successful if analysis lags.
  await refreshAnalysisAfterCanonicalWrite(
    input.orgId,
    'conflict_resolution',
  );

  return { conflictId: result.conflictId, factId: result.factId };
}
