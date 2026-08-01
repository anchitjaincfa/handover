import 'server-only';

import type { AdvisorAccessLevel } from '@/contracts/domain';
import { createClient } from '@/lib/supabase/server';
import {
  freshnessFrom,
  lastActivityAt,
  type FreshnessResult,
  type WorkspaceContext,
} from '@/features/collaboration';

/**
 * The advisor portfolio is read entirely through `er_advisor_link`. There is no
 * cross-tenant superuser path: RLS lets an advisor read a client org because
 * `er_can_read_org` follows an ACTIVE advisor link, and nothing else.
 */

export interface AdvisorBranding {
  name: string | null;
  logoUrl: string | null;
}

export function readAdvisorBranding(
  settings: Record<string, unknown>,
): AdvisorBranding {
  const raw = settings.advisorBranding;

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { name: null, logoUrl: null };
  }

  const record = raw as Record<string, unknown>;

  return {
    name: typeof record.name === 'string' ? record.name : null,
    logoUrl: typeof record.logoUrl === 'string' ? record.logoUrl : null,
  };
}

export interface ClientCard {
  orgId: string;
  orgName: string;
  orgSlug: string;
  accessLevel: AdvisorAccessLevel;
  linkedAt: string;

  readinessScore: number | null;
  provisional: boolean;
  evidenceCompleteness: number | null;
  scoredAt: string | null;

  interviewsStarted: number;
  interviewsCompleted: number;
  /** 0–1. Completed sittings over sittings started. */
  interviewCompletion: number | null;

  biggestGapTitle: string | null;
  biggestGapSeverity: number | null;
  openWorkItems: number;

  lastActivityAt: string | null;
  freshness: FreshnessResult;
  /** True when the score is old enough that a buyer would question it. */
  readyToList: boolean;
  readyReason: string;
}

export interface PortfolioAnalytics {
  clientCount: number;
  scoredCount: number;
  averageReadiness: number | null;
  averageEvidence: number | null;
  readyToList: number;
  staleClients: number;
  commonGaps: Array<{
    intentKey: string;
    question: string;
    domain: string;
    clientCount: number;
  }>;
}

export interface AdvisorPortfolio {
  advisorOrgId: string;
  advisorOrgName: string;
  branding: AdvisorBranding;
  clients: ClientCard[];
  analytics: PortfolioAnalytics;
}

/**
 * Ready to list is a stated rule, not a judgement call: a recorded, non-
 * provisional readiness score of 75 or better, evidence completeness of 70 or
 * better, and a score run inside the last 90 days.
 */
const READY_SCORE = 75;
const READY_EVIDENCE = 70;

function asAccessLevel(value: string): AdvisorAccessLevel {
  return value === 'comment' || value === 'edit' ? value : 'read';
}

