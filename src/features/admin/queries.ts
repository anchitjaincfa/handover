import 'server-only';

import { INTERVIEW_ARC, type InterviewArc } from '@/contracts/domain';
import { createClient, getVerifiedClaims } from '@/lib/supabase/server';

/**
 * Everything here is scoped by row-level security to the organizations the
 * signed-in account can already read. It is a local operator view, not a
 * cross-tenant console, and the pages say so.
 */

export interface AdminScope {
  userId: string;
  orgIds: string[];
  orgNames: Record<string, string>;
}

export async function loadAdminScope(): Promise<AdminScope | null> {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) return null;

  const userId = String(claims.sub);
  const supabase = await createClient();

  const { data: members } = await supabase
    .from('er_member')
    .select('org_id')
    .eq('user_id', userId);

  const orgIds = [...new Set((members ?? []).map((row) => row.org_id))];
  const orgNames: Record<string, string> = {};

  if (orgIds.length > 0) {
    const { data } = await supabase
      .from('er_org')
      .select('id, name')
      .in('id', orgIds);

    for (const row of data ?? []) orgNames[row.id] = row.name;
  }

  return { userId, orgIds, orgNames };
}

export interface ArcFunnelRow {
  arc: InterviewArc | 'unassigned';
  started: number;
  completed: number;
  abandoned: number;
  /** 0–1, or null when nothing started. */
  completionRate: number | null;
  medianTurns: number | null;
}

export interface AdminMetrics {
  orgCount: number;
  businessOrgCount: number;
  advisorOrgCount: number;
  demoOrgCount: number;
  interviewsStarted: number;
  interviewsCompleted: number;
  interviewsAbandoned: number;
  interviewsActive: number;
  completionRate: number | null;
  funnel: ArcFunnelRow[];
  orgsWithScore: number;
  orgsWithArtifacts: number;
  workItemsOpen: number;
  workItemsDone: number;
  recentSignupWindowDays: number;
  orgsCreatedInWindow: number;
}

function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

const SIGNUP_WINDOW_DAYS = 30;

export async function loadAdminMetrics(
  scope: AdminScope,
): Promise<AdminMetrics> {
  const empty: AdminMetrics = {
    orgCount: 0,
    businessOrgCount: 0,
    advisorOrgCount: 0,
    demoOrgCount: 0,
    interviewsStarted: 0,
    interviewsCompleted: 0,
    interviewsAbandoned: 0,
    interviewsActive: 0,
    completionRate: null,
    funnel: [],
    orgsWithScore: 0,
    orgsWithArtifacts: 0,
    workItemsOpen: 0,
    workItemsDone: 0,
    recentSignupWindowDays: SIGNUP_WINDOW_DAYS,
    orgsCreatedInWindow: 0,
  };

  if (scope.orgIds.length === 0) return empty;

  const supabase = await createClient();
  const windowStart = new Date(
    Date.now() - SIGNUP_WINDOW_DAYS * 86_400_000,
  ).toISOString();

  const [orgs, sessions, scoreRuns, artifacts, workItems] = await Promise.all([
    supabase
      .from('er_org')
      .select('id, kind, is_demo, created_at')
      .in('id', scope.orgIds),
    supabase
      .from('er_session')
      .select('org_id, arc, kind, status, turn_count')
      .in('org_id', scope.orgIds)
      .limit(5000),
    supabase
      .from('er_score_run')
      .select('org_id')
      .in('org_id', scope.orgIds)
      .limit(5000),
    supabase
      .from('er_artifact')
      .select('org_id')
      .in('org_id', scope.orgIds)
      .limit(5000),
    supabase
      .from('er_work_item')
      .select('org_id, status')
      .in('org_id', scope.orgIds)
      .limit(5000),
  ]);

  const orgRows = orgs.data ?? [];
  const sessionRows = (sessions.data ?? []).filter(
    (row) => row.kind === 'exit_interview' || row.kind === 'refresh',
  );

  const arcs: Array<InterviewArc | 'unassigned'> = [
    INTERVIEW_ARC.TRANSFERABILITY,
    INTERVIEW_ARC.DILIGENCE,
    INTERVIEW_ARC.TRANSACTION,
    'unassigned',
  ];

  const funnel: ArcFunnelRow[] = arcs.map((arc) => {
    const rows = sessionRows.filter((row) =>
      arc === 'unassigned' ? row.arc === null : row.arc === arc,
    );

    const completed = rows.filter((row) => row.status === 'completed');

    return {
      arc,
      started: rows.length,
      completed: completed.length,
      abandoned: rows.filter((row) => row.status === 'abandoned').length,
      completionRate: rows.length === 0 ? null : completed.length / rows.length,
      medianTurns: median(rows.map((row) => row.turn_count)),
    };
  });

  const completed = sessionRows.filter(
    (row) => row.status === 'completed',
  ).length;

  return {
    orgCount: orgRows.length,
    businessOrgCount: orgRows.filter((row) => row.kind === 'business').length,
    advisorOrgCount: orgRows.filter((row) => row.kind === 'advisor').length,
    demoOrgCount: orgRows.filter((row) => row.is_demo).length,
    interviewsStarted: sessionRows.length,
    interviewsCompleted: completed,
    interviewsAbandoned: sessionRows.filter(
      (row) => row.status === 'abandoned',
    ).length,
    interviewsActive: sessionRows.filter((row) => row.status === 'active')
      .length,
    completionRate:
      sessionRows.length === 0 ? null : completed / sessionRows.length,
    funnel: funnel.filter((row) => row.started > 0 || row.arc !== 'unassigned'),
    orgsWithScore: new Set((scoreRuns.data ?? []).map((row) => row.org_id))
      .size,
    orgsWithArtifacts: new Set((artifacts.data ?? []).map((row) => row.org_id))
      .size,
    workItemsOpen: (workItems.data ?? []).filter(
      (row) => row.status !== 'done' && row.status !== 'dismissed',
    ).length,
    workItemsDone: (workItems.data ?? []).filter(
      (row) => row.status === 'done',
    ).length,
    recentSignupWindowDays: SIGNUP_WINDOW_DAYS,
    orgsCreatedInWindow: orgRows.filter((row) => row.created_at >= windowStart)
      .length,
  };
}

