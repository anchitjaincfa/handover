/**
 * `growth.story` — is there upside a buyer can test, or only upside the
 * owner can describe?
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  GrowthStoryOutput,
  ProjectionResult,
} from '@/contracts/projections';

import {
  compoundAnnualGrowthPct,
  herfindahlFromPercentShares,
  percentOf,
  roundOrNull,
  sum,
} from '../math';
import {
  assemblePillar,
  type MetricComputation,
  type PillarDetail,
} from '../pillar-kit';
import {
  businessEntityId,
  readBusinessNumber,
  readBusinessSeries,
  readBusinessString,
} from '../read';
import { asNumber, asString, ledger } from '../snapshot';

export const GROWTH_STORY_VERSION = 1;

export type InitiativeValidation =
  | 'validated'
  | 'in_progress'
  | 'unvalidated'
  | 'idea';

const VALIDATION_VALUES: readonly InitiativeValidation[] = [
  'validated',
  'in_progress',
  'unvalidated',
  'idea',
];

export const VALIDATION_LABEL: Record<InitiativeValidation, string> = {
  validated: 'Validated',
  in_progress: 'Being tested',
  unvalidated: 'Not yet tested',
  idea: 'Idea only',
};

export type RevenueTrend = 'growing' | 'flat' | 'declining' | 'volatile';

/**
 * When there is no annual revenue series, the stated trend is the only input.
 * It is banded onto the growth ladder at the midpoint of what each word means,
 * and the rationale says so — an owner who says "growing" has not told us
 * whether that is 3% or 30%.
 */
const TREND_TO_BAND_VALUE: Record<RevenueTrend, number> = {
  growing: 8,
  flat: 0.5,
  declining: -5,
  volatile: 0.5,
};

export interface LeadSource {
  name: string;
  sharePct: number;
}

export interface GrowthInitiative {
  entityId: string;
  name: string;
  validation: InitiativeValidation | null;
  validated: boolean;
  factIds: string[];
}

export interface GrowthStoryDetail
  extends GrowthStoryOutput,
    Omit<PillarDetail, 'pillarKey' | 'metrics'> {
  pillarKey: 'growth_story';
  metrics: PillarDetail['metrics'];
  annualRevenue: { period: string; value: number }[];
  leadSources: LeadSource[];
  pipelineValue: number | null;
  revenueTtm: number | null;
  trendDirection: RevenueTrend | null;
  cagrFromStatedTrend: boolean;
}

function toTrend(value: string | null): RevenueTrend | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  return normalized === 'growing' ||
    normalized === 'flat' ||
    normalized === 'declining' ||
    normalized === 'volatile'
    ? (normalized as RevenueTrend)
    : null;
}

function toValidation(value: unknown): InitiativeValidation | null {
  const text = asString(value);
  if (!text) return null;
  const normalized = text.trim().toLowerCase();
  return VALIDATION_VALUES.find((option) => option === normalized) ?? null;
}

/** Read `sales.lead_source_mix`: `{ google: 61, referral: 27, … }`. */
export function readLeadSourceMix(value: unknown): LeadSource[] {
  if (value === null || typeof value !== 'object') return [];

  const entries: LeadSource[] = [];

  if (Array.isArray(value)) {
    for (const entry of value) {
      if (entry === null || typeof entry !== 'object') continue;
      const record = entry as Record<string, unknown>;
      const name = asString(record.source ?? record.name ?? record.key);
      const share = asNumber(record.pct ?? record.share ?? record.value);
      if (name && share !== undefined) entries.push({ name, sharePct: share });
    }
  } else {
    for (const [name, share] of Object.entries(
      value as Record<string, unknown>,
    )) {
      const parsed = asNumber(share);
      if (parsed !== undefined) entries.push({ name, sharePct: parsed });
    }
  }

  return entries
    .filter((entry) => entry.sharePct > 0)
    .sort((a, b) => b.sharePct - a.sharePct);
}

