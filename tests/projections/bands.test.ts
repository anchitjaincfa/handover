/**
 * Every band boundary in `docs/score-spec.md` §6, tested on both sides.
 *
 * The bands are the specification. If one of these fails, either the spec
 * changed or someone tuned a calculation, and `docs/DECISIONS.md` D3 says the
 * second is not allowed.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  METRIC_DEFINITIONS,
  metricDefinition,
  metricsForPillar,
  nextRungUp,
  placeOnLadder,
  type BandPoints,
} from '@/projections';
import { PILLAR_WEIGHT, type PillarKey } from '@/contracts/projections';
import { SCORE_METRIC_KEYS, type ScoreMetricKey } from '@/contracts/facts';

/** `[value, expected points]` pairs, walked either side of every threshold. */
type Case = readonly [number, BandPoints];

function check(key: ScoreMetricKey, cases: readonly Case[]) {
  const definition = metricDefinition(key);

  for (const [value, expected] of cases) {
    const placement = placeOnLadder(definition.band, value);
    assert.ok(placement, `${key}: ${value} produced no placement`);
    assert.equal(
      placement.points,
      expected,
      `${key}: ${value} should band to ${expected}, got ${placement.points}`,
    );
  }
}

describe('band tables', () => {
  it('covers all 36 score metrics exactly once', () => {
    assert.equal(METRIC_DEFINITIONS.length, SCORE_METRIC_KEYS.length);

    const defined = new Set(METRIC_DEFINITIONS.map((entry) => entry.key));
    assert.equal(defined.size, METRIC_DEFINITIONS.length, 'duplicate metric key');

    for (const key of SCORE_METRIC_KEYS) {
      assert.ok(defined.has(key), `no band definition for ${key}`);
    }
  });

  it('gives every pillar metric weights that total 100', () => {
    const pillars = Object.keys(PILLAR_WEIGHT) as PillarKey[];

    for (const pillar of pillars) {
      const total = metricsForPillar(pillar).reduce(
        (sum, metric) => sum + metric.weight,
        0,
      );
      assert.equal(total, 100, `${pillar} metric weights total ${total}`);
    }
  });

  it('publishes pillar weights that total 100', () => {
    const total = Object.values(PILLAR_WEIGHT).reduce(
      (sum, weight) => sum + weight,
      0,
    );
    assert.equal(total, 100);
  });

  it('only ever emits 0, 25, 50, 75 or 100', () => {
    const allowed = new Set([0, 25, 50, 75, 100]);

    for (const definition of METRIC_DEFINITIONS) {
      for (const rung of definition.band.rungs) {
        assert.ok(
          allowed.has(rung.points),
          `${definition.key} has a rung worth ${rung.points}`,
        );
      }
    }
  });

  it('ends every ladder in a catch-all so no value falls through', () => {
    for (const definition of METRIC_DEFINITIONS) {
      const last = definition.band.rungs[definition.band.rungs.length - 1];
      assert.ok(last.test(Number.MAX_SAFE_INTEGER) || last.test(-1e12));
    }
  });

  it('returns null for a missing value rather than banding it at zero', () => {
    for (const definition of METRIC_DEFINITIONS) {
      assert.equal(placeOnLadder(definition.band, null), null, definition.key);
      assert.equal(placeOnLadder(definition.band, undefined), null, definition.key);
      assert.equal(placeOnLadder(definition.band, Number.NaN), null, definition.key);
      assert.equal(
        placeOnLadder(definition.band, Number.POSITIVE_INFINITY),
        null,
        definition.key,
      );
    }
  });
});

describe('owner dependency bands', () => {
  it('owner.hours_per_week — 10 / 20 / 35 / 50', () => {
    check('owner.hours_per_week', [
      [0, 100],
      [10, 100],
      [10.1, 75],
      [20, 75],
      [20.1, 50],
      [35, 50],
      [35.1, 25],
      [50, 25],
      [50.1, 0],
      [70, 0],
    ]);
  });

  it('owner.exclusive_critical_process_count — 0 / 1 / 2-3 / 4-5 / 6+', () => {
    check('owner.exclusive_critical_process_count', [
      [0, 100],
      [1, 75],
      [2, 50],
      [3, 50],
      [4, 25],
      [5, 25],
      [6, 0],
      [25, 0],
    ]);
  });

  it('owner.owner_only_decision_pct — 10 / 25 / 50 / 75', () => {
    check('owner.owner_only_decision_pct', [
      [0, 100],
      [10, 100],
      [10.1, 75],
      [25, 75],
      [25.1, 50],
      [50, 50],
      [50.1, 25],
      [75, 25],
      [75.1, 0],
      [100, 0],
    ]);
  });

  it('owner.relationship_owned_revenue_pct — 10 / 25 / 50 / 75', () => {
    check('owner.relationship_owned_revenue_pct', [
      [10, 100],
      [25, 75],
      [50, 50],
      [75, 25],
      [75.01, 0],
    ]);
  });
});

