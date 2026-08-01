/**
 * The projection registry.
 *
 * Every entry is pure, deterministic, versioned, and returns the fact ids it
 * used plus the taxonomy keys it went looking for and could not find.
 *
 * `SCORE_METRIC_KEYS` are outputs of these functions. They are never facts,
 * nothing writes them to `er_fact`, and extraction may never emit one
 * (`docs/DECISIONS.md` D1).
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  Projection,
  ProjectionKey,
  ProjectionRegistry,
  ProjectionResult,
} from '@/contracts/projections';

import { computeEvidenceCompleteness, EVIDENCE_COMPLETENESS_VERSION } from './evidence';
import { computeGapRanking, GAP_RANKING_VERSION } from './gaps';
import { computeNetProceeds, NET_PROCEEDS_VERSION } from './money/net-proceeds';
import { computeNormalizedSde, NORMALIZED_SDE_VERSION } from './money/sde';
import { computeValuationRange, VALUATION_RANGE_VERSION } from './money/valuation';
import {
  computeCustomerConcentration,
  CUSTOMER_CONCENTRATION_VERSION,
} from './pillars/customer-concentration';
import {
  computeDocumentationCoverage,
  DOCUMENTATION_COVERAGE_VERSION,
} from './pillars/documentation-coverage';
import {
  computeFinancialHygiene,
  FINANCIAL_HYGIENE_VERSION,
} from './pillars/financial-hygiene';
import { computeGrowthStory, GROWTH_STORY_VERSION } from './pillars/growth-story';
import {
  computeLegalCleanliness,
  LEGAL_CLEANLINESS_VERSION,
} from './pillars/legal-cleanliness';
import {
  computeOwnerDependency,
  OWNER_DEPENDENCY_VERSION,
} from './pillars/owner-dependency';
import {
  computeRevenuePredictability,
  REVENUE_PREDICTABILITY_VERSION,
} from './pillars/revenue-predictability';
import {
  computeTeamSuccession,
  TEAM_SUCCESSION_VERSION,
} from './pillars/team-succession';
import {
  computeRelationshipTransferability,
  RELATIONSHIP_TRANSFERABILITY_VERSION,
} from './relationships';
import { computeReadinessScore, READINESS_SCORE_VERSION } from './scorer';
import {
  computeSeasonalityCalendar,
  SEASONALITY_VERSION,
} from './seasonality';

function projection<K extends ProjectionKey>(
  key: K,
  version: number,
  requires: Projection<K>['requires'],
  compute: (snapshot: FactSnapshot) => ProjectionResult<
    Parameters<Projection<K>['compute']> extends never
      ? never
      : ReturnType<Projection<K>['compute']>['value']
  >,
): Projection<K> {
  return { key, version, requires, compute } as Projection<K>;
}

export const PROJECTIONS: ProjectionRegistry = {
  'customer.concentration': projection(
    'customer.concentration',
    CUSTOMER_CONCENTRATION_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'customer',
        factKey: 'customer.revenue.ttm',
        minimumCount: 1,
        required: false,
      },
    ],
    computeCustomerConcentration,
  ),

  'owner.dependency': projection(
    'owner.dependency',
    OWNER_DEPENDENCY_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'process',
        factKey: 'owner.task.hours_per_week',
        minimumCount: 1,
        required: false,
      },
    ],
    computeOwnerDependency,
  ),

  'revenue.predictability': projection(
    'revenue.predictability',
    REVENUE_PREDICTABILITY_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'business',
        factKey: 'revenue.recurring_pct',
        required: false,
      },
    ],
    computeRevenuePredictability,
  ),

  'financial.hygiene': projection(
    'financial.hygiene',
    FINANCIAL_HYGIENE_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'business',
        factKey: 'financials.monthly_close_days',
        required: false,
      },
    ],
    computeFinancialHygiene,
  ),

  'team.succession': projection(
    'team.succession',
    TEAM_SUCCESSION_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'person',
        factKey: 'employee.is_key_person',
        minimumCount: 1,
        required: false,
      },
    ],
    computeTeamSuccession,
  ),

  'documentation.coverage': projection(
    'documentation.coverage',
    DOCUMENTATION_COVERAGE_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'process',
        factKey: 'ops.core_process.documented',
        minimumCount: 1,
        required: false,
      },
    ],
    computeDocumentationCoverage,
  ),

  'legal.cleanliness': projection(
    'legal.cleanliness',
    LEGAL_CLEANLINESS_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'business',
        factKey: 'legal.litigation_open_count',
        required: false,
      },
    ],
    computeLegalCleanliness,
  ),

  'growth.story': projection(
    'growth.story',
    GROWTH_STORY_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'business',
        factKey: 'business.revenue.annual',
        required: false,
      },
    ],
    computeGrowthStory,
  ),

  'sde.normalized': projection(
    'sde.normalized',
    NORMALIZED_SDE_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'business',
        factKey: 'business.net_income.ttm',
        required: false,
      },
    ],
    computeNormalizedSde,
  ),

  'valuation.range': projection(
    'valuation.range',
    VALUATION_RANGE_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'business',
        factKey: 'business.net_income.ttm',
        required: false,
      },
    ],
    computeValuationRange,
  ),

  net_proceeds: projection(
    'net_proceeds',
    NET_PROCEEDS_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'business',
        factKey: 'business.net_income.ttm',
        required: false,
      },
    ],
    computeNetProceeds,
  ),

  'evidence.completeness': projection(
    'evidence.completeness',
    EVIDENCE_COMPLETENESS_VERSION,
    [],
    computeEvidenceCompleteness,
  ),

  'gap.ranking': projection(
    'gap.ranking',
    GAP_RANKING_VERSION,
    [],
    (snapshot) => computeGapRanking(snapshot),
  ),

  'seasonality.calendar': projection(
    'seasonality.calendar',
    SEASONALITY_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'business',
        factKey: 'business.revenue.monthly',
        required: false,
      },
    ],
    computeSeasonalityCalendar,
  ),

  'relationship.transferability': projection(
    'relationship.transferability',
    RELATIONSHIP_TRANSFERABILITY_VERSION,
    [
      {
        kind: 'entity_type',
        entityType: 'customer',
        factKey: 'customer.relationship_owner_person',
        minimumCount: 1,
        required: false,
      },
    ],
    computeRelationshipTransferability,
  ),

  'score.readiness': projection(
    'score.readiness',
    READINESS_SCORE_VERSION,
    [],
    computeReadinessScore,
  ),
};

export const PROJECTION_LIST = Object.values(
  PROJECTIONS,
) as readonly Projection<ProjectionKey>[];

/** Run one projection by key. */
export function runProjection<K extends ProjectionKey>(
  key: K,
  snapshot: FactSnapshot,
) {
  return PROJECTIONS[key].compute(snapshot);
}

/**
 * Run everything. Used by the fixture generator and by anything that wants to
 * persist a full set of `er_projection_result` rows for a snapshot.
 */
export function runAllProjections(snapshot: FactSnapshot) {
  const results: Record<
    string,
    { version: number; result: ProjectionResult<unknown> }
  > = {};

  for (const entry of PROJECTION_LIST) {
    results[entry.key] = {
      version: entry.version,
      result: entry.compute(snapshot) as ProjectionResult<unknown>,
    };
  }

  return results;
}