export async function loadAdvisorPortfolio(
  context: WorkspaceContext,
): Promise<AdvisorPortfolio> {
  const supabase = await createClient();
  const branding = readAdvisorBranding(context.org.settings);

  const { data: links } = await supabase
    .from('er_advisor_link')
    .select('org_id, access_level, status, created_at')
    .eq('advisor_org_id', context.org.id)
    .eq('status', 'active');

  const clientOrgIds = (links ?? []).map((row) => row.org_id);

  if (clientOrgIds.length === 0) {
    return {
      advisorOrgId: context.org.id,
      advisorOrgName: context.org.name,
      branding,
      clients: [],
      analytics: {
        clientCount: 0,
        scoredCount: 0,
        averageReadiness: null,
        averageEvidence: null,
        readyToList: 0,
        staleClients: 0,
        commonGaps: [],
      },
    };
  }

  const [orgs, scoreRuns, sessions, workItems, activity] = await Promise.all([
    supabase
      .from('er_org')
      .select('id, name, slug, updated_at')
      .in('id', clientOrgIds),
    supabase
      .from('er_score_run')
      .select(
        'org_id, readiness_score, evidence_completeness, is_provisional, created_at',
      )
      .in('org_id', clientOrgIds)
      .order('created_at', { ascending: false })
      .limit(500),
    supabase
      .from('er_session')
      .select('org_id, status')
      .in('org_id', clientOrgIds)
      .limit(2000),
    supabase
      .from('er_work_item')
      .select('org_id, title, priority, status, source_type, source_id')
      .in('org_id', clientOrgIds)
      .limit(2000),
    lastActivityAt(clientOrgIds),
  ]);

  const latestScore = new Map<
    string,
    {
      readiness: number | null;
      evidence: number;
      provisional: boolean;
      createdAt: string;
    }
  >();

  for (const row of scoreRuns.data ?? []) {
    if (latestScore.has(row.org_id)) continue;
    latestScore.set(row.org_id, {
      readiness: row.readiness_score,
      evidence: row.evidence_completeness,
      provisional: row.is_provisional,
      createdAt: row.created_at,
    });
  }

  const sessionCounts = new Map<string, { started: number; completed: number }>();
  for (const row of sessions.data ?? []) {
    const entry = sessionCounts.get(row.org_id) ?? { started: 0, completed: 0 };
    entry.started += 1;
    if (row.status === 'completed') entry.completed += 1;
    sessionCounts.set(row.org_id, entry);
  }

  const openItems = (workItems.data ?? []).filter(
    (row) => row.status !== 'done' && row.status !== 'dismissed',
  );

  const biggestGap = new Map<string, { title: string; priority: number }>();
  const openCount = new Map<string, number>();

  for (const row of openItems) {
    openCount.set(row.org_id, (openCount.get(row.org_id) ?? 0) + 1);

    const current = biggestGap.get(row.org_id);
    if (!current || row.priority < current.priority) {
      biggestGap.set(row.org_id, {
        title: row.title,
        priority: row.priority,
      });
    }
  }

  const now = new Date();
  const clients: ClientCard[] = [];

  for (const link of links ?? []) {
    const org = (orgs.data ?? []).find((row) => row.id === link.org_id);
    if (!org) continue;

    const score = latestScore.get(link.org_id) ?? null;
    const counts = sessionCounts.get(link.org_id) ?? {
      started: 0,
      completed: 0,
    };
    const gap = biggestGap.get(link.org_id) ?? null;
    const last = activity[link.org_id] ?? score?.createdAt ?? org.updated_at;
    const freshness = freshnessFrom(last, now);

    const readyToList =
      score !== null &&
      score.readiness !== null &&
      !score.provisional &&
      score.readiness >= READY_SCORE &&
      score.evidence >= READY_EVIDENCE &&
      freshness.state !== 'stale';

    clients.push({
      orgId: org.id,
      orgName: org.name,
      orgSlug: org.slug,
      accessLevel: asAccessLevel(link.access_level),
      linkedAt: link.created_at,
      readinessScore: score?.readiness ?? null,
      provisional: score?.provisional ?? false,
      evidenceCompleteness: score?.evidence ?? null,
      scoredAt: score?.createdAt ?? null,
      interviewsStarted: counts.started,
      interviewsCompleted: counts.completed,
      interviewCompletion:
        counts.started === 0 ? null : counts.completed / counts.started,
      biggestGapTitle: gap?.title ?? null,
      biggestGapSeverity: gap?.priority ?? null,
      openWorkItems: openCount.get(link.org_id) ?? 0,
      lastActivityAt: last,
      freshness,
      readyToList,
      readyReason: readyReason(score, freshness),
    });
  }

  clients.sort((a, b) => {
    const left = a.readinessScore ?? -1;
    const right = b.readinessScore ?? -1;
    if (left !== right) return right - left;
    return a.orgName.localeCompare(b.orgName);
  });

  const analytics = await buildAnalytics(clients, openItems);

  return {
    advisorOrgId: context.org.id,
    advisorOrgName: context.org.name,
    branding,
    clients,
    analytics,
  };
}

function readyReason(
  score: {
    readiness: number | null;
    evidence: number;
    provisional: boolean;
  } | null,
  freshness: FreshnessResult,
): string {
  if (!score || score.readiness === null) {
    return 'No readiness score has been recorded yet.';
  }
  if (score.provisional) {
    return 'The score is provisional — some pillars still cannot be scored.';
  }
  if (score.readiness < READY_SCORE) {
    return `Readiness is ${Math.round(score.readiness)}; the threshold used here is ${READY_SCORE}.`;
  }
  if (score.evidence < READY_EVIDENCE) {
    return `Evidence completeness is ${Math.round(score.evidence)}; the threshold used here is ${READY_EVIDENCE}.`;
  }
  if (freshness.state === 'stale') {
    return 'The file has not been touched in months — refresh it before going to market.';
  }
  return `Readiness ${Math.round(score.readiness)} on evidence completeness ${Math.round(score.evidence)}, scored recently.`;
}

