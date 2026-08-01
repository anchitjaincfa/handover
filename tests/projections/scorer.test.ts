/**
 * The calculation rules in `docs/score-spec.md` §6.
 *
 * These are the rules the whole product rests on:
 *   - pillar = Σ(points × weight) / Σ(AVAILABLE weight)
 *   - a pillar is unavailable below 60% known metric weight
 *   - no overall score below 70 points of available pillar weight
 *   - provisional below 100
 *   - missing input is never zero
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  aggregatePillars,
  assemblePillar,
  computeReadinessScore,
  emptySnapshot,
  metricsForPillar,
  OVERALL_AVAILABILITY_THRESHOLD,
  PILLAR_AVAILABILITY_THRESHOLD,
  TOTAL_PILLAR_WEIGHT,
  type MetricComputation,
  type PillarDetail,
} from '@/projections';
import { PILLAR_WEIGHT, type PillarKey } from '@/contracts/projections';

import { fullSnapshot, businessSnapshot, fact } from './helpers';

/** A pillar stub with a chosen score and availability. */
function stubPillar(
  pillarKey: PillarKey,
  points: number | null,
  available = points !== null,
): PillarDetail {
  return {
    pillarKey,
    publishedWeight: PILLAR_WEIGHT[pillarKey],
    points,
    available,
    inputCoverage: available ? 1 : 0,
    rationale: '',
    metrics: [],
    usedFactIds: [],
    missingFactKeys: [],
    knownMetricWeight: available ? 100 : 0,
    totalMetricWeight: 100,
  };
}

