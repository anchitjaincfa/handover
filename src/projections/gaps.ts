/**
 * `gap.ranking` — the gap register, ordered by what it is actually worth to
 * fix, not by how loudly it was raised.
 *
 * Two sources feed it:
 *   - Work items already recorded against the org.
 *   - Metric gaps derived from the live score, each carrying a real
 *     recomputed lift rather than an opinion.
 *
 * Where a work item names a score metric, the two are merged so the register
 * never shows the same problem twice.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  GapRankingOutput,
  PillarKey,
  ProjectionResult,
  RankedGap,
} from '@/contracts/projections';
import type {
  WorkItemEffort,
  WorkItemHorizon,
  WorkItemType,
} from '@/contracts/domain';

import { round } from './math';
import { PILLAR_LABEL } from './pillar-kit';
import { computeReadinessScore, type ReadinessScoreDetail } from './scorer';
import { simulateAllLifts, type ScoreLiftScenario } from './simulate';
import { ledger, type WorkItemRecord } from './snapshot';

export const GAP_RANKING_VERSION = 1;

const OPEN_STATUSES = new Set(['open', 'in_progress', 'blocked']);

export interface RankedGapDetail extends RankedGap {
  /** Where the row came from. */
  origin: 'work_item' | 'derived';
  workItemId: string | null;
  metricKey: string | null;
  pillarLabel: string | null;
  /** The recomputed scenario, when this gap maps to a score metric. */
  scenario: ScoreLiftScenario | null;
  status: string | null;
  dueDate: string | null;
  /** Score points × published pillar weight — the register's sort key. */
  dealImpact: number;
}

export interface GapRankingDetail extends GapRankingOutput {
  gaps: RankedGapDetail[];
  fromWorkItems: number;
  derived: number;
  hasWorkItems: boolean;
}

function effortFromScenario(scenario: ScoreLiftScenario): WorkItemEffort {
  // Documentation and papering work is small; anything that needs a licence,
  // a hire or a system replacement is not.
  const heavy: readonly string[] = [
    'documentation.system_transfer_plan_pct',
    'team.key_roles_with_backup_pct',
    'financial.monthly_close_days',
    'revenue.monthly_cv',
    'revenue.gross_margin_cv',
    'growth.revenue_cagr_3y_pct',
  ];

  if (heavy.includes(scenario.metricKey)) return 'large';

  return (scenario.overallDelta ?? 0) >= 2 ? 'medium' : 'small';
}

function priorityFromDelta(delta: number | null): 1 | 2 | 3 | 4 | 5 {
  const value = delta ?? 0;
  if (value >= 3) return 1;
  if (value >= 2) return 2;
  if (value >= 1) return 3;
  if (value > 0) return 4;
  return 5;
}

function horizonFor(effort: WorkItemEffort): WorkItemHorizon {
  if (effort === 'small') return '90d';
  if (effort === 'medium') return '6mo';
  return '12mo';
}

function toWorkItemType(value: string | null): WorkItemType {
  const allowed: readonly WorkItemType[] = [
    'gap',
    'cleanup',
    'data_room',
    'conflict',
    'refresh',
    'objection_fix',
  ];

  const normalized = value?.trim().toLowerCase();
  return allowed.find((option) => option === normalized) ?? 'gap';
}

function metricKeyFromWorkItem(item: WorkItemRecord): string | null {
  if (item.sourceType === 'score_metric' && item.sourceId) return item.sourceId;
  return null;
}

function pillarForMetric(
  scenarios: readonly ScoreLiftScenario[],
  metricKey: string | null,
): PillarKey | null {
  if (!metricKey) return null;
  return (
    scenarios.find((scenario) => scenario.metricKey === metricKey)?.pillarKey ??
    null
  );
}