describe('financial hygiene bands', () => {
  it('financial.monthly_close_days — 10 / 20 / 30 / 45', () => {
    check('financial.monthly_close_days', [
      [1, 100],
      [10, 100],
      [11, 75],
      [20, 75],
      [21, 50],
      [30, 50],
      [31, 25],
      [45, 25],
      [46, 0],
      [90, 0],
    ]);
  });

  it('financial.statement_completeness_pct — 100 / 90 / 75 / 50', () => {
    check('financial.statement_completeness_pct', [
      [100, 100],
      [99.9, 75],
      [90, 75],
      [89.9, 50],
      [75, 50],
      [74.9, 25],
      [50, 25],
      [49.9, 0],
      [0, 0],
    ]);
  });

  it('financial.clean_reconciled_years — 3 / 2 / 1 / partial / 0', () => {
    check('financial.clean_reconciled_years', [
      [5, 100],
      [3, 100],
      [2.9, 75],
      [2, 75],
      [1.9, 50],
      [1, 50],
      [0.5, 25],
      [0.01, 25],
      [0, 0],
    ]);
  });

  it('financial.addback_documented_pct — 90 / 70 / 50 / 25', () => {
    check('financial.addback_documented_pct', [
      [100, 100],
      [90, 100],
      [89.9, 75],
      [70, 75],
      [69.9, 50],
      [50, 50],
      [49.9, 25],
      [25, 25],
      [24.9, 0],
    ]);
  });

  it('financial.book_tax_variance_pct — 1 / 3 / 5 / 10', () => {
    check('financial.book_tax_variance_pct', [
      [0, 100],
      [1, 100],
      [1.01, 75],
      [3, 75],
      [3.01, 50],
      [5, 50],
      [5.01, 25],
      [10, 25],
      [10.01, 0],
    ]);
  });
});

describe('revenue quality bands', () => {
  it('revenue.recurring_pct — 70 / 50 / 30 / 10', () => {
    check('revenue.recurring_pct', [
      [100, 100],
      [70, 100],
      [69.9, 75],
      [50, 75],
      [49.9, 50],
      [30, 50],
      [29.9, 25],
      [10, 25],
      [9.9, 0],
      [0, 0],
    ]);
  });

  it('revenue.contracted_pct — 80 / 60 / 40 / 20', () => {
    check('revenue.contracted_pct', [
      [80, 100],
      [79.9, 75],
      [60, 75],
      [59.9, 50],
      [40, 50],
      [39.9, 25],
      [20, 25],
      [19.9, 0],
    ]);
  });

  it('revenue.gross_retention_pct — 95 / 90 / 80 / 70', () => {
    check('revenue.gross_retention_pct', [
      [100, 100],
      [95, 100],
      [94.9, 75],
      [90, 75],
      [89.9, 50],
      [80, 50],
      [79.9, 25],
      [70, 25],
      [69.9, 0],
    ]);
  });

  it('revenue.monthly_cv — 0.10 / 0.20 / 0.35 / 0.50', () => {
    check('revenue.monthly_cv', [
      [0, 100],
      [0.1, 100],
      [0.101, 75],
      [0.2, 75],
      [0.201, 50],
      [0.35, 50],
      [0.351, 25],
      [0.5, 25],
      [0.501, 0],
      [1.4, 0],
    ]);
  });

  it('revenue.gross_margin_cv — 0.03 / 0.06 / 0.10 / 0.15', () => {
    check('revenue.gross_margin_cv', [
      [0.03, 100],
      [0.031, 75],
      [0.06, 75],
      [0.061, 50],
      [0.1, 50],
      [0.101, 25],
      [0.15, 25],
      [0.151, 0],
    ]);
  });
});