async function buildAnalytics(
  clients: readonly ClientCard[],
  openItems: ReadonlyArray<{
    org_id: string;
    source_type: string | null;
    source_id: string | null;
  }>,
): Promise<PortfolioAnalytics> {
  const scored = clients.filter((client) => client.readinessScore !== null);

  const averageReadiness =
    scored.length === 0
      ? null
      : scored.reduce((sum, client) => sum + (client.readinessScore ?? 0), 0) /
        scored.length;

  const withEvidence = clients.filter(
    (client) => client.evidenceCompleteness !== null,
  );

  const averageEvidence =
    withEvidence.length === 0
      ? null
      : withEvidence.reduce(
          (sum, client) => sum + (client.evidenceCompleteness ?? 0),
          0,
        ) / withEvidence.length;

  // "Most common gap" is grouped by the coverage requirement behind it, not by
  // the wording of a title, so two clients missing the same thing count once.
  const clientsByRequirement = new Map<string, Set<string>>();

  for (const row of openItems) {
    if (row.source_type !== 'coverage_requirement' || !row.source_id) continue;
    const set = clientsByRequirement.get(row.source_id) ?? new Set<string>();
    set.add(row.org_id);
    clientsByRequirement.set(row.source_id, set);
  }

  const requirementIds = [...clientsByRequirement.keys()];
  const commonGaps: PortfolioAnalytics['commonGaps'] = [];

  if (requirementIds.length > 0) {
    const supabase = await createClient();
    const { data } = await supabase
      .from('er_coverage_requirement')
      .select('id, intent_key, question_prompt, domain')
      .in('id', requirementIds.slice(0, 200));

    for (const row of data ?? []) {
      commonGaps.push({
        intentKey: row.intent_key,
        question: row.question_prompt,
        domain: row.domain,
        clientCount: clientsByRequirement.get(row.id)?.size ?? 0,
      });
    }

    commonGaps.sort((a, b) => b.clientCount - a.clientCount);
  }

  return {
    clientCount: clients.length,
    scoredCount: scored.length,
    averageReadiness:
      averageReadiness === null ? null : Math.round(averageReadiness * 10) / 10,
    averageEvidence:
      averageEvidence === null ? null : Math.round(averageEvidence * 10) / 10,
    readyToList: clients.filter((client) => client.readyToList).length,
    staleClients: clients.filter(
      (client) => client.freshness.state === 'stale',
    ).length,
    commonGaps: commonGaps.slice(0, 10),
  };
}

/** One client, opened from the portfolio. */
export interface ClientDetail {
  card: ClientCard;
  branding: AdvisorBranding;
  topWorkItems: Array<{
    id: string;
    title: string;
    priority: number;
    status: string;
    dueDate: string | null;
  }>;
}

export async function loadClientDetail(
  context: WorkspaceContext,
  clientOrgId: string,
): Promise<ClientDetail | null> {
  const portfolio = await loadAdvisorPortfolio(context);
  const card = portfolio.clients.find(
    (client) => client.orgId === clientOrgId,
  );

  if (!card) return null;

  const supabase = await createClient();

  const { data } = await supabase
    .from('er_work_item')
    .select('id, title, priority, status, due_date')
    .eq('org_id', clientOrgId)
    .neq('status', 'done')
    .neq('status', 'dismissed')
    .order('priority', { ascending: true })
    .limit(15);

  return {
    card,
    branding: portfolio.branding,
    topWorkItems: (data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      priority: row.priority,
      status: row.status,
      dueDate: row.due_date,
    })),
  };
}

/** The business orgs the signed-in person owns, for the connect flow. */
export async function listOwnedBusinesses(
  context: WorkspaceContext,
): Promise<Array<{ id: string; name: string }>> {
  return context.memberships
    .filter(
      (membership) =>
        membership.role === 'owner' && membership.org.kind === 'business',
    )
    .map((membership) => ({
      id: membership.org.id,
      name: membership.org.name,
    }));
}

export async function getAdvisorOrgSummary(
  advisorOrgId: string,
): Promise<{ id: string; name: string; branding: AdvisorBranding } | null> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('er_org')
    .select('id, name, kind, settings')
    .eq('id', advisorOrgId)
    .maybeSingle();

  if (!data || data.kind !== 'advisor') return null;

  const settings =
    data.settings && typeof data.settings === 'object' && !Array.isArray(data.settings)
      ? (data.settings as Record<string, unknown>)
      : {};

  return {
    id: data.id,
    name: data.name,
    branding: readAdvisorBranding(settings),
  };
}
