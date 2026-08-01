/**
 * Interview coverage bookkeeping.
 *
 * This is agenda progress — how much of the 88-requirement question list has
 * been answered — and nothing else. It is NOT the readiness score and NOT
 * evidence completeness; both of those are projections over the fact snapshot
 * and live in `src/projections/**`. Nothing here computes a business metric.
 */

import type { InterviewArc } from '@/contracts/domain';
import {
  ARC_META,
  ARC_ORDER,
  DOMAIN_META,
  INTERVIEW_CAPS,
  domainLabel,
} from '@/features/interview/constants';
import type {
  ArcProgressView,
  CoverageSnapshot,
  DomainProgressView,
  RequirementView,
} from '@/features/interview/types';

/** How much of a requirement counts as covered, by state. */
const STATE_FACTOR: Record<RequirementView['state'], number> = {
  missing: 0,
  partial: 0.75,
  satisfied: 1,
  disputed: 0.25,
  not_applicable: 0,
};

function coverageOf(requirement: RequirementView): number {
  if (requirement.state === 'not_applicable') return 1;

  // Prefer the recorded coverage; fall back to the state's nominal factor.
  const recorded = Number.isFinite(requirement.coverage)
    ? requirement.coverage
    : 0;

  return Math.max(0, Math.min(1, recorded || STATE_FACTOR[requirement.state]));
}

function weightedPct(requirements: readonly RequirementView[]): number {
  const applicable = requirements.filter(
    (requirement) => requirement.state !== 'not_applicable',
  );

  if (applicable.length === 0) return 0;

  const totalWeight = applicable.reduce(
    (sum, requirement) => sum + requirement.importance,
    0,
  );

  if (totalWeight === 0) return 0;

  const covered = applicable.reduce(
    (sum, requirement) =>
      sum + requirement.importance * coverageOf(requirement),
    0,
  );

  return Math.round((covered / totalWeight) * 1000) / 10;
}

export function buildDomainProgress(
  requirements: readonly RequirementView[],
  domainTurnCounts: Readonly<Record<string, number>>,
): DomainProgressView[] {
  const byDomain = new Map<string, RequirementView[]>();

  for (const requirement of requirements) {
    const bucket = byDomain.get(requirement.domain);
    if (bucket) bucket.push(requirement);
    else byDomain.set(requirement.domain, [requirement]);
  }

  return [...byDomain.entries()].map(([domain, entries]) => ({
    domain,
    label: domainLabel(domain),
    arc: DOMAIN_META[domain]?.arc ?? entries[0].arc,
    total: entries.length,
    satisfied: entries.filter((entry) => entry.state === 'satisfied').length,
    partial: entries.filter((entry) => entry.state === 'partial').length,
    disputed: entries.filter((entry) => entry.state === 'disputed').length,
    coveragePct: weightedPct(entries),
    turnsSpent: domainTurnCounts[domain] ?? 0,
  }));
}

export function buildCoverage(
  requirements: readonly RequirementView[],
  domainTurnCounts: Readonly<Record<string, number>> = {},
): CoverageSnapshot {
  const domains = buildDomainProgress(requirements, domainTurnCounts);

  const arcs: ArcProgressView[] = ARC_ORDER.map((arc: InterviewArc) => {
    const arcRequirements = requirements.filter(
      (requirement) => requirement.arc === arc,
    );

    const arcDomains = ARC_META[arc].domains
      .map((domain) => domains.find((entry) => entry.domain === domain))
      .filter((entry): entry is DomainProgressView => entry !== undefined);

    return {
      arc,
      label: ARC_META[arc].label,
      question: ARC_META[arc].question,
      coveragePct: weightedPct(arcRequirements),
      domains: arcDomains,
    };
  }).filter((entry) => entry.domains.length > 0);

  return {
    totalRequirements: requirements.length,
    satisfied: requirements.filter((entry) => entry.state === 'satisfied')
      .length,
    partial: requirements.filter((entry) => entry.state === 'partial').length,
    missing: requirements.filter((entry) => entry.state === 'missing').length,
    disputed: requirements.filter((entry) => entry.state === 'disputed').length,
    notApplicable: requirements.filter(
      (entry) => entry.state === 'not_applicable',
    ).length,
    coveragePct: weightedPct(requirements),
    arcs,
  };
}

/**
 * A plain-language estimate of what is left, in whole minutes.
 *
 * One remaining requirement is roughly one turn. The session turn cap trims
 * the estimate, because the interview will stop there regardless.
 */
export function estimateMinutesRemaining(
  requirements: readonly RequirementView[],
  turnCount: number,
): number {
  const outstanding = requirements.filter(
    (requirement) =>
      requirement.state !== 'satisfied' &&
      requirement.state !== 'not_applicable' &&
      requirement.timesAsked < INTERVIEW_CAPS.maxAsksPerIntent,
  ).length;

  const turnsLeftInSession = Math.max(
    0,
    INTERVIEW_CAPS.maxTurnsPerSession - turnCount,
  );

  const turns = Math.min(outstanding, turnsLeftInSession);

  return Math.round((turns * INTERVIEW_CAPS.secondsPerTurnEstimate) / 60);
}

/** "18 minutes left" / "About an hour left" / "Almost done". */
export function formatMinutesRemaining(minutes: number): string {
  if (minutes <= 0) return 'Almost done';
  if (minutes < 2) return 'About a minute left';
  if (minutes < 55) return `About ${minutes} minutes left`;

  const hours = Math.round(minutes / 30) / 2;

  return hours === 1
    ? 'About an hour left'
    : `About ${hours.toFixed(1).replace(/\.0$/, '')} hours left`;
}

export function formatElapsed(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;

  return `${minutes}:${`${rest}`.padStart(2, '0')}`;
}