describe('pillar assembly', () => {
  it('divides by AVAILABLE metric weight, not total weight', () => {
    // Customer concentration: top1 (40), top3 (30), hhi (20), transferable (10).
    // Answer only top1 and top3 — 70% of the weight — both at 100 points.
    const pillar = assemblePillar('customer_concentration', [
      { key: 'customer.top1_revenue_pct', value: 5, factIds: ['f1'] },
      { key: 'customer.top3_revenue_pct', value: 20, factIds: ['f2'] },
      { key: 'customer.revenue_hhi', value: null, factIds: [] },
      {
        key: 'customer.transferable_contract_revenue_pct',
        value: null,
        factIds: [],
      },
    ]);

    // (100×40 + 100×30) / 70 = 100. NOT (100×40 + 100×30) / 100 = 70.
    assert.equal(pillar.points, 100);
    assert.equal(pillar.available, true);
    assert.equal(pillar.inputCoverage, 0.7);
  });

  it('never substitutes zero for a missing input', () => {
    const withMissing = assemblePillar('customer_concentration', [
      { key: 'customer.top1_revenue_pct', value: 5, factIds: [] },
      { key: 'customer.top3_revenue_pct', value: 20, factIds: [] },
      { key: 'customer.revenue_hhi', value: null, factIds: [] },
      {
        key: 'customer.transferable_contract_revenue_pct',
        value: null,
        factIds: [],
      },
    ]);

    const withZeros = assemblePillar('customer_concentration', [
      { key: 'customer.top1_revenue_pct', value: 5, factIds: [] },
      { key: 'customer.top3_revenue_pct', value: 20, factIds: [] },
      { key: 'customer.revenue_hhi', value: 9999, factIds: [] },
      {
        key: 'customer.transferable_contract_revenue_pct',
        value: 0,
        factIds: [],
      },
    ]);

    assert.equal(withMissing.points, 100);
    assert.equal(withZeros.points, 70);
    assert.ok(
      (withMissing.points ?? 0) > (withZeros.points ?? 0),
      'not knowing must never score worse than knowing the worst answer',
    );
  });

  it('marks a pillar unavailable below 60% known metric weight', () => {
    // Only top1 answered: 40% of the metric weight.
    const pillar = assemblePillar('customer_concentration', [
      { key: 'customer.top1_revenue_pct', value: 5, factIds: [] },
    ]);

    assert.equal(pillar.inputCoverage, 0.4);
    assert.equal(pillar.available, false);
    assert.equal(pillar.points, null);
    assert.match(pillar.rationale, /not scored yet/i);
  });

  it('scores at exactly 60% coverage — the threshold is inclusive', () => {
    // top3 (30) + hhi (20) + transferable (10) = 60.
    const pillar = assemblePillar('customer_concentration', [
      { key: 'customer.top3_revenue_pct', value: 20, factIds: [] },
      { key: 'customer.revenue_hhi', value: 500, factIds: [] },
      {
        key: 'customer.transferable_contract_revenue_pct',
        value: 95,
        factIds: [],
      },
    ]);

    assert.equal(pillar.inputCoverage, 0.6);
    assert.equal(pillar.available, true);
    assert.equal(pillar.points, 100);
  });

  it('fills in metrics the caller forgot, as unavailable', () => {
    const pillar = assemblePillar('customer_concentration', []);

    assert.equal(pillar.metrics.length, 4);
    assert.ok(pillar.metrics.every((metric) => metric.unavailable));
    assert.equal(pillar.points, null);
    assert.equal(pillar.inputCoverage, 0);
  });

  it('handles a pillar with no metrics at all without dividing by zero', () => {
    const pillar = assemblePillar('customer_concentration', []);
    assert.equal(pillar.totalMetricWeight, 100);
    assert.equal(pillar.knownMetricWeight, 0);
    assert.ok(Number.isFinite(pillar.inputCoverage));
  });

  it('carries rationale, fact ids and missing inputs on every metric', () => {
    const pillar = assemblePillar('customer_concentration', [
      { key: 'customer.top1_revenue_pct', value: 14, factIds: ['fact-a'] },
    ]);

    const scored = pillar.metrics.find(
      (metric) => metric.metricKey === 'customer.top1_revenue_pct',
    );
    assert.ok(scored);
    assert.deepEqual(scored.factIds, ['fact-a']);
    assert.equal(scored.missingInputs.length, 0);
    assert.match(scored.rationale, /banded as/i);

    const unscored = pillar.metrics.find(
      (metric) => metric.metricKey === 'customer.revenue_hhi',
    );
    assert.ok(unscored);
    assert.ok(unscored.missingInputs.length > 0);
    assert.match(unscored.rationale, /never counted as a zero|Not established/i);
  });

  it('weights metrics correctly inside a pillar', () => {
    // Owner dependency weights: 25 / 30 / 20 / 25.
    const pillar = assemblePillar('owner_dependency', [
      { key: 'owner.hours_per_week', value: 60, factIds: [] }, // 0
      { key: 'owner.exclusive_critical_process_count', value: 4, factIds: [] }, // 25
      { key: 'owner.owner_only_decision_pct', value: 41, factIds: [] }, // 50
      { key: 'owner.relationship_owned_revenue_pct', value: 40, factIds: [] }, // 50
    ]);

    // (0×25 + 25×30 + 50×20 + 50×25) / 100 = 30
    assert.equal(pillar.points, 30);
  });
});