describe('customer concentration bands', () => {
  it('customer.top1_revenue_pct — 10 / 15 / 25 / 35', () => {
    check('customer.top1_revenue_pct', [
      [0, 100],
      [10, 100],
      [10.1, 75],
      [14, 75],
      [15, 75],
      [15.1, 50],
      [25, 50],
      [25.1, 25],
      [35, 25],
      [35.1, 0],
    ]);
  });

  it('customer.top3_revenue_pct — 25 / 40 / 55 / 70', () => {
    check('customer.top3_revenue_pct', [
      [25, 100],
      [25.1, 75],
      [40, 75],
      [40.1, 50],
      [55, 50],
      [55.1, 25],
      [70, 25],
      [70.1, 0],
    ]);
  });

  it('customer.revenue_hhi — 1000 / 1500 / 2500 / 3500 on a 0–10,000 scale', () => {
    check('customer.revenue_hhi', [
      [0, 100],
      [1000, 100],
      [1001, 75],
      [1500, 75],
      [1501, 50],
      [2500, 50],
      [2501, 25],
      [3500, 25],
      [3501, 0],
      [10_000, 0],
    ]);
  });

  it('customer.transferable_contract_revenue_pct — 90 / 75 / 50 / 25', () => {
    check('customer.transferable_contract_revenue_pct', [
      [90, 100],
      [89.9, 75],
      [75, 75],
      [74.9, 50],
      [50, 50],
      [49.9, 25],
      [25, 25],
      [24.9, 0],
    ]);
  });
});

describe('team and succession bands', () => {
  it('team.key_roles_with_backup_pct — 90 / 75 / 50 / 25', () => {
    check('team.key_roles_with_backup_pct', [
      [90, 100],
      [89.9, 75],
      [75, 75],
      [74.9, 50],
      [50, 50],
      [49.9, 25],
      [25, 25],
      [24.9, 0],
      [0, 0],
    ]);
  });

  it('team.manager_unattended_days — 30 / 14 / 7 / 2, higher is better', () => {
    check('team.manager_unattended_days', [
      [60, 100],
      [30, 100],
      [29, 75],
      [14, 75],
      [13, 50],
      [7, 50],
      [6, 25],
      [2, 25],
      [1, 0],
      [0, 0],
    ]);
  });

  it('team.high_retention_risk_count — 0 / 1 / 2 / 3 / 4+', () => {
    check('team.high_retention_risk_count', [
      [0, 100],
      [1, 75],
      [2, 50],
      [3, 25],
      [4, 0],
      [11, 0],
    ]);
  });

  it('team.voluntary_turnover_pct — 10 / 15 / 25 / 35', () => {
    check('team.voluntary_turnover_pct', [
      [10, 100],
      [10.1, 75],
      [15, 75],
      [15.1, 50],
      [25, 50],
      [25.1, 25],
      [35, 25],
      [35.1, 0],
    ]);
  });

  it('team.median_tenure_years — 5 / 3 / 2 / 1', () => {
    check('team.median_tenure_years', [
      [8, 100],
      [5, 100],
      [4.9, 75],
      [3, 75],
      [2.9, 50],
      [2, 50],
      [1.9, 25],
      [1, 25],
      [0.9, 0],
    ]);
  });
});

describe('documentation bands', () => {
  it('documentation.critical_sop_coverage_pct — 90 / 75 / 50 / 25', () => {
    check('documentation.critical_sop_coverage_pct', [
      [100, 100],
      [90, 100],
      [89.9, 75],
      [75, 75],
      [74.9, 50],
      [50, 50],
      [49.9, 25],
      [25, 25],
      [24.9, 0],
    ]);
  });

  it('documentation.tested_sop_pct — 80 / 60 / 40 / 20', () => {
    check('documentation.tested_sop_pct', [
      [80, 100],
      [79.9, 75],
      [60, 75],
      [59.9, 50],
      [40, 50],
      [39.9, 25],
      [20, 25],
      [19.9, 0],
      [0, 0],
    ]);
  });

  it('documentation.system_transfer_plan_pct — 100 / 80 / 60 / 30', () => {
    check('documentation.system_transfer_plan_pct', [
      [100, 100],
      [99.9, 75],
      [80, 75],
      [79.9, 50],
      [60, 50],
      [59.9, 25],
      [30, 25],
      [29.9, 0],
    ]);
  });

  it('documentation.current_within_12m_pct — 90 / 75 / 50 / 25', () => {
    check('documentation.current_within_12m_pct', [
      [90, 100],
      [75, 75],
      [50, 50],
      [25, 25],
      [24.9, 0],
    ]);
  });
});

