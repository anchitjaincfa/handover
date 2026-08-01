import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  toUIMessageStream,
  type ToolSet,
  type UIMessage,
} from 'ai';
import { z } from 'zod';

import { env } from '@/config/env';
import {
  CREDENTIAL_NOTICE_TITLE,
  CREDENTIAL_DEFLECTION,
} from '@/lib/ai/credential-safety';
import { startPhrasing } from '@/lib/ai/phrase-question';
import type { AiCallTelemetry } from '@/lib/ai/runtime';
import { createClient } from '@/lib/supabase/server';
import {
  SESSION_PHASE,
  SessionVersionConflictError,
  TurnRejectedError,
  buildSessionSnapshot,
  getInterviewOrg,
  loadOpenConflicts,
  persistQuestion,
  previousAnswerSummary,
  runTurn,
  writeCostLedger,
  type InterviewDataParts,
  type TurnCommittedData,
  type TurnNoticeData,
} from '@/features/interview';

export const runtime = 'nodejs';
export const maxDuration = 60;

type InterviewUIMessage = UIMessage<never, InterviewDataParts>;

/**
 * Never trust a client-submitted message. Everything below is validated before
 * a single row is written, and the answer text is credential-scrubbed inside
 * `runTurn` before it reaches `er_commit_turn`.
 */
const turnRequestSchema = z.object({
  sessionId: z.uuid(),
  idempotencyKey: z.string().min(8).max(200),
  clientMessageId: z.string().min(1).max(200),
  answer: z.string().max(20_000).default(''),
  expectedVersion: z.number().int().min(0).max(60),
  answeredIntentKey: z
    .string()
    .max(160)
    .regex(/^[a-z][a-z0-9_.:-]*$/)
    .or(z.literal(''))
    .default(''),
  mode: z.enum(['answer', 'resume_question']).default('answer'),
  inputMode: z.enum(['text', 'voice']).default('text'),
  messages: z.array(z.unknown()).max(200).optional(),
});

