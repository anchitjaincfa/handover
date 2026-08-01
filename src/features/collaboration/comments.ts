import 'server-only';

import { createClient } from '@/lib/supabase/server';

/**
 * One polymorphic comment table, one panel. `er_comment.target_type` is a CHECK
 * constraint with exactly these five values — there is no free-form target, so
 * a comment cannot be attached to an analysis view until a migration adds one.
 */
export const COMMENT_TARGET = {
  ARTIFACT: 'artifact',
  ARTIFACT_SECTION: 'artifact_section',
  WORK_ITEM: 'work_item',
  CONFLICT: 'conflict',
  DOCUMENT: 'document',
} as const;

export type CommentTarget =
  (typeof COMMENT_TARGET)[keyof typeof COMMENT_TARGET];

export const COMMENT_MAX_LENGTH = 10_000;

export interface OrgPerson {
  userId: string;
  displayName: string;
  role: string;
  /** The `@handle` used for mentions. Derived, never stored. */
  handle: string;
}

export interface CommentRecord {
  id: string;
  orgId: string;
  targetType: CommentTarget;
  targetId: string;
  parentCommentId: string | null;
  body: string;
  authorUserId: string | null;
  authorName: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
  resolvedByName: string | null;
  createdAt: string;
  updatedAt: string;
  replies: CommentRecord[];
}

export interface CommentThread {
  target: { type: CommentTarget; id: string };
  comments: CommentRecord[];
  openCount: number;
  resolvedCount: number;
  people: OrgPerson[];
}

/** `Marisol Reyes` → `marisol-reyes`. Stable, lowercase, no spaces. */
export function toHandle(displayName: string): string {
  return displayName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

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

/**
 * Extracts `@handle` tokens from a comment body and resolves them to members.
 * Mentions are in-app only — nothing is emailed, and nothing is stored beyond
 * the text itself plus one `comment.mentioned` audit event.
 */
export function extractMentions(
  body: string,
  people: readonly OrgPerson[],
): OrgPerson[] {
  const found = new Map<string, OrgPerson>();
  const pattern = /@([a-z0-9][a-z0-9-]*)/gi;

  for (const match of body.matchAll(pattern)) {
    const handle = match[1].toLowerCase();
    const person = people.find((candidate) => candidate.handle === handle);
    if (person) found.set(person.userId, person);
  }

  return [...found.values()];
}
