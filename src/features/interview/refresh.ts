import 'server-only';

import type { EvidenceGrade } from '@/contracts/domain';
import type { FactValue } from '@/contracts/facts';
import { REFRESH_INTENT_KEYS } from '@/features/interview/constants';
import { looseFrom, looseRows, type Db } from '@/features/interview/rpc';

interface CurrentFactRow {
  id: string;
  entity_id: string;
  fact_definition_id: string;
  value: FactValue;
  evidence_grade: string;
  created_at: string;
  period_key: string | null;
  is_unknown: boolean;
  unknown_reason: string | null;
}

interface SupersededFactRow {
  entity_id: string;
  fact_definition_id: string;
  value: FactValue;
  superseded_at: string | null;
  period_key: string | null;
}
import {
  displayFactValue,
  factLabel,
  loadTaxonomy,
} from '@/features/interview/taxonomy';
import type {
  GapView,
  RefreshChangeEntry,
  RefreshChangelog,
} from '@/features/interview/types';

/**
 * A refresh session is a short, targeted re-interview of the things that
 * actually drift between sittings: staff, prices, top customers, revenue, open
 * risks, debt and the owner's timing.
 *
 * It reuses the same selector and the same commit path. The only difference is
 * `metadata.refreshIntentKeys`, which narrows the agenda, and
 * `metadata.refreshBaseline`, which is the cutoff the changelog is measured
 * against.
 */
export function refreshAgenda(): readonly string[] {
  return REFRESH_INTENT_KEYS;
}

/**
 * Diff the facts written during a refresh session against what they
 * superseded. Every entry is a real `er_fact` pair, so the changelog is
 * traceable rather than narrated.
 */
export async function buildRefreshChangelog(
  db: Db,
  input: { orgId: string; sessionId: string; since: string },
): Promise<RefreshChangelog> {
  const taxonomy = await loadTaxonomy();

  const [currentFacts, supersededFacts, statesResult] = await Promise.all([
    looseRows<CurrentFactRow>(
      looseFrom(db, 'er_fact')
        .select(
          'id,entity_id,fact_definition_id,value,evidence_grade,created_at,period_key,is_unknown,unknown_reason',
        )
        .eq('org_id', input.orgId)
        .eq('status', 'current')
        .gte('created_at', input.since)
        .order('created_at', { ascending: true })
        .limit(300),
    ),
    looseRows<SupersededFactRow>(
      looseFrom(db, 'er_fact')
        .select('entity_id,fact_definition_id,value,superseded_at,period_key')
        .eq('org_id', input.orgId)
        .eq('status', 'superseded')
        .gte('superseded_at', input.since)
        .order('superseded_at', { ascending: true })
        .limit(300),
    ),
    db
      .from('er_requirement_state')
      .select('requirement_id,status,notes,updated_at')
      .eq('org_id', input.orgId)
      .eq('session_id', input.sessionId),
  ]);

  if (statesResult.error) throw new Error(statesResult.error.message);

  const entityIds = [...new Set(currentFacts.map((row) => row.entity_id))];

  const entityNames = new Map<string, string>();

  if (entityIds.length > 0) {
    const { data } = await db
      .from('er_entity')
      .select('id,name')
      .eq('org_id', input.orgId)
      .in('id', entityIds);

    for (const row of data ?? []) entityNames.set(row.id, row.name);
  }

  const previousByKey = new Map<string, FactValue>();

  for (const row of supersededFacts) {
    previousByKey.set(
      `${row.entity_id}:${row.fact_definition_id}:${row.period_key ?? 'current'}`,
      row.value as FactValue,
    );
  }

  const changes: RefreshChangeEntry[] = [];
  let unchangedCount = 0;

  for (const row of currentFacts) {
    const definition = taxonomy.byFactId.get(row.fact_definition_id);
    const key = definition?.key ?? 'fact';
    const mapKey = `${row.entity_id}:${row.fact_definition_id}:${row.period_key ?? 'current'}`;
    const previous = previousByKey.get(mapKey);

    const currentDisplay = row.is_unknown
      ? `Not known — ${row.unknown_reason ?? 'no reason recorded'}`
      : displayFactValue(row.value as FactValue, definition);

    if (previous === undefined) {
      changes.push({
        factKey: key,
        factLabel: factLabel(key, definition),
        entityName: entityNames.get(row.entity_id) ?? 'the business',
        previousDisplay: 'Not recorded before',
        currentDisplay,
        changedAt: row.created_at,
        evidenceGrade: row.evidence_grade as EvidenceGrade,
      });

      continue;
    }

    const previousDisplay = displayFactValue(previous, definition);

    if (previousDisplay === currentDisplay) {
      unchangedCount += 1;
      continue;
    }

    changes.push({
      factKey: key,
      factLabel: factLabel(key, definition),
      entityName: entityNames.get(row.entity_id) ?? 'the business',
      previousDisplay,
      currentDisplay,
      changedAt: row.created_at,
      evidenceGrade: row.evidence_grade as EvidenceGrade,
    });
  }

  const requirementById = new Map(
    taxonomy.requirements.map((requirement) => [requirement.id, requirement]),
  );

  const newGaps: GapView[] = (statesResult.data ?? [])
    .filter((row) => row.status === 'missing')
    .map((row) => {
      const requirement = requirementById.get(row.requirement_id);

      return {
        intentKey: requirement?.intentKey ?? row.requirement_id,
        domain: requirement?.domain ?? 'general',
        label: requirement?.label ?? 'Open question',
        reason: row.notes ?? 'Raised again in the refresh and still open.',
        importance: requirement?.importance ?? 3,
      };
    });

  return {
    sessionId: input.sessionId,
    since: input.since,
    changes,
    unchangedCount,
    newGaps,
  };
}
