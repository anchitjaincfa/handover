/**
 * `score.readiness` — the eight pillars, and the one number on the front page.
 *
 * `docs/score-spec.md` §6:
 *
 *   overall = Σ(available pillar score × published weight)
 *           / Σ(available published weight)
 *
 *   - No overall score is emitted below 70 points of available pillar weight.
 *   - It is labelled `provisional` until available pillar weight reaches 100.
 *   - Missing input is never substituted with zero.
 *
 * `docs/DECISIONS.md` D3: never tune a calculation to reach a headline number.
 * Whatever the bands produce is the answer.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  PillarKey,
  ProjectionResult,
  ReadinessScoreOutput,
} from '@/contracts/projections';
import { PILLAR_WEIGHT } from '@/contracts/projections';

import { round } from './math';
import {
  OVERALL_AVAILABILITY_THRESHOLD,
  PILLAR_LABEL,
  type PillarDetail,
} from './pillar-kit';
import { computeCustomerConcentration } from './pillars/customer-concentration';
import { computeDocumentationCoverage } from './pillars/documentation-coverage';
import { computeFinancialHygiene } from './pillars/financial-hygiene';
import { computeGrowthStory } from './pillars/growth-story';
import { computeLegalCleanliness } from './pillars/legal-cleanliness';
import { computeOwnerDependency } from './pillars/owner-dependency';
import { computeRevenuePredictability } from './pillars/revenue-predictability';
import { computeTeamSuccession } from './pillars/team-succession';
import { computeEvidenceCompleteness } from './evidence';

export const READINESS_SCORE_VERSION = 1;

/** Total published pillar weight. Always 100. */
export const TOTAL_PILLAR_WEIGHT = Object.values(PILLAR_WEIGHT).reduce(
  (total, weight) => total + weight,
  0,
);

export interface PillarBundle {
  owner_dependency: ReturnType<typeof computeOwnerDependency>;
  financial_hygiene: ReturnType<typeof computeFinancialHygiene>;
  revenue_quality: ReturnType<typeof computeRevenuePredictability>;
  customer_concentration: ReturnType<typeof computeCustomerConcentration>;
  team_succession: ReturnType<typeof computeTeamSuccession>;
  documentation: ReturnType<typeof computeDocumentationCoverage>;
  growth_story: ReturnType<typeof computeGrowthStory>;
  legal_cleanup: ReturnType<typeof computeLegalCleanliness>;
}

export interface ReadinessScoreDetail extends ReadinessScoreOutput {
  pillars: PillarDetail[];
  /** Sum of the published weights of the pillars that could be scored. */
  availableWeight: number;
  /** Why no score is shown, when none is shown. */
  suppressionReason: string | null;
  /** Plain-language reading, written for the owner. */
  headline: string;
  /** The three heaviest drags on the score, by weighted points lost. */
  biggestDrags: {
    pillarKey: PillarKey;
    label: string;
    points: number;
    weight: number;
    weightedPointsLost: number;
  }[];
  unavailablePillars: PillarKey[];
  bundle: PillarBundle;
}

export function computeAllPillars(snapshot: FactSnapshot): PillarBundle {
  return {
    owner_dependency: computeOwnerDependency(snapshot),
    financial_hygiene: computeFinancialHygiene(snapshot),
    revenue_quality: computeRevenuePredictability(snapshot),
    customer_concentration: computeCustomerConcentration(snapshot),
    team_succession: computeTeamSuccession(snapshot),
    documentation: computeDocumentationCoverage(snapshot),
    growth_story: computeGrowthStory(snapshot),
    legal_cleanup: computeLegalCleanliness(snapshot),
  };
}

/**
 * Combine already-computed pillars into an overall score. Split out from
 * `computeReadinessScore` so the score-lift simulator can re-run the
 * aggregation over a modified pillar set without recomputing every metric.
 */