describe('overall aggregation', () => {
  const allPillars = (Object.keys(PILLAR_WEIGHT) as PillarKey[]).map((key) =>
    stubPillar(key, 60),
  );

  it('is the weighted mean of the available pillars', () => {
    const result = aggregatePillars(allPillars);
    assert.equal(result.readinessScore, 60);
    assert.equal(result.availableWeight, 100);
    assert.equal(result.provisional, false);
  });

  it('weights pillars by their published weight', () => {
    const pillars = (Object.keys(PILLAR_WEIGHT) as PillarKey[]).map((key) =>
      stubPillar(key, key === 'owner_dependency' ? 0 : 100),
    );

    // 80 points of weight at 100, 20 points at 0.
    assert.equal(aggregatePillars(pillars).readinessScore, 80);
  });

  it('emits nothing below 70 points of available pillar weight', () => {
    // owner 20 + financial 15 + revenue 15 + customer 12 = 62.
    const pillars: PillarDetail[] = [
      stubPillar('owner_dependency', 80),
      stubPillar('financial_hygiene', 80),
      stubPillar('revenue_quality', 80),
      stubPillar('customer_concentration', 80),
      stubPillar('team_succession', null, false),
      stubPillar('documentation', null, false),
      stubPillar('growth_story', null, false),
      stubPillar('legal_cleanup', null, false),
    ];

    const result = aggregatePillars(pillars);
    assert.equal(result.availableWeight, 62);
    assert.equal(result.readinessScore, null);
    assert.ok(result.suppressionReason);
    assert.match(result.suppressionReason, /70/);
  });

  it('emits at exactly 70 points of weight — the threshold is inclusive', () => {
    // owner 20 + financial 15 + revenue 15 + customer 12 + growth 8 = 70.
    const pillars: PillarDetail[] = [
      stubPillar('owner_dependency', 80),
      stubPillar('financial_hygiene', 80),
      stubPillar('revenue_quality', 80),
      stubPillar('customer_concentration', 80),
      stubPillar('growth_story', 80),
      stubPillar('team_succession', null, false),
      stubPillar('documentation', null, false),
      stubPillar('legal_cleanup', null, false),
    ];

    const result = aggregatePillars(pillars);
    assert.equal(result.availableWeight, 70);
    assert.equal(result.readinessScore, 80);
    assert.equal(result.provisional, true);
    assert.equal(result.suppressionReason, null);
  });

  it('labels the score provisional below 100 points of weight', () => {
    const pillars: PillarDetail[] = [
      ...allPillars.slice(0, 7),
      stubPillar('legal_cleanup', null, false),
    ];

    const result = aggregatePillars(pillars);
    assert.equal(result.availableWeight, 94);
    assert.equal(result.provisional, true);
    assert.equal(result.readinessScore, 60);
  });

  it('does not divide by zero when nothing is available', () => {
    const result = aggregatePillars([]);
    assert.equal(result.readinessScore, null);
    assert.equal(result.availableWeight, 0);
    assert.ok(result.suppressionReason);
  });

  it('agrees with the published thresholds', () => {
    assert.equal(OVERALL_AVAILABILITY_THRESHOLD * TOTAL_PILLAR_WEIGHT, 70);
    assert.equal(PILLAR_AVAILABILITY_THRESHOLD, 0.6);
    assert.equal(TOTAL_PILLAR_WEIGHT, 100);
  });
});

