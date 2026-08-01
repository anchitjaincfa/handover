import 'server-only';

import { createClient } from '@/lib/supabase/server';
import {
  toHandle,
  type CommentRecord,
  type CommentTarget,
  type CommentThread,
  type OrgPerson,
} from './comment-model';

export async function listOrgPeople(orgId: string): Promise<OrgPerson[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('er_member')
    .select('user_id, role, display_name')
    .eq('org_id', orgId);

  const people = (data ?? []).map((row) => {
    const displayName =
      row.display_name && row.display_name.trim().length > 0
        ? row.display_name.trim()
        : 'Unnamed member';

    return {
      userId: row.user_id,
      displayName,
      role: row.role,
      handle: toHandle(displayName) || row.user_id.slice(0, 8),
    };
  });

  people.sort((a, b) => a.displayName.localeCompare(b.displayName));
  return people;
}

function nameFor(
  people: readonly OrgPerson[],
  userId: string | null,
): string {
  if (!userId) return 'Handover';
  return (
    people.find((person) => person.userId === userId)?.displayName ??
    'A member who has since left'
  );
}

export async function loadCommentThread(
  orgId: string,
  targetType: CommentTarget,
  targetId: string,
): Promise<CommentThread> {
  const supabase = await createClient();
  const people = await listOrgPeople(orgId);

  const { data } = await supabase
    .from('er_comment')
    .select(
      'id, org_id, target_type, target_id, parent_comment_id, body, author_user_id, resolved_at, resolved_by, created_at, updated_at',
    )
    .eq('org_id', orgId)
    .eq('target_type', targetType)
    .eq('target_id', targetId)
    .order('created_at', { ascending: true });

  const byId = new Map<string, CommentRecord>();
  const roots: CommentRecord[] = [];

  for (const row of data ?? []) {
    const record: CommentRecord = {
      id: row.id,
      orgId: row.org_id,
      targetType: row.target_type as CommentTarget,
      targetId: row.target_id,
      parentCommentId: row.parent_comment_id,
      body: row.body,
      authorUserId: row.author_user_id,
      authorName: nameFor(people, row.author_user_id),
      resolvedAt: row.resolved_at,
      resolvedBy: row.resolved_by,
      resolvedByName: row.resolved_by
        ? nameFor(people, row.resolved_by)
        : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      replies: [],
    };
    byId.set(record.id, record);
  }

  for (const record of byId.values()) {
    const parent = record.parentCommentId
      ? byId.get(record.parentCommentId)
      : undefined;
    if (parent) parent.replies.push(record);
    else roots.push(record);
  }

  const openCount = roots.filter((c) => c.resolvedAt === null).length;

  return {
    target: { type: targetType, id: targetId },
    comments: roots,
    openCount,
    resolvedCount: roots.length - openCount,
    people,
  };
}

/** Open (unresolved) root comment counts for a batch of targets. */
export async function countOpenComments(
  orgId: string,
  targetType: CommentTarget,
  targetIds: readonly string[],
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  if (targetIds.length === 0) return counts;

  const supabase = await createClient();

  const { data } = await supabase
    .from('er_comment')
    .select('target_id')
    .eq('org_id', orgId)
    .eq('target_type', targetType)
    .in('target_id', [...targetIds])
    .is('parent_comment_id', null)
    .is('resolved_at', null);

  for (const row of data ?? []) {
    counts[row.target_id] = (counts[row.target_id] ?? 0) + 1;
  }

  return counts;
}
