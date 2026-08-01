'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { createClient } from '@/lib/supabase/server';

import { resolveWorkspace } from './access';
import {
  COMMENT_MAX_LENGTH,
  extractMentions,
  listOrgPeople,
  type CommentTarget,
} from './comments';
import { EVENT_TYPE, appendEvent } from './events';

export interface CommentActionResult {
  ok: boolean;
  message: string | null;
}

export const IDLE_COMMENT_RESULT: CommentActionResult = {
  ok: false,
  message: null,
};

const targetSchema = z.enum([
  'artifact',
  'artifact_section',
  'work_item',
  'conflict',
  'document',
]);

const postSchema = z.object({
  orgId: z.string().uuid(),
  targetType: targetSchema,
  targetId: z.string().uuid(),
  parentCommentId: z.string().uuid().nullable(),
  body: z.string().trim().min(1).max(COMMENT_MAX_LENGTH),
  path: z.string().startsWith('/'),
});

function field(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export async function postComment(
  _previous: CommentActionResult,
  formData: FormData,
): Promise<CommentActionResult> {
  const parsed = postSchema.safeParse({
    orgId: field(formData, 'orgId'),
    targetType: field(formData, 'targetType'),
    targetId: field(formData, 'targetId'),
    parentCommentId: field(formData, 'parentCommentId'),
    body: formData.get('body'),
    path: field(formData, 'path'),
  });

  if (!parsed.success) {
    return { ok: false, message: 'Write something before posting.' };
  }

  const input = parsed.data;
  const resolution = await resolveWorkspace({ orgId: input.orgId });

  if (resolution.status !== 'ok') {
    return { ok: false, message: 'Sign in again to leave a comment.' };
  }

  if (!resolution.context.canWrite) {
    return {
      ok: false,
      message:
        'Your access is read-only, so you cannot add comments here. Ask the owner to change your role.',
    };
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('er_comment')
    .insert({
      org_id: input.orgId,
      target_type: input.targetType,
      target_id: input.targetId,
      parent_comment_id: input.parentCommentId,
      body: input.body,
      author_user_id: resolution.context.userId,
    })
    .select('id')
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: 'That comment did not save. Try again in a moment.',
    };
  }

  await appendEvent({
    orgId: input.orgId,
    type: EVENT_TYPE.COMMENT_CREATED,
    subjectType: input.targetType,
    subjectId: input.targetId,
    payload: { comment_id: data.id },
  });

  const people = await listOrgPeople(input.orgId);
  const mentioned = extractMentions(input.body, people);

  if (mentioned.length > 0) {
    await appendEvent({
      orgId: input.orgId,
      type: EVENT_TYPE.COMMENT_MENTIONED,
      subjectType: input.targetType,
      subjectId: input.targetId,
      payload: {
        comment_id: data.id,
        mentioned: mentioned.map((person) => person.displayName),
      },
    });
  }

  revalidatePath(input.path);

  return {
    ok: true,
    message:
      mentioned.length > 0
        ? `Posted. ${mentioned.map((p) => p.displayName).join(', ')} will see this in the activity feed.`
        : 'Posted.',
  };
}

const resolveSchema = z.object({
  orgId: z.string().uuid(),
  commentId: z.string().uuid(),
  path: z.string().startsWith('/'),
  reopen: z.boolean(),
});

export async function setCommentResolved(
  formData: FormData,
): Promise<void> {
  const parsed = resolveSchema.safeParse({
    orgId: field(formData, 'orgId'),
    commentId: field(formData, 'commentId'),
    path: field(formData, 'path'),
    reopen: formData.get('reopen') === 'true',
  });

  if (!parsed.success) return;

  const input = parsed.data;
  const resolution = await resolveWorkspace({ orgId: input.orgId });
  if (resolution.status !== 'ok' || !resolution.context.canWrite) return;

  const supabase = await createClient();

  await supabase
    .from('er_comment')
    .update({
      resolved_at: input.reopen ? null : new Date().toISOString(),
      resolved_by: input.reopen ? null : resolution.context.userId,
      updated_at: new Date().toISOString(),
    })
    .eq('org_id', input.orgId)
    .eq('id', input.commentId);

  await appendEvent({
    orgId: input.orgId,
    type: input.reopen
      ? EVENT_TYPE.COMMENT_REOPENED
      : EVENT_TYPE.COMMENT_RESOLVED,
    subjectType: 'comment',
    subjectId: input.commentId,
  });

  revalidatePath(input.path);
}
