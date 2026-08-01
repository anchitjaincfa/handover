/**
 * `evidence.completeness` — how much we actually know, and how well it is
 * supported.
 *
 * This is deliberately NOT the readiness score, and the two are never merged.
 * Merging them would reward an owner for inventing answers and punish an
 * honest "I don't know".
 *
 * `docs/score-spec.md` §6, "Evidence completeness":
 *
 *   evidence_completeness =
 *     100 × Σ(weight × coverage × evidence × freshness)
 *         / Σ(weight for applicable requirements)
 *
 * with `requirement_weight = importance`.
 */

import type { EvidenceGrade } from '@/contracts/domain';
import { EVIDENCE_GRADE_WEIGHT } from '@/contracts/facts';
import type { FactSnapshot } from '@/contracts/facts';
import type {
  EvidenceCompletenessOutput,
  ProjectionResult,
} from '@/contracts/projections';

import { monthsBetween, roundOrNull } from './math';
import {
  ledger,
  type CoverageRequirementRecord,
  type RequirementStateRecord,
  type RequirementStatus,
} from './snapshot';

export const EVIDENCE_COMPLETENESS_VERSION = 1;

/** `docs/score-spec.md` §6, coverage factors. */
export function coverageFactor(
  status: RequirementStatus,
  coverage: number,
): number {
  switch (status) {
    case 'satisfied':
      return 1;
    case 'partial':
      return Math.min(Math.max(coverage, 0), 0.75);
    case 'disputed':
      return Math.min(Math.max(coverage, 0), 1) * 0.25;
    case 'missing':
    case 'not_applicable':
    default:
      return 0;
  }
}

/** `docs/score-spec.md` §6, freshness factors. */
export function freshnessFactor(ageMonths: number | null): number {
  if (ageMonths === null) return 0.5;
  if (ageMonths <= 12) return 1;
  if (ageMonths <= 24) return 0.75;
  return 0.5;
}

export interface RequirementScore {
  requirementId: string;
  intentKey: string;
  domain: string;
  label: string;
  importance: number;
  status: RequirementStatus;
  coverage: number;
  coverageFactor: number;
  evidenceGrade: EvidenceGrade | null;
  evidenceFactor: number;
  /** 1 when the requirement is not date-sensitive. */
  freshnessFactor: number;
  ageMonths: number | null;
  weightedContribution: number;
  factKey: string | null;
}

export interface EvidenceCompletenessDetail
  extends EvidenceCompletenessOutput {
  requirements: RequirementScore[];
  weakRequirements: RequirementScore[];
  strongRequirements: RequirementScore[];
  applicableWeight: number;
  earnedWeight: number;
  hasRequirements: boolean;
}

const EMPTY_BY_GRADE: Record<EvidenceGrade, number> = {
  owner_stated: 0,
  collaborator_stated: 0,
  document_supported: 0,
  third_party_verified: 0,
};

