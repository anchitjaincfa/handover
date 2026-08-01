import { z } from 'zod';

import { createClient } from '@/lib/supabase/server';
import {
  applyConflictResolution,
  getInterviewOrg,
  loadOpenConflicts,
} from '@/features/interview';

export const runtime = 'nodejs';
export const maxDuration = 60;

const resolveSchema = z.object({
  conflictId: z.uuid(),
  resolution: z.enum(['keep_current', 'accept_proposed', 'dismiss']),
  explanation: z.string().max(1_000).optional(),
});

function problem(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request): Promise<Response> {
  const org = await getInterviewOrg();

  if (!org) {
    return problem(401, 'unauthenticated', 'Sign in to resolve this.');
  }

  if (!org.canWrite) {
    return problem(
      403,
      'read_only',
      'You have read-only access to this business.',
    );
  }

  const parsed = resolveSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    return problem(400, 'bad_request', 'That is not a valid choice.');
  }

  const db = await createClient();

  try {
    const result = await applyConflictResolution(db, {
      orgId: org.orgId,
      conflictId: parsed.data.conflictId,
      resolution: parsed.data.resolution,
      explanation: parsed.data.explanation ?? null,
    });

    const remaining = await loadOpenConflicts(db, org.orgId);

    return Response.json({ resolved: result, remaining });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'That could not be resolved right now.';

    return problem(500, 'resolve_failed', message);
  }
}