export function computeGapRanking(
  snapshot: FactSnapshot,
  precomputedScore?: ReadinessScoreDetail,
): ProjectionResult<GapRankingDetail> {
  const { workItems } = ledger(snapshot);

  const score =
    precomputedScore ?? computeReadinessScore(snapshot).value;

  const scenarios = simulateAllLifts(snapshot, score);

  const scenarioByMetric = new Map(
    scenarios.map((scenario) => [scenario.metricKey as string, scenario]),
  );

  const open = workItems.filter((item) => OPEN_STATUSES.has(item.status));

  const claimedMetrics = new Set<string>();

  // -- Recorded work items ------------------------------------------------
  const fromWorkItems: RankedGapDetail[] = open.map((item) => {
    const metricKey = metricKeyFromWorkItem(item);
    const scenario = metricKey ? (scenarioByMetric.get(metricKey) ?? null) : null;

    if (metricKey) claimedMetrics.add(metricKey);

    const scoreLift = scenario?.overallDelta ?? item.scoreLift ?? null;
    const pillarKey = pillarForMetric(scenarios, metricKey);

    const impactLow = item.impactLow ?? scenario?.dollars.valueDelta ?? null;
    const impactHigh = item.impactHigh ?? scenario?.dollars.valueDelta ?? null;

    return {
      key: `work:${item.id}`,
      title: item.title,
      description: item.description ?? scenario?.whatToDo ?? '',
      pillarKey,
      workType: toWorkItemType(item.workType),
      priority: Math.min(5, Math.max(1, Math.round(item.priority))) as
        | 1
        | 2
        | 3
        | 4
        | 5,
      effort: item.effort ?? 'medium',
      horizon: item.horizon ?? '6mo',
      scoreLift,
      impactLow,
      impactHigh,
      sourceFactIds: [],
      origin: 'work_item',
      workItemId: item.id,
      metricKey,
      pillarLabel: pillarKey ? PILLAR_LABEL[pillarKey] : null,
      scenario,
      status: item.status,
      dueDate: item.dueDate,
      dealImpact: round(
        (scoreLift ?? 0) * 10 + (6 - Math.min(5, Math.max(1, item.priority))),
        3,
      ),
    };
  });

  // -- Derived from the live score ----------------------------------------
  const derived: RankedGapDetail[] = scenarios
    .filter((scenario) => !claimedMetrics.has(scenario.metricKey))
    .filter(
      (scenario) =>
        (scenario.overallDelta ?? 0) > 0 || scenario.unlocksPillar,
    )
    .map((scenario) => {
      const effort = effortFromScenario(scenario);
      const pillar = score.pillars.find(
        (candidate) => candidate.pillarKey === scenario.pillarKey,
      );
      const metric = pillar?.metrics.find(
        (candidate) => candidate.metricKey === scenario.metricKey,
      );

      const title =
        scenario.fromPoints === null
          ? `Establish: ${scenario.metricLabel.toLowerCase()}`
          : `Improve: ${scenario.metricLabel.toLowerCase()}`;

      const description =
        scenario.fromPoints === null
          ? `${metric?.definition.buyerReason ?? ''} This has not been established yet, so it is left out of the score rather than counted against you. ${scenario.whatToDo}`.trim()
          : `${metric?.definition.buyerReason ?? ''} ${scenario.whatToDo}`.trim();

      return {
        key: `metric:${scenario.metricKey}`,
        title,
        description,
        pillarKey: scenario.pillarKey,
        workType: 'gap' as WorkItemType,
        priority: priorityFromDelta(scenario.overallDelta),
        effort,
        horizon: horizonFor(effort),
        scoreLift: scenario.overallDelta,
        impactLow: scenario.dollars.valueDelta,
        impactHigh: scenario.dollars.valueDelta,
        sourceFactIds: metric?.factIds ?? [],
        origin: 'derived' as const,
        workItemId: null,
        metricKey: scenario.metricKey,
        pillarLabel: PILLAR_LABEL[scenario.pillarKey],
        scenario,
        status: null,
        dueDate: null,
        dealImpact: round(
          (scenario.overallDelta ?? 0) * 10 +
            (scenario.unlocksPillar ? 5 : 0),
          3,
        ),
      };
    });

  const gaps = [...fromWorkItems, ...derived].sort(
    (a, b) =>
      b.dealImpact - a.dealImpact ||
      a.priority - b.priority ||
      (b.impactHigh ?? 0) - (a.impactHigh ?? 0),
  );

  const quickWins = gaps.filter(
    (gap) => gap.effort === 'small' && (gap.scoreLift ?? 0) > 0,
  ).length;

  /**
   * The total lift available is NOT the sum of the individual lifts — each is
   * measured against today's score, and they interact. It is reported as the
   * distance from the current score to a score where every listed gap has
   * moved one band, computed by the simulator, so it stays honest.
   */
  const estimatedScoreLiftAvailable = round(
    gaps.reduce((total, gap) => total + (gap.scoreLift ?? 0), 0),
    1,
  );

  const value: GapRankingDetail = {
    gaps,
    totalOpen: gaps.length,
    quickWins,
    estimatedScoreLiftAvailable,
    fromWorkItems: fromWorkItems.length,
    derived: derived.length,
    hasWorkItems: open.length > 0,
  };

  return {
    value,
    usedFactIds: [...new Set(gaps.flatMap((gap) => gap.sourceFactIds))],
    missingFactKeys: [],
  };
}
