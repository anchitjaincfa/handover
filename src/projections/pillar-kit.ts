/**
 * Assembling a pillar out of banded metrics.
 *
 * `docs/score-spec.md` §6, "Calculation rules":
 *
 *   metric points ∈ {0,25,50,75,100}
 *   pillar = Σ(metric points × metric weight) / Σ(available metric weight)
 *
 * A pillar is unavailable below 60% known metric weight. Missing input is
 * never substituted with zero — it is removed from the denominator, which is
 * the whole point of the rule.
 */

import type { ScoreMetricKey } from '@/contracts/facts';
import type {
  MetricScore,
  PillarKey,
  PillarProjectionOutput,
} from '@/contracts/projections';
import { PILLAR_WEIGHT } from '@/contracts/projections';

import {
  metricDefinition,
  metricsForPillar,
  placeOnLadder,
  type BandPlacement,
  type MetricDefinition,
} from './bands';
import { round } from './math';

/** A pillar needs this share of its metric weight before it may be scored. */
export const PILLAR_AVAILABILITY_THRESHOLD = 0.6;

/** No overall score is emitted below this share of published pillar weight. */
export const OVERALL_AVAILABILITY_THRESHOLD = 0.7;

export interface MetricComputation {
  key: ScoreMetricKey;
  /** The derived figure, or `null` when the inputs are not there. */
  value: number | null;
  /** Fact ids that produced `value`. Empty when nothing was found. */
  factIds: readonly string[];
  /**
   * Taxonomy fact keys that were looked for and not found. Only meaningful
   * when `value` is `null`; ignored otherwise.
   */
  missingInputs?: readonly string[];
  /**
   * Overrides the generated sentence. Use it when the derivation needs
   * explaining — "banded from whether the books were ever reconciled",
   * not "22.5% is in the third band".
   */
  note?: string;
}

export interface MetricScoreDetail extends MetricScore {
  definition: MetricDefinition;
  /** Where the value sits on the ladder. `null` when unavailable. */
  placement: BandPlacement | null;
  missingInputs: string[];
  /** True when the metric could not be computed at all. */
  unavailable: boolean;
}

export interface PillarDetail extends PillarProjectionOutput {
  metrics: MetricScoreDetail[];
  usedFactIds: string[];
  missingFactKeys: string[];
  /** Share of metric weight that produced a value, 0–1. Same as inputCoverage. */
  knownMetricWeight: number;
  totalMetricWeight: number;
}

export const PILLAR_LABEL: Record<PillarKey, string> = {
  owner_dependency: 'Owner dependency',
  financial_hygiene: 'Financial hygiene',
  revenue_quality: 'Revenue quality',
  customer_concentration: 'Customer concentration',
  team_succession: 'Team and succession',
  documentation: 'Documentation and systems',
  growth_story: 'Growth story',
  legal_cleanup: 'Legal and clean-up',
};

export const PILLAR_QUESTION: Record<PillarKey, string> = {
  owner_dependency:
    'How much of this business is you, and what happens the day you stop turning up?',
  financial_hygiene:
    'Can a buyer and a lender believe the numbers without rebuilding them?',
  revenue_quality:
    'Will the revenue still be here next year, under someone else?',
  customer_concentration:
    'How much of the business walks out if one customer does?',
  team_succession:
    'Is there a team that can run this, and will they stay?',
  documentation:
    'Could a competent stranger run the operation from what is written down?',
  growth_story:
    'Is there upside a buyer can test, or only upside you can describe?',
  legal_cleanup:
    'Is there anything in the file that stops a closing or follows the buyer home?',
};

function formatMetricValue(
  value: number,
  definition: MetricDefinition,
): string {
  switch (definition.band.unit) {
    case 'percent':
      return `${round(value, 1)}%`;
    case 'hours':
      return `${round(value, 1)} hours a week`;
    case 'days':
      return `${round(value, 0)} days`;
    case 'years':
      return `${round(value, 1)} years`;
    case 'ratio':
      return round(value, 2).toFixed(2);
    case 'index':
      return String(round(value, 0));
    case 'count':
    default:
      return String(round(value, 0));
  }
}

function generatedRationale(
  definition: MetricDefinition,
  value: number | null,
  placement: BandPlacement | null,
): string {
  if (value === null || placement === null) {
    return 'Not established yet. This metric is left out of the pillar rather than counted as a zero.';
  }

  return `${formatMetricValue(value, definition)} — banded as “${placement.label}”, worth ${placement.points} of 100.`;
}

