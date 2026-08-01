import { PILLAR_WEIGHT, type PillarKey } from '@/contracts/projections';

import {
  PILLAR_EXIT_COST,
  PILLAR_LABEL,
  SCORECARD_QUESTIONS,
  UNKNOWN_VALUE,
  type BandPoints,
  type ScorecardQuestion,
} from './questions';

/**
 * Scoring for the free 12-question scorecard.
 *
 * Pure functions over twelve self-reported answers. Nothing here reads a fact,
 * touches Supabase, or calls a model — it runs entirely in the browser and
 * writes nothing anywhere.
 *
 * It follows the real rules in `docs/score-spec.md` §6 exactly, with one
 * deliberate and disclosed relaxation:
 *
 *   - Metric points, band order and pillar weights: identical to the full
 *     scorer.
 *   - `pillar = Σ(points × weight) / Σ(available weight)`: identical.
 *   - Missing input is never scored as zero: identical. An unknown answer is
 *     removed from its pillar's denominator.
 *   - No overall score below 70 available pillar weight: identical.
 *   - **Relaxed:** the full scorer refuses to report a pillar until it knows at
 *     least 60% of that pillar's metric weight. Twelve questions cannot reach
 *     60% in most pillars, so the teaser reports a pillar from whatever it
 *     asked and publishes the coverage alongside it. `inputCoverage` on every
 *     pillar is the honest figure, and the result page shows it.
 *
 * Business math note (AGENTS.md rule 8): canonical business math lives in
 * `src/projections/**`. This is not canonical math — it never sees a fact, is
 * never persisted, and cannot move a real score. It is kept out of the React
 * components regardless.
 */

/** Question id → chosen option value. Absent means unanswered. */
export type ScorecardAnswers = Readonly<Record<string, string>>;

export interface ScorecardMetricResult {
  questionId: string;
  metricKey: string;
  metricWeight: number;
  /** `null` when unanswered or answered "I am not sure". */
  points: BandPoints | null;
  /** The label of the option the owner picked, for the result readout. */
  answerLabel: string | null;
}

export interface ScorecardPillarResult {
  pillarKey: PillarKey;
  label: string;
  /** The published pillar weight, out of 100. */
  publishedWeight: number;
  /** 0–100, or `null` when nothing in this pillar was answered. */
  points: number | null;
  available: boolean;
  /**
   * 0–100. The share of this pillar's real metric weight that the teaser both
   * asked about and received an answer for.
   */
  inputCoverage: number;
  /** 0–100. What the teaser asks about at all, answered or not. */
  askedCoverage: number;
  /** Weighted points lost: `(100 - points) × publishedWeight / 100`. */
  shortfall: number;
  exitCost: string;
  metrics: readonly ScorecardMetricResult[];
}

export interface ScorecardResult {
  answeredCount: number;
  unsureCount: number;
  questionCount: number;
  /** 0–100, or `null` when too little is known to publish one. */
  overall: number | null;
  /**
   * Always true. A twelve-question teaser is provisional by construction, even
   * when every pillar is available.
   */
  provisional: boolean;
  /** Sum of the published weights of the pillars that could be scored. */
  availablePillarWeight: number;
  /**
   * 0–100. Share of the *full* score's metric weight this result rests on.
   * Roughly 44 when every question is answered.
   */
  metricWeightCovered: number;
  pillars: readonly ScorecardPillarResult[];
  /** The three weakest pillars by weighted shortfall. Fewer if fewer scored. */
  atRisk: readonly ScorecardPillarResult[];
}

/** Every pillar key, in published weight order — the order the UI shows them. */
export const PILLAR_ORDER: readonly PillarKey[] = (
  Object.keys(PILLAR_WEIGHT) as PillarKey[]
).sort((a, b) => PILLAR_WEIGHT[b] - PILLAR_WEIGHT[a]);

function questionsForPillar(
  pillarKey: PillarKey,
): readonly ScorecardQuestion[] {
  return SCORECARD_QUESTIONS.filter(
    (question) => question.pillarKey === pillarKey,
  );
}