export function aggregatePillars(pillars: readonly PillarDetail[]): {
  readinessScore: number | null;
  availableWeight: number;
  provisional: boolean;
  suppressionReason: string | null;
} {
  const availablePillars = pillars.filter(
    (pillar): pillar is PillarDetail & { points: number } =>
      pillar.available && pillar.points !== null,
  );

  const availableWeight = availablePillars.reduce(
    (total, pillar) => total + pillar.publishedWeight,
    0,
  );

  if (availableWeight < OVERALL_AVAILABILITY_THRESHOLD * TOTAL_PILLAR_WEIGHT) {
    const missing = pillars
      .filter((pillar) => !pillar.available)
      .map((pillar) => PILLAR_LABEL[pillar.pillarKey].toLowerCase());

    return {
      readinessScore: null,
      availableWeight,
      provisional: true,
      suppressionReason:
        pillars.length === 0
          ? 'Nothing has been answered yet, so there is nothing to score.'
          : `Only ${availableWeight} of 100 points of the score can be worked out so far, and we do not publish a number below 70. Still to answer: ${missing.join(', ')}.`,
    };
  }

  const weighted = availablePillars.reduce(
    (total, pillar) => total + pillar.points * pillar.publishedWeight,
    0,
  );

  return {
    readinessScore: round(weighted / availableWeight, 1),
    availableWeight,
    provisional: availableWeight < TOTAL_PILLAR_WEIGHT,
    suppressionReason: null,
  };
}

function headlineFor(
  score: number | null,
  provisional: boolean,
  availableWeight: number,
): string {
  if (score === null) {
    return 'Not enough answered yet to put a number on it.';
  }

  const band =
    score >= 85
      ? 'This business is close to being handed over as it stands. A buyer would find the file in good order.'
      : score >= 70
        ? 'This is a sellable business with a short list of things to fix first. The work is worth doing before you go to market, not after.'
        : score >= 50
          ? 'Sellable, but not on your terms. The business will find a buyer; the buyer will set the price, the structure and how long you stay.'
          : score >= 35
            ? 'There is significant work to do. As things stand, most buyers would either walk or price the risk hard.'
            : 'Not ready to sell. The business may work well; it does not currently transfer.';

  const caveat = provisional
    ? ` This is provisional — ${availableWeight} of 100 points of the score have been established so far, and the rest are left out rather than counted against you.`
    : '';

  return `${band}${caveat}`;
}

export function computeReadinessScore(
  snapshot: FactSnapshot,
): ProjectionResult<ReadinessScoreDetail> {
  const bundle = computeAllPillars(snapshot);

  const pillars: PillarDetail[] = [
    bundle.owner_dependency.value,
    bundle.financial_hygiene.value,
    bundle.revenue_quality.value,
    bundle.customer_concentration.value,
    bundle.team_succession.value,
    bundle.documentation.value,
    bundle.growth_story.value,
    bundle.legal_cleanup.value,
  ];

  const aggregate = aggregatePillars(pillars);
  const evidence = computeEvidenceCompleteness(snapshot);

  const biggestDrags = pillars
    .filter(
      (pillar): pillar is PillarDetail & { points: number } =>
        pillar.available && pillar.points !== null,
    )
    .map((pillar) => ({
      pillarKey: pillar.pillarKey,
      label: PILLAR_LABEL[pillar.pillarKey],
      points: pillar.points,
      weight: pillar.publishedWeight,
      weightedPointsLost: round(
        ((100 - pillar.points) * pillar.publishedWeight) / 100,
        2,
      ),
    }))
    .sort((a, b) => b.weightedPointsLost - a.weightedPointsLost)
    .slice(0, 3);

  const value: ReadinessScoreDetail = {
    readinessScore: aggregate.readinessScore,
    evidenceCompleteness: evidence.value.percentage,
    availableWeight: aggregate.availableWeight,
    provisional: aggregate.provisional,
    suppressionReason: aggregate.suppressionReason,
    pillars,
    headline: headlineFor(
      aggregate.readinessScore,
      aggregate.provisional,
      aggregate.availableWeight,
    ),
    biggestDrags,
    unavailablePillars: pillars
      .filter((pillar) => !pillar.available)
      .map((pillar) => pillar.pillarKey),
    bundle,
  };

  return {
    value,
    usedFactIds: [
      ...new Set(pillars.flatMap((pillar) => pillar.usedFactIds)),
    ],
    missingFactKeys: [
      ...new Set(pillars.flatMap((pillar) => pillar.missingFactKeys)),
    ],
  };
}