export function scoreMetric(
  computation: MetricComputation,
): MetricScoreDetail {
  const definition = metricDefinition(computation.key);
  const placement = placeOnLadder(definition.band, computation.value);
  const unavailable = placement === null;

  return {
    metricKey: definition.key,
    value: computation.value,
    points: placement?.points ?? null,
    weight: definition.weight,
    rationale:
      computation.note ??
      generatedRationale(definition, computation.value, placement),
    factIds: [...computation.factIds],
    definition,
    placement,
    missingInputs: unavailable
      ? [...(computation.missingInputs ?? definition.inputs)]
      : [],
    unavailable,
  };
}

/**
 * Build one pillar. `computations` must cover every metric the pillar owns —
 * pass `value: null` for the ones you could not derive, so the coverage
 * arithmetic sees the full denominator.
 */
export function assemblePillar(
  pillarKey: PillarKey,
  computations: readonly MetricComputation[],
): PillarDetail {
  const definitions = metricsForPillar(pillarKey);
  const supplied = new Map(
    computations.map((computation) => [computation.key, computation]),
  );

  const metrics = definitions.map((definition) =>
    scoreMetric(
      supplied.get(definition.key) ?? {
        key: definition.key,
        value: null,
        factIds: [],
      },
    ),
  );

  const totalMetricWeight = metrics.reduce(
    (total, metric) => total + metric.weight,
    0,
  );

  const scored = metrics.filter(
    (metric): metric is MetricScoreDetail & { points: number } =>
      metric.points !== null,
  );

  const knownWeight = scored.reduce(
    (total, metric) => total + metric.weight,
    0,
  );

  const inputCoverage =
    totalMetricWeight > 0 ? knownWeight / totalMetricWeight : 0;

  const available = inputCoverage >= PILLAR_AVAILABILITY_THRESHOLD;

  const points =
    available && knownWeight > 0
      ? round(
          scored.reduce(
            (total, metric) => total + metric.points * metric.weight,
            0,
          ) / knownWeight,
          1,
        )
      : null;

  const usedFactIds = [
    ...new Set(metrics.flatMap((metric) => metric.factIds)),
  ];

  const missingFactKeys = [
    ...new Set(metrics.flatMap((metric) => metric.missingInputs)),
  ];

  return {
    pillarKey,
    publishedWeight: PILLAR_WEIGHT[pillarKey],
    points,
    available,
    inputCoverage: round(inputCoverage, 4),
    rationale: pillarRationale(pillarKey, points, available, metrics, inputCoverage),
    metrics,
    usedFactIds,
    missingFactKeys,
    knownMetricWeight: knownWeight,
    totalMetricWeight,
  };
}

function pillarRationale(
  pillarKey: PillarKey,
  points: number | null,
  available: boolean,
  metrics: readonly MetricScoreDetail[],
  inputCoverage: number,
): string {
  const label = PILLAR_LABEL[pillarKey];

  if (!available) {
    const missing = metrics.filter((metric) => metric.unavailable);
    const names = missing
      .slice(0, 3)
      .map((metric) => metric.definition.label.toLowerCase());

    return `${label} is not scored yet. Only ${Math.round(inputCoverage * 100)}% of what this pillar measures has been answered, and the threshold is 60%. Still needed: ${
      names.length > 0 ? names.join(', ') : 'more answers'
    }${missing.length > 3 ? `, and ${missing.length - 3} more` : ''}.`;
  }

  const scored = metrics.filter((metric) => metric.points !== null);
  const weakest = [...scored].sort(
    (a, b) =>
      (a.points ?? 0) - (b.points ?? 0) ||
      b.weight - a.weight,
  )[0];

  const strongest = [...scored].sort(
    (a, b) => (b.points ?? 0) - (a.points ?? 0) || b.weight - a.weight,
  )[0];

  const coverageNote =
    inputCoverage < 1
      ? ` Based on ${Math.round(inputCoverage * 100)}% of this pillar's inputs; the rest are left out rather than counted as zero.`
      : '';

  if (!weakest || !strongest) {
    return `${label} scores ${points} out of 100.${coverageNote}`;
  }

  if (weakest.metricKey === strongest.metricKey) {
    return `${label} scores ${points} out of 100 on a single measure: ${weakest.definition.label.toLowerCase()}.${coverageNote}`;
  }

  return `${label} scores ${points} out of 100. Strongest: ${strongest.definition.label.toLowerCase()} at ${strongest.points}. Weakest: ${weakest.definition.label.toLowerCase()} at ${weakest.points}.${coverageNote}`;
}

/** Convenience: the pillars in published-weight order, heaviest first. */
export const PILLAR_ORDER: readonly PillarKey[] = (
  Object.keys(PILLAR_WEIGHT) as PillarKey[]
).sort((a, b) => PILLAR_WEIGHT[b] - PILLAR_WEIGHT[a]);
