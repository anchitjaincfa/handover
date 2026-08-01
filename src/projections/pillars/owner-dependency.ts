/**
 * `owner.dependency` — the task inventory, and the four metrics the score
 * bands on. This is the heaviest pillar in the model (20 of 100) because it
 * is the first of the three named reasons small businesses do not sell.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  OwnerDependencyOutput,
  ProjectionResult,
} from '@/contracts/projections';

import { percentOf, roundOrNull, sum } from '../math';
import {
  assemblePillar,
  type MetricComputation,
  type PillarDetail,
} from '../pillar-kit';
import {
  ownerEntity,
  ownerEntityId,
  readBusinessNumber,
  readOwnerBoolean,
  readOwnerNumber,
} from '../read';
import { asBoolean, asNumber, asString } from '../snapshot';

export const OWNER_DEPENDENCY_VERSION = 1;

export type TaskCriticality =
  | 'revenue_stops'
  | 'quality_slips'
  | 'catches_up_later'
  | 'no_impact';

export type TaskDelegability =
  | 'yes_today'
  | 'yes_with_training'
  | 'needs_new_hire'
  | 'requires_owner';

const CRITICALITY: readonly TaskCriticality[] = [
  'revenue_stops',
  'quality_slips',
  'catches_up_later',
  'no_impact',
];

const DELEGABILITY: readonly TaskDelegability[] = [
  'yes_today',
  'yes_with_training',
  'needs_new_hire',
  'requires_owner',
];

export const TASK_CRITICALITY_LABEL: Record<TaskCriticality, string> = {
  revenue_stops: 'Revenue stops',
  quality_slips: 'Quality slips',
  catches_up_later: 'Catches up later',
  no_impact: 'No real impact',
};

export const TASK_DELEGABILITY_LABEL: Record<TaskDelegability, string> = {
  yes_today: 'Someone could do it today',
  yes_with_training: 'Someone could, with training',
  needs_new_hire: 'Needs a new hire',
  requires_owner: 'Only you',
};

/** How hard this is to hand over, 1 (write it down) to 5 (may never move). */
export function transferDifficulty(
  criticality: TaskCriticality | null,
  delegability: TaskDelegability | null,
  documented: boolean | null,
): 1 | 2 | 3 | 4 | 5 | null {
  if (delegability === null) return null;

  if (delegability === 'requires_owner') {
    return criticality === 'revenue_stops' ? 5 : 4;
  }
  if (delegability === 'needs_new_hire') return 4;
  if (delegability === 'yes_with_training') return 3;

  return documented === true ? 1 : 2;
}

function enumOf<T extends string>(
  allowed: readonly T[],
  value: unknown,
): T | null {
  const text = asString(value);
  if (!text) return null;
  const normalized = text.trim().toLowerCase();
  return allowed.find((option) => option === normalized) ?? null;
}

export interface OwnerTask {
  entityId: string;
  name: string;
  category: string | null;
  hoursPerWeek: number | null;
  hoursPerMonth: number | null;
  criticality: TaskCriticality | null;
  delegability: TaskDelegability | null;
  documented: boolean | null;
  successorRole: string | null;
  difficulty: 1 | 2 | 3 | 4 | 5 | null;
  /** Critical AND only the owner can do it. These are the deal blockers. */
  exclusiveCritical: boolean;
  factIds: string[];
}

export interface OwnerDependencyDetail
  extends OwnerDependencyOutput,
    Omit<PillarDetail, 'pillarKey' | 'metrics'> {
  pillarKey: 'owner_dependency';
  metrics: PillarDetail['metrics'];
  tasks: OwnerTask[];
  totalTaskHoursPerWeek: number | null;
  totalTaskHoursPerMonth: number | null;
  hoursByDifficulty: Record<1 | 2 | 3 | 4 | 5, number>;
  delegableWithin90DaysHours: number;
  ownerName: string | null;
  soleLicensedProfessional: boolean | null;
  performsSalesPct: number | null;
}

