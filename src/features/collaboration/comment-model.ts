/** Targets supported by the `er_comment.target_type` constraint. */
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

/** `Marisol Reyes` -> `marisol-reyes`. Stable, lowercase, no spaces. */
export function toHandle(displayName: string): string {
  return displayName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Resolve in-app `@handle` tokens against the people in this workspace. */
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