// ---------------------------------------------------------------------------
// AI cost ledger
// ---------------------------------------------------------------------------

export interface AiPurposeRow {
  purpose: string;
  calls: number;
  errors: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  medianLatencyMs: number | null;
  p95LatencyMs: number | null;
}

export interface AiModelRow {
  model: string;
  provider: string;
  calls: number;
  costUsd: number;
}

export interface AiErrorRow {
  errorCode: string;
  purpose: string;
  model: string;
  count: number;
  lastSeenAt: string;
}

export interface AiLedger {
  windowDays: number;
  totalCalls: number;
  totalErrors: number;
  errorRate: number | null;
  totalCostUsd: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  costPerOrgUsd: number | null;
  byPurpose: AiPurposeRow[];
  byModel: AiModelRow[];
  errors: AiErrorRow[];
  truncated: boolean;
}

const LEDGER_LIMIT = 5000;

function percentile(values: readonly number[], fraction: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(fraction * sorted.length) - 1),
  );
  return sorted[index];
}

export async function loadAiLedger(
  scope: AdminScope,
  windowDays = 30,
): Promise<AiLedger> {
  const empty: AiLedger = {
    windowDays,
    totalCalls: 0,
    totalErrors: 0,
    errorRate: null,
    totalCostUsd: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    costPerOrgUsd: null,
    byPurpose: [],
    byModel: [],
    errors: [],
    truncated: false,
  };

  if (scope.orgIds.length === 0) return empty;

  const supabase = await createClient();
  const since = new Date(Date.now() - windowDays * 86_400_000).toISOString();

  const { data } = await supabase
    .from('er_ai_call')
    .select(
      'org_id, purpose, provider, model, input_tokens, output_tokens, cost_usd, latency_ms, status, error_code, created_at',
    )
    .in('org_id', scope.orgIds)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(LEDGER_LIMIT + 1);

  const rows = data ?? [];
  const truncated = rows.length > LEDGER_LIMIT;
  const window = rows.slice(0, LEDGER_LIMIT);

  if (window.length === 0) return { ...empty, truncated };

  const latenciesByPurpose = new Map<string, number[]>();
  const purposeMap = new Map<string, AiPurposeRow>();
  const modelMap = new Map<string, AiModelRow>();
  const errorMap = new Map<string, AiErrorRow>();

  let totalCost = 0;
  let totalInput = 0;
  let totalOutput = 0;
  let totalErrors = 0;

  for (const row of window) {
    const cost = row.cost_usd ?? 0;
    const input = row.input_tokens ?? 0;
    const output = row.output_tokens ?? 0;
    const isError = row.status === 'error';

    totalCost += cost;
    totalInput += input;
    totalOutput += output;
    if (isError) totalErrors += 1;

    const purpose = purposeMap.get(row.purpose) ?? {
      purpose: row.purpose,
      calls: 0,
      errors: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
      medianLatencyMs: null,
      p95LatencyMs: null,
    };

    purpose.calls += 1;
    purpose.errors += isError ? 1 : 0;
    purpose.inputTokens += input;
    purpose.outputTokens += output;
    purpose.costUsd += cost;
    purposeMap.set(row.purpose, purpose);

    if (row.latency_ms !== null) {
      const list = latenciesByPurpose.get(row.purpose) ?? [];
      list.push(row.latency_ms);
      latenciesByPurpose.set(row.purpose, list);
    }

    const modelKey = `${row.provider}/${row.model}`;
    const model = modelMap.get(modelKey) ?? {
      model: row.model,
      provider: row.provider,
      calls: 0,
      costUsd: 0,
    };
    model.calls += 1;
    model.costUsd += cost;
    modelMap.set(modelKey, model);

    if (isError) {
      const code = row.error_code ?? 'unknown';
      const errorKey = `${code}|${row.purpose}|${row.model}`;
      const entry = errorMap.get(errorKey) ?? {
        errorCode: code,
        purpose: row.purpose,
        model: row.model,
        count: 0,
        lastSeenAt: row.created_at,
      };
      entry.count += 1;
      if (row.created_at > entry.lastSeenAt) entry.lastSeenAt = row.created_at;
      errorMap.set(errorKey, entry);
    }
  }

  const byPurpose = [...purposeMap.values()].map((row) => {
    const latencies = latenciesByPurpose.get(row.purpose) ?? [];
    return {
      ...row,
      medianLatencyMs: percentile(latencies, 0.5),
      p95LatencyMs: percentile(latencies, 0.95),
    };
  });

  byPurpose.sort((a, b) => b.costUsd - a.costUsd);

  const byModel = [...modelMap.values()].sort((a, b) => b.calls - a.calls);
  const errors = [...errorMap.values()].sort((a, b) => b.count - a.count);

  const orgsWithCalls = new Set(window.map((row) => row.org_id)).size;

  return {
    windowDays,
    totalCalls: window.length,
    totalErrors,
    errorRate: window.length === 0 ? null : totalErrors / window.length,
    totalCostUsd: totalCost,
    totalInputTokens: totalInput,
    totalOutputTokens: totalOutput,
    costPerOrgUsd: orgsWithCalls === 0 ? null : totalCost / orgsWithCalls,
    byPurpose,
    byModel,
    errors,
    truncated,
  };
}
