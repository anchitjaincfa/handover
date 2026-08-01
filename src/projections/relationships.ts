/**
 * `relationship.transferability` — which relationships come with the
 * business, and which are the owner's personally.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  ProjectionResult,
  RelationshipTransferabilityOutput,
} from '@/contracts/projections';

import { percentOf, roundOrNull, sum } from './math';
import { ownerEntityId, readBusinessNumber } from './read';
import { asBoolean, asString, asNumber } from './snapshot';

export const RELATIONSHIP_TRANSFERABILITY_VERSION = 1;

export type Transferability = 'high' | 'medium' | 'low' | 'unknown';

export const TRANSFERABILITY_LABEL: Record<Transferability, string> = {
  high: 'Transfers cleanly',
  medium: 'Transfers with permission',
  low: 'May not transfer',
  unknown: 'Not established',
};

export interface RelationshipRow {
  entityId: string;
  entityType: 'customer' | 'vendor' | 'referrer';
  name: string;
  economicValue: number | null;
  currentOwner: string | null;
  currentOwnerEntityId: string | null;
  successor: string | null;
  transferability: Transferability;
  introductionStatus: 'not_planned' | 'planned' | 'introduced' | 'transferred';
  contractInPlace: boolean | null;
  assignability: string | null;
  ownerHeld: boolean;
  reason: string;
  factIds: string[];
}

export interface RelationshipTransferabilityDetail
  extends RelationshipTransferabilityOutput {
  relationships: RelationshipRow[];
  totalEconomicValue: number;
  ownerHeldValue: number;
  transferableValue: number;
  atRiskValue: number;
  businessRevenueTtm: number | null;
  ownerHeldCount: number;
}

function classify(
  contractInPlace: boolean | null,
  assignability: string | null,
  ownerHeld: boolean,
): { transferability: Transferability; reason: string } {
  const normalized = assignability?.trim().toLowerCase() ?? null;

  if (normalized === 'assignable' || normalized === 'transfers_automatically') {
    return {
      transferability: 'high',
      reason: 'Under a written agreement that transfers without anyone’s permission.',
    };
  }

  if (
    normalized === 'consent_required' ||
    normalized === 'application_required' ||
    normalized === 'landlord_consent_required'
  ) {
    return {
      transferability: 'medium',
      reason:
        'Under a written agreement, but the other side has to agree to the transfer. Worth pre-clearing quietly.',
    };
  }

  if (normalized === 'non_assignable' || normalized === 'not_transferable') {
    return {
      transferability: 'low',
      reason: 'The agreement says it cannot be transferred. This needs a plan.',
    };
  }

  if (contractInPlace === false || normalized === 'no_contract') {
    return ownerHeld
      ? {
          transferability: 'low',
          reason:
            'Nothing in writing, and the relationship is yours personally. This is the kind of revenue that leaves in year one.',
        }
      : {
          transferability: 'medium',
          reason:
            'Nothing in writing, but the relationship is held by someone who is staying.',
        };
  }

  return {
    transferability: 'unknown',
    reason: 'Nobody has recorded whether this one transfers.',
  };
}

export function computeRelationshipTransferability(
  snapshot: FactSnapshot,
): ProjectionResult<RelationshipTransferabilityDetail> {
  const ownerId = ownerEntityId(snapshot);
  const revenue = readBusinessNumber(snapshot, 'business.revenue.ttm');

  const rows: RelationshipRow[] = [];

  const readRelationship = (
    entityType: 'customer' | 'vendor' | 'referrer',
    valueKey: string,
    contractKey: string,
    assignKey: string,
    ownerKey: string,
  ) => {
    for (const entity of snapshot.entities(entityType)) {
      const valueFact = snapshot.fact(entity.id, valueKey);
      const contractFact = snapshot.fact(entity.id, contractKey);
      const assignFact = snapshot.fact(entity.id, assignKey);
      const ownerFact = snapshot.fact(entity.id, ownerKey);

      if (
        valueFact === undefined &&
        contractFact === undefined &&
        assignFact === undefined &&
        ownerFact === undefined
      ) {
        continue;
      }

      const holderId = asString(ownerFact?.value) ?? null;
      const holder = holderId ? snapshot.entity(holderId) : undefined;
      const ownerHeld = holderId !== null && ownerId !== null && holderId === ownerId;

      const contractInPlace = asBoolean(contractFact?.value) ?? null;
      const assignability = asString(assignFact?.value) ?? null;

      const { transferability, reason } = classify(
        contractInPlace,
        assignability,
        ownerHeld,
      );

      rows.push({
        entityId: entity.id,
        entityType,
        name: entity.name,
        economicValue: asNumber(valueFact?.value) ?? null,
        currentOwner: holder?.name ?? null,
        currentOwnerEntityId: holderId,
        successor: null,
        transferability,
        introductionStatus: 'not_planned',
        contractInPlace,
        assignability,
        ownerHeld,
        reason,
        factIds: [
          valueFact?.id,
          contractFact?.id,
          assignFact?.id,
          ownerFact?.id,
        ].filter((id): id is string => Boolean(id)),
      });
    }
  };

  readRelationship(
    'customer',
    'customer.revenue.ttm',
    'customer.contract_in_place',
    'customer.contract_assignable',
    'customer.relationship_owner_person',
  );

  readRelationship(
    'vendor',
    'supplier.spend_ttm',
    'supplier.contract_in_place',
    'supplier.contract_assignable',
    'supplier.relationship_owner_person',
  );

  readRelationship(
    'referrer',
    'customer.revenue.ttm',
    'customer.contract_in_place',
    'customer.contract_assignable',
    'customer.relationship_owner_person',
  );

  rows.sort((a, b) => (b.economicValue ?? 0) - (a.economicValue ?? 0));

  const customerRows = rows.filter((row) => row.entityType === 'customer');

  const totalValue = sum(rows.map((row) => row.economicValue ?? 0));

  const customerValue = sum(
    customerRows.map((row) => row.economicValue ?? 0),
  );

  const denominator = revenue.value ?? (customerValue > 0 ? customerValue : null);

  const ownerHeldValue = sum(
    customerRows
      .filter((row) => row.ownerHeld)
      .map((row) => row.economicValue ?? 0),
  );

  const transferableValue = sum(
    customerRows
      .filter((row) => row.transferability === 'high')
      .map((row) => row.economicValue ?? 0),
  );

  const atRiskValue = sum(
    customerRows
      .filter((row) => row.transferability === 'low')
      .map((row) => row.economicValue ?? 0),
  );

  const hasData = customerRows.length > 0 && denominator !== null && denominator > 0;

  const value: RelationshipTransferabilityDetail = {
    transferableRevenuePct: hasData
      ? roundOrNull(percentOf(transferableValue, denominator), 2)
      : null,
    ownerHeldRevenuePct: hasData
      ? roundOrNull(percentOf(ownerHeldValue, denominator), 2)
      : null,
    relationships: rows,
    totalEconomicValue: roundOrNull(totalValue, 2) ?? 0,
    ownerHeldValue: roundOrNull(ownerHeldValue, 2) ?? 0,
    transferableValue: roundOrNull(transferableValue, 2) ?? 0,
    atRiskValue: roundOrNull(atRiskValue, 2) ?? 0,
    businessRevenueTtm: revenue.value,
    ownerHeldCount: customerRows.filter((row) => row.ownerHeld).length,
  };

  const missingFactKeys: string[] = [];
  if (rows.length === 0) {
    missingFactKeys.push(
      'customer.relationship_owner_person',
      'customer.revenue.ttm',
    );
  }
  if (revenue.value === null) missingFactKeys.push('business.revenue.ttm');

  return {
    value,
    usedFactIds: [
      ...new Set([
        ...rows.flatMap((row) => row.factIds),
        ...(revenue.factId ? [revenue.factId] : []),
      ]),
    ],
    missingFactKeys,
  };
}
