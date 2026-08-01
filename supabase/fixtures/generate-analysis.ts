/**
 * Pass two of the generator: everything derived from a resolved snapshot.
 *
 * snapshots → projection results → score runs and pillars → valuation runs →
 * artifacts, versions and sections → work items → events.
 *
 * The projection values come from `cascade-projections.ts`, which is a
 * stand-in for `src/projections/**` (Agent D). Swapping it is a one-import
 * change — see the note at the top of that file.
 */

import { createHash } from 'node:crypto';

import {
  VALUATION_POST_REMEDIATION,
  VALUATION_TODAY,
  enterpriseValue,
  netProceeds,
  FUNDED_DEBT,
} from './cascade-financials.ts';
import { ARTIFACTS, EVENTS, WORK_ITEMS } from './cascade-artifacts.ts';
import {
  EVIDENCE_COMPLETENESS,
  PROJECTIONS,
  PROJECTION_MISSING_KEYS,
  PROJECTION_VERSION,
  SCORE_RESULT,
  SCORE_RESULT_JULY08,
} from './cascade-projections.ts';
import { id } from './uuid.ts';
import { date, insert, json, quote, raw, textArray, ts, uuidArray } from './sql.ts';
import type { ScoreRunResult } from './score.ts';
import { ORG_ID, documentId, entityId, sessionId } from './generate-core.ts';

const SNAPSHOTS = [
  {
    key: 'snap.july08',
    cutoff: '2026-07-08T17:00:00Z',
    label: 'After the second sitting',
  },
  {
    key: 'snap.july31',
    cutoff: '2026-07-31T09:00:00Z',
    label: 'Assessment date',
  },
] as const;

const snapshotId = (key: string) => id('snapshot', key);
const scoreRunId = (key: string) => id('score_run', key);
const artifactId = (key: string) => id('artifact', key);
const versionId = (key: string, v: number) => id('artifact_version', key, v);

export interface AnalysisResult {
  statements: string[];
  counts: Record<string, number>;
}

function pillarRows(
  runKey: string,
  result: ScoreRunResult,
  rationales: Record<string, string>,
): unknown[][] {
  return result.pillars.map((p) => [
    id('score_pillar', runKey, p.pillarKey),
    ORG_ID,
    scoreRunId(runKey),
    p.pillarKey,
    p.publishedWeight,
    p.points,
    p.inputCoverage,
    rationales[p.pillarKey] ??
      (p.available
        ? `${p.points} of 100 from ${p.metrics.filter((m) => m.points !== null).length} of ${p.metrics.length} metrics.`
        : 'Not enough is known yet to score this pillar. It is excluded rather than counted as zero.'),
    raw(uuidArray([])),
    raw(
      textArray(
        p.metrics.filter((m) => m.points === null).map((m) => m.metricKey),
      ),
    ),
  ]);
}

