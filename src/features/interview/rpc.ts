import 'server-only';

import type { createClient } from '@/lib/supabase/server';
import type {
  CommitFact,
  ErCommitTurnArgs,
  ErCommitTurnResult,
} from '@/contracts/rpc';
import type { AiCallTelemetry } from '@/lib/ai/runtime';

/**
 * `supabase/migrations/0005_er_commit_turn_v2.sql` keeps the RPC signature
 * identical and adds four optional keys to each element of `p_facts`.
 * `src/contracts/rpc.ts` is frozen and predates 0005, so the extra keys are
 * declared here instead of being invented at the call site.
 *
 *   period_key     part of `er_fact_one_current_uq`; 'current' for
 *                  point-in-time facts, '2025-03' / 'fy2025' for time series.
 *   is_unknown     "the owner does not know" is a real answer, not a blank.
 *   unknown_reason required whenever `is_unknown` is true; the value must be
 *                  absent, and vice versa.
 *   derived_from   provenance edges into `er_fact_dependency`.
 */
export interface FactDependencyRef {
  source_fact_id: string;
  relation?: 'input' | 'component' | 'corroborates' | 'overrides';
  note?: string;
}

export interface CommitFactV2 extends Omit<CommitFact, 'value'> {
  value?: CommitFact['value'];
  period_key?: string;
  is_unknown?: boolean;
  unknown_reason?: string | null;
  derived_from?: Array<string | FactDependencyRef>;
}

export type CommitTurnArgsV2 = Omit<ErCommitTurnArgs, 'p_facts'> & {
  p_facts: CommitFactV2[];
};

export type Db = Awaited<ReturnType<typeof createClient>>;

/**
 * `src/contracts/database.ts` is generated and frozen, and it was generated
 * before `supabase/migrations/0002_er_hardening.sql` was applied. Four RPCs
 * introduced by 0002 — `er_append_assistant_question`, `er_resolve_conflict`,
 * `er_record_ai_call` and `er_append_event` — are therefore absent from the
 * generated `Functions` map and cannot be called through the typed client.
 *
 * why: this is the narrowest possible escape hatch. It is used only for those
 * four functions, every call site declares its own result type, and the
 * request-scoped client and its RLS are untouched. Delete this once
 * `database.ts` is regenerated (noted in INTEGRATION_NOTES.md).
 */
type UntypedRpc = (
  fn: string,
  args: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: { message: string } | null }>;

async function callUntypedRpc<T>(
  db: Db,
  fn: string,
  args: Record<string, unknown>,
): Promise<T> {
  const rpc = db.rpc as unknown as UntypedRpc;
  const { data, error } = await rpc(fn, args);

  if (error) {
    throw new RpcError(fn, error.message);
  }

  return data as T;
}

/**
 * Columns added by migrations 0003 and 0005 — `er_fact_definition.buyer_reason`
 * and `.subject_entity_kind`, `er_coverage_requirement.label`,
 * `.required_fact_keys` and `.applicability_rule`, `er_fact.period_key`,
 * `.is_unknown` and `.unknown_reason` — are absent from the frozen generated
 * `Database` type, so selecting them resolves to `SelectQueryError`.
 *
 * why: this is a read-only, RLS-respecting escape hatch for exactly those
 * columns. Every call site declares the row shape it expects. Delete it once
 * `src/contracts/database.ts` is regenerated against 0005.
 */
export interface LooseFilter
  extends PromiseLike<{
    data: unknown[] | null;
    error: { message: string } | null;
  }> {
  eq(column: string, value: unknown): LooseFilter;
  in(column: string, values: readonly unknown[]): LooseFilter;
  gte(column: string, value: unknown): LooseFilter;
  order(column: string, options?: { ascending?: boolean }): LooseFilter;
  limit(count: number): LooseFilter;
}

export function looseFrom(
  db: Db,
  table: string,
): { select(columns: string): LooseFilter } {
  return db.from(table as never) as unknown as {
    select(columns: string): LooseFilter;
  };
}

export async function looseRows<T>(query: LooseFilter): Promise<T[]> {
  const { data, error } = await query;

  if (error) throw new Error(error.message);

  return (data ?? []) as T[];
}

export class RpcError extends Error {
  constructor(
    readonly fn: string,
    message: string,
  ) {
    super(`${fn}: ${message}`);
    this.name = 'RpcError';
  }
}

/** True when the RPC failed because the session is not `active`. */
export function isInactiveSessionError(error: unknown): boolean {
  return (
    error instanceof RpcError &&
    /active session not found/i.test(error.message)
  );
}

