/**
 * The relationship registry.
 *
 * Every customer, vendor and referral source, who at the business holds the
 * relationship, who is supposed to inherit it, and how far the introduction
 * has actually got. It is the operational companion to the
 * `relationship.transferability` projection: the projection produces the
 * percentages, this produces the list somebody has to work through.
 *
 * No number here is calculated. Economic value comes from a fact or from the
 * projection; if neither has it, the row says so.
 */

import type { RelationshipTransferabilityOutput } from '@/contracts/projections';

import type { GenerationPacket, PacketFact } from './types';

export type IntroductionStatus =
  | 'not_planned'
  | 'planned'
  | 'introduced'
  | 'transferred';

export const INTRODUCTION_STATUS_LABEL: Record<IntroductionStatus, string> = {
  not_planned: 'No plan yet',
  planned: 'Introduction planned',
  introduced: 'Introduced',
  transferred: 'Handed over',
};

export const INTRODUCTION_STATUS_TONE: Record<
  IntroductionStatus,
  'critical' | 'caution' | 'info' | 'positive'
> = {
  not_planned: 'critical',
  planned: 'caution',
  introduced: 'info',
  transferred: 'positive',
};

export type Transferability = 'high' | 'medium' | 'low' | 'unknown';

export const TRANSFERABILITY_LABEL: Record<Transferability, string> = {
  high: 'Transfers cleanly',
  medium: 'Needs work',
  low: 'At risk',
  unknown: 'Not established',
};

export const TRANSFERABILITY_TONE: Record<
  Transferability,
  'positive' | 'caution' | 'critical' | 'neutral'
> = {
  high: 'positive',
  medium: 'caution',
  low: 'critical',
  unknown: 'neutral',
};

export interface RegistryRow {
  entityId: string;
  entityType: 'customer' | 'vendor' | 'referrer';
  name: string;
  economicValue: number | null;
  currentOwner: string | null;
  successor: string | null;
  transferability: Transferability;
  introductionStatus: IntroductionStatus;
  hasContract: boolean | null;
  contractAssignable: boolean | null;
  /** Fact ids behind this row, so the value stays traceable. */
  factIds: string[];
  /** The owner's own words about this relationship, when we have them. */
  quote: string | null;
  quoteSource: string | null;
  quoteDate: string | null;
}

export interface RelationshipRegistry {
  rows: RegistryRow[];
  customers: RegistryRow[];
  vendors: RegistryRow[];
  referrers: RegistryRow[];
  /** Rows with no named successor and a low or unknown transferability. */
  unassigned: RegistryRow[];
  transferableRevenuePct: number | null;
  ownerHeldRevenuePct: number | null;
  /** True when the projection has not been computed yet. */
  projectionMissing: boolean;
}

const RELATIONSHIP_TYPES = new Set(['customer', 'vendor', 'referrer']);

function factFor(
  facts: readonly PacketFact[],
  entityId: string,
  key: string,
): PacketFact | undefined {
  return facts.find((fact) => fact.entityId === entityId && fact.key === key);
}

function asBoolean(fact: PacketFact | undefined): boolean | null {
  if (!fact) return null;
  return typeof fact.value === 'boolean' ? fact.value : null;
}

function asNumber(fact: PacketFact | undefined): number | null {
  if (!fact) return null;
  return typeof fact.value === 'number' && Number.isFinite(fact.value)
    ? fact.value
    : null;
}

function asString(fact: PacketFact | undefined): string | null {
  if (!fact) return null;
  return typeof fact.value === 'string' && fact.value.trim() !== ''
    ? fact.value
    : null;
}

/**
 * Build the registry from the packet, preferring the projection's conclusions
 * where it has them and falling back to raw facts where it does not.
 */
export function buildRelationshipRegistry(
  packet: GenerationPacket,
): RelationshipRegistry {
  const projection = packet.projections.find(
    (entry) => entry.key === 'relationship.transferability',
  );

  const projected = (projection?.value ??
    null) as RelationshipTransferabilityOutput | null;

  const projectedByEntity = new Map(
    (projected?.relationships ?? []).map((entry) => [entry.entityId, entry]),
  );

  const rows: RegistryRow[] = packet.entities
    .filter((entity) => RELATIONSHIP_TYPES.has(entity.type))
    .map((entity) => {
      const fromProjection = projectedByEntity.get(entity.id);

      const revenueFact =
        factFor(packet.facts, entity.id, 'customer.revenue.ttm') ??
        factFor(packet.facts, entity.id, 'supplier.spend_ttm');
      const ownerFact = factFor(
        packet.facts,
        entity.id,
        'customer.relationship_owner_person',
      );
      const contractFact =
        factFor(packet.facts, entity.id, 'customer.contract_in_place') ??
        factFor(packet.facts, entity.id, 'supplier.contract_in_place');
      const assignableFact =
        factFor(packet.facts, entity.id, 'customer.contract_assignable') ??
        factFor(packet.facts, entity.id, 'supplier.contract_assignable');

      const factIds = [revenueFact, ownerFact, contractFact, assignableFact]
        .filter((fact): fact is PacketFact => Boolean(fact))
        .map((fact) => fact.id);

      const quoted = [ownerFact, contractFact, revenueFact].find((fact) =>
        Boolean(fact?.quote),
      );

      return {
        entityId: entity.id,
        entityType: entity.type as 'customer' | 'vendor' | 'referrer',
        name: entity.name,
        economicValue:
          fromProjection?.economicValue ?? asNumber(revenueFact),
        currentOwner: fromProjection?.currentOwner ?? asString(ownerFact),
        successor: fromProjection?.successor ?? null,
        transferability: fromProjection?.transferability ?? 'unknown',
        introductionStatus:
          fromProjection?.introductionStatus ?? 'not_planned',
        hasContract: asBoolean(contractFact),
        contractAssignable: asBoolean(assignableFact),
        factIds,
        quote: quoted?.quote ?? null,
        quoteSource: quoted?.quoteSource ?? null,
        quoteDate: quoted?.quoteDate ?? null,
      };
    })
    .sort((a, b) => (b.economicValue ?? 0) - (a.economicValue ?? 0));

  return {
    rows,
    customers: rows.filter((row) => row.entityType === 'customer'),
    vendors: rows.filter((row) => row.entityType === 'vendor'),
    referrers: rows.filter((row) => row.entityType === 'referrer'),
    unassigned: rows.filter(
      (row) =>
        !row.successor &&
        (row.transferability === 'low' || row.transferability === 'unknown'),
    ),
    transferableRevenuePct: projected?.transferableRevenuePct ?? null,
    ownerHeldRevenuePct: projected?.ownerHeldRevenuePct ?? null,
    projectionMissing: !projection,
  };
}