export function buildAnalysis(
  factIds: ReadonlyMap<string, string>,
): AnalysisResult {
  const out: string[] = [];
  const counts: Record<string, number> = {};

  /* ---------------- snapshots ---------------- */

  const allFactIds = [...factIds.values()].sort();
  // The manifest is a summary rather than 800 UUIDs. A real snapshot lists
  // every fact id; the fixture does not, because a 30 KB array per snapshot
  // makes the seed unapplyable through a management API and adds nothing the
  // demo can use. The count and the cutoff are what the UI reads.
  const manifest = (cutoffIndex: number) => {
    const count = Math.floor(allFactIds.length * cutoffIndex);
    return [
      {
        kind: 'fixture_summary',
        factCount: count,
        note: 'Cascade fixture. Individual fact ids are omitted; see supabase/seed.sql.',
      },
    ];
  };

  out.push(
    ...insert(
      'er_snapshot',
      ['id', 'org_id', 'schema_version', 'fact_cutoff', 'fact_manifest', 'hash', 'created_at'],
      SNAPSHOTS.map((s, i) => {
        const ids = manifest(i === 0 ? 0.72 : 1);
        return [
          snapshotId(s.key), ORG_ID, 1, raw(ts(s.cutoff)),
          raw(json(ids)),
          createHash('sha256')
            .update(`${s.key}|${ids[0].factCount}`)
            .digest('hex'),
          raw(ts(s.cutoff)),
        ];
      }),
    ),
  );
  counts.snapshots = SNAPSHOTS.length;

  /* ---------------- projection results ---------------- */

  // `score.readiness` carries a pillar SUMMARY only. The full metric detail
  // for each pillar is already stored in that pillar's own projection and in
  // er_score_pillar, and duplicating it three times made the seed 60 KB
  // larger for no additional information.
  const slimPillars = (pillars: readonly { pillarKey: string; publishedWeight: number; points: number | null; available: boolean; inputCoverage: number }[]) =>
    pillars.map((p) => ({
      pillarKey: p.pillarKey,
      publishedWeight: p.publishedWeight,
      points: p.points,
      available: p.available,
      inputCoverage: p.inputCoverage,
    }));

  const projectionRows: unknown[][] = [];
  for (const [key, rawValue] of Object.entries(PROJECTIONS)) {
    const value =
      key === 'score.readiness'
        ? {
            ...(rawValue as Record<string, unknown>),
            pillars: slimPillars(
              (rawValue as { pillars: never[] }).pillars,
            ),
          }
        : rawValue;
    projectionRows.push([
      id('projection', 'snap.july31', key), ORG_ID,
      snapshotId('snap.july31'), key, PROJECTION_VERSION,
      raw(json(value)),
      raw(uuidArray([])),
      raw(textArray(PROJECTION_MISSING_KEYS[key as keyof typeof PROJECTION_MISSING_KEYS] ?? [])),
      raw(ts('2026-07-31T09:00:30Z')),
    ]);
  }
  // The earlier snapshot carries only the projections that were computable
  // after the second sitting.
  // er_demo_read only ever reads the latest snapshot's projections, so the
  // earlier snapshot carries just the score so the trajectory chart has two
  // points to draw.
  const earlyKeys = ['score.readiness'] as const;
  for (const key of earlyKeys) {
    projectionRows.push([
      id('projection', 'snap.july08', key), ORG_ID,
      snapshotId('snap.july08'), key, PROJECTION_VERSION,
      raw(json(
        key === 'score.readiness'
          ? {
              readinessScore: SCORE_RESULT_JULY08.readinessScore,
              evidenceCompleteness: 41.2,
              availableWeight: SCORE_RESULT_JULY08.availableWeight,
              provisional: SCORE_RESULT_JULY08.provisional,
              pillars: slimPillars(SCORE_RESULT_JULY08.pillars),
            }
          : PROJECTIONS[key],
      )),
      raw(uuidArray([])),
      raw(textArray([])),
      raw(ts('2026-07-08T17:00:30Z')),
    ]);
  }

  out.push(
    ...insert(
      'er_projection_result',
      ['id', 'org_id', 'snapshot_id', 'projection_key', 'projection_version', 'value', 'used_fact_ids', 'missing_fact_keys', 'computed_at'],
      projectionRows,
      4,
    ),
  );
  counts.projectionResults = projectionRows.length;

  /* ---------------- score runs ---------------- */

  const finalRationales: Record<string, string> = Object.fromEntries(
    SCORE_RESULT.pillars.map((p) => {
      const proj = Object.values(PROJECTIONS).find(
        (v) =>
          typeof v === 'object' &&
          v !== null &&
          (v as { pillarKey?: string }).pillarKey === p.pillarKey,
      ) as { rationale?: string } | undefined;
      return [p.pillarKey, proj?.rationale ?? ''];
    }),
  );

  out.push(
    ...insert(
      'er_score_run',
      ['id', 'org_id', 'snapshot_id', 'algorithm_version', 'readiness_score', 'evidence_completeness', 'available_weight', 'is_provisional', 'created_at'],
      [
        [
          scoreRunId('score.july08'), ORG_ID, snapshotId('snap.july08'), 1,
          SCORE_RESULT_JULY08.readinessScore, 41.2,
          SCORE_RESULT_JULY08.availableWeight,
          SCORE_RESULT_JULY08.provisional,
          raw(ts('2026-07-08T17:01:00Z')),
        ],
        [
          scoreRunId('score.july31'), ORG_ID, snapshotId('snap.july31'), 1,
          SCORE_RESULT.readinessScore, EVIDENCE_COMPLETENESS.percentage,
          SCORE_RESULT.availableWeight, SCORE_RESULT.provisional,
          raw(ts('2026-07-31T09:01:00Z')),
        ],
      ],
    ),
  );
  counts.scoreRuns = 2;

  out.push(
    ...insert(
      'er_score_pillar',
      ['id', 'org_id', 'score_run_id', 'pillar_key', 'weight', 'points', 'input_coverage', 'rationale', 'used_fact_ids', 'missing_fact_keys'],
      [
        ...pillarRows('score.july08', SCORE_RESULT_JULY08, {}),
        ...pillarRows('score.july31', SCORE_RESULT, finalRationales),
      ],
      8,
    ),
  );
  counts.scorePillars = 16;

  /* ---------------- valuation runs ---------------- */

  const evToday = enterpriseValue(VALUATION_TODAY);
  const evPost = enterpriseValue(VALUATION_POST_REMEDIATION);
  const npLow = netProceeds(VALUATION_TODAY, evToday.low);
  const npHigh = netProceeds(VALUATION_TODAY, evToday.high);
  const npPostLow = netProceeds(VALUATION_POST_REMEDIATION, evPost.low);
  const npPostHigh = netProceeds(VALUATION_POST_REMEDIATION, evPost.high);

  out.push(
    ...insert(
      'er_valuation_run',
      ['id', 'org_id', 'snapshot_id', 'method', 'normalized_earnings', 'multiple_low', 'multiple_high', 'enterprise_value_low', 'enterprise_value_high', 'debt', 'excess_cash', 'transaction_cost_pct', 'tax_rate_pct', 'net_proceeds_low', 'net_proceeds_high', 'asking_price', 'assumptions', 'created_at'],
      [
        [
          id('valuation', 'today'), ORG_ID, snapshotId('snap.july31'),
          'sde_multiple', VALUATION_TODAY.normalizedEarnings,
          VALUATION_TODAY.multipleLow, VALUATION_TODAY.multipleHigh,
          evToday.low, evToday.high, FUNDED_DEBT, 0,
          VALUATION_TODAY.brokerFeePct,
          Math.round((npLow.tax / evToday.low) * 10000) / 100,
          npLow.net, npHigh.net, VALUATION_TODAY.askingPrice,
          raw(json({
            scenario: 'Sell today',
            basis: 'Defensible seller discretionary earnings, not the seller-presented figure',
            fixedTransactionCosts: VALUATION_TODAY.fixedTransactionCosts,
            purchasePriceAllocation: {
              goodwill: VALUATION_TODAY.goodwillAllocation,
              equipment: VALUATION_TODAY.equipmentAllocation,
              equipmentTaxBasis: VALUATION_TODAY.equipmentTaxBasis,
            },
            taxRates: {
              longTermCapitalGainsCombined: VALUATION_TODAY.ltcgRatePct,
              section1245RecaptureCombined: VALUATION_TODAY.recaptureRatePct,
            },
            escrow: 106_700,
            note: 'Net investment income tax excluded on the assumption the seller materially participates.',
          })),
          raw(ts('2026-07-31T09:02:00Z')),
        ],
        [
          id('valuation', 'post_remediation'), ORG_ID, snapshotId('snap.july31'),
          'sde_multiple', VALUATION_POST_REMEDIATION.normalizedEarnings,
          VALUATION_POST_REMEDIATION.multipleLow,
          VALUATION_POST_REMEDIATION.multipleHigh,
          evPost.low, evPost.high, FUNDED_DEBT, 0,
          VALUATION_POST_REMEDIATION.brokerFeePct,
          Math.round((npPostLow.tax / evPost.low) * 10000) / 100,
          npPostLow.net, npPostHigh.net,
          VALUATION_POST_REMEDIATION.askingPrice,
          raw(json({
            scenario: 'After the eighteen-month plan',
            programmeCost: 49_200,
            basis: 'Defensible earnings grown to $385,000 with the multiple re-rated once the licence, the contracts and the systems are fixed',
          })),
          raw(ts('2026-07-31T09:02:00Z')),
        ],
      ],
    ),
  );
  counts.valuationRuns = 2;

  /* ---------------- artifacts ---------------- */

  const artifactRows: unknown[][] = [];
  const versionRows: unknown[][] = [];
  const sectionRows: unknown[][] = [];
  let sectionCount = 0;

  for (const a of ARTIFACTS) {
    artifactRows.push([
      artifactId(a.key), ORG_ID, a.type, a.title, a.stage, a.status,
      raw(ts('2026-07-31T09:20:00Z')), raw(ts('2026-07-31T11:30:00Z')),
    ]);

    // A superseded first version, where the artifact is on version 2.
    if (a.version > 1) {
      versionRows.push([
        versionId(a.key, 1), ORG_ID, artifactId(a.key), 1,
        snapshotId('snap.july08'),
        raw(json({ registry: PROJECTION_VERSION })),
        'superseded',
        'First version, generated from the 8 July snapshot.',
        raw(ts('2026-07-08T17:30:00Z')),
      ]);
    }

    versionRows.push([
      versionId(a.key, a.version), ORG_ID, artifactId(a.key), a.version,
      snapshotId('snap.july31'),
      raw(json({ registry: PROJECTION_VERSION })),
      a.reviewState, a.changelog,
      raw(ts('2026-07-31T09:20:00Z')),
    ]);

    a.sections.forEach((s, position) => {
      sectionCount += 1;
      sectionRows.push([
        id('section', a.key, s.sectionKey), ORG_ID,
        versionId(a.key, a.version), s.sectionKey, s.title, position,
        s.markdown, raw(json(s.provenance)), s.approvalState,
        raw(ts('2026-07-31T09:20:00Z')),
      ]);
    });
  }

  out.push(
    ...insert(
      'er_artifact',
      ['id', 'org_id', 'artifact_type', 'title', 'disclosure_stage', 'status', 'created_at', 'updated_at'],
      artifactRows,
    ),
  );
  out.push(
    ...insert(
      'er_artifact_version',
      ['id', 'org_id', 'artifact_id', 'version', 'snapshot_id', 'projection_versions', 'review_state', 'changelog', 'created_at'],
      versionRows,
    ),
  );
  out.push(
    ...insert(
      'er_artifact_section',
      ['id', 'org_id', 'artifact_version_id', 'section_key', 'title', 'position', 'content_markdown', 'provenance', 'approval_state', 'updated_at'],
      sectionRows,
      3,
    ),
  );
  counts.artifacts = ARTIFACTS.length;
  counts.artifactVersions = versionRows.length;
  counts.artifactSections = sectionCount;

  /* ---------------- work items ---------------- */

  out.push(
    ...insert(
      'er_work_item',
      ['id', 'org_id', 'work_type', 'title', 'description', 'status', 'priority', 'effort', 'horizon', 'score_lift', 'impact_low', 'impact_high', 'due_date', 'source_type', 'source_id', 'completed_at', 'created_at', 'updated_at'],
      WORK_ITEMS.map((w) => [
        id('work_item', w.key), ORG_ID, w.workType, w.title, w.description,
        w.status, w.priority, w.effort, w.horizon, w.scoreLift,
        w.impactLow, w.impactHigh,
        w.dueDate ? raw(date(w.dueDate)) : null,
        w.sourceType,
        w.sourceRef && w.sourceRef.startsWith('conflict.')
          ? id('conflict', w.sourceRef)
          : w.sourceRef && w.sourceRef.startsWith('doc.')
            ? documentId(w.sourceRef)
            : null,
        w.status === 'done' ? raw(ts('2026-07-31T11:12:00Z')) : null,
        raw(ts('2026-07-31T09:05:00Z')), raw(ts('2026-07-31T11:12:00Z')),
      ]),
      6,
    ),
  );
  counts.workItems = WORK_ITEMS.length;

  /* ---------------- events ---------------- */

  const subjectFor = (e: (typeof EVENTS)[number]): string | null => {
    if (!e.subjectRef) return null;
    switch (e.subjectType) {
      case 'session':
        return sessionId(e.subjectRef);
      case 'document':
        return documentId(e.subjectRef);
      case 'snapshot':
        return snapshotId(e.subjectRef);
      case 'score_run':
        return scoreRunId(e.subjectRef);
      case 'artifact':
        return artifactId(e.subjectRef);
      case 'work_item':
        return id('work_item', e.subjectRef);
      case 'conflict':
        return id('conflict', e.subjectRef);
      default:
        return null;
    }
  };

  out.push(
    ...insert(
      'er_event',
      ['id', 'org_id', 'event_type', 'subject_type', 'subject_id', 'payload', 'occurred_at'],
      EVENTS.map((e) => [
        id('event', e.key), ORG_ID, e.eventType, e.subjectType,
        subjectFor(e),
        raw(json({ ...e.payload, ...(e.subjectRef ? { ref: e.subjectRef } : {}) })),
        raw(ts(e.occurredAt)),
      ]),
      15,
    ),
  );
  counts.events = EVENTS.length;

  void entityId;
  void quote;

  return { statements: out, counts };
}
