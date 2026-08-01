/**
 * Score-lift simulation.
 *
 * "Paper the top customer contract" → what does that actually do to the
 * score, and what is it worth?
 *
 * Two rules govern everything here:
 *
 * 1. **The score lift is recomputed, never estimated.** The metric is moved to
 *    a target band, the pillar and the overall score are re-run through the
 *    same arithmetic as the live score, and the difference is reported.
 *
 * 2. **The dollar figure is a scenario, not a valuation.** It is
 *    `normalized SDE × multiple delta`, and the multiple delta is derived from
 *    the recorded multiple band spread across the 0–100 readiness scale. That
 *    assumption is stated on every result. It is never an LLM guess, and when
 *    no multiple band has been recorded there is no dollar figure at all.
 */

import type { FactSnapshot, ScoreMetricKey } from '@/contracts/facts';
import type { PillarKey } from '@/contracts/projections';

import { metricDefinition, nextRungUp, type BandPoints } from './bands';
import { round } from './math';
import { computeNormalizedSde } from './money/sde';
import { computeValuationRange } from './money/valuation';
import {
  PILLAR_LABEL,
  PILLAR_AVAILABILITY_THRESHOLD,
  type MetricScoreDetail,
  type PillarDetail,
} from './pillar-kit';
import { aggregatePillars, type ReadinessScoreDetail } from './scorer';

export const SCORE_LIFT_VERSION = 1;

/**
 * The recorded multiple band is spread evenly across the 0–100 readiness
 * scale: one readiness point is worth `(high − low) / 100` of a turn on
 * defensible earnings. Stated on every scenario this produces.
 */
export const READINESS_POINTS_PER_BAND = 100;

export interface DollarScenario {
  /** Defensible SDE the multiple is applied to. */
  normalizedSde: number | null;
  multipleLow: number | null;
  multipleHigh: number | null;
  /** Turns of SDE this lift is worth, under the stated assumption. */
  multipleDelta: number | null;
  /** `normalizedSde × multipleDelta`. */
  valueDelta: number | null;
  assumptions: string[];
}

export interface ScoreLiftScenario {
  metricKey: ScoreMetricKey;
  metricLabel: string;
  pillarKey: PillarKey;
  pillarLabel: string;
  /** Null when the metric is currently unavailable. */
  fromPoints: BandPoints | null;
  toPoints: BandPoints;
  fromBandLabel: string | null;
  toBandLabel: string;
  pillarBefore: number | null;
  pillarAfter: number | null;
  pillarDelta: number | null;
  overallBefore: number | null;
  overallAfter: number | null;
  overallDelta: number | null;
  /** True when fixing this also makes an unavailable pillar scoreable. */
  unlocksPillar: boolean;
  whatToDo: string;
  dollars: DollarScenario;
}

/** A pillar recomputed with one metric's points overridden. */
function withMetricPoints(
  pillar: PillarDetail,
  metricKey: ScoreMetricKey,
  points: BandPoints,
): PillarDetail {
  const metrics: MetricScoreDetail[] = pillar.metrics.map((metric) =>
    metric.metricKey === metricKey
      ? { ...metric, points, unavailable: false }
      : metric,
  );

  const totalMetricWeight = metrics.reduce(
    (total, metric) => total + metric.weight,
    0,
  );

  const scored = metrics.filter(
    (metric): metric is MetricScoreDetail & { points: number } =>
      metric.points !== null,
  );

  const knownWeight = scored.reduce((total, metric) => total + metric.weight, 0);

  const inputCoverage =
    totalMetricWeight > 0 ? knownWeight / totalMetricWeight : 0;

  const available = inputCoverage >= PILLAR_AVAILABILITY_THRESHOLD;

  const recomputed =
    available && knownWeight > 0
      ? round(
          scored.reduce(
            (total, metric) => total + metric.points * metric.weight,
            0,
          ) / knownWeight,
          1,
        )
      : null;

  return {
    ...pillar,
    metrics,
    points: recomputed,
    available,
    inputCoverage: round(inputCoverage, 4),
    knownMetricWeight: knownWeight,
  };
}

function dollarScenario(
  snapshot: FactSnapshot,
  overallDelta: number | null,
): DollarScenario {
  const sde = computeNormalizedSde(snapshot);
  const valuation = computeValuationRange(snapshot);

  const normalizedSde = sde.value.defensibleSde;
  const { multipleLow, multipleHigh, hasMultipleBand } = valuation.value;

  const assumptions: string[] = [];

  if (!hasMultipleBand) {
    assumptions.push(
      'No multiple band has been recorded for this business, so no dollar figure is shown. A dollar figure without a sourced multiple would be a guess.',
    );
    return {
      normalizedSde,
      multipleLow: null,
      multipleHigh: null,
      multipleDelta: null,
      valueDelta: null,
      assumptions,
    };
  }

  if (normalizedSde === null) {
    assumptions.push(
      'Defensible earnings have not been established, so there is nothing to apply a multiple to.',
    );
    return {
      normalizedSde: null,
      multipleLow,
      multipleHigh,
      multipleDelta: null,
      valueDelta: null,
      assumptions,
    };
  }

  if (overallDelta === null || overallDelta === 0) {
    assumptions.push(
      'This change does not move the published score, so no value is attributed to it here. That does not make it worthless — it may still remove an objection.',
    );
    return {
      normalizedSde,
      multipleLow,
      multipleHigh,
      multipleDelta: 0,
      valueDelta: 0,
      assumptions,
    };
  }

  const perPoint = (multipleHigh - multipleLow) / READINESS_POINTS_PER_BAND;
  const multipleDelta = round(perPoint * overallDelta, 4);
  const valueDelta = round(normalizedSde * multipleDelta, 2);

  assumptions.push(
    `Defensible earnings of ${formatUsd(normalizedSde)} — not the seller-presented figure.`,
    `Recorded multiple band of ${multipleLow}x to ${multipleHigh}x, spread evenly across the 0–100 readiness scale. That makes one readiness point worth ${round(perPoint, 4)} of a turn.`,
    `${overallDelta > 0 ? '+' : ''}${overallDelta} readiness points × ${round(perPoint, 4)} turns = ${multipleDelta}x on ${formatUsd(normalizedSde)}.`,
    'A scenario, not an appraisal. A real buyer moves in bigger steps than this and for reasons that are not all on a scorecard.',
  );

  return {
    normalizedSde,
    multipleLow,
    multipleHigh,
    multipleDelta,
    valueDelta,
    assumptions,
  };
}

