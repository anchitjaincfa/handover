'use client';

import { useActionState, useEffect, useId, useState } from 'react';

import { Alert, Button, Textarea } from '@/components/ui';

import {
  IDLE_COMMENT_RESULT,
  type CommentActionResult,
} from './comment-action-state';
import { postComment } from './comment-actions';
import {
  COMMENT_MAX_LENGTH,
  type CommentTarget,
  type OrgPerson,
} from './comment-model';

export interface CommentComposerProps {
  orgId: string;
  targetType: CommentTarget;
  targetId: string;
  parentCommentId?: string | null;
  /** Path to revalidate after the comment saves. */
  path: string;
  people: readonly OrgPerson[];
  placeholder?: string;
  submitLabel?: string;
}

export function CommentComposer({
  orgId,
  targetType,
  targetId,
  parentCommentId = null,
  path,
  people,
  placeholder = 'Add a note for whoever picks this up next.',
  submitLabel = 'Post comment',
}: CommentComposerProps) {
  const [state, formAction, pending] = useActionState<
    CommentActionResult,
    FormData
  >(postComment, IDLE_COMMENT_RESULT);

  const [body, setBody] = useState('');
  const textareaId = useId();
  const listId = `${textareaId}-people`;

  // Clear the box once the server confirms the comment landed.
  useEffect(() => {
    if (state.ok) setBody('');
  }, [state]);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="orgId" value={orgId} />
      <input type="hidden" name="targetType" value={targetType} />
      <input type="hidden" name="targetId" value={targetId} />
      {parentCommentId ? (
        <input
          type="hidden"
          name="parentCommentId"
          value={parentCommentId}
        />
      ) : null}
      <input type="hidden" name="path" value={path} />

      <Textarea
        id={textareaId}
        name="body"
        rows={3}
        required
        maxLength={COMMENT_MAX_LENGTH}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder={placeholder}
        aria-describedby={listId}
      />

      <p id={listId} className="text-xs text-ink-muted">
        {people.length > 0 ? (
          <>
            Type <span className="font-medium text-ink">@</span> and a name to
            mention someone: {people.map((person) => `@${person.handle}`).join(', ')}.
            Mentions show up in this workspace only — nothing is emailed.
          </>
        ) : (
          'Nobody else has joined this workspace yet, so there is no one to mention.'
        )}
      </p>

      {state.message ? (
        <Alert tone={state.ok ? 'positive' : 'critical'} live="polite">
          {state.message}
        </Alert>
      ) : null}

      <div className="flex justify-end">
        <Button
          type="submit"
          size="sm"
          loading={pending}
          disabled={body.trim().length === 0}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
