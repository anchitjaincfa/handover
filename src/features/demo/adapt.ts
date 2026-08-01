/**
 * `er_demo_read` payload → the dashboard model.
 *
 * The demo renders the same components as the authenticated dashboard, so the
 * only thing that has to exist is this mapping. Nothing here recalculates
 * anything: pillar points, gaps, valuation and SDE are read out of the
 * projection outputs the RPC returns, and where a projection has not run the
 * field is left null so the component shows its real empty state.
 */

import type { InterviewArc } from '@/contracts/domain';
import type {
  EvidenceCompletenessOutput,
  GapRankingOutput,
  NormalizedSdeOutput,
  PillarKey,
  PillarProjectionOutput,
  ProjectionKey,
  ReadinessScoreOutput,
  ValuationRangeOutput,
} from '@/contracts/projections';
import type {
  DemoPillar,
  DemoWorkItem,
  ErDemoReadResult,
} from '@/contracts/rpc';
import {
  ARC_ORDER,
  PILLAR_ORDER,
  buildTrace,
  type ArcProgress,
  type DashboardActivityEntry,
  type DashboardModel,
  type DashboardWorkItem,
  type DomainProgress,
  type FreshnessSubject,
  type HeadlineFigure,
  type InterviewProgressModel,
  type TraceRecord,
  STALE_AFTER_DAYS,
} from '@/features/dashboard';
import { formatMoney, formatNumber, formatPct } from '@/lib/format';

import { buildDemoContext, factGrade, type DemoContext } from './context';
import { ARC_DOMAINS, DOMAIN_LABEL, domainForFactKey } from './domains';
import { demoQuote } from './quotes';

export const DEMO_LINKS = {
  pillarBase: '/demo/pillars',
  readiness: '/demo#readiness',
  interview: '/demo/tour',
  work: '/demo#actions',
  activity: '/demo#activity',
  priceGap: '/demo#price',
  valuation: '/demo#price',
  artifacts: '/demo#artifacts',
} as const;

export const DEMO_READ_ONLY_REASON =
  'Cascade Pest Control is a fictional business shown read-only. Nothing you do here is saved.';

/** Which pillar each pillar-shaped projection produces. */
const PILLAR_PROJECTION: Record<PillarKey, ProjectionKey> = {
  owner_dependency: 'owner.dependency',
  financial_hygiene: 'financial.hygiene',
  revenue_quality: 'revenue.predictability',
  customer_concentration: 'customer.concentration',
  team_succession: 'team.succession',
  documentation: 'documentation.coverage',
  growth_story: 'growth.story',
  legal_cleanup: 'legal.cleanliness',
};

export function toDemoDashboardModel(
  payload: ErDemoReadResult,
): { model: DashboardModel; context: DemoContext } {
  const context = buildDemoContext(payload);

  const score = readScore(context);
  const evidence = context.projection('evidence.completeness');
  const gaps = context.projection('gap.ranking');
  const sde = context.projection('sde.normalized');
  const valuation = readValuation(context);

  const model: DashboardModel = {
    org: {
      id: payload.org.id,
      name: payload.org.name,
      slug: payload.org.slug,
    },
    readOnly: true,
    links: { ...DEMO_LINKS },

    score,
    scoreComputedAt: null,
    evidence,

    gaps,
    valuation,
    sde,

    interview: readInterviewProgress(context),
    workItems: readWorkItems(context, gaps),
    activity: readActivity(context),
    freshness: readFreshness(context),
    headline: readHeadline(context, score),

    traces: {
      readiness: readinessTrace(context, score),
      evidence: evidenceTrace(context, evidence),
      askingPrice: askingPriceTrace(context, valuation),
      defensibleRange: valuationTrace(context, valuation, sde),
      pillars: pillarTraces(context, score),
    },

    isEmpty:
      (payload.facts?.length ?? 0) === 0 &&
      (payload.projections?.length ?? 0) === 0 &&
      score === null,
  };

  return { model, context };
}

