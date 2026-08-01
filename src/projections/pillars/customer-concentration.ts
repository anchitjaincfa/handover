/**
 * `customer.concentration` — top 1 / 3 / 5, HHI, and how much of the
 * contracted revenue can actually be handed to a new owner.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  CustomerConcentrationOutput,
  ProjectionResult,
} from '@/contracts/projections';

import {
  herfindahlFromPercentShares,
  percentOf,
  roundOrNull,
  sum,
} from '../math';
import {
  assemblePillar,
  type MetricComputation,
  type PillarDetail,
} from '../pillar-kit';
import {
  businessEntityId,
  ownerEntityId,
  readBusinessNumber,
} from '../read';
import { asBoolean, asNumber, asString } from '../snapshot';

export const CUSTOMER_CONCENTRATION_VERSION = 1;

export type ContractAssignability =
  | 'assignable'
  | 'consent_required'
  | 'non_assignable'
  | 'no_contract'
  | 'unknown';

const ASSIGNABILITY_VALUES: readonly ContractAssignability[] = [
  'assignable',
  'consent_required',
  'non_assignable',
  'no_contract',
  'unknown',
];

function toAssignability(value: unknown): ContractAssignability | null {
  const text = asString(value);
  if (!text) return null;
  const normalized = text.trim().toLowerCase();
  return (
    ASSIGNABILITY_VALUES.find((allowed) => allowed === normalized) ?? null
  );
}

export interface ConcentrationCustomer {
  entityId: string;
  name: string;
  revenueTtm: number;
  revenuePct: number;
  contractInPlace: boolean | null;
  contractAssignability: ContractAssignability | null;
  relationshipOwnerEntityId: string | null;
  relationshipOwnerName: string | null;
  ownerHeld: boolean;
  factIds: string[];
}

export interface CustomerConcentrationDetail
  extends CustomerConcentrationOutput,
    Omit<PillarDetail, 'pillarKey' | 'metrics'> {
  pillarKey: 'customer_concentration';
  metrics: PillarDetail['metrics'];
  top5RevenuePct: number | null;
  top10RevenuePct: number | null;
  namedRevenueTtm: number;
  businessRevenueTtm: number | null;
  unnamedRevenueTtm: number | null;
  handshakeRevenuePct: number | null;
  consentRequiredRevenuePct: number | null;
  customers: ConcentrationCustomer[];
  /** True when shares came from the customer roster rather than a roll-up. */
  derivedFromRoster: boolean;
}

