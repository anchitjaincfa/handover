/**
 * Staleness, derived on read.
 *
 * There is no cron in this system. Nothing is ever marked stale by a
 * background job; a record's age is computed from `updated_at` at the moment
 * the page renders. That is a display derivation, not a business metric — it
 * says how old a record is, never what it is worth.
 */

import type { Tone } from '@/components/ui';

import type { FreshnessSubject } from './model';

export type StalenessLevel = 'unknown' | 'fresh' | 'aging' | 'stale';

export interface Staleness {
  level: StalenessLevel;
  /** Whole days since `updatedAt`. `null` when there is no timestamp. */
  ageDays: number | null;
  tone: Tone;
  /** Plain language, written for the owner. */
  message: string;
}

const DAY_MS = 86_400_000;

export function ageInDays(
  updatedAt: string | null | undefined,
  now: Date = new Date(),
): number | null {
  if (!updatedAt) return null;

  const then = new Date(updatedAt);
  if (Number.isNaN(then.getTime())) return null;

  return Math.max(0, Math.floor((now.getTime() - then.getTime()) / DAY_MS));
}

/**
 * `staleAfterDays` is the point at which a buyer would call the figure old.
 * Between 60% of that window and the window itself the record is "aging" —
 * worth a nudge, not a warning.
 */
export function deriveStaleness(
  updatedAt: string | null | undefined,
  staleAfterDays: number,
  now: Date = new Date(),
): Staleness {
  const ageDays = ageInDays(updatedAt, now);

  if (ageDays === null) {
    return {
      level: 'unknown',
      ageDays: null,
      tone: 'neutral',
      message: 'Never updated. A buyer will ask when this was last checked.',
    };
  }

  if (ageDays >= staleAfterDays) {
    return {
      level: 'stale',
      ageDays,
      tone: 'caution',
      message: `Last updated ${ageDays} days ago. Refresh it before you show this file to anyone.`,
    };
  }

  if (ageDays >= Math.round(staleAfterDays * 0.6)) {
    return {
      level: 'aging',
      ageDays,
      tone: 'info',
      message: `Last updated ${ageDays} days ago. It will be out of date in ${staleAfterDays - ageDays} days.`,
    };
  }

  return {
    level: 'fresh',
    ageDays,
    tone: 'positive',
    message: `Last updated ${ageDays} days ago.`,
  };
}

export interface FreshnessReading extends FreshnessSubject {
  staleness: Staleness;
}

/** Read every subject and sort the worst to the top. */
export function readFreshness(
  subjects: readonly FreshnessSubject[],
  now: Date = new Date(),
): readonly FreshnessReading[] {
  const rank: Record<StalenessLevel, number> = {
    stale: 0,
    unknown: 1,
    aging: 2,
    fresh: 3,
  };

  return subjects
    .map((subject) => ({
      ...subject,
      staleness: deriveStaleness(subject.updatedAt, subject.staleAfterDays, now),
    }))
    .sort((a, b) => {
      const byLevel = rank[a.staleness.level] - rank[b.staleness.level];
      if (byLevel !== 0) return byLevel;
      return (b.staleness.ageDays ?? 0) - (a.staleness.ageDays ?? 0);
    });
}

/** How many subjects a warning banner should shout about. */
export function countNeedingAttention(
  readings: readonly FreshnessReading[],
): number {
  return readings.filter(
    (reading) =>
      reading.staleness.level === 'stale' ||
      reading.staleness.level === 'unknown',
  ).length;
}

/** Conventional windows, so two screens never disagree about "old". */
export const STALE_AFTER_DAYS = {
  /** Interim statements go out of date fast in diligence. */
  financials: 100,
  /** A readiness score older than a quarter is a different business. */
  score: 90,
  /** Customer and contract records. */
  commercial: 180,
  /** Written procedures. */
  documentation: 365,
  /** Insurance, licences, permits. */
  compliance: 180,
  /** Generated documents: the playbook, the CIM, the objection pack. */
  artifacts: 90,
} as const;