/**
 * Simulate moving one metric to a target band. Defaults to the next rung up,
 * which is the honest unit of progress: a single piece of work rarely takes a
 * metric from the bottom to the top.
 */
export function simulateMetricLift(
  snapshot: FactSnapshot,
  score: ReadinessScoreDetail,
  metricKey: ScoreMetricKey,
  targetPoints?: BandPoints,
): ScoreLiftScenario | null {
  const definition = metricDefinition(metricKey);

  const pillar = score.pillars.find(
    (candidate) => candidate.pillarKey === definition.pillar,
  );
  if (!pillar) return null;

  const metric = pillar.metrics.find(
    (candidate) => candidate.metricKey === metricKey,
  );
  if (!metric) return null;

  const current = metric.points;

  /**
   * An unscored metric is treated as moving to the target from nothing: the
   * lift is the difference the answer makes, which is exactly what an owner
   * wants to know before they go and find it.
   */
  const target =
    targetPoints ??
    (current === null
      ? 50
      : (nextRungUp(definition.band, current)?.points ?? null));

  if (target === null) return null;
  if (current !== null && target <= current) return null;

  const after = withMetricPoints(pillar, metricKey, target);

  const pillarsAfter = score.pillars.map((candidate) =>
    candidate.pillarKey === pillar.pillarKey ? after : candidate,
  );

  const aggregateAfter = aggregatePillars(pillarsAfter);

  const overallBefore = score.readinessScore;
  const overallAfter = aggregateAfter.readinessScore;

  const overallDelta =
    overallBefore !== null && overallAfter !== null
      ? round(overallAfter - overallBefore, 1)
      : null;

  const targetRung = definition.band.rungs.find(
    (rung) => rung.points === target,
  );

  return {
    metricKey,
    metricLabel: definition.label,
    pillarKey: definition.pillar,
    pillarLabel: PILLAR_LABEL[definition.pillar],
    fromPoints: current,
    toPoints: target,
    fromBandLabel: metric.placement?.label ?? null,
    toBandLabel: targetRung?.label ?? `${target} points`,
    pillarBefore: pillar.points,
    pillarAfter: after.points,
    pillarDelta:
      pillar.points !== null && after.points !== null
        ? round(after.points - pillar.points, 1)
        : null,
    overallBefore,
    overallAfter,
    overallDelta,
    unlocksPillar: !pillar.available && after.available,
    whatToDo: definition.improvement,
    dollars: dollarScenario(snapshot, overallDelta),
  };
}

/**
 * Every lift available right now, best first. This is the honest answer to
 * "what should I do next" — the arithmetic decides the order, not an opinion.
 */
export function simulateAllLifts(
  snapshot: FactSnapshot,
  score: ReadinessScoreDetail,
): ScoreLiftScenario[] {
  const scenarios: ScoreLiftScenario[] = [];

  for (const pillar of score.pillars) {
    for (const metric of pillar.metrics) {
      const scenario = simulateMetricLift(snapshot, score, metric.metricKey);
      if (scenario) scenarios.push(scenario);
    }
  }

  return scenarios.sort(
    (a, b) =>
      (b.overallDelta ?? 0) - (a.overallDelta ?? 0) ||
      (b.dollars.valueDelta ?? 0) - (a.dollars.valueDelta ?? 0) ||
      (b.pillarDelta ?? 0) - (a.pillarDelta ?? 0),
  );
}

/**
 * The lift from a named piece of work. A work item carries a `sourceType` and
 * `sourceId`; where the source names a score metric, the scenario is real
 * arithmetic. Where it does not, the caller gets `null` and should show the
 * work item's stored estimate instead of inventing one.
 */
export function simulateWorkItemLift(
  snapshot: FactSnapshot,
  score: ReadinessScoreDetail,
  metricKey: string | null,
): ScoreLiftScenario | null {
  if (!metricKey) return null;

  try {
    return simulateMetricLift(snapshot, score, metricKey as ScoreMetricKey);
  } catch {
    // An unrecognised metric key is a data problem, not a crash.
    return null;
  }
}

function formatUsd(amount: number): string {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}