// ---------------------------------------------------------------------------
// Score
// ---------------------------------------------------------------------------

function readScore(context: DemoContext): ReadinessScoreOutput | null {
  const direct = context.projection('score.readiness');
  const summary = context.payload.score;
  const pillars = readPillars(context, summary?.pillars ?? []);

  if (direct && Array.isArray(direct.pillars) && direct.pillars.length > 0) {
    // Stored score runs intentionally keep only each pillar's headline
    // fields. Traces need the metric rows and rationale from the individual
    // pillar projections, so hydrate the headline with those audited results
    // instead of trusting the narrower stored array to match the TS contract.
    return {
      ...direct,
      pillars:
        pillars.length > 0
          ? pillars
          : direct.pillars.map((pillar) => ({
              ...pillar,
              rationale: pillar.rationale ?? '',
              metrics: Array.isArray(pillar.metrics) ? pillar.metrics : [],
              inputCoverage: normaliseCoverage(pillar.inputCoverage),
            })),
    };
  }

  if (!summary && pillars.length === 0) return null;

  return {
    readinessScore: summary?.readiness ?? null,
    evidenceCompleteness: summary?.completeness ?? 0,
    // A total of the published weights the scorer already assigned to the
    // pillars it was able to publish. This adds up weights; it does not score
    // anything.
    availableWeight: pillars
      .filter((pillar) => pillar.available)
      .reduce((sum, pillar) => sum + pillar.publishedWeight, 0),
    provisional: summary?.provisional ?? true,
    pillars,
  };
}

/**
 * Prefer the pillar projection output — it carries the banded metrics and the
 * fact ids behind each one. Fall back to the flat pillar row the RPC returns,
 * which has the points and the coverage but no metric detail.
 */
function readPillars(
  context: DemoContext,
  rows: readonly DemoPillar[],
): PillarProjectionOutput[] {
  const rowByKey = new Map(rows.map((row) => [row.key, row]));

  return PILLAR_ORDER.flatMap((pillarKey) => {
    const projected = context.projection(PILLAR_PROJECTION[pillarKey]);

    if (projected && 'pillarKey' in projected) {
      const pillar = projected as PillarProjectionOutput;
      return [
        {
          ...pillar,
          inputCoverage: normaliseCoverage(pillar.inputCoverage),
        },
      ];
    }

    const row = rowByKey.get(pillarKey);
    if (!row) return [];

    return [
      {
        pillarKey,
        publishedWeight: row.weight,
        points: row.points,
        available: row.points !== null,
        inputCoverage: normaliseCoverage(row.coverage),
        rationale: row.rationale,
        metrics: [],
      } satisfies PillarProjectionOutput,
    ];
  });
}

/** Seeded/demo score rows store coverage as a percentage; projections use 0–1. */
function normaliseCoverage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value > 1 ? value / 100 : value;
}

// ---------------------------------------------------------------------------
// Valuation
// ---------------------------------------------------------------------------

function readValuation(context: DemoContext): ValuationRangeOutput | null {
  const projected = context.projection('valuation.range');
  if (projected) return projected;

  const run = context.payload.valuations?.[0];
  if (!run) return null;

  // Reading the stored valuation run's own columns. No arithmetic: every
  // figure below was written by the projection when the run was recorded.
  return {
    method: run.method,
    normalizedEarnings: run.normalized_earnings,
    multipleLow: run.multiple_low,
    multipleHigh: run.multiple_high,
    enterpriseValueLow: run.enterprise_value_low,
    enterpriseValueHigh: run.enterprise_value_high,
    askingPrice: run.asking_price,
    expectationGapLowPct: null,
    expectationGapHighPct: null,
    benchmark: null,
    assumptions: readAssumptions(run.assumptions),
  };
}

function readAssumptions(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }

  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).map(
      ([key, entry]) => `${key}: ${String(entry)}`,
    );
  }

  return [];
}