export function computeOwnerDependency(
  snapshot: FactSnapshot,
): ProjectionResult<OwnerDependencyDetail> {
  const owner = ownerEntity(snapshot);
  const ownerId = ownerEntityId(snapshot);

  const hoursPerWeek = readOwnerNumber(snapshot, 'owner.hours_per_week');
  const daysAway = readOwnerNumber(
    snapshot,
    'owner.longest_consecutive_days_away_12m',
  );
  const statedRelationshipPct = readOwnerNumber(
    snapshot,
    'owner.customer_relationships_pct_revenue',
  );
  const performsSales = readOwnerNumber(snapshot, 'owner.performs_sales_pct');
  const soleLicensed = readOwnerBoolean(
    snapshot,
    'owner.is_sole_licensed_professional',
  );
  const decisionCeiling = readOwnerNumber(
    snapshot,
    'owner.decision_authority_delegated',
  );

  // -- Task inventory ---------------------------------------------------
  const tasks: OwnerTask[] = snapshot
    .entities('process')
    .map((entity) => {
      const hoursFact = snapshot.fact(entity.id, 'owner.task.hours_per_week');
      const criticalityFact = snapshot.fact(entity.id, 'owner.task.criticality');
      const delegableFact = snapshot.fact(entity.id, 'owner.task.delegable_today');
      const documentedFact = snapshot.fact(entity.id, 'owner.task.documented');
      const categoryFact = snapshot.fact(entity.id, 'owner.task.category');
      const successorFact = snapshot.fact(entity.id, 'owner.task.successor_role');

      const isOwnerTask =
        hoursFact !== undefined ||
        criticalityFact !== undefined ||
        delegableFact !== undefined;

      if (!isOwnerTask) return null;

      const hours = asNumber(hoursFact?.value) ?? null;
      const criticality = enumOf(CRITICALITY, criticalityFact?.value);
      const delegability = enumOf(DELEGABILITY, delegableFact?.value);
      const documented = asBoolean(documentedFact?.value) ?? null;

      return {
        entityId: entity.id,
        name: entity.name,
        category: asString(categoryFact?.value) ?? null,
        hoursPerWeek: hours,
        hoursPerMonth: hours === null ? null : roundOrNull(hours * 4.333, 1),
        criticality,
        delegability,
        documented,
        successorRole: asString(successorFact?.value) ?? null,
        difficulty: transferDifficulty(criticality, delegability, documented),
        exclusiveCritical:
          criticality === 'revenue_stops' && delegability === 'requires_owner',
        factIds: [
          hoursFact?.id,
          criticalityFact?.id,
          delegableFact?.id,
          documentedFact?.id,
          categoryFact?.id,
          successorFact?.id,
        ].filter((id): id is string => Boolean(id)),
      } satisfies OwnerTask;
    })
    .filter((task): task is OwnerTask => task !== null)
    .sort((a, b) => (b.hoursPerWeek ?? 0) - (a.hoursPerWeek ?? 0));

  const taskFactIds = tasks.flatMap((task) => task.factIds);

  const exclusiveCriticalTasks = tasks.filter((task) => task.exclusiveCritical);

  const exclusiveCriticalCount =
    tasks.length > 0 &&
    tasks.some(
      (task) => task.criticality !== null && task.delegability !== null,
    )
      ? exclusiveCriticalTasks.length
      : null;

  // -- Owner-only decision share ----------------------------------------
  /**
   * Share of the owner's inventoried hours spent on work nobody inside the
   * business can take on today. `owner.decision_authority_delegated` (the
   * dollar ceiling an employee can decide inside) is captured and shown, but
   * a dollar ceiling cannot be banded as a percentage, so the hours are what
   * this metric measures.
   */
  const hoursWithDelegability = tasks.filter(
    (task) => task.delegability !== null && task.hoursPerWeek !== null,
  );

  const totalDelegabilityHours = sum(
    hoursWithDelegability.map((task) => task.hoursPerWeek ?? 0),
  );

  const ownerOnlyHours = sum(
    hoursWithDelegability
      .filter(
        (task) =>
          task.delegability === 'requires_owner' ||
          task.delegability === 'needs_new_hire',
      )
      .map((task) => task.hoursPerWeek ?? 0),
  );

  const ownerOnlyDecisionPct =
    totalDelegabilityHours > 0
      ? roundOrNull(percentOf(ownerOnlyHours, totalDelegabilityHours), 2)
      : null;

  // -- Relationship-held revenue ----------------------------------------
  const businessRevenue = readBusinessNumber(snapshot, 'business.revenue.ttm');

  let relationshipPct: number | null = null;
  let relationshipFactIds: string[] = [];

  const ownerHeldCustomers = snapshot.entities('customer').filter((entity) => {
    const holder = asString(
      snapshot.fact(entity.id, 'customer.relationship_owner_person')?.value,
    );
    return holder !== undefined && ownerId !== null && holder === ownerId;
  });

  if (
    ownerHeldCustomers.length > 0 &&
    businessRevenue.value !== null &&
    businessRevenue.value > 0
  ) {
    const heldRevenue = sum(
      ownerHeldCustomers.map(
        (entity) =>
          asNumber(snapshot.fact(entity.id, 'customer.revenue.ttm')?.value) ?? 0,
      ),
    );

    relationshipPct = roundOrNull(percentOf(heldRevenue, businessRevenue.value), 2);
    relationshipFactIds = [
      ...(businessRevenue.factId ? [businessRevenue.factId] : []),
      ...ownerHeldCustomers.flatMap((entity) =>
        [
          snapshot.fact(entity.id, 'customer.relationship_owner_person')?.id,
          snapshot.fact(entity.id, 'customer.revenue.ttm')?.id,
        ].filter((id): id is string => Boolean(id)),
      ),
    ];
  } else if (statedRelationshipPct.value !== null) {
    relationshipPct = roundOrNull(statedRelationshipPct.value, 2);
    relationshipFactIds = statedRelationshipPct.factId
      ? [statedRelationshipPct.factId]
      : [];
  }

  // -- Metrics ------------------------------------------------------------
  const metrics: MetricComputation[] = [
    {
      key: 'owner.hours_per_week',
      value: roundOrNull(hoursPerWeek.value, 1),
      factIds: hoursPerWeek.factId ? [hoursPerWeek.factId] : [],
      missingInputs: ['owner.hours_per_week'],
    },
    {
      key: 'owner.exclusive_critical_process_count',
      value: exclusiveCriticalCount,
      factIds: taskFactIds,
      missingInputs: ['owner.task.criticality', 'owner.task.delegable_today'],
      note:
        exclusiveCriticalCount === null
          ? undefined
          : exclusiveCriticalCount === 0
            ? 'Nothing on the task list both stops revenue and can only be done by you.'
            : `${exclusiveCriticalCount} ${
                exclusiveCriticalCount === 1 ? 'job' : 'jobs'
              } would stop revenue and can only be done by you: ${exclusiveCriticalTasks
                .slice(0, 3)
                .map((task) => task.name)
                .join('; ')}${exclusiveCriticalTasks.length > 3 ? '; and others' : ''}.`,
    },
    {
      key: 'owner.owner_only_decision_pct',
      value: ownerOnlyDecisionPct,
      factIds: taskFactIds,
      missingInputs: [
        'owner.task.delegable_today',
        'owner.task.hours_per_week',
      ],
      note:
        ownerOnlyDecisionPct === null
          ? undefined
          : `${ownerOnlyDecisionPct}% of your inventoried hours (${roundOrNull(ownerOnlyHours, 1)} of ${roundOrNull(totalDelegabilityHours, 1)} a week) is work nobody currently in the business can take on.`,
    },
    {
      key: 'owner.relationship_owned_revenue_pct',
      value: relationshipPct,
      factIds: relationshipFactIds,
      missingInputs: [
        'owner.customer_relationships_pct_revenue',
        'customer.relationship_owner_person',
      ],
    },
  ];

  const pillar = assemblePillar('owner_dependency', metrics);

  const hoursByDifficulty: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  for (const task of tasks) {
    if (task.difficulty !== null && task.hoursPerWeek !== null) {
      hoursByDifficulty[task.difficulty] += task.hoursPerWeek;
    }
  }

  const totalTaskHours = tasks.some((task) => task.hoursPerWeek !== null)
    ? roundOrNull(sum(tasks.map((task) => task.hoursPerWeek ?? 0)), 1)
    : null;

  const value: OwnerDependencyDetail = {
    ...pillar,
    pillarKey: 'owner_dependency',
    ownerHoursPerWeek: roundOrNull(hoursPerWeek.value, 1),
    exclusiveCriticalProcessCount: exclusiveCriticalCount,
    ownerOnlyDecisionPct,
    relationshipOwnedRevenuePct: relationshipPct,
    longestUnattendedDays: roundOrNull(daysAway.value, 0),
    ownerProcesses: tasks.map((task) => ({
      entityId: task.entityId,
      name: task.name,
      criticality: task.criticality,
      documented: task.documented,
      delegability: task.delegability,
    })),
    tasks,
    totalTaskHoursPerWeek: totalTaskHours,
    totalTaskHoursPerMonth: roundOrNull(
      totalTaskHours === null ? null : totalTaskHours * 4.333,
      1,
    ),
    hoursByDifficulty: {
      1: roundOrNull(hoursByDifficulty[1], 1) ?? 0,
      2: roundOrNull(hoursByDifficulty[2], 1) ?? 0,
      3: roundOrNull(hoursByDifficulty[3], 1) ?? 0,
      4: roundOrNull(hoursByDifficulty[4], 1) ?? 0,
      5: roundOrNull(hoursByDifficulty[5], 1) ?? 0,
    },
    delegableWithin90DaysHours:
      roundOrNull(hoursByDifficulty[1] + hoursByDifficulty[2], 1) ?? 0,
    ownerName: owner?.name ?? null,
    soleLicensedProfessional: soleLicensed.value,
    performsSalesPct: roundOrNull(performsSales.value, 1),
  };

  const usedFactIds = [
    ...new Set([
      ...pillar.usedFactIds,
      ...(daysAway.factId ? [daysAway.factId] : []),
      ...(performsSales.factId ? [performsSales.factId] : []),
      ...(soleLicensed.factId ? [soleLicensed.factId] : []),
      ...(decisionCeiling.factId ? [decisionCeiling.factId] : []),
    ]),
  ];

  return {
    value,
    usedFactIds,
    missingFactKeys: pillar.missingFactKeys,
  };
}
