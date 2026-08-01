/**
 * One call that produces everything the analysis and financials screens need.
 *
 * Computing the score already computes all eight pillars, so a screen that
 * asked for each projection separately would run the same arithmetic five
 * times. `buildAnalysis` runs it once and hands back the whole set.
 *
 * Pure, deterministic, no I/O. Give it a snapshot, get a bundle.
 */

import type { FactSnapshot } from '@/contracts/facts';

import { computeEvidenceCompleteness, type EvidenceCompletenessDetail } from './evidence';
import { computeGapRanking, type GapRankingDetail } from './gaps';
import { computeNetProceeds, type NetProceedsDetail } from './money/net-proceeds';
import { computeNormalizedSde, type NormalizedSdeDetail } from './money/sde';
import {
  computePriceGap,
  computeValuationRange,
  type PriceGapDetail,
  type ValuationRangeDetail,
} from './money/valuation';
import { buildAnnualPnl, buildMonthlyPnl, type AnnualPnlRow, type PnlSummary } from './pnl';
import {
  computeRelationshipTransferability,
  type RelationshipTransferabilityDetail,
} from './relationships';
import { computeReadinessScore, type ReadinessScoreDetail } from './scorer';
import {
  computeSeasonalityCalendar,
  type SeasonalityCalendarDetail,
} from './seasonality';
import { simulateAllLifts, type ScoreLiftScenario } from './simulate';
import { ledger } from './snapshot';

export interface AnalysisBundle {
  snapshotId: string;
  orgId: string;
  cutoff: string;
  score: ReadinessScoreDetail;
  evidence: EvidenceCompletenessDetail;
  seasonality: SeasonalityCalendarDetail;
  relationships: RelationshipTransferabilityDetail;
  sde: NormalizedSdeDetail;
  valuation: ValuationRangeDetail;
  netProceeds: NetProceedsDetail;
  priceGap: PriceGapDetail;
  gaps: GapRankingDetail;
  lifts: ScoreLiftScenario[];
  monthlyPnl: PnlSummary;
  annualPnl: AnnualPnlRow[];
  /** False when the org has nothing recorded at all. */
  hasAnyData: boolean;
}

export function buildAnalysis(snapshot: FactSnapshot): AnalysisBundle {
  const tables = ledger(snapshot);

  const score = computeReadinessScore(snapshot).value;

  return {
    snapshotId: snapshot.snapshotId,
    orgId: snapshot.orgId,
    cutoff: snapshot.cutoff,
    score,
    evidence: computeEvidenceCompleteness(snapshot).value,
    seasonality: computeSeasonalityCalendar(snapshot).value,
    relationships: computeRelationshipTransferability(snapshot).value,
    sde: computeNormalizedSde(snapshot).value,
    valuation: computeValuationRange(snapshot).value,
    netProceeds: computeNetProceeds(snapshot).value,
    priceGap: computePriceGap(snapshot).value,
    gaps: computeGapRanking(snapshot, score).value,
    lifts: simulateAllLifts(snapshot, score),
    monthlyPnl: buildMonthlyPnl(tables.financialPeriods),
    annualPnl: buildAnnualPnl(tables.financialPeriods),
    hasAnyData:
      snapshot.entities().length > 0 ||
      tables.financialPeriods.length > 0 ||
      tables.addbacks.length > 0,
  };
}
