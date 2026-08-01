/**
 * Traceable reads.
 *
 * Every projection has to be able to say which fact produced a number
 * (AGENTS.md rule 14). These helpers return the value AND the fact id
 * together, so it is harder to render a figure than to source it.
 */

import type { EntityType } from '@/contracts/domain';
import type { FactSnapshot, SnapshotEntity, SnapshotFact } from '@/contracts/facts';

import {
  asBoolean,
  asNumber,
  asString,
  asTimeSeries,
  ledger,
  type TimeSeriesPoint,
} from './snapshot';

export interface Sourced<T> {
  value: T | null;
  factId: string | null;
  fact: SnapshotFact | null;
}

const NOTHING: Sourced<never> = { value: null, factId: null, fact: null };

function sourced<T>(fact: SnapshotFact | undefined, value: T | undefined): Sourced<T> {
  if (!fact || value === undefined) return NOTHING;
  return { value, factId: fact.id, fact };
}

export function readNumber(
  snapshot: FactSnapshot,
  entityId: string | null,
  key: string,
): Sourced<number> {
  if (!entityId) return NOTHING;
  const fact = snapshot.fact(entityId, key);
  return sourced(fact, asNumber(fact?.value));
}

export function readString(
  snapshot: FactSnapshot,
  entityId: string | null,
  key: string,
): Sourced<string> {
  if (!entityId) return NOTHING;
  const fact = snapshot.fact(entityId, key);
  return sourced(fact, asString(fact?.value));
}

export function readBoolean(
  snapshot: FactSnapshot,
  entityId: string | null,
  key: string,
): Sourced<boolean> {
  if (!entityId) return NOTHING;
  const fact = snapshot.fact(entityId, key);
  return sourced(fact, asBoolean(fact?.value));
}

export function readSeries(
  snapshot: FactSnapshot,
  entityId: string | null,
  key: string,
): Sourced<TimeSeriesPoint[]> {
  if (!entityId) return NOTHING;

  const fact = snapshot.fact(entityId, key);
  if (!fact) return NOTHING;

  const points = asTimeSeries(fact.value);
  return points.length > 0
    ? { value: points, factId: fact.id, fact }
    : NOTHING;
}

/** The business entity this snapshot is about, if one has been created. */
export function businessEntity(
  snapshot: FactSnapshot,
): SnapshotEntity | null {
  const explicit = ledger(snapshot).businessEntityId;
  if (explicit) {
    const found = snapshot.entity(explicit);
    if (found) return found;
  }
  return snapshot.entities('business')[0] ?? null;
}

export function businessEntityId(snapshot: FactSnapshot): string | null {
  return businessEntity(snapshot)?.id ?? null;
}

/**
 * The departing owner. Explicit when the loader set it; otherwise the first
 * person entity that carries an owner-domain fact, which is how the interview
 * marks them.
 */
export function ownerEntity(snapshot: FactSnapshot): SnapshotEntity | null {
  const explicit = ledger(snapshot).ownerEntityId;
  if (explicit) {
    const found = snapshot.entity(explicit);
    if (found) return found;
  }

  const people = snapshot.entities('person');

  const marker = [
    'owner.hours_per_week',
    'owner.performs_sales_pct',
    'owner.customer_relationships_pct_revenue',
    'owner.longest_consecutive_days_away_12m',
    'owner.is_sole_licensed_professional',
  ];

  for (const person of people) {
    if (marker.some((key) => snapshot.fact(person.id, key) !== undefined)) {
      return person;
    }
  }

  return null;
}

export function ownerEntityId(snapshot: FactSnapshot): string | null {
  return ownerEntity(snapshot)?.id ?? null;
}

/**
 * Some owner-domain facts are recorded against the business rather than the
 * person, depending on how the interview captured them. Look in both places
 * before deciding the answer is not there.
 */
