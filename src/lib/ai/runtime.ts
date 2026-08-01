import 'server-only';

import { gateway } from 'ai';

import { env } from '@/config/env';

/**
 * Model access and failure handling for every Handover AI call.
 *
 * Models are always resolved through the Vercel AI Gateway with `gateway(id)`.
 * Authentication is Vercel OIDC. There is deliberately no API key anywhere in
 * this codebase, and `AI_GATEWAY_API_KEY` is never read or set — if it existed
 * the Gateway would prefer it over OIDC even when invalid.
 */

export const AI_PURPOSE = {
  INTERVIEW_EXTRACTION: 'interview.extraction',
  INTERVIEW_PHRASING: 'interview.phrasing',
} as const;

export type AiPurpose = (typeof AI_PURPOSE)[keyof typeof AI_PURPOSE];

export type AiCallStatus = 'success' | 'error' | 'aborted';

/**
 * One row of the AI cost ledger. Produced by `src/lib/ai/**`, written to
 * `er_ai_call` by the feature that owns the request.
 */
export interface AiCallTelemetry {
  purpose: AiPurpose;
  provider: string;
  model: string;
  requestId: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
  latencyMs: number;
  status: AiCallStatus;
  errorCode: string | null;
}

export function interviewModel() {
  return gateway(env.AI_INTERVIEW_MODEL);
}

/** `anthropic/claude-sonnet-5` → `anthropic`. */
export function providerOf(modelId: string): string {
  const slash = modelId.indexOf('/');
  return slash > 0 ? modelId.slice(0, slash) : 'gateway';
}

// ---------------------------------------------------------------------------
// Failure classification
// ---------------------------------------------------------------------------

export interface AiFailure {
  code: string;
  message: string;
  status: AiCallStatus;
  retryable: boolean;
  /** True when the Gateway told us to slow down. */
  rateLimited: boolean;
}

function statusCodeOf(error: unknown): number | null {
  if (error !== null && typeof error === 'object') {
    const candidate = error as { statusCode?: unknown; status?: unknown };
    if (typeof candidate.statusCode === 'number') return candidate.statusCode;
    if (typeof candidate.status === 'number') return candidate.status;
  }

  return null;
}

export function classifyAiError(error: unknown): AiFailure {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return {
      code: 'aborted',
      message: 'The request was cancelled.',
      status: 'aborted',
      retryable: false,
      rateLimited: false,
    };
  }

  const message =
    error instanceof Error ? error.message : 'Unknown model error.';
  const statusCode = statusCodeOf(error);

  if (statusCode === 429) {
    return {
      code: 'rate_limited',
      message,
      status: 'error',
      retryable: true,
      rateLimited: true,
    };
  }

  if (statusCode === 401 || statusCode === 403) {
    return {
      code: 'gateway_unauthorized',
      message,
      status: 'error',
      retryable: false,
      rateLimited: false,
    };
  }

  if (statusCode !== null && statusCode >= 500) {
    return {
      code: `upstream_${statusCode}`,
      message,
      status: 'error',
      retryable: true,
      rateLimited: false,
    };
  }

  if (/timeout|ETIMEDOUT|ECONNRESET|fetch failed/i.test(message)) {
    return {
      code: 'network',
      message,
      status: 'error',
      retryable: true,
      rateLimited: false,
    };
  }

  return {
    code: statusCode === null ? 'model_error' : `http_${statusCode}`,
    message,
    status: 'error',
    retryable: false,
    rateLimited: false,
  };
}

/**
 * One retry, and only for transient failures. An interview turn has a 60s
 * budget and the owner is watching a cursor blink; a retry storm is worse than
 * a missing extraction, which the deterministic path already tolerates.
 */
export async function withSingleRetry<T>(
  run: (attempt: number) => Promise<T>,
  options: { signal?: AbortSignal; backoffMs?: number } = {},
): Promise<T> {
  try {
    return await run(0);
  } catch (error) {
    const failure = classifyAiError(error);

    if (!failure.retryable || options.signal?.aborted) throw error;

    const backoff = options.backoffMs ?? (failure.rateLimited ? 1_200 : 400);
    await new Promise((resolve) => setTimeout(resolve, backoff));

    if (options.signal?.aborted) throw error;

    return run(1);
  }
}

export function isAiEnabled(): boolean {
  return env.AI_ENABLED;
}