/** True when `er_append_assistant_question` hit the two-ask ledger cap. */
export function isProbeCapError(error: unknown): boolean {
  return (
    error instanceof RpcError && /intent probe cap reached/i.test(error.message)
  );
}

export function isTurnCapError(error: unknown): boolean {
  return (
    error instanceof RpcError && /session turn cap reached/i.test(error.message)
  );
}

// ---------------------------------------------------------------------------
// Typed calls
// ---------------------------------------------------------------------------

/** The ONLY path that writes canonical facts. */
export async function commitTurn(
  db: Db,
  args: CommitTurnArgsV2,
): Promise<ErCommitTurnResult> {
  const { data, error } = await db.rpc('er_commit_turn', {
    p_org_id: args.p_org_id,
    p_session_id: args.p_session_id,
    p_idempotency_key: args.p_idempotency_key,
    // The generated signature types these as `Json`; the shapes are the
    // frozen `src/contracts/rpc.ts` interfaces.
    p_answer_message: args.p_answer_message as unknown as never,
    p_observations: args.p_observations as unknown as never,
    p_facts: args.p_facts as unknown as never,
    p_requirement_states: args.p_requirement_states as unknown as never,
    p_conflicts: args.p_conflicts as unknown as never,
    p_turn: args.p_turn as unknown as never,
  });

  if (error) throw new RpcError('er_commit_turn', error.message);

  return data as unknown as ErCommitTurnResult;
}

export interface AppendQuestionResult {
  messageId: string;
  ledgerId: string;
}

/**
 * Writes the assistant message and its question-ledger row together.
 * `er_message` and `er_question_ledger` are append-only tables with no direct
 * insert grant since migration 0002, so this RPC is the only way in.
 */
export async function appendAssistantQuestion(
  db: Db,
  input: {
    orgId: string;
    sessionId: string;
    clientMessageId: string;
    intentKey: string;
    content: string;
    metadata?: Record<string, unknown>;
  },
): Promise<AppendQuestionResult> {
  return callUntypedRpc<AppendQuestionResult>(
    db,
    'er_append_assistant_question',
    {
      p_org_id: input.orgId,
      p_session_id: input.sessionId,
      p_client_message_id: input.clientMessageId,
      p_intent_key: input.intentKey,
      p_content: input.content,
      p_metadata: input.metadata ?? {},
    },
  );
}

export type ConflictResolution =
  | 'keep_current'
  | 'accept_proposed'
  | 'dismiss';

export interface ResolveConflictResult {
  conflictId: string;
  resolution: ConflictResolution;
  factId: string | null;
}

export async function resolveConflict(
  db: Db,
  input: {
    orgId: string;
    conflictId: string;
    resolution: ConflictResolution;
  },
): Promise<ResolveConflictResult> {
  return callUntypedRpc<ResolveConflictResult>(db, 'er_resolve_conflict', {
    p_org_id: input.orgId,
    p_conflict_id: input.conflictId,
    p_resolution: input.resolution,
  });
}

/**
 * Cost ledger. One row per model call: model, tokens, latency, purpose.
 * Failures here are swallowed by the caller — a missing ledger row must never
 * cost the owner their answer.
 */
export async function recordAiCall(
  db: Db,
  input: {
    orgId: string;
    sessionId: string | null;
    telemetry: AiCallTelemetry;
  },
): Promise<string> {
  const { telemetry } = input;

  return callUntypedRpc<string>(db, 'er_record_ai_call', {
    p_org_id: input.orgId,
    p_session_id: input.sessionId,
    p_purpose: telemetry.purpose,
    p_provider: telemetry.provider,
    p_model: telemetry.model,
    p_request_id: telemetry.requestId,
    p_input_tokens: telemetry.inputTokens,
    p_output_tokens: telemetry.outputTokens,
    p_cost_usd: telemetry.costUsd,
    p_latency_ms: telemetry.latencyMs,
    p_status: telemetry.status,
    p_error_code: telemetry.errorCode,
  });
}

export async function appendSessionEvent(
  db: Db,
  input: {
    orgId: string;
    eventType: `session.${string}`;
    sessionId: string;
    payload?: Record<string, unknown>;
  },
): Promise<void> {
  await callUntypedRpc<string>(db, 'er_append_event', {
    p_org_id: input.orgId,
    p_event_type: input.eventType,
    p_subject_type: 'session',
    p_subject_id: input.sessionId,
    p_payload: input.payload ?? {},
  });
}
