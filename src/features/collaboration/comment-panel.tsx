import {
  Avatar,
  Badge,
  Card,
  CardBody,
  CardHeader,
  Divider,
  EmptyState,
} from '@/components/ui';
import { formatDateTime } from '@/lib/format';

import { setCommentResolved } from './comment-actions';
import { CommentComposer } from './comment-composer';
import type {
  CommentRecord,
  CommentTarget,
  OrgPerson,
} from './comment-model';
import {
  loadCommentThread,
} from './comments';
import { MentionText } from './mention-text';

export interface CommentPanelProps {
  orgId: string;
  targetType: CommentTarget;
  targetId: string;
  /** Path to revalidate after a mutation. */
  path: string;
  /** Owner/collaborator can post and resolve; everyone else reads. */
  canWrite: boolean;
  title?: string;
  description?: string;
}

/**
 * The one shared comment panel. Drop it under a work item, an artifact section,
 * a conflict card, or a data-room row — the target type is the only thing that
 * changes.
 */
export async function CommentPanel({
  orgId,
  targetType,
  targetId,
  path,
  canWrite,
  title = 'Discussion',
  description,
}: CommentPanelProps) {
  const thread = await loadCommentThread(orgId, targetType, targetId);

  return (
    <Card>
      <CardHeader
        title={title}
        description={
          description ??
          'Notes stay inside this workspace. Nothing here is sent to a buyer.'
        }
        level={3}
        actions={
          thread.comments.length > 0 ? (
            <Badge tone={thread.openCount > 0 ? 'info' : 'neutral'}>
              {thread.openCount} open
            </Badge>
          ) : null
        }
      />

      <CardBody className="space-y-5">
        {thread.comments.length === 0 ? (
          <EmptyState
            bare
            size="sm"
            title="No comments yet"
            description="Questions, decisions and hand-offs about this item will appear here so nobody has to remember them."
          />
        ) : (
          <ol className="space-y-5">
            {thread.comments.map((comment) => (
              <li key={comment.id}>
                <CommentBlock
                  comment={comment}
                  orgId={orgId}
                  path={path}
                  canWrite={canWrite}
                  people={thread.people}
                />
              </li>
            ))}
          </ol>
        )}

        {canWrite ? (
          <>
            {thread.comments.length > 0 ? <Divider /> : null}
            <CommentComposer
              orgId={orgId}
              targetType={targetType}
              targetId={targetId}
              path={path}
              people={thread.people}
            />
          </>
        ) : (
          <p className="text-xs text-ink-muted">
            Your access is read-only, so you can read this thread but not add
            to it.
          </p>
        )}
      </CardBody>
    </Card>
  );
}

function CommentBlock({
  comment,
  orgId,
  path,
  canWrite,
  people,
  depth = 0,
}: {
  comment: CommentRecord;
  orgId: string;
  path: string;
  canWrite: boolean;
  people: readonly OrgPerson[];
  depth?: number;
}) {
  const resolved = comment.resolvedAt !== null;

  return (
    <div className={depth > 0 ? 'mt-4 border-l border-line pl-4' : undefined}>
      <div className="flex items-start gap-3">
        <Avatar name={comment.authorName} size="sm" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-sm font-medium text-ink-strong">
              {comment.authorName}
            </span>
            <time className="text-2xs text-ink-faint">
              {formatDateTime(comment.createdAt)}
            </time>
            {resolved ? (
              <Badge tone="positive">
                Resolved
                {comment.resolvedByName ? ` by ${comment.resolvedByName}` : ''}
              </Badge>
            ) : null}
          </div>

          <div className="mt-1">
            <MentionText body={comment.body} people={people} />
          </div>

          {canWrite && depth === 0 ? (
            <form
              action={setCommentResolved}
              className="mt-2 flex items-center gap-3"
            >
              <input type="hidden" name="orgId" value={orgId} />
              <input type="hidden" name="commentId" value={comment.id} />
              <input type="hidden" name="path" value={path} />
              <input
                type="hidden"
                name="reopen"
                value={resolved ? 'true' : 'false'}
              />
              <button
                type="submit"
                className="text-xs font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
              >
                {resolved ? 'Reopen this thread' : 'Mark resolved'}
              </button>
            </form>
          ) : null}
        </div>
      </div>

      {comment.replies.map((reply) => (
        <CommentBlock
          key={reply.id}
          comment={reply}
          orgId={orgId}
          path={path}
          canWrite={canWrite}
          people={people}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}
