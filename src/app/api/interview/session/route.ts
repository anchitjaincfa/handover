import { z } from 'zod';

import { createClient } from '@/lib/supabase/server';
import {
  REFRESH_INTENT_KEYS,
  SessionVersionConflictError,
  applyLifecycleAction,
  createSession,
  getInterviewOrg,
  toSessionView,
} from '@/features/interview';

export const runtime = 'nodejs';
export const maxDuration = 60;

const createSchema = z.object({
  kind: z
    .enum(['intake', 'exit_interview', 'refresh', 'objection'])
    .default('exit_interview'),
  arc: z
    .enum(['transferability', 'diligence', 'transaction'])
    .default('transferability'),
  title: z.string().min(1).max(200).optional(),
});

const lifecycleSchema = z.object({
  sessionId: z.uuid(),
  action: z.enum(['start', 'pause', 'resume', 'review', 'complete', 'abandon']),
  expectedVersion: z.number().int().min(0).max(60).optional(),
});

function problem(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request): Promise<Response> {
  const org = await getInterviewOrg();

  if (!org) {
    return problem(401, 'unauthenticated', 'Sign in to start an interview.');
  }

  if (!org.canWrite) {
    return problem(
      403,
      'read_only',
      'You have read-only access to this business.',
    );
  }

  const parsed = createSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return problem(400, 'bad_request', 'That is not a valid interview to start.');
  }

  const db = await createClient();

  try {
    const session = await createSession(db, {
      orgId: org.orgId,
      kind: parsed.data.kind,
      arc: parsed.data.arc,
      title: parsed.data.title,
      refreshIntentKeys:
        parsed.data.kind === 'refresh' ? REFRESH_INTENT_KEYS : undefined,
    });

    return Response.json({ session: toSessionView(session) }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'The interview could not be started.';

    return problem(500, 'create_failed', message);
  }
}

export async function PATCH(request: Request): Promise<Response> {
  const org = await getInterviewOrg();

  if (!org) {
    return problem(401, 'unauthenticated', 'Sign in to continue.');
  }

  if (!org.canWrite) {
    return problem(403, 'read_only', 'You have read-only access.');
  }

  const parsed = lifecycleSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    return problem(400, 'bad_request', 'That is not a valid change.');
  }

  const db = await createClient();

  try {
    const session = await applyLifecycleAction(db, {
      orgId: org.orgId,
      sessionId: parsed.data.sessionId,
      action: parsed.data.action,
      expectedVersion: parsed.data.expectedVersion,
    });

    return Response.json({ session: toSessionView(session) });
  } catch (error) {
    if (error instanceof SessionVersionConflictError) {
      return problem(409, 'version_conflict', error.message);
    }

    const message =
      error instanceof Error
        ? error.message
        : 'The interview could not be updated.';

    return problem(500, 'update_failed', message);
  }
}
