/**
 * A read-only lens over one `er_demo_read` payload.
 *
 * Everything the demo renders comes through here: facts, entities, projection
 * outputs, work items. Nothing in this file computes a business metric — it
 * looks values up, formats them for display, and attaches provenance.
 */

import type { EvidenceGrade } from '@/contracts/domain';
import type { FactValue } from '@/contracts/facts';
import type {
  ProjectionKey,
  ProjectionOutputByKey,
} from '@/contracts/projections';
import type {
  DemoEntity,
  DemoFact,
  DemoWorkItem,
  ErDemoReadResult,
} from '@/contracts/rpc';
import {
  formatMoney,
  formatNumber,
  formatPct,
  humanizeKey,
} from '@/lib/format';
import {
  toEvidenceState,
  type TraceFact,
  type TraceIndex,
} from '@/features/dashboard';

import { quoteForFactKey } from './quotes';

export interface DemoContext {
  payload: ErDemoReadResult;
  entityById: ReadonlyMap<string, DemoEntity>;
  entityByName: ReadonlyMap<string, DemoEntity>;
  factsByKey: ReadonlyMap<string, readonly DemoFact[]>;
  traceIndex: TraceIndex;

  /** A projection output, typed. `null` when the projection has not run. */
  projection<K extends ProjectionKey>(
    key: K,
  ): ProjectionOutputByKey[K] | null;
  /** Fact keys the projection reported as missing. */
  projectionMissing(key: ProjectionKey): readonly string[];

  /** The single fact for a key, optionally scoped to a named entity. */
  fact(key: string, entityName?: string): DemoFact | null;
  /** Every fact recorded under a key. */
  facts(key: string): readonly DemoFact[];
  /** A renderable trace row for a fact. */
  traceFact(fact: DemoFact): TraceFact;

  entityName(entityId: string): string | null;
  entitiesOfType(type: string): readonly DemoEntity[];

  workItem(match: string): DemoWorkItem | null;
}

export function buildDemoContext(payload: ErDemoReadResult): DemoContext {
  const entityById = new Map(
    (payload.entities ?? []).map((entity) => [entity.id, entity]),
  );
  const entityByName = new Map(
    (payload.entities ?? []).map((entity) => [
      entity.name.toLowerCase(),
      entity,
    ]),
  );

  const factsByKey = new Map<string, DemoFact[]>();
  for (const fact of payload.facts ?? []) {
    const bucket = factsByKey.get(fact.key);
    if (bucket) bucket.push(fact);
    else factsByKey.set(fact.key, [fact]);
  }

  const projectionByKey = new Map(
    (payload.projections ?? []).map((projection) => [projection.key, projection]),
  );

  const entityName = (entityId: string): string | null =>
    entityById.get(entityId)?.name ?? null;

  const traceFact = (fact: DemoFact): TraceFact => {
    const quote = quoteForFactKey(fact.key);

    return {
      id: fact.id,
      factKey: fact.key,
      label: humanizeKey(fact.key),
      display: formatFactValue(fact.key, fact.value),
      grade: toEvidenceState(fact.grade),
      confidence: fact.confidence,
      asOf: fact.asOf,
      subject: entityName(fact.entityId),
      quote: quote?.text ?? null,
      quoteSource: quote?.source ?? null,
      quoteDate: quote?.date ?? null,
    };
  };

  const traceIndex: TraceIndex = new Map(
    (payload.facts ?? []).map((fact) => [fact.id, traceFact(fact)]),
  );

  return {
    payload,
    entityById,
    entityByName,
    factsByKey,
    traceIndex,

    projection<K extends ProjectionKey>(key: K) {
      const row = projectionByKey.get(key);
      if (!row) return null;

      // why: `er_demo_read` returns projection values as opaque Json. The
      // shape is frozen in `src/contracts/projections.ts`, keyed by the same
      // projection key, so the assertion is made once here rather than at
      // every read site.
      return row.value as unknown as ProjectionOutputByKey[K];
    },

    projectionMissing(key: ProjectionKey) {
      return projectionByKey.get(key)?.missing ?? [];
    },

    facts(key: string) {
      return factsByKey.get(key) ?? [];
    },

    fact(key: string, entityName?: string) {
      const bucket = factsByKey.get(key) ?? [];
      if (bucket.length === 0) return null;
      if (!entityName) return bucket[0];

      const entity = entityByName.get(entityName.toLowerCase());
      if (!entity) return null;

      return bucket.find((fact) => fact.entityId === entity.id) ?? null;
    },

    traceFact,
    entityName,

    entitiesOfType(type: string) {
      return (payload.entities ?? []).filter(
        (entity) => entity.type === type,
      );
    },

    workItem(match: string) {
      const needle = match.toLowerCase();
      return (
        (payload.workItems ?? []).find((item) =>
          item.title.toLowerCase().includes(needle),
        ) ?? null
      );
    },
  };
}

// ---------------------------------------------------------------------------
// Display formatting
// ---------------------------------------------------------------------------

const MONEY_HINTS = [
  '.revenue',
  'revenue.',
  'price',
  'value',
  'amount',
  'balance',
  'comp',
  'income',
  'addback.total',
  'pipeline_value',
];

/**
 * Turn a raw fact value into something a reader can see.
 *
 * The unit is not carried on `DemoFact`, so the key is used as the hint:
 * `_pct` suffixes are percentages on the 0–100 scale, money-ish keys are USD
 * dollars, `_years` / `_days` / `_count` read as plain numbers with their
 * noun. This is presentation only — no value is converted or recalculated.
 */
export function formatFactValue(key: string, value: FactValue): string {
  if (value === null || value === undefined) return 'Not established';

  if (typeof value === 'boolean') return value ? 'Yes' : 'No';

  if (typeof value === 'number') {
    if (key.endsWith('_pct') || key.endsWith('.pct')) {
      return formatPct(value);
    }
    if (key.endsWith('_years')) {
      return `${formatNumber(value, { decimals: 1 })} years`;
    }
    if (key.endsWith('_days')) {
      return `${formatNumber(value)} days`;
    }
    if (key.endsWith('_count')) {
      return formatNumber(value);
    }
    if (key.includes('hours_per_week')) {
      return `${formatNumber(value, { decimals: 1 })} hours a week`;
    }
    if (MONEY_HINTS.some((hint) => key.includes(hint))) {
      return formatMoney(value);
    }
    return formatNumber(value, { decimals: 2 });
  }

  if (typeof value === 'string') return value;

  if (Array.isArray(value)) {
    return `${formatNumber(value.length)} entries`;
  }

  return 'Recorded';
}

/** The evidence grade on a fact, narrowed for display. */
export function factGrade(fact: DemoFact | null): EvidenceGrade | null {
  if (!fact) return null;
  const state = toEvidenceState(fact.grade);
  return state === 'disputed' ? null : state;
}