// ---------------------------------------------------------------------------
// Work items
// ---------------------------------------------------------------------------

function readWorkItems(
  context: DemoContext,
  gaps: GapRankingOutput | null,
): DashboardWorkItem[] {
  const pillarByTitle = new Map(
    (gaps?.gaps ?? []).map((gap) => [gap.title.toLowerCase(), gap.pillarKey]),
  );
  const traceByTitle = new Map(
    (gaps?.gaps ?? []).map((gap) => [
      gap.title.toLowerCase(),
      buildTrace({
        label: gap.title,
        display: gap.scoreLift === null ? '—' : `+${gap.scoreLift} points`,
        method: gap.description,
        projection: { key: 'gap.ranking', version: 1 },
        factIds: gap.sourceFactIds,
        index: context.traceIndex,
      }),
    ]),
  );

  return (context.payload.workItems ?? []).map((item) =>
    toWorkItem(item, pillarByTitle, traceByTitle),
  );
}

function toWorkItem(
  item: DemoWorkItem,
  pillarByTitle: ReadonlyMap<string, PillarKey | null>,
  traceByTitle: ReadonlyMap<string, TraceRecord>,
): DashboardWorkItem {
  const key = item.title.toLowerCase();

  return {
    id: item.id,
    title: item.title,
    description: item.description,
    workType: item.work_type,
    status: item.status,
    priority: item.priority,
    effort: item.effort,
    horizon: item.horizon,
    scoreLift: item.score_lift,
    impactLow: item.impact_low,
    impactHigh: item.impact_high,
    dueDate: item.due_date,
    // Older deployments of er_demo_read omitted audit timestamps. The field
    // is not rendered on the dashboard card, so keep that payload readable
    // while migration 0008 enriches it for activity and freshness panels.
    updatedAt:
      item.updated_at || item.completed_at || item.due_date || '',
    pillarKey: pillarByTitle.get(key) ?? null,
    href: null,
    trace: traceByTitle.get(key) ?? null,
  };
}

// ---------------------------------------------------------------------------
// Interview progress
// ---------------------------------------------------------------------------

/**
 * The demo payload does not carry sessions or coverage-requirement states
 * (see INTEGRATION_NOTES.md), so progress is read from what the payload does
 * carry: the fact keys that have an answer, against the fact keys the
 * projections reported as missing. Both sets are real; nothing is estimated.
 */
function readInterviewProgress(
  context: DemoContext,
): InterviewProgressModel | null {
  const answered = new Map<string, Set<string>>();
  const missing = new Map<string, Set<string>>();

  const add = (
    target: Map<string, Set<string>>,
    domain: string,
    key: string,
  ) => {
    const bucket = target.get(domain);
    if (bucket) bucket.add(key);
    else target.set(domain, new Set([key]));
  };

  for (const fact of context.payload.facts ?? []) {
    const domain = domainForFactKey(fact.key);
    if (domain) add(answered, domain, fact.key);
  }

  for (const projection of context.payload.projections ?? []) {
    for (const key of projection.missing ?? []) {
      const domain = domainForFactKey(key);
      if (!domain) continue;
      if (answered.get(domain)?.has(key)) continue;
      add(missing, domain, key);
    }
  }

  if (answered.size === 0 && missing.size === 0) return null;

  const arcs: ArcProgress[] = ARC_ORDER.map((arc: InterviewArc) => {
    const domains: DomainProgress[] = ARC_DOMAINS[arc].map((domain) => {
      const satisfied = answered.get(domain)?.size ?? 0;
      const gap = missing.get(domain)?.size ?? 0;

      return {
        key: domain,
        label: DOMAIN_LABEL[domain] ?? domain,
        applicable: satisfied + gap,
        satisfied,
        partial: 0,
        disputed: 0,
        missing: gap,
      };
    }).filter((domain) => domain.applicable > 0);

    return {
      arc,
      applicable: domains.reduce((sum, d) => sum + d.applicable, 0),
      satisfied: domains.reduce((sum, d) => sum + d.satisfied, 0),
      partial: 0,
      disputed: 0,
      missing: domains.reduce((sum, d) => sum + d.missing, 0),
      domains,
    };
  }).filter((arc) => arc.applicable > 0);

  if (arcs.length === 0) return null;

  return {
    arcs,
    resume: {
      sessionId: null,
      href: '/demo/tour',
      label: 'Walk through the interview',
      note: 'Ray Whitfield answered across three sittings in June and July 2026. In your own account this button reopens the conversation where you stopped.',
    },
    sittings: [],
    openConflicts: 0,
  };
}