export function computeEvidenceCompleteness(
  snapshot: FactSnapshot,
): ProjectionResult<EvidenceCompletenessDetail> {
  const { requirements, requirementStates } = ledger(snapshot);

  const active = requirements.filter((requirement) => requirement.active);

  const stateByRequirement = new Map<string, RequirementStateRecord>();

  for (const state of requirementStates) {
    const existing = stateByRequirement.get(state.requirementId);
    // Keep the strongest state when several entities answer one requirement.
    if (
      !existing ||
      coverageFactor(state.status, state.coverage) >
        coverageFactor(existing.status, existing.coverage)
    ) {
      stateByRequirement.set(state.requirementId, state);
    }
  }

  const cutoff = snapshot.cutoff.slice(0, 10);

  const scores: RequirementScore[] = [];

  const byGrade: Record<EvidenceGrade, number> = { ...EMPTY_BY_GRADE };
  const byState = {
    missing: 0,
    partial: 0,
    satisfied: 0,
    disputed: 0,
  };

  for (const requirement of active) {
    const state = stateByRequirement.get(requirement.id);
    const status: RequirementStatus = state?.status ?? 'missing';

    if (status === 'not_applicable') continue;

    byState[status] += 1;

    const coverage = state?.coverage ?? 0;
    const covFactor = coverageFactor(status, coverage);

    const grade = state?.bestEvidenceGrade ?? null;
    if (grade) byGrade[grade] += 1;

    /**
     * A requirement is date-sensitive when the supporting facts carry an
     * `as_of_date`. Nothing else in the schema says which requirements age,
     * and inventing a list would be worse than reading the data.
     */
    const supporting = requirement.factKey
      ? snapshot.all(requirement.factKey)
      : [];

    const dated = supporting
      .map((fact) => fact.asOfDate)
      .filter((date): date is string => Boolean(date))
      .sort()
      .reverse();

    const dateSensitive = supporting.length > 0 && dated.length > 0;

    const ageMonths = dateSensitive ? monthsBetween(dated[0], cutoff) : null;

    const freshness = dateSensitive ? freshnessFactor(ageMonths) : 1;

    /**
     * A disputed supporting fact cannot contribute more than 0.25
     * (`docs/score-spec.md` §6).
     */
    const disputed = supporting.some((fact) => fact.status === 'disputed');

    const rawEvidence = grade ? EVIDENCE_GRADE_WEIGHT[grade] : 0;
    const evidence = disputed ? Math.min(rawEvidence, 0.25) : rawEvidence;

    const contribution =
      requirement.importance * covFactor * evidence * freshness;

    scores.push({
      requirementId: requirement.id,
      intentKey: requirement.intentKey,
      domain: requirement.domain,
      label: requirement.label ?? requirement.intentKey,
      importance: requirement.importance,
      status,
      coverage,
      coverageFactor: roundOrNull(covFactor, 4) ?? 0,
      evidenceGrade: grade,
      evidenceFactor: roundOrNull(evidence, 4) ?? 0,
      freshnessFactor: freshness,
      ageMonths,
      weightedContribution: roundOrNull(contribution, 4) ?? 0,
      factKey: requirement.factKey,
    });
  }

  const applicableWeight = scores.reduce(
    (total, score) => total + score.importance,
    0,
  );

  const earnedWeight = scores.reduce(
    (total, score) => total + score.weightedContribution,
    0,
  );

  const percentage =
    applicableWeight > 0
      ? (roundOrNull((earnedWeight / applicableWeight) * 100, 1) ?? 0)
      : 0;

  /**
   * Weakest first, by how much weight is being left on the table: a high
   * importance requirement with a low factor is worth more attention than a
   * low importance one with none.
   */
  const shortfall = (score: RequirementScore) =>
    score.importance - score.weightedContribution;

  const ranked = [...scores].sort(
    (a, b) => shortfall(b) - shortfall(a) || b.importance - a.importance,
  );

  const value: EvidenceCompletenessDetail = {
    percentage,
    numerator: roundOrNull(earnedWeight, 2) ?? 0,
    denominator: applicableWeight,
    applicableRequirementCount: scores.length,
    byGrade,
    byState,
    weakRequirements: ranked.slice(0, 12),
    requirements: scores,
    strongRequirements: [...scores]
      .sort((a, b) => b.weightedContribution - a.weightedContribution)
      .slice(0, 8),
    applicableWeight,
    earnedWeight: roundOrNull(earnedWeight, 2) ?? 0,
    hasRequirements: scores.length > 0,
  };

  return {
    value,
    usedFactIds: [],
    missingFactKeys: scores
      .filter((score) => score.status === 'missing' && score.factKey)
      .map((score) => score.factKey as string),
  };
}

/** Requirement rows grouped by domain, for the coverage view. */
export function requirementsByDomain(
  scores: readonly RequirementScore[],
): { domain: string; requirements: RequirementScore[]; percentage: number }[] {
  const groups = new Map<string, RequirementScore[]>();

  for (const score of scores) {
    const bucket = groups.get(score.domain);
    if (bucket) bucket.push(score);
    else groups.set(score.domain, [score]);
  }

  return [...groups.entries()]
    .map(([domain, group]) => {
      const weight = group.reduce((total, score) => total + score.importance, 0);
      const earned = group.reduce(
        (total, score) => total + score.weightedContribution,
        0,
      );

      return {
        domain,
        requirements: group.sort((a, b) => b.importance - a.importance),
        percentage: weight > 0 ? (roundOrNull((earned / weight) * 100, 1) ?? 0) : 0,
      };
    })
    .sort((a, b) => a.percentage - b.percentage);
}

export type { CoverageRequirementRecord };
