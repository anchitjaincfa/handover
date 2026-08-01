import 'server-only';

import { Output, generateText } from 'ai';

import { env } from '@/config/env';
import {
  interviewExtractionSchema,
  type InterviewExtraction,
} from '@/lib/ai/extraction';
import {
  EXTRACTION_INSTRUCTIONS,
  buildExtractionPrompt,
} from '@/lib/ai/prompts';
import {
  containsCredential,
  isCredentialKey,
  scrubCredentials,
} from '@/lib/ai/credential-safety';
import {
  AI_PURPOSE,
  classifyAiError,
  interviewModel,
  providerOf,
  withSingleRetry,
  type AiCallTelemetry,
  type AiFailure,
} from '@/lib/ai/runtime';
import type { NextIntent } from '@/features/interview/next-intent';

export interface ExtractionContext {
  selectedIntent: NextIntent;
  latestAnswer: string;
  entityCatalogJson: string;
  currentFactsJson: string;
  activeRequirementsJson: string;
  allowedFactKeysJson: string;
  evidenceContextJson: string;
}

export interface ExtractionOutcome {
  /** Null when AI is disabled or the call failed. Never a partial object. */
  extraction: InterviewExtraction | null;
  telemetry: AiCallTelemetry | null;
  failure: AiFailure | null;
  /** True when the extractor found and dropped credential-shaped content. */
  credentialsDropped: boolean;
}

const EMPTY_OUTCOME: ExtractionOutcome = {
  extraction: null,
  telemetry: null,
  failure: null,
  credentialsDropped: false,
};

/**
 * Propose observations from one owner answer.
 *
 * The model NEVER writes a canonical fact here — it returns proposals that
 * `er_commit_turn` validates and persists inside a single transaction. When
 * `AI_ENABLED=false` this returns immediately, before any model is even
 * constructed, and the interview continues on its deterministic path.
 */
export async function extractTurn(
  context: ExtractionContext,
  options: { signal?: AbortSignal } = {},
): Promise<ExtractionOutcome> {
  if (!env.AI_ENABLED) return EMPTY_OUTCOME;

  const modelId = env.AI_INTERVIEW_MODEL;
  const startedAt = Date.now();

  try {
    const result = await withSingleRetry(
      () =>
        generateText({
          model: interviewModel(),
          instructions: EXTRACTION_INSTRUCTIONS,
          prompt: buildExtractionPrompt(context),
          output: Output.object({
            schema: interviewExtractionSchema,
            name: 'interview_extraction',
            description:
              'Observations, canonical fact proposals, requirement updates and redactions supported by the latest owner answer.',
          }),
          temperature: 0,
          maxOutputTokens: 4_000,
          abortSignal: options.signal,
          telemetry: {
            isEnabled: true,
            functionId: 'handover.interview.extract.v1',
          },
        }),
      { signal: options.signal },
    );

    const sanitized = sanitizeExtraction(result.output);

    return {
      extraction: sanitized.extraction,
      telemetry: {
        purpose: AI_PURPOSE.INTERVIEW_EXTRACTION,
        provider: providerOf(modelId),
        model: modelId,
        requestId: result.response.id || null,
        inputTokens: result.usage.inputTokens ?? null,
        outputTokens: result.usage.outputTokens ?? null,
        costUsd: null,
        latencyMs: Date.now() - startedAt,
        status: 'success',
        errorCode: null,
      },
      failure: null,
      credentialsDropped: sanitized.credentialsDropped,
    };
  } catch (error) {
    const failure = classifyAiError(error);

    return {
      extraction: null,
      telemetry: {
        purpose: AI_PURPOSE.INTERVIEW_EXTRACTION,
        provider: providerOf(modelId),
        model: modelId,
        requestId: null,
        inputTokens: null,
        outputTokens: null,
        costUsd: null,
        latencyMs: Date.now() - startedAt,
        status: failure.status,
        errorCode: failure.code,
      },
      failure,
      credentialsDropped: false,
    };
  }
}

interface SanitizeResult {
  extraction: InterviewExtraction;
  credentialsDropped: boolean;
}

/**
 * Second pass over the model's output. The prompt already forbids credentials
 * and the schema has a `redactions` array, but the schema cannot enforce that
 * the model actually used it. Anything that still looks like a secret is
 * dropped here, before it can reach `er_commit_turn`.
 */
export function sanitizeExtraction(
  extraction: InterviewExtraction,
): SanitizeResult {
  let dropped = false;

  const safeQuote = (quote: string): string => {
    const scrubbed = scrubCredentials(quote);
    if (scrubbed.redacted) dropped = true;
    return scrubbed.text;
  };

  const observations = extraction.observations.filter((observation) => {
    const key = observation.factKey ?? observation.freeformKey ?? '';

    if (isCredentialKey(key) || containsCredential(observation.value)) {
      dropped = true;
      return false;
    }

    return true;
  });

  const canonicalFactProposals = extraction.canonicalFactProposals.filter(
    (proposal) => {
      if (
        isCredentialKey(proposal.factKey) ||
        containsCredential(proposal.value)
      ) {
        dropped = true;
        return false;
      }

      return true;
    },
  );

  const suggestedFreeformNotes = extraction.suggestedFreeformNotes.filter(
    (note) => {
      if (isCredentialKey(note.key) || containsCredential(note.value)) {
        dropped = true;
        return false;
      }

      return true;
    },
  );

  if (extraction.redactions.length > 0) dropped = true;

  return {
    credentialsDropped: dropped,
    extraction: {
      ...extraction,
      observations: observations.map((observation) => ({
        ...observation,
        exactQuote: safeQuote(observation.exactQuote),
      })),
      canonicalFactProposals: canonicalFactProposals.map((proposal) => ({
        ...proposal,
        exactQuote: safeQuote(proposal.exactQuote),
      })),
      suggestedFreeformNotes: suggestedFreeformNotes.map((note) => ({
        ...note,
        exactQuote: safeQuote(note.exactQuote),
      })),
      requirementUpdates: extraction.requirementUpdates,
      // The sensitive substrings themselves are never persisted. Only the
      // fact that something was removed travels any further.
      redactions: [],
    },
  };
}