describe('computeReadinessScore', () => {
  it('renders an empty snapshot without throwing and emits no score', () => {
    const result = computeReadinessScore(emptySnapshot());

    assert.equal(result.value.readinessScore, null);
    assert.equal(result.value.availableWeight, 0);
    assert.equal(result.value.pillars.length, 8);
    assert.ok(result.value.pillars.every((pillar) => !pillar.available));
    assert.ok(result.value.suppressionReason);
    assert.equal(result.value.evidenceCompleteness, 0);
    assert.match(result.value.headline, /Not enough answered/i);
  });

  it('produces every pillar even when the snapshot is bare', () => {
    const result = computeReadinessScore(emptySnapshot());
    const keys = result.value.pillars.map((pillar) => pillar.pillarKey).sort();

    assert.deepEqual(
      keys,
      (Object.keys(PILLAR_WEIGHT) as PillarKey[]).sort(),
    );
  });

  it('scores a fully populated snapshot and reports its provenance', () => {
    const result = computeReadinessScore(fullSnapshot());

    assert.ok(result.value.readinessScore !== null, 'expected a score');
    assert.ok(
      (result.value.readinessScore ?? 0) >= 0 &&
        (result.value.readinessScore ?? 0) <= 100,
    );
    assert.ok(result.usedFactIds.length > 0, 'no fact ids reported');
    assert.ok(result.value.biggestDrags.length > 0);

    for (const pillar of result.value.pillars) {
      assert.ok(pillar.rationale.length > 0, `${pillar.pillarKey} has no rationale`);
      assert.ok(Array.isArray(pillar.usedFactIds));
      assert.ok(Array.isArray(pillar.missingFactKeys));
    }
  });

  it('is deterministic — the same snapshot gives the same number twice', () => {
    const snap = fullSnapshot();
    const first = computeReadinessScore(snap).value.readinessScore;
    const second = computeReadinessScore(snap).value.readinessScore;

    assert.equal(first, second);
  });

  it('recomputes identically from a freshly built snapshot', () => {
    assert.equal(
      computeReadinessScore(fullSnapshot()).value.readinessScore,
      computeReadinessScore(fullSnapshot()).value.readinessScore,
    );
  });

  it('leaves a partial snapshot unscored rather than guessing', () => {
    const partial = businessSnapshot([
      fact('biz', 'business.revenue.ttm', 1_000_000),
      fact('biz', 'revenue.recurring_pct', 82),
    ]);

    const result = computeReadinessScore(partial);
    assert.equal(result.value.readinessScore, null);
    assert.ok(result.value.availableWeight < 70);
  });

  it('names every metric it is still missing', () => {
    const result = computeReadinessScore(emptySnapshot());
    assert.ok(result.missingFactKeys.length > 0);
    assert.ok(
      result.missingFactKeys.includes('owner.hours_per_week'),
      'owner hours should be reported as a missing input',
    );
  });
});

describe('metric weights are the spec', () => {
  it('matches docs/score-spec.md §6 exactly', () => {
    const expected: Record<PillarKey, Record<string, number>> = {
      owner_dependency: {
        'owner.hours_per_week': 25,
        'owner.exclusive_critical_process_count': 30,
        'owner.owner_only_decision_pct': 20,
        'owner.relationship_owned_revenue_pct': 25,
      },
      financial_hygiene: {
        'financial.monthly_close_days': 20,
        'financial.statement_completeness_pct': 20,
        'financial.clean_reconciled_years': 20,
        'financial.addback_documented_pct': 20,
        'financial.book_tax_variance_pct': 20,
      },
      revenue_quality: {
        'revenue.recurring_pct': 25,
        'revenue.contracted_pct': 20,
        'revenue.gross_retention_pct': 20,
        'revenue.monthly_cv': 20,
        'revenue.gross_margin_cv': 15,
      },
      customer_concentration: {
        'customer.top1_revenue_pct': 40,
        'customer.top3_revenue_pct': 30,
        'customer.revenue_hhi': 20,
        'customer.transferable_contract_revenue_pct': 10,
      },
      team_succession: {
        'team.key_roles_with_backup_pct': 30,
        'team.manager_unattended_days': 25,
        'team.high_retention_risk_count': 20,
        'team.voluntary_turnover_pct': 15,
        'team.median_tenure_years': 10,
      },
      documentation: {
        'documentation.critical_sop_coverage_pct': 40,
        'documentation.tested_sop_pct': 25,
        'documentation.system_transfer_plan_pct': 20,
        'documentation.current_within_12m_pct': 15,
      },
      growth_story: {
        'growth.revenue_cagr_3y_pct': 30,
        'growth.qualified_pipeline_to_revenue_pct': 25,
        'growth.lead_source_hhi': 20,
        'growth.validated_initiative_pct': 25,
      },
      legal_cleanup: {
        'legal.assignability_known_pct': 25,
        'legal.permits_insurance_current_pct': 25,
        'legal.open_material_matter_count': 25,
        'legal.unresolved_lien_count': 15,
        'legal.ip_employee_assignment_pct': 10,
      },
    };

    for (const [pillar, weights] of Object.entries(expected)) {
      const actual = Object.fromEntries(
        metricsForPillar(pillar as PillarKey).map((metric) => [
          metric.key,
          metric.weight,
        ]),
      );
      assert.deepEqual(actual, weights, pillar);
    }
  });
});