export function computeGrowthStory(
  snapshot: FactSnapshot,
): ProjectionResult<GrowthStoryDetail> {
  const businessId = businessEntityId(snapshot);
  const { financialPeriods } = ledger(snapshot);

  // -- Three-year growth --------------------------------------------------
  const annualFact = readBusinessSeries(snapshot, 'business.revenue.annual');

  const annualFromPeriods = financialPeriods
    .filter((period) => period.periodType === 'year')
    .map((period) => ({
      period: period.periodStart.slice(0, 4),
      value: period.revenue,
    }))
    .sort((a, b) => a.period.localeCompare(b.period));

  const annual =
    annualFact.value && annualFact.value.length >= annualFromPeriods.length
      ? annualFact.value
      : annualFromPeriods;

  const trendFact = readBusinessString(
    snapshot,
    'business.revenue.trend_direction',
  );
  const trend = toTrend(trendFact.value);

  let cagr: number | null = null;
  let cagrFactIds: string[] = [];
  let cagrNote: string | undefined;
  let cagrFromStatedTrend = false;

  if (annual.length >= 2) {
    cagr = roundOrNull(
      compoundAnnualGrowthPct(annual.map((point) => point.value)),
      2,
    );
    cagrFactIds = annualFact.factId ? [annualFact.factId] : [];
    if (cagr !== null) {
      cagrNote = `${cagr}% a year compounded, from ${annual[0].period} to ${annual[annual.length - 1].period} (${annual.length} periods on file).`;
    }
  } else if (trend !== null) {
    cagr = TREND_TO_BAND_VALUE[trend];
    cagrFactIds = trendFact.factId ? [trendFact.factId] : [];
    cagrFromStatedTrend = true;
    cagrNote = `No annual revenue history has been entered, so this is banded from the stated trend, “${trend}”. Enter three years of revenue and this becomes a real growth rate.`;
  }

  // -- Pipeline ------------------------------------------------------------
  const pipeline = readBusinessNumber(snapshot, 'sales.pipeline_value');
  const revenueTtm = readBusinessNumber(snapshot, 'business.revenue.ttm');

  const pipelinePct =
    pipeline.value !== null && revenueTtm.value !== null && revenueTtm.value > 0
      ? roundOrNull(percentOf(pipeline.value, revenueTtm.value), 1)
      : null;

  // -- Lead source spread ---------------------------------------------------
  const mixFact = businessId
    ? snapshot.fact(businessId, 'sales.lead_source_mix')
    : undefined;

  const leadSources = readLeadSourceMix(mixFact?.value);

  const mixTotal = sum(leadSources.map((source) => source.sharePct));

  /**
   * Shares are normalised to 100 before squaring, so a mix that was recorded
   * as fractions of 1, or that sums to 98 because of rounding, still lands on
   * the same 0–10,000 scale the band expects.
   */
  const leadSourceHhi =
    leadSources.length > 0 && mixTotal > 0
      ? roundOrNull(
          herfindahlFromPercentShares(
            leadSources.map((source) => (source.sharePct / mixTotal) * 100),
          ),
          0,
        )
      : null;

  // -- Validated initiatives ------------------------------------------------
  const initiatives: GrowthInitiative[] = snapshot
    .entities('initiative')
    .map((entity) => {
      const fact = snapshot.fact(entity.id, 'initiative.validation_state');
      const validation = toValidation(fact?.value);

      return {
        entityId: entity.id,
        name: entity.name,
        validation,
        validated: validation === 'validated',
        factIds: fact ? [fact.id] : [],
      } satisfies GrowthInitiative;
    });

  const answeredInitiatives = initiatives.filter(
    (initiative) => initiative.validation !== null,
  );

  const validatedPct =
    answeredInitiatives.length > 0
      ? roundOrNull(
          percentOf(
            answeredInitiatives.filter((initiative) => initiative.validated)
              .length,
            answeredInitiatives.length,
          ),
          1,
        )
      : null;

  const metrics: MetricComputation[] = [
    {
      key: 'growth.revenue_cagr_3y_pct',
      value: cagr,
      factIds: cagrFactIds,
      missingInputs: [
        'business.revenue.annual',
        'business.revenue.trend_direction',
      ],
      note: cagrNote,
    },
    {
      key: 'growth.qualified_pipeline_to_revenue_pct',
      value: pipelinePct,
      factIds: [
        ...(pipeline.factId ? [pipeline.factId] : []),
        ...(revenueTtm.factId ? [revenueTtm.factId] : []),
      ],
      missingInputs: ['sales.pipeline_value', 'business.revenue.ttm'],
    },
    {
      key: 'growth.lead_source_hhi',
      value: leadSourceHhi,
      factIds: mixFact ? [mixFact.id] : [],
      missingInputs: ['sales.lead_source_mix'],
      note:
        leadSourceHhi === null
          ? undefined
          : `Across ${leadSources.length} named ${leadSources.length === 1 ? 'channel' : 'channels'}, the largest is ${leadSources[0].name} at ${roundOrNull((leadSources[0].sharePct / mixTotal) * 100, 1)}% of new business.`,
    },
    {
      key: 'growth.validated_initiative_pct',
      value: validatedPct,
      factIds: answeredInitiatives.flatMap((initiative) => initiative.factIds),
      missingInputs: ['initiative.validation_state'],
      note:
        validatedPct === null
          ? undefined
          : `${answeredInitiatives.filter((initiative) => initiative.validated).length} of ${answeredInitiatives.length} growth plans have been tested rather than assumed.`,
    },
  ];

  const pillar = assemblePillar('growth_story', metrics);

  const value: GrowthStoryDetail = {
    ...pillar,
    pillarKey: 'growth_story',
    revenueCagr3yPct: cagr,
    qualifiedPipelineToRevenuePct: pipelinePct,
    leadSourceHhi,
    validatedInitiativePct: validatedPct,
    initiatives: initiatives.map((initiative) => ({
      entityId: initiative.entityId,
      name: initiative.name,
      validated: initiative.validated,
      owner: null,
      expectedOutcome: null,
      milestoneDate: null,
    })),
    annualRevenue: annual.map((point) => ({
      period: point.period,
      value: point.value,
    })),
    leadSources,
    pipelineValue: pipeline.value,
    revenueTtm: revenueTtm.value,
    trendDirection: trend,
    cagrFromStatedTrend,
  };

  return {
    value,
    usedFactIds: pillar.usedFactIds,
    missingFactKeys: pillar.missingFactKeys,
  };
}