export function computeCustomerConcentration(
  snapshot: FactSnapshot,
): ProjectionResult<CustomerConcentrationDetail> {
  const businessId = businessEntityId(snapshot);
  const ownerId = ownerEntityId(snapshot);

  const revenueTtm = readBusinessNumber(snapshot, 'business.revenue.ttm');
  const total = revenueTtm.value;

  const customers: ConcentrationCustomer[] = snapshot
    .entities('customer')
    .map((entity) => {
      const revenueFact = snapshot.fact(entity.id, 'customer.revenue.ttm');
      const contractFact = snapshot.fact(entity.id, 'customer.contract_in_place');
      const assignFact = snapshot.fact(entity.id, 'customer.contract_assignable');
      const ownerFact = snapshot.fact(
        entity.id,
        'customer.relationship_owner_person',
      );

      const revenue = asNumber(revenueFact?.value) ?? 0;
      const relationshipOwnerEntityId = asString(ownerFact?.value) ?? null;
      const relationshipOwner = relationshipOwnerEntityId
        ? snapshot.entity(relationshipOwnerEntityId)
        : undefined;

      const factIds = [
        revenueFact?.id,
        contractFact?.id,
        assignFact?.id,
        ownerFact?.id,
      ].filter((id): id is string => Boolean(id));

      return {
        entityId: entity.id,
        name: entity.name,
        revenueTtm: revenue,
        revenuePct: percentOf(revenue, total) ?? 0,
        contractInPlace: asBoolean(contractFact?.value) ?? null,
        contractAssignability: toAssignability(assignFact?.value),
        relationshipOwnerEntityId,
        relationshipOwnerName: relationshipOwner?.name ?? null,
        ownerHeld:
          relationshipOwnerEntityId !== null &&
          ownerId !== null &&
          relationshipOwnerEntityId === ownerId,
        factIds,
      };
    })
    .filter((customer) => customer.revenueTtm > 0)
    .sort((a, b) => b.revenueTtm - a.revenueTtm);

  const namedRevenue = sum(customers.map((customer) => customer.revenueTtm));
  const hasRoster = customers.length > 0 && total !== null && total > 0;

  const topN = (count: number): number | null =>
    hasRoster
      ? percentOf(
          sum(customers.slice(0, count).map((customer) => customer.revenueTtm)),
          total,
        )
      : null;

  const statedTop1 = readBusinessNumber(snapshot, 'customers.top1_revenue_pct');
  const statedTop3 = readBusinessNumber(snapshot, 'customers.top3_revenue_pct');
  const statedTop5 = readBusinessNumber(snapshot, 'customers.top5_revenue_pct');
  const statedTop10 = readBusinessNumber(snapshot, 'customers.top10_revenue_pct');

  const top1 = roundOrNull(topN(1) ?? statedTop1.value, 2);
  const top3 = roundOrNull(topN(3) ?? statedTop3.value, 2);
  const top5 = roundOrNull(topN(5) ?? statedTop5.value, 2);
  const top10 = roundOrNull(topN(10) ?? statedTop10.value, 2);

  /**
   * HHI over the named roster, using each customer's share of TOTAL revenue.
   * Revenue that belongs to customers nobody has named contributes nothing,
   * which understates the index if that tail is itself concentrated — so the
   * interface says how much revenue the roster actually covers.
   */
  const hhi = hasRoster
    ? roundOrNull(
        herfindahlFromPercentShares(
          customers.map((customer) => customer.revenuePct),
        ),
        0,
      )
    : null;

  const contracted = customers.filter(
    (customer) => customer.contractInPlace === true,
  );

  const transferableRevenue = sum(
    contracted
      .filter((customer) => customer.contractAssignability === 'assignable')
      .map((customer) => customer.revenueTtm),
  );

  const consentRequiredRevenue = sum(
    customers
      .filter((customer) => customer.contractAssignability === 'consent_required')
      .map((customer) => customer.revenueTtm),
  );

  const handshakeRevenue = sum(
    customers
      .filter(
        (customer) =>
          customer.contractInPlace === false ||
          customer.contractAssignability === 'no_contract',
      )
      .map((customer) => customer.revenueTtm),
  );

  const transferablePct = hasRoster
    ? roundOrNull(percentOf(transferableRevenue, total), 2)
    : null;

  const rosterFactIds = customers.flatMap((customer) => customer.factIds);

  const metrics: MetricComputation[] = [
    {
      key: 'customer.top1_revenue_pct',
      value: top1,
      factIds: hasRoster
        ? [
            ...(revenueTtm.factId ? [revenueTtm.factId] : []),
            ...customers.slice(0, 1).flatMap((customer) => customer.factIds),
          ]
        : statedTop1.factId
          ? [statedTop1.factId]
          : [],
      missingInputs: ['customer.revenue.ttm', 'customers.top1_revenue_pct'],
    },
    {
      key: 'customer.top3_revenue_pct',
      value: top3,
      factIds: hasRoster
        ? [
            ...(revenueTtm.factId ? [revenueTtm.factId] : []),
            ...customers.slice(0, 3).flatMap((customer) => customer.factIds),
          ]
        : statedTop3.factId
          ? [statedTop3.factId]
          : [],
      missingInputs: ['customer.revenue.ttm', 'customers.top3_revenue_pct'],
    },
    {
      key: 'customer.revenue_hhi',
      value: hhi,
      factIds: hasRoster
        ? [...(revenueTtm.factId ? [revenueTtm.factId] : []), ...rosterFactIds]
        : [],
      missingInputs: ['customer.revenue.ttm', 'business.revenue.ttm'],
      note:
        hhi === null
          ? undefined
          : `Herfindahl index of ${hhi} on the 0–10,000 scale, from ${customers.length} named ${
              customers.length === 1 ? 'customer' : 'customers'
            } covering ${Math.round(percentOf(namedRevenue, total) ?? 0)}% of revenue.`,
    },
    {
      key: 'customer.transferable_contract_revenue_pct',
      value: transferablePct,
      factIds: hasRoster
        ? contracted.flatMap((customer) => customer.factIds)
        : [],
      missingInputs: [
        'customer.contract_in_place',
        'customer.contract_assignable',
      ],
      note:
        transferablePct === null
          ? undefined
          : `${transferablePct}% of revenue is under a contract that transfers without asking anyone. ${
              consentRequiredRevenue > 0
                ? `Another ${Math.round(percentOf(consentRequiredRevenue, total) ?? 0)}% needs the customer's written consent first.`
                : ''
            }`.trim(),
    },
  ];

  const pillar = assemblePillar('customer_concentration', metrics);

  const value: CustomerConcentrationDetail = {
    ...pillar,
    pillarKey: 'customer_concentration',
    customerCount: customers.length,
    top1RevenuePct: top1,
    top3RevenuePct: top3,
    top5RevenuePct: top5,
    top10RevenuePct: top10,
    revenueHhi: hhi,
    transferableContractRevenuePct: transferablePct,
    namedRevenueTtm: namedRevenue,
    businessRevenueTtm: total,
    unnamedRevenueTtm:
      total === null ? null : Math.max(0, total - namedRevenue),
    handshakeRevenuePct: hasRoster
      ? roundOrNull(percentOf(handshakeRevenue, total), 2)
      : null,
    consentRequiredRevenuePct: hasRoster
      ? roundOrNull(percentOf(consentRequiredRevenue, total), 2)
      : null,
    customers,
    derivedFromRoster: hasRoster,
  };

  return {
    value,
    usedFactIds: pillar.usedFactIds,
    missingFactKeys: pillar.missingFactKeys,
  };
}

/** Named so the business-entity id is available to callers building links. */
export function concentrationBusinessId(snapshot: FactSnapshot): string | null {
  return businessEntityId(snapshot);
}
