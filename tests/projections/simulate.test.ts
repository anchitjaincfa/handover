/**
 * Score-lift simulation and the gap register.
 *
 * The dollar figure must always be `normalized SDE × multiple delta`, with
 * the assumptions shown — never a guess, and never anything at all when no
 * multiple band has been recorded.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  computeGapRanking,
  computeReadinessScore,
  emptySnapshot,
  simulateAllLifts,
  simulateMetricLift,
  simulateWorkItemLift,
} from '@/projections';

import { fullSnapshot, workItem } from './helpers';

describe('simulateMetricLift', () => {
  const snap = fullSnapshot();
  const score = computeReadinessScore(snap).value;

  it('moves a metric one rung and recomputes the real pillar score', () => {
    const scenario = simulateMetricLift(snap, score, 'owner.hours_per_week');

    assert.ok(scenario);
    assert.equal(scenario.fromPoints, 0);
    assert.equal(scenario.toPoints, 25);
    assert.ok(scenario.pillarAfter !== null && scenario.pillarBefore !== null);
    assert.ok(
      (scenario.pillarAfter ?? 0) > (scenario.pillarBefore ?? 0),
      'the pillar should improve',
    );
    // Owner hours is 25% of a pillar worth 20 of 100: 25 points × 0.25 × 0.20.
    assert.equal(scenario.pillarDelta, 6.2);
    assert.equal(scenario.overallDelta, 1.2);
  });

  it('refuses to move a metric that is already at the top', () => {
    const scenario = simulateMetricLift(
      snap,
      score,
      'customer.revenue_hhi',
      100,
    );
    assert.equal(scenario, null);
  });

  it('honours an explicit target band', () => {
    const scenario = simulateMetricLift(
      snap,
      score,
      'owner.hours_per_week',
      100,
    );

    assert.ok(scenario);
    assert.equal(scenario.toPoints, 100);
    assert.ok((scenario.overallDelta ?? 0) > 1.2);
  });

  it('prices a lift as defensible SDE times the multiple delta', () => {
    const scenario = simulateMetricLift(snap, score, 'owner.hours_per_week');

    assert.ok(scenario);
    const { dollars } = scenario;

    assert.equal(dollars.multipleLow, 2.6);
    assert.equal(dollars.multipleHigh, 3.3);
    // (3.3 − 2.6) / 100 = 0.007 per point × 1.2 points.
    assert.equal(dollars.multipleDelta, 0.0084);
    assert.ok(dollars.normalizedSde !== null);
    assert.equal(
      dollars.valueDelta,
      Math.round((dollars.normalizedSde ?? 0) * 0.0084 * 100) / 100,
    );
    assert.ok(dollars.assumptions.length >= 3, 'assumptions must be shown');
    assert.ok(
      dollars.assumptions.some((line) => line.includes('not an appraisal')),
    );
  });

  it('shows no dollar figure when no multiple band is recorded', () => {
    const bare = emptySnapshot();
    const bareScore = computeReadinessScore(bare).value;
    const scenario = simulateMetricLift(
      bare,
      bareScore,
      'owner.hours_per_week',
      50,
    );

    assert.ok(scenario);
    assert.equal(scenario.dollars.valueDelta, null);
    assert.equal(scenario.dollars.multipleDelta, null);
    assert.match(
      scenario.dollars.assumptions[0],
      /No multiple band has been recorded/,
    );
  });

  it('treats an unanswered metric as a lift from nothing', () => {
    const bare = emptySnapshot();
    const bareScore = computeReadinessScore(bare).value;
    const scenario = simulateMetricLift(
      bare,
      bareScore,
      'revenue.recurring_pct',
    );

    assert.ok(scenario);
    assert.equal(scenario.fromPoints, null);
    assert.equal(scenario.fromBandLabel, null);
    assert.equal(scenario.toPoints, 50);
  });

  it('reports when fixing a metric unlocks an unscored pillar', () => {
    const bare = emptySnapshot();
    const bareScore = computeReadinessScore(bare).value;
    const scenario = simulateMetricLift(
      bare,
      bareScore,
      'customer.top1_revenue_pct',
    );

    assert.ok(scenario);
    // top1 is 40% of the pillar — still under the 60% availability threshold.
    assert.equal(scenario.unlocksPillar, false);
    assert.equal(scenario.pillarAfter, null);
  });

  it('always carries the plain-language instruction', () => {
    const scenario = simulateMetricLift(snap, score, 'owner.hours_per_week');
    assert.ok(scenario);
    assert.ok(scenario.whatToDo.length > 10);
  });

  it('returns null rather than throwing on an unknown metric key', () => {
    assert.equal(simulateWorkItemLift(snap, score, 'not.a.metric'), null);
    assert.equal(simulateWorkItemLift(snap, score, null), null);
  });
});

describe('simulateAllLifts', () => {
  it('ranks by real recomputed lift, biggest first', () => {
    const snap = fullSnapshot();
    const score = computeReadinessScore(snap).value;
    const lifts = simulateAllLifts(snap, score);

    assert.ok(lifts.length > 0);

    for (let index = 1; index < lifts.length; index += 1) {
      assert.ok(
        (lifts[index - 1].overallDelta ?? 0) >= (lifts[index].overallDelta ?? 0),
        'lifts must be ordered by overall delta',
      );
    }
  });

  it('produces nothing that would lower the score', () => {
    const snap = fullSnapshot();
    const score = computeReadinessScore(snap).value;

    for (const lift of simulateAllLifts(snap, score)) {
      assert.ok((lift.overallDelta ?? 0) >= 0, `${lift.metricKey} went backwards`);
    }
  });
});

describe('gap.ranking', () => {
  it('derives gaps from the live score when there are no work items', () => {
    const snap = fullSnapshot();
    const result = computeGapRanking(snap);

    assert.equal(result.value.hasWorkItems, false);
    assert.ok(result.value.derived > 0);
    assert.equal(result.value.fromWorkItems, 0);
    assert.ok(result.value.gaps.every((gap) => gap.origin === 'derived'));
  });

  it('ranks by deal impact, biggest first', () => {
    const result = computeGapRanking(fullSnapshot());

    for (let index = 1; index < result.value.gaps.length; index += 1) {
      assert.ok(
        result.value.gaps[index - 1].dealImpact >=
          result.value.gaps[index].dealImpact,
      );
    }
  });

  it('merges a work item that names a score metric, never listing it twice', () => {
    const snap = fullSnapshot();
    const withWork = {
      ...snap,
      workItems: [
        workItem({
          title: 'Paper the top customer contract',
          sourceType: 'score_metric',
          sourceId: 'customer.transferable_contract_revenue_pct',
        }),
      ],
    };

    const result = computeGapRanking(withWork);

    const matching = result.value.gaps.filter(
      (gap) => gap.metricKey === 'customer.transferable_contract_revenue_pct',
    );

    assert.equal(matching.length, 1);
    assert.equal(matching[0].origin, 'work_item');
    assert.ok(matching[0].scenario, 'the work item should carry a real scenario');
    assert.ok(matching[0].scoreLift !== null);
  });

  it('keeps a work item that names no metric, using its stored estimate', () => {
    const snap = fullSnapshot();
    const withWork = {
      ...snap,
      workItems: [
        workItem({
          title: 'Order a Phase I environmental report',
          scoreLift: 1.5,
          impactLow: 20_000,
          impactHigh: 40_000,
        }),
      ],
    };

    const result = computeGapRanking(withWork);
    const item = result.value.gaps.find((gap) => gap.origin === 'work_item');

    assert.ok(item);
    assert.equal(item.scoreLift, 1.5);
    assert.equal(item.impactHigh, 40_000);
    assert.equal(item.scenario, null);
  });

  it('ignores closed work items', () => {
    const snap = fullSnapshot();
    const withWork = {
      ...snap,
      workItems: [workItem({ title: 'Already done', status: 'done' })],
    };

    assert.equal(computeGapRanking(withWork).value.fromWorkItems, 0);
  });

  it('returns an empty register for an empty snapshot without throwing', () => {
    const result = computeGapRanking(emptySnapshot());

    assert.ok(Array.isArray(result.value.gaps));
    assert.equal(result.value.hasWorkItems, false);
    assert.ok(Number.isFinite(result.value.estimatedScoreLiftAvailable));
  });
});