// ---------------------------------------------------------------------------
// Activity and freshness — real timestamps only
// ---------------------------------------------------------------------------

function readActivity(context: DemoContext): DashboardActivityEntry[] {
  const entries: DashboardActivityEntry[] = [];
  const payload = context.payload;

  for (const run of payload.valuations ?? []) {
    if (!isTimestamp(run.created_at)) continue;

    entries.push({
      id: `valuation-${run.id}`,
      occurredAt: run.created_at,
      title: 'Valuation range recalculated',
      description: `${formatMoney(run.enterprise_value_low)} to ${formatMoney(run.enterprise_value_high)} on ${formatMoney(run.normalized_earnings)} of normalized earnings.`,
      actor: 'Handover',
      tone: 'info',
    });
  }

  for (const addback of (payload.addbacks ?? []).slice(0, 4)) {
    if (!isTimestamp(addback.updated_at)) continue;

    entries.push({
      id: `addback-${addback.id}`,
      occurredAt: addback.updated_at,
      title: `Add-back reviewed: ${addback.description}`,
      description: `${formatMoney(addback.amount)} proposed, ${addback.advisor_status.replace('_', ' ')}, defensibility ${addback.buyer_defensibility}.`,
      actor: 'Handover',
      tone: addback.buyer_defensibility === 'low' ? 'caution' : 'neutral',
    });
  }

  for (const item of (payload.workItems ?? []).slice(0, 5)) {
    if (!isTimestamp(item.created_at)) continue;

    entries.push({
      id: `work-${item.id}`,
      occurredAt: item.created_at,
      title: `Work item added: ${item.title}`,
      description: item.description,
      actor: 'Handover',
      tone: item.priority <= 2 ? 'critical' : 'neutral',
    });
  }

  const latestPeriod = [...(payload.financialPeriods ?? [])].sort((a, b) =>
    String(b.period_end ?? '').localeCompare(String(a.period_end ?? '')),
  )[0];

  if (latestPeriod && isTimestamp(latestPeriod.created_at)) {
    entries.push({
      id: `period-${latestPeriod.id}`,
      occurredAt: latestPeriod.created_at,
      title: 'Financial period recorded',
      description: `${latestPeriod.period_type} ending ${latestPeriod.period_end}, ${formatMoney(latestPeriod.revenue)} of revenue on a ${latestPeriod.basis} basis.`,
      actor: 'Handover',
      tone: 'neutral',
    });
  }

  return entries
    .sort((a, b) =>
      String(b.occurredAt ?? '').localeCompare(String(a.occurredAt ?? '')),
    )
    .slice(0, 8);
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function readFreshness(context: DemoContext): FreshnessSubject[] {
  const payload = context.payload;
  const subjects: FreshnessSubject[] = [];

  const latest = (values: readonly (string | null)[]) => {
    const dates = values.filter(isTimestamp);
    return dates.length > 0 ? dates.sort().at(-1)! : null;
  };

  subjects.push({
    id: 'financials',
    label: 'Profit and loss',
    kind: 'Financial statements',
    updatedAt: latest(
      (payload.financialPeriods ?? []).map((period) => period.created_at),
    ),
    staleAfterDays: STALE_AFTER_DAYS.financials,
    href: null,
  });

  subjects.push({
    id: 'addbacks',
    label: 'Add-back schedule',
    kind: 'Earnings normalization',
    updatedAt: latest((payload.addbacks ?? []).map((row) => row.updated_at)),
    staleAfterDays: STALE_AFTER_DAYS.financials,
    href: null,
  });

  subjects.push({
    id: 'debts',
    label: 'Debt schedule',
    kind: 'Balance sheet',
    updatedAt: latest((payload.debts ?? []).map((row) => row.updated_at)),
    staleAfterDays: STALE_AFTER_DAYS.compliance,
    href: null,
  });

  subjects.push({
    id: 'valuation',
    label: 'Valuation range',
    kind: 'Analysis',
    updatedAt: latest((payload.valuations ?? []).map((row) => row.created_at)),
    staleAfterDays: STALE_AFTER_DAYS.score,
    href: '/demo#price',
  });

  subjects.push({
    id: 'work',
    label: 'Action plan',
    kind: 'Work items',
    updatedAt: latest((payload.workItems ?? []).map((row) => row.updated_at)),
    staleAfterDays: STALE_AFTER_DAYS.artifacts,
    href: '/demo#actions',
  });

  return subjects;
}

// ---------------------------------------------------------------------------
// Headline figures
// ---------------------------------------------------------------------------

function readHeadline(
  context: DemoContext,
  score: ReadinessScoreOutput | null,
): HeadlineFigure[] {
  const figures: HeadlineFigure[] = [];

  const revenue = context.fact('business.revenue.ttm');
  const latestAnnualPeriod = [...(context.payload.financialPeriods ?? [])]
    .filter((period) => period.period_type === 'year')
    .sort((left, right) =>
      String(right.period_end ?? '').localeCompare(
        String(left.period_end ?? ''),
      ),
    )[0];
  const revenueValue =
    revenue && typeof revenue.value === 'number'
      ? revenue.value
      : typeof latestAnnualPeriod?.revenue === 'number'
        ? latestAnnualPeriod.revenue
        : null;

  figures.push({
    key: 'revenue',
    label: 'Revenue, trailing twelve months',
    display: revenueValue === null ? null : formatMoney(revenueValue),
    sub: 'July 2025 to June 2026',
    grade: factGrade(revenue),
  });

  const people = context.entitiesOfType('person');
  figures.push({
    key: 'people',
    label: 'People on the roster',
    display: people.length > 0 ? formatNumber(people.length) : null,
    sub:
      people.length > 0
        ? 'Every person recorded in the file, including the owner'
        : 'Nobody recorded yet',
  });

  const concentration = context.projection('customer.concentration');
  figures.push({
    key: 'top1',
    label: 'Largest customer',
    display:
      concentration?.top1RevenuePct != null
        ? formatPct(concentration.top1RevenuePct)
        : null,
    sub: 'Share of trailing revenue',
  });

  figures.push({
    key: 'readiness',
    label: 'Exit readiness',
    display:
      score?.readinessScore != null
        ? `${formatNumber(Math.round(score.readinessScore))} / 100`
        : null,
    sub: score?.provisional ? 'Provisional' : 'All eight pillars published',
  });

  return figures;
}

// ---------------------------------------------------------------------------
// Traces
// ---------------------------------------------------------------------------

function readinessTrace(
  context: DemoContext,
  score: ReadinessScoreOutput | null,
): TraceRecord | null {
  if (!score) return null;

  const factIds = score.pillars.flatMap((pillar) =>
    pillar.metrics.flatMap((metric) => metric.factIds),
  );

  return buildTrace({
    label: 'the readiness score',
    display:
      score.readinessScore === null
        ? 'Not published'
        : `${formatNumber(Math.round(score.readinessScore))} / 100`,
    method:
      'Eight pillars, each weighted out of 100. Every pillar is the weighted average of metrics that band to 0, 25, 50, 75 or 100. A pillar with under 60% of its inputs answered is left out entirely rather than scored low.',
    projection: { key: 'score.readiness', version: 1 },
    factIds,
    index: context.traceIndex,
    missing: context.projectionMissing('score.readiness'),
    provisional: score.provisional,
    href: '/demo/pillars/owner_dependency',
    hrefLabel: 'Open the heaviest pillar',
    limit: 10,
  });
}

function evidenceTrace(
  context: DemoContext,
  evidence: EvidenceCompletenessOutput | null,
): TraceRecord | null {
  if (!evidence) return null;

  return buildTrace({
    label: 'evidence completeness',
    display: formatPct(evidence.percentage, { decimals: 0 }),
    method:
      'Every requirement a buyer will ask about, weighted by how much it matters and by how strongly it is evidenced. An honest "I do not know" lowers this figure and leaves the readiness score alone — that is the whole reason the two are separate.',
    projection: { key: 'evidence.completeness', version: 1 },
    index: context.traceIndex,
    missing: evidence.weakRequirements.map(
      (requirement) => requirement.intentKey,
    ),
  });
}

function askingPriceTrace(
  context: DemoContext,
  valuation: ValuationRangeOutput | null,
): TraceRecord | null {
  if (!valuation || valuation.askingPrice === null) return null;

  const quote = demoQuote('q10');

  return buildTrace({
    label: 'the asking price',
    display: formatMoney(valuation.askingPrice),
    method:
      'This is what the owner said he wants. It is recorded as a statement, not as a valuation, and it never feeds the range beside it.',
    facts: quote
      ? [
          {
            id: `quote-${quote.id}`,
            factKey: 'transition.asking_price',
            label: 'Asking price',
            display: formatMoney(valuation.askingPrice),
            grade: 'owner_stated' as const,
            quote: quote.text,
            quoteSource: quote.source,
            quoteDate: quote.date,
          },
        ]
      : [],
    index: context.traceIndex,
  });
}

function valuationTrace(
  context: DemoContext,
  valuation: ValuationRangeOutput | null,
  sde: NormalizedSdeOutput | null,
): TraceRecord | null {
  if (!valuation) return null;

  const low = valuation.enterpriseValueLow;
  const high = valuation.enterpriseValueHigh;

  return buildTrace({
    label: 'the defensible range',
    display:
      low !== null && high !== null
        ? `${formatMoney(low)} – ${formatMoney(high)}`
        : 'Not established',
    method: `A multiple range for this size and segment applied to normalized earnings of ${formatMoney(valuation.normalizedEarnings)}${sde ? `. The owner presented ${formatMoney(sde.proposedAddbacks)} of add-backs; ${formatMoney(sde.advisorAcceptedAddbacks)} of them survived review, and only those are in the earnings figure` : ''}.`,
    projection: { key: 'valuation.range', version: 1 },
    index: context.traceIndex,
    missing: context.projectionMissing('valuation.range'),
    href: '/demo#price',
    hrefLabel: 'See the price expectation gap',
  });
}

function pillarTraces(
  context: DemoContext,
  score: ReadinessScoreOutput | null,
): Partial<Record<PillarKey, TraceRecord>> {
  if (!score) return {};

  const traces: Partial<Record<PillarKey, TraceRecord>> = {};

  for (const pillar of score.pillars) {
    traces[pillar.pillarKey] = buildTrace({
      label: `this pillar`,
      display:
        pillar.points === null || !pillar.available
          ? 'Not scored'
          : `${formatNumber(Math.round(pillar.points))} / 100`,
      method: pillar.rationale,
      projection: {
        key: PILLAR_PROJECTION[pillar.pillarKey],
        version: 1,
      },
      factIds: pillar.metrics.flatMap((metric) => metric.factIds),
      index: context.traceIndex,
      missing: pillar.metrics
        .filter((metric) => metric.points === null)
        .map((metric) => metric.metricKey),
      href: `/demo/pillars/${pillar.pillarKey}`,
      hrefLabel: 'Open this pillar',
      limit: 6,
    });
  }

  return traces;
}
