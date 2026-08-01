/**
 * The dashboard view model.
 *
 * This file describes WHAT the dashboard renders, never how a number was
 * arrived at. Every figure below is either a canonical fact or an output of a
 * projection typed in `src/contracts/projections.ts`. Nothing here computes a
 * business metric — see AGENTS.md rule 8.
 *
 * Two sources fill this model:
 *   - the authenticated dashboard, from `er_score_run` / `er_score_pillar` /
 *     `er_projection_result` and the org's own tables;
 *   - the public Cascade demo, from the `er_demo_read` RPC.
 *
 * Both render through the same components, so the demo cannot drift away from
 * the product.
 */

import type {
  EvidenceGrade,
  InterviewArc,
  WorkItemEffort,
  WorkItemHorizon,
  WorkItemStatus,
  WorkItemType,
} from '@/contracts/domain';
import type {
  EvidenceCompletenessOutput,
  GapRankingOutput,
  NormalizedSdeOutput,
  PillarKey,
  ReadinessScoreOutput,
  ValuationRangeOutput,
} from '@/contracts/projections';
import { PILLAR_WEIGHT } from '@/contracts/projections';

import type { TraceRecord } from './trace';

// ---------------------------------------------------------------------------
// Pillars
// ---------------------------------------------------------------------------

/** The eight pillars in published-weight order. Heaviest first. */
export const PILLAR_ORDER: readonly PillarKey[] = [
  'owner_dependency',
  'financial_hygiene',
  'revenue_quality',
  'customer_concentration',
  'team_succession',
  'documentation',
  'growth_story',
  'legal_cleanup',
];

/** Owner-facing names. No jargon: "owner dependency", not "key-man risk". */
export const PILLAR_LABEL: Record<PillarKey, string> = {
  owner_dependency: 'How much depends on you',
  financial_hygiene: 'How clean the books are',
  revenue_quality: 'How predictable the revenue is',
  customer_concentration: 'How spread out the customers are',
  team_succession: 'Whether the team can run it',
  documentation: 'What is written down',
  growth_story: 'Where the growth comes from',
  legal_cleanup: 'Legal and clean-up',
};

/** One sentence a buyer would recognise, written for the owner. */
export const PILLAR_QUESTION: Record<PillarKey, string> = {
  owner_dependency:
    'Does the business still work on Monday if you do not show up?',
  financial_hygiene:
    'Can a buyer and a lender verify the numbers you just gave them?',
  revenue_quality:
    'How much of next year is already spoken for, and how steady is it?',
  customer_concentration:
    'What happens to the business if the biggest customer leaves?',
  team_succession:
    'Is there somebody here who could run this, and will they stay?',
  documentation:
    'Could a stranger follow written instructions and do the work?',
  growth_story: 'Is there a reason to believe next year is bigger?',
  legal_cleanup:
    'What will a buyer’s lawyer find that you have not mentioned?',
};

const PILLAR_KEY_SET = new Set<string>(PILLAR_ORDER);

/** Narrow an untrusted route parameter to a pillar key. */
export function toPillarKey(value: string): PillarKey | null {
  return PILLAR_KEY_SET.has(value) ? (value as PillarKey) : null;
}

export function pillarWeight(key: PillarKey): number {
  return PILLAR_WEIGHT[key];
}

// ---------------------------------------------------------------------------
// Interview progress
// ---------------------------------------------------------------------------

export const ARC_ORDER: readonly InterviewArc[] = [
  'transferability',
  'diligence',
  'transaction',
];

export const ARC_LABEL: Record<InterviewArc, string> = {
  transferability: 'Transferability',
  diligence: 'Diligence',
  transaction: 'Transaction',
};

export const ARC_QUESTION: Record<InterviewArc, string> = {
  transferability:
    'Does this business still work on Monday if you do not show up?',
  diligence: 'Can a buyer and a lender verify what you just told me?',
  transaction:
    'What do you want out of this, and what will a buyer find that you have not mentioned?',
};

export interface DomainProgress {
  /** Taxonomy domain key, e.g. `owner_dependency`. */
  key: string;
  label: string;
  /** Coverage requirements that apply to this org. */
  applicable: number;
  satisfied: number;
  partial: number;
  disputed: number;
  missing: number;
}

export interface ArcProgress {
  arc: InterviewArc;
  applicable: number;
  satisfied: number;
  partial: number;
  disputed: number;
  missing: number;
  domains: readonly DomainProgress[];
}

export interface InterviewProgressModel {
  arcs: readonly ArcProgress[];
  /** The session a "resume" button should reopen, when one is open. */
  resume: {
    sessionId: string | null;
    href: string;
    label: string;
    /** Plain-language state, e.g. "Paused after 22 questions". */
    note: string | null;
  };
  /** Sittings so far, most recent first. */
  sittings: readonly {
    id: string;
    title: string;
    status: string;
    turnCount: number;
    startedAt: string;
    updatedAt: string;
  }[];
  openConflicts: number;
}