export function readOwnerNumber(
  snapshot: FactSnapshot,
  key: string,
): Sourced<number> {
  const fromPerson = readNumber(snapshot, ownerEntityId(snapshot), key);
  if (fromPerson.value !== null) return fromPerson;
  return readNumber(snapshot, businessEntityId(snapshot), key);
}

export function readOwnerString(
  snapshot: FactSnapshot,
  key: string,
): Sourced<string> {
  const fromPerson = readString(snapshot, ownerEntityId(snapshot), key);
  if (fromPerson.value !== null) return fromPerson;
  return readString(snapshot, businessEntityId(snapshot), key);
}

export function readOwnerBoolean(
  snapshot: FactSnapshot,
  key: string,
): Sourced<boolean> {
  const fromPerson = readBoolean(snapshot, ownerEntityId(snapshot), key);
  if (fromPerson.value !== null) return fromPerson;
  return readBoolean(snapshot, businessEntityId(snapshot), key);
}

export function readBusinessNumber(
  snapshot: FactSnapshot,
  key: string,
): Sourced<number> {
  return readNumber(snapshot, businessEntityId(snapshot), key);
}

export function readBusinessString(
  snapshot: FactSnapshot,
  key: string,
): Sourced<string> {
  return readString(snapshot, businessEntityId(snapshot), key);
}

export function readBusinessBoolean(
  snapshot: FactSnapshot,
  key: string,
): Sourced<boolean> {
  return readBoolean(snapshot, businessEntityId(snapshot), key);
}

export function readBusinessSeries(
  snapshot: FactSnapshot,
  key: string,
): Sourced<TimeSeriesPoint[]> {
  return readSeries(snapshot, businessEntityId(snapshot), key);
}

export interface EntityFactRow<T> {
  entity: SnapshotEntity;
  value: T | null;
  factId: string | null;
}

/** Every entity of a type, with one fact read off each. */
export function collect<T>(
  snapshot: FactSnapshot,
  entityType: EntityType,
  key: string,
  coerce: (value: unknown) => T | undefined,
): EntityFactRow<T>[] {
  return snapshot.entities(entityType).map((entity) => {
    const fact = snapshot.fact(entity.id, key);
    const value = coerce(fact?.value);

    return {
      entity,
      value: value === undefined ? null : value,
      factId: fact?.id ?? null,
    };
  });
}

export function collectNumbers(
  snapshot: FactSnapshot,
  entityType: EntityType,
  key: string,
): EntityFactRow<number>[] {
  return collect(snapshot, entityType, key, asNumber);
}

export function collectStrings(
  snapshot: FactSnapshot,
  entityType: EntityType,
  key: string,
): EntityFactRow<string>[] {
  return collect(snapshot, entityType, key, asString);
}

export function collectBooleans(
  snapshot: FactSnapshot,
  entityType: EntityType,
  key: string,
): EntityFactRow<boolean>[] {
  return collect(snapshot, entityType, key, asBoolean);
}

/** Drop the nulls and keep the fact ids. */
export function presentValues<T>(
  rows: readonly EntityFactRow<T>[],
): { values: T[]; factIds: string[] } {
  const values: T[] = [];
  const factIds: string[] = [];

  for (const row of rows) {
    if (row.value !== null) {
      values.push(row.value);
      if (row.factId) factIds.push(row.factId);
    }
  }

  return { values, factIds };
}

/** Non-empty fact-id list from a set of sourced reads. */
export function factIdsOf(
  ...reads: readonly Sourced<unknown>[]
): string[] {
  return reads
    .map((read) => read.factId)
    .filter((id): id is string => id !== null);
}

/** Owner quotes that support a given fact id. */
export function quotesForFact(snapshot: FactSnapshot, factId: string) {
  return ledger(snapshot).quotes.filter((quote) => quote.factId === factId);
}

/** Owner quotes that support any of a set of fact ids. */
export function quotesForFacts(
  snapshot: FactSnapshot,
  factIds: readonly string[],
) {
  const wanted = new Set(factIds);
  return ledger(snapshot).quotes.filter((quote) => wanted.has(quote.factId));
}
