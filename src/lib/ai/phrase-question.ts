import 'server-only';

import { streamText, type ModelMessage } from 'ai';

import { env } from '@/config/env';
import {
  INTERVIEWER_INSTRUCTIONS,
  buildInterviewerPrompt,
} from '@/lib/ai/prompts';
import { CREDENTIAL_DEFLECTION } from '@/lib/ai/credential-safety';
import {
  AI_PURPOSE,
  classifyAiError,
  interviewModel,
  providerOf,
  type AiCallTelemetry,
} from '@/lib/ai/runtime';
import type { NextIntent } from '@/features/interview/next-intent';

export interface PhrasingInput {
  selectedIntent: NextIntent;
  /** The deterministic phrasing. The model rewords this, nothing else. */
  scriptedQuestion: string;
  previousAnswerSummary: string | null;
  businessName: string;
  /** Prior turns, oldest first. Trimmed by the caller. */
  history: readonly { role: 'assistant' | 'user'; content: string }[];
  /** Prepend the credential deflection sentence to the question. */
  deflectCredential: boolean;
  signal?: AbortSignal;
}

/**
 * Start the phrasing call. The caller pipes `result.stream` through
 * `toUIMessageStream`; nothing critical depends on it finishing.
 *
 * `maxOutputTokens` is 180 by contract. The model is given the already-chosen
 * intent and the deterministic question text — it may only reword.
 */
export function startPhrasing(input: PhrasingInput) {
  const modelId = env.AI_INTERVIEW_MODEL;
  const startedAt = Date.now();

  const messages: ModelMessage[] = input.history.map((entry) => ({
    role: entry.role,
    content: entry.content,
  }));

  const instructions = input.deflectCredential
    ? `${INTERVIEWER_INSTRUCTIONS}\n\nThe owner just volunteered a credential. Open with exactly this sentence, then ask the question: "${CREDENTIAL_DEFLECTION}"`
    : INTERVIEWER_INSTRUCTIONS;

  const prompt = [
    buildInterviewerPrompt({
      selectedIntent: input.selectedIntent,
      previousAnswerSummary: input.previousAnswerSummary,
      businessName: input.businessName,
    }),
    '',
    'APPROVED QUESTION TEXT',
    input.scriptedQuestion,
    '',
    'Reword the approved question text so it follows naturally from the',
    'conversation. Keep its meaning and scope exactly. Ask nothing else.',
  ].join('\n');

  messages.push({ role: 'user', content: prompt });

  const result = streamText({
    model: interviewModel(),
    instructions,
    messages,
    maxOutputTokens: 180,
    temperature: 0.3,
    abortSignal: input.signal,
    telemetry: {
      isEnabled: true,
      functionId: 'handover.interview.phrase.v1',
    },
  });

  const telemetry = (async (): Promise<AiCallTelemetry> => {
    try {
      const [usage, response] = await Promise.all([
        result.usage,
        result.response,
      ]);

      return {
        purpose: AI_PURPOSE.INTERVIEW_PHRASING,
        provider: providerOf(modelId),
        model: modelId,
        requestId: response.id || null,
        inputTokens: usage.inputTokens ?? null,
        outputTokens: usage.outputTokens ?? null,
        costUsd: null,
        latencyMs: Date.now() - startedAt,
        status: 'success',
        errorCode: null,
      };
    } catch (error) {
      const failure = classifyAiError(error);

      return {
        purpose: AI_PURPOSE.INTERVIEW_PHRASING,
        provider: providerOf(modelId),
        model: modelId,
        requestId: null,
        inputTokens: null,
        outputTokens: null,
        costUsd: null,
        latencyMs: Date.now() - startedAt,
        status: failure.status,
        errorCode: failure.code,
      };
    }
  })();

  return { result, telemetry };
}