// ---------------------------------------------------------------------------
// Work items
// ---------------------------------------------------------------------------

export interface DashboardWorkItem {
  id: string;
  title: string;
  description: string | null;
  workType: WorkItemType;
  status: WorkItemStatus;
  /** 1 is the most urgent. Matches `er_work_item.priority`. */
  priority: number;
  effort: WorkItemEffort | null;
  horizon: WorkItemHorizon | null;
  /** Points of readiness score the projection expects this to return. */
  scoreLift: number | null;
  /** USD dollars. Scenario arithmetic from the projection, never a guess. */
  impactLow: number | null;
  impactHigh: number | null;
  dueDate: string | null;
  updatedAt: string;
  pillarKey: PillarKey | null;
  /** Where to go to do the work. */
  href: string | null;
  trace?: TraceRecord | null;
}

export const WORK_TYPE_LABEL: Record<WorkItemType, string> = {
  gap: 'Gap',
  cleanup: 'Clean-up',
  data_room: 'Data room',
  conflict: 'Conflicting answer',
  refresh: 'Needs refreshing',
  objection_fix: 'Buyer objection',
};

export const EFFORT_LABEL: Record<WorkItemEffort, string> = {
  small: 'An afternoon',
  medium: 'A few weeks',
  large: 'Months',
};

export const HORIZON_LABEL: Record<WorkItemHorizon, string> = {
  '90d': 'Next 90 days',
  '6mo': 'Within 6 months',
  '12mo': 'Within 12 months',
};

// ---------------------------------------------------------------------------
// Activity and freshness
// ---------------------------------------------------------------------------

export interface DashboardActivityEntry {
  id: string;
  occurredAt: string;
  title: string;
  description: string | null;
  actor: string | null;
  tone: 'neutral' | 'positive' | 'caution' | 'critical' | 'info';
}

/**
 * A thing that goes out of date. Staleness is derived on read from
 * `updatedAt` — there is no cron in this system, so nothing is ever marked
 * stale by a background job.
 */
export interface FreshnessSubject {
  id: string;
  label: string;
  /** What kind of record, in plain language: "Financial statements". */
  kind: string;
  updatedAt: string | null;
  /** Days after which a buyer would call this figure old. */
  staleAfterDays: number;
  href: string | null;
}

// ---------------------------------------------------------------------------
// Headline facts
// ---------------------------------------------------------------------------

export interface HeadlineFigure {
  key: string;
  label: string;
  /** Pre-formatted. `null` when the fact is genuinely not established. */
  display: string | null;
  sub?: string | null;
  grade?: EvidenceGrade | null;
  trace?: TraceRecord | null;
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

export interface DashboardOrg {
  id: string;
  name: string;
  slug: string;
}

export interface DashboardLinks {
  /** `/analysis/pillars` in the app, `/demo/pillars` in the demo. */
  pillarBase: string;
  readiness: string;
  interview: string;
  work: string;
  activity: string;
  priceGap: string;
  valuation: string;
  artifacts: string;
}

export interface DashboardModel {
  org: DashboardOrg;
  /** True for the public demo. Turns every write control into a disabled
   *  control with a written explanation, never a hidden one. */
  readOnly: boolean;
  links: DashboardLinks;

  /** Score and evidence completeness are separate, always. Never merged. */
  score: ReadinessScoreOutput | null;
  scoreComputedAt: string | null;
  evidence: EvidenceCompletenessOutput | null;

  gaps: GapRankingOutput | null;
  valuation: ValuationRangeOutput | null;
  sde: NormalizedSdeOutput | null;

  interview: InterviewProgressModel | null;
  workItems: readonly DashboardWorkItem[];
  activity: readonly DashboardActivityEntry[];
  freshness: readonly FreshnessSubject[];
  headline: readonly HeadlineFigure[];

  /** Provenance for the headline numbers, keyed by figure. */
  traces: {
    readiness?: TraceRecord | null;
    evidence?: TraceRecord | null;
    askingPrice?: TraceRecord | null;
    defensibleRange?: TraceRecord | null;
    pillars?: Partial<Record<PillarKey, TraceRecord>>;
  };

  /** Rendered when the org has produced nothing yet. */
  isEmpty: boolean;
}

/**
 * EMPTY / PARTIAL / FULL. Every screen has to handle all three, and the
 * difference is not cosmetic: a brand-new org must be told what will appear
 * and how long it takes, not shown a page of dashes.
 */
export type DashboardCompleteness = 'empty' | 'partial' | 'full';

export function dashboardCompleteness(
  model: DashboardModel,
): DashboardCompleteness {
  if (model.isEmpty) return 'empty';

  const scored =
    model.score !== null && model.score.readinessScore !== null;
  const settled = scored && model.score !== null && !model.score.provisional;

  return settled ? 'full' : 'partial';
}
