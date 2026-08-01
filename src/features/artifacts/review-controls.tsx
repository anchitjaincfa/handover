'use client';

/**
 * The review ladder, as a control.
 *
 * The gate that decides whether a move is allowed lives on the server, in
 * `review.ts`, and it runs again inside the action. What is here is only the
 * affordance and the explanation.
 */

import { useActionState } from 'react';

import type { ArtifactReviewState } from '@/contracts/domain';
import { Alert, Badge, Button, cx } from '@/components/ui';

import {
  createVersionAction,
  setReviewStateAction,
} from './actions';
import { EMPTY_ARTIFACT_STATE } from './action-state';
import {
  REVIEW_ORDER,
  REVIEW_STATE_DESCRIPTION,
  REVIEW_STATE_LABEL,
  REVIEW_STATE_TONE,
  allowedReviewTransitions,
  nextReviewStepHint,
} from './review';

export interface ReviewControlsProps {
  artifactId: string;
  versionId: string;
  state: ArtifactReviewState;
  canWrite: boolean;
  canApprove: boolean;
  sectionCount: number;
  approvedSectionCount: number;
  emptySectionCount: number;
  disclosureViolationCount: number;
}

export function ReviewControls({
  artifactId,
  versionId,
  state,
  canWrite,
  canApprove,
  sectionCount,
  approvedSectionCount,
  emptySectionCount,
  disclosureViolationCount,
}: ReviewControlsProps) {
  const [moveState, moveAction, moving] = useActionState(
    setReviewStateAction,
    EMPTY_ARTIFACT_STATE,
  );
  const [versionState, versionAction, versioning] = useActionState(
    createVersionAction,
    EMPTY_ARTIFACT_STATE,
  );

  const transitions = allowedReviewTransitions(state);
  const locked = state === 'approved' || state === 'disclosed' || state === 'superseded';

  return (
    <div className="space-y-4">
      <ReviewLadder state={state} />

      <div>
        <p className="text-sm text-ink">{REVIEW_STATE_DESCRIPTION[state]}</p>
        <p className="mt-1 text-xs text-ink-muted">
          {nextReviewStepHint(state)}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-2xs sm:grid-cols-4">
        <Fact label="Sections" value={String(sectionCount)} />
        <Fact
          label="Approved"
          value={`${approvedSectionCount} of ${sectionCount}`}
        />
        <Fact label="Still blank" value={String(emptySectionCount)} />
        <Fact
          label="Identifying details"
          value={
            disclosureViolationCount === 0
              ? 'None found'
              : String(disclosureViolationCount)
          }
          tone={disclosureViolationCount > 0 ? 'critical' : undefined}
        />
      </dl>

      {disclosureViolationCount > 0 ? (
        <Alert tone="critical" title="This teaser is not anonymous yet">
          {disclosureViolationCount} identifying detail
          {disclosureViolationCount === 1 ? '' : 's'} appear
          {disclosureViolationCount === 1 ? 's' : ''} in the text — a name, a
          town, a website or a phone number. It cannot be approved for
          disclosure until they are gone.
        </Alert>
      ) : null}

      {canWrite && transitions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {transitions.map((target) => (
            <form key={target} action={moveAction}>
              <input type="hidden" name="artifactId" value={artifactId} />
              <input type="hidden" name="versionId" value={versionId} />
              <input type="hidden" name="state" value={target} />
              <Button
                type="submit"
                size="sm"
                variant={target === 'approved' ? 'primary' : 'secondary'}
                loading={moving}
                disabled={target === 'approved' && !canApprove}
              >
                {target === 'owner_draft'
                  ? 'Send back to draft'
                  : `Move to ${REVIEW_STATE_LABEL[target].toLowerCase()}`}
              </Button>
            </form>
          ))}
        </div>
      ) : null}

      {moveState.message ? (
        <Alert tone={moveState.ok ? 'positive' : 'critical'} live="polite">
          {moveState.message}
        </Alert>
      ) : null}

      {canWrite && locked ? (
        <form action={versionAction} className="space-y-2">
          <input type="hidden" name="artifactId" value={artifactId} />
          <input type="hidden" name="fromVersionId" value={versionId} />
          <p className="text-xs text-ink-muted">
            This version is finished. To change anything, start a new one — the
            old version stays on the record with everything it said.
          </p>
          <Button type="submit" size="sm" variant="secondary" loading={versioning}>
            Start a new version
          </Button>
        </form>
      ) : null}

      {versionState.message ? (
        <Alert tone={versionState.ok ? 'positive' : 'critical'} live="polite">
          {versionState.message}
        </Alert>
      ) : null}
    </div>
  );
}

function Fact({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'critical';
}) {
  return (
    <div>
      <dt className="text-ink-faint">{label}</dt>
      <dd
        className={cx(
          'mt-0.5 font-medium',
          tone === 'critical' ? 'text-critical' : 'text-ink-strong',
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function ReviewLadder({ state }: { state: ArtifactReviewState }) {
  if (state === 'superseded') {
    return (
      <Badge tone="neutral" size="sm">
        {REVIEW_STATE_LABEL.superseded}
      </Badge>
    );
  }

  const currentIndex = REVIEW_ORDER.indexOf(state);

  return (
    <ol className="flex flex-wrap items-center gap-1.5">
      {REVIEW_ORDER.map((step, index) => {
        const reached = index <= currentIndex;
        const isCurrent = index === currentIndex;

        return (
          <li key={step} className="flex items-center gap-1.5">
            <span
              className={cx(
                'rounded-full border px-2 py-0.5 text-2xs whitespace-nowrap',
                isCurrent
                  ? 'border-accent bg-accent text-ink-inverse'
                  : reached
                    ? 'border-line-strong bg-surface-sunken text-ink'
                    : 'border-line text-ink-faint',
              )}
            >
              {REVIEW_STATE_LABEL[step]}
            </span>
            {index < REVIEW_ORDER.length - 1 ? (
              <span aria-hidden="true" className="text-ink-faint">
                ›
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function ReviewStateBadge({ state }: { state: ArtifactReviewState }) {
  return (
    <Badge tone={REVIEW_STATE_TONE[state] ?? 'neutral'} size="sm">
      {REVIEW_STATE_LABEL[state]}
    </Badge>
  );
}