describe('growth story bands', () => {
  it('growth.revenue_cagr_3y_pct — 15 / 8 / 3 / 0, and negative is zero', () => {
    check('growth.revenue_cagr_3y_pct', [
      [30, 100],
      [15, 100],
      [14.9, 75],
      [8, 75],
      [7.9, 50],
      [3, 50],
      [2.9, 25],
      [0, 25],
      [-0.1, 0],
      [-12, 0],
    ]);
  });

  it('growth.qualified_pipeline_to_revenue_pct — 50 / 35 / 20 / 10', () => {
    check('growth.qualified_pipeline_to_revenue_pct', [
      [50, 100],
      [49.9, 75],
      [35, 75],
      [34.9, 50],
      [20, 50],
      [19.9, 25],
      [10, 25],
      [9.9, 0],
    ]);
  });

  it('growth.lead_source_hhi — 1500 / 2500 / 3500 / 5000', () => {
    check('growth.lead_source_hhi', [
      [800, 100],
      [1500, 100],
      [1501, 75],
      [2500, 75],
      [2501, 50],
      [3500, 50],
      [3501, 25],
      [5000, 25],
      [5001, 0],
      [10_000, 0],
    ]);
  });

  it('growth.validated_initiative_pct — 80 / 60 / 40 / 20', () => {
    check('growth.validated_initiative_pct', [
      [80, 100],
      [79.9, 75],
      [60, 75],
      [59.9, 50],
      [40, 50],
      [39.9, 25],
      [20, 25],
      [19.9, 0],
    ]);
  });
});

describe('legal and clean-up bands', () => {
  it('legal.assignability_known_pct — 100 / 80 / 60 / 30', () => {
    check('legal.assignability_known_pct', [
      [100, 100],
      [99.9, 75],
      [80, 75],
      [79.9, 50],
      [60, 50],
      [59.9, 25],
      [30, 25],
      [29.9, 0],
    ]);
  });

  it('legal.permits_insurance_current_pct — 100 / 90 / 75 / 50', () => {
    check('legal.permits_insurance_current_pct', [
      [100, 100],
      [99.9, 75],
      [90, 75],
      [89.9, 50],
      [75, 50],
      [74.9, 25],
      [50, 25],
      [49.9, 0],
    ]);
  });

  it('legal.open_material_matter_count — skips the 75 rung on purpose', () => {
    check('legal.open_material_matter_count', [
      [0, 100],
      [1, 50],
      [2, 25],
      [3, 0],
      [9, 0],
    ]);

    const definition = metricDefinition('legal.open_material_matter_count');
    const points = definition.band.rungs.map((rung) => rung.points);
    assert.ok(!points.includes(75), 'the 75 rung must stay unused');
  });

  it('legal.unresolved_lien_count — skips the 75 rung on purpose', () => {
    check('legal.unresolved_lien_count', [
      [0, 100],
      [1, 50],
      [2, 25],
      [3, 0],
    ]);

    const definition = metricDefinition('legal.unresolved_lien_count');
    const points = definition.band.rungs.map((rung) => rung.points);
    assert.ok(!points.includes(75));
  });

  it('legal.ip_employee_assignment_pct — 100 / 90 / 75 / 50', () => {
    check('legal.ip_employee_assignment_pct', [
      [100, 100],
      [99.9, 75],
      [90, 75],
      [89.9, 50],
      [75, 50],
      [74.9, 25],
      [50, 25],
      [49.9, 0],
    ]);
  });
});

describe('nextRungUp', () => {
  it('walks one rung at a time and stops at the top', () => {
    const band = metricDefinition('owner.hours_per_week').band;

    assert.equal(nextRungUp(band, 0)?.points, 25);
    assert.equal(nextRungUp(band, 25)?.points, 50);
    assert.equal(nextRungUp(band, 50)?.points, 75);
    assert.equal(nextRungUp(band, 75)?.points, 100);
    assert.equal(nextRungUp(band, 100), null);
  });

  it('skips the unused rung on the legal count ladders', () => {
    const band = metricDefinition('legal.unresolved_lien_count').band;

    assert.equal(nextRungUp(band, 0)?.points, 25);
    assert.equal(nextRungUp(band, 25)?.points, 50);
    // There is no 75 rung, so 50 goes straight to 100.
    assert.equal(nextRungUp(band, 50)?.points, 100);
    assert.equal(nextRungUp(band, 100), null);
  });
});