function pointsFor(
  question: ScorecardQuestion,
  answers: ScorecardAnswers,
): { points: BandPoints | null; label: string | null } {
  const chosen = answers[question.id];

  if (chosen === undefined || chosen === UNKNOWN_VALUE) {
    const option = question.options.find((item) => item.value === chosen);
    return { points: null, label: option?.label ?? null };
  }

  const option = question.options.find((item) => item.value === chosen);

  if (!option) return { points: null, label: null };

  return { points: option.points, label: option.label };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function scoreScorecard(answers: ScorecardAnswers): ScorecardResult {
  const pillars: ScorecardPillarResult[] = PILLAR_ORDER.map((pillarKey) => {
    const questions = questionsForPillar(pillarKey);

    const metrics: ScorecardMetricResult[] = questions.map((question) => {
      const { points, label } = pointsFor(question, answers);

      return {
        questionId: question.id,
        metricKey: question.metricKey,
        metricWeight: question.metricWeight,
        points,
        answerLabel: label,
      };
    });

    const askedWeight = metrics.reduce(
      (total, metric) => total + metric.metricWeight,
      0,
    );
    const answeredWeight = metrics.reduce(
      (total, metric) =>
        metric.points === null ? total : total + metric.metricWeight,
      0,
    );

    const weighted = metrics.reduce(
      (total, metric) =>
        metric.points === null
          ? total
          : total + metric.points * metric.metricWeight,
      0,
    );

    // Missing input is never a zero: the denominator is the answered weight.
    const points = answeredWeight > 0 ? round1(weighted / answeredWeight) : null;
    const publishedWeight = PILLAR_WEIGHT[pillarKey];

    return {
      pillarKey,
      label: PILLAR_LABEL[pillarKey],
      publishedWeight,
      points,
      available: points !== null,
      inputCoverage: answeredWeight,
      askedCoverage: askedWeight,
      shortfall:
        points === null ? 0 : round1(((100 - points) * publishedWeight) / 100),
      exitCost: PILLAR_EXIT_COST[pillarKey],
      metrics,
    };
  });

  const availablePillarWeight = pillars.reduce(
    (total, pillar) => (pillar.available ? total + pillar.publishedWeight : total),
    0,
  );

  const weightedPillarPoints = pillars.reduce(
    (total, pillar) =>
      pillar.points === null
        ? total
        : total + pillar.points * pillar.publishedWeight,
    0,
  );

  // The published rule: no overall score below 70 available pillar weight.
  const overall =
    availablePillarWeight >= 70
      ? round1(weightedPillarPoints / availablePillarWeight)
      : null;

  const metricWeightCovered = round1(
    pillars.reduce(
      (total, pillar) =>
        total + (pillar.publishedWeight * pillar.inputCoverage) / 100,
      0,
    ),
  );

  const answeredCount = SCORECARD_QUESTIONS.filter((question) => {
    const chosen = answers[question.id];
    return chosen !== undefined && chosen !== UNKNOWN_VALUE;
  }).length;

  const unsureCount = SCORECARD_QUESTIONS.filter(
    (question) => answers[question.id] === UNKNOWN_VALUE,
  ).length;

  const atRisk = pillars
    .filter((pillar) => pillar.available && pillar.shortfall > 0)
    .slice()
    .sort((a, b) => b.shortfall - a.shortfall)
    .slice(0, 3);

  return {
    answeredCount,
    unsureCount,
    questionCount: SCORECARD_QUESTIONS.length,
    overall,
    provisional: true,
    availablePillarWeight,
    metricWeightCovered,
    pillars,
    atRisk,
  };
}

/**
 * What share of the full score's metric weight twelve questions can reach at
 * best — about 44%. Computed, not asserted, so it stays true if a question
 * changes.
 */
export const MAX_METRIC_WEIGHT_COVERAGE: number = round1(
  PILLAR_ORDER.reduce((total, pillarKey) => {
    const asked = questionsForPillar(pillarKey).reduce(
      (sum, question) => sum + question.metricWeight,
      0,
    );
    return total + (PILLAR_WEIGHT[pillarKey] * asked) / 100;
  }, 0),
);

/** True once the owner has answered every question, "not sure" included. */
export function isComplete(answers: ScorecardAnswers): boolean {
  return SCORECARD_QUESTIONS.every(
    (question) => answers[question.id] !== undefined,
  );
}