function problem(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

function historyFrom(messages: unknown[] | undefined) {
  if (!messages) return [];

  const parsed: { role: 'assistant' | 'user'; content: string }[] = [];

  for (const raw of messages.slice(-8)) {
    if (raw === null || typeof raw !== 'object') continue;

    const message = raw as {
      role?: unknown;
      parts?: unknown;
    };

    if (message.role !== 'assistant' && message.role !== 'user') continue;
    if (!Array.isArray(message.parts)) continue;

    const text = message.parts
      .filter(
        (part): part is { type: 'text'; text: string } =>
          part !== null &&
          typeof part === 'object' &&
          (part as { type?: unknown }).type === 'text' &&
          typeof (part as { text?: unknown }).text === 'string',
      )
      .map((part) => part.text)
      .join('\n')
      .trim();

    if (text.length > 0) {
      parsed.push({ role: message.role, content: text.slice(0, 2_000) });
    }
  }

  return parsed;
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return problem(400, 'bad_request', 'The request body was not valid JSON.');
  }

  const parsed = turnRequestSchema.safeParse(body);

  if (!parsed.success) {
    return problem(
      400,
      'bad_request',
      'That request was not something the interview accepts.',
    );
  }

  const payload = parsed.data;
  const org = await getInterviewOrg();

  if (!org) {
    return problem(401, 'unauthenticated', 'Sign in to continue the interview.');
  }

  const db = await createClient();

  // -------------------------------------------------------------------------
  // Commit BEFORE streaming. If anything below throws, nothing has been said
  // to the owner yet and they can safely send the same answer again — the
  // idempotency key makes the retry a no-op.
  // -------------------------------------------------------------------------
  let turn;

  try {
    turn = await runTurn({
      db,
      org,
      payload: {
        sessionId: payload.sessionId,
        idempotencyKey: payload.idempotencyKey,
        clientMessageId: payload.clientMessageId,
        answer: payload.answer,
        expectedVersion: payload.expectedVersion,
        answeredIntentKey: payload.answeredIntentKey,
        mode: payload.mode,
        inputMode: payload.inputMode,
      },
      signal: request.signal,
    });
  } catch (error) {
    if (error instanceof SessionVersionConflictError) {
      return problem(409, 'version_conflict', error.message);
    }

    if (error instanceof TurnRejectedError) {
      return problem(error.status, error.code, error.message);
    }

    const message =
      error instanceof Error ? error.message : 'The answer could not be saved.';

    return problem(500, 'commit_failed', message);
  }

  const snapshot = buildSessionSnapshot(turn.context);
  const conflicts = await loadOpenConflicts(db, org.orgId).catch(() => []);

  const scriptedText = turn.selected.text;

  const turnData: TurnCommittedData = {
    turnId: turn.commit?.turnId ?? null,
    ordinal: turn.commit?.ordinal ?? turn.context.session.turnCount,
    idempotentReplay: turn.commit?.idempotentReplay ?? false,
    nextIntentKey: turn.selected.intent.intentKey,
    version: turn.version,
    phase: turn.context.session.metadata.phase,
    captured: turn.captured,
    newConflicts: conflicts.filter((conflict) =>
      turn.newConflictIds.includes(conflict.id),
    ),
    coverage: snapshot.coverage,
    question: {
      intentKey: turn.selected.intent.intentKey,
      text: scriptedText,
      domain: turn.selected.domain,
      arc: turn.selected.arc,
      buyerReason: turn.selected.buyerReason,
      recovered: payload.mode === 'resume_question',
    },
    estimatedMinutesRemaining: snapshot.estimatedMinutesRemaining,
  };

  const notices: TurnNoticeData[] = [];

  if (turn.credentialRedacted) {
    notices.push({
      tone: 'caution',
      title: CREDENTIAL_NOTICE_TITLE,
      body: CREDENTIAL_DEFLECTION,
    });
  }

  if (turn.extractionFailed) {
    notices.push({
      tone: 'info',
      title: 'Saved without automatic read-through',
      body: 'Your answer is recorded word for word. The automatic pass that pulls figures out of it did not run this time, so nothing was guessed.',
    });
  }

  if (turn.analysisRefreshFailed) {
    notices.push({
      tone: 'info',
      title: 'Answer saved; analysis refresh delayed',
      body: 'Your answer is safely on file. The readiness score and analysis did not refresh this time and will catch up after a later save.',
    });
  }

  if (turnData.phase === SESSION_PHASE.REVIEW) {
    notices.push({
      tone: 'info',
      title: 'This sitting is complete',
      body: 'Everything you said is saved. Take a look at the summary below.',
    });
  }

  const telemetry: AiCallTelemetry[] = [...turn.telemetry];
  const originalMessages = (payload.messages ?? []) as InterviewUIMessage[];

  // -------------------------------------------------------------------------
  // Only now do we stream. The model is rewording an already-chosen,
  // already-committed question; if it fails we fall back to the deterministic
  // text and the owner never sees a broken turn.
  // -------------------------------------------------------------------------
  const stream = createUIMessageStream<InterviewUIMessage>({
    originalMessages,
    onError: () =>
      'Something went wrong while writing that question. Your answer is saved.',
    execute: async ({ writer }) => {
      writer.write({ type: 'start' });
      writer.write({ type: 'data-turn', data: turnData });

      for (const notice of notices) {
        writer.write({ type: 'data-notice', data: notice });
      }

      let finalText = scriptedText;

      if (env.AI_ENABLED) {
        const phrasing = startPhrasing({
          selectedIntent: turn.selected.intent,
          scriptedQuestion: scriptedText,
          previousAnswerSummary: previousAnswerSummary(turn.answerText),
          businessName: org.orgName,
          history: historyFrom(payload.messages),
          deflectCredential: turn.credentialRedacted,
          signal: request.signal,
        });

        try {
          writer.merge(
            toUIMessageStream<ToolSet, InterviewUIMessage>({
              stream: phrasing.result.stream,
              originalMessages,
              sendStart: false,
              sendFinish: false,
              onError: () => 'The question could not be written.',
            }),
          );

          const modelText = (await phrasing.result.text).trim();
          if (modelText.length > 0) finalText = modelText;
        } catch {
          // Fall through: the deterministic text below is written instead.
          const id = crypto.randomUUID();
          writer.write({ type: 'text-start', id });
          writer.write({ type: 'text-delta', id, delta: scriptedText });
          writer.write({ type: 'text-end', id });
          finalText = scriptedText;
        }

        telemetry.push(await phrasing.telemetry);
      } else {
        const id = crypto.randomUUID();
        writer.write({ type: 'text-start', id });
        writer.write({ type: 'text-delta', id, delta: scriptedText });
        writer.write({ type: 'text-end', id });
      }

      const stored = await persistQuestion({
        db,
        orgId: org.orgId,
        sessionId: payload.sessionId,
        intentKey: turn.selected.intent.intentKey,
        text: finalText,
        domain: turn.selected.domain,
        buyerReason: turn.selected.buyerReason,
      });

      if (!stored.ok && stored.probeCapReached) {
        writer.write({
          type: 'data-notice',
          data: {
            tone: 'info',
            title: 'Moving on',
            body: 'We have already been round this one twice, so I will leave it and come back to it another day.',
          },
        });
      }

      writer.write({ type: 'finish' });

      await writeCostLedger(db, org.orgId, payload.sessionId, telemetry);
    },
  });

  return createUIMessageStreamResponse({ stream });
}
