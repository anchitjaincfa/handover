import { z } from 'zod';

import {
  askGrillQuestion,
  generationAvailability,
  grillQuestionSchema,
  loadGenerationPacket,
  requireOrgContext,
  scoreGrillAnswer,
} from '@/features/artifacts';

/**
 * The buyer simulator.
 *
 * Two modes on one route: ask the next question, or score the answer just
 * given. Nothing is persisted — a rehearsal is not evidence about the
 * business, and writing it anywhere near the fact store would corrupt the one
 * path that is allowed to create facts.
 */
export const runtime = 'nodejs';
export const maxDuration = 60;

const bodySchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('ask'),
    personaId: z.string().min(1).max(64),
    asked: z.array(z.string().max(700)).max(30).default([]),
  }),
  z.object({
    mode: z.literal('score'),
    personaId: z.string().min(1).max(64),
    question: grillQuestionSchema,
    answer: z.string().min(1).max(6_000),
  }),
]);

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export async function POST(request: Request): Promise<Response> {
  const availability = generationAvailability();

  if (!availability.enabled) {
    return json({ ok: false, error: availability.reason }, 503);
  }

  let parsed: z.infer<typeof bodySchema>;

  try {
    parsed = bodySchema.parse(await request.json());
  } catch {
    return json({ ok: false, error: 'That request was not understood.' }, 400);
  }

  let context;

  try {
    context = await requireOrgContext();
  } catch {
    return json({ ok: false, error: 'Sign in again to keep going.' }, 401);
  }

  const packet = await loadGenerationPacket({
    orgId: context.orgId,
    orgName: context.orgName,
  });

  if (parsed.mode === 'ask') {
    const result = await askGrillQuestion({
      personaId: parsed.personaId,
      packet,
      asked: parsed.asked,
    });

    if (!result.ok) return json({ ok: false, error: result.error }, 502);

    return json({ ok: true, question: result.value }, 200);
  }

  const result = await scoreGrillAnswer({
    personaId: parsed.personaId,
    packet,
    question: parsed.question,
    answer: parsed.answer,
  });

  if (!result.ok) return json({ ok: false, error: result.error }, 502);

  return json({ ok: true, evaluation: result.value }, 200);
}
