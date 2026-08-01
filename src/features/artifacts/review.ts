/**
 * The review workflow.
 *
 * owner draft → CPA reviewed → broker reviewed → approved for disclosure.
 *
 * This is load-bearing, not decoration: `er_share_link_read` only serves a
 * version whose `review_state` is `approved` or `disclosed`, and only the
 * sections inside it whose `approval_state` is `approved`. Nothing reaches a
 * buyer until a person has walked it through these gates.
 */

import type {
  ArtifactReviewState,
  SectionApprovalState,
} from '@/contracts/domain';

export const REVIEW_ORDER: readonly ArtifactReviewState[] = [
  'owner_draft',
  'cpa_review',
  'broker_review',
  'approved',
  'disclosed',
];

export const REVIEW_STATE_LABEL: Record<ArtifactReviewState, string> = {
  owner_draft: 'Owner draft',
  cpa_review: 'With the accountant',
  broker_review: 'With the broker',
  approved: 'Approved for disclosure',
  disclosed: 'Shared with a buyer',
  superseded: 'Replaced by a newer version',
};

export const REVIEW_STATE_DESCRIPTION: Record<ArtifactReviewState, string> = {
  owner_draft:
    'You are still writing and editing. Nobody outside the business can see this.',
  cpa_review:
    'Sent to your accountant to check every figure against the books.',
  broker_review:
    'Sent to your broker or deal advisor to check how it reads to a buyer.',
  approved:
    'Signed off. This version can be attached to a share link.',
  disclosed:
    'A buyer has opened this version through a share link.',
  superseded:
    'A newer version exists. This one is kept for the record.',
};

export const REVIEW_STATE_TONE: Record<
  ArtifactReviewState,
  'neutral' | 'info' | 'caution' | 'positive'
> = {
  owner_draft: 'neutral',
  cpa_review: 'info',
  broker_review: 'info',
  approved: 'positive',
  disclosed: 'positive',
  superseded: 'neutral',
};

export const SECTION_APPROVAL_LABEL: Record<SectionApprovalState, string> = {
  draft: 'Draft',
  reviewed: 'Reviewed',
  approved: 'Approved',
};

/**
 * Forward moves plus one universal escape hatch: anything can be sent back to
 * the owner. `superseded` is terminal and is only ever set by creating a new
 * version.
 */
const FORWARD: Record<ArtifactReviewState, readonly ArtifactReviewState[]> = {
  owner_draft: ['cpa_review', 'broker_review'],
  cpa_review: ['broker_review', 'approved'],
  broker_review: ['approved'],
  approved: ['disclosed'],
  disclosed: [],
  superseded: [],
};

export function allowedReviewTransitions(
  from: ArtifactReviewState,
): readonly ArtifactReviewState[] {
  if (from === 'superseded') return [];
  if (from === 'owner_draft') return FORWARD.owner_draft;

  return [...FORWARD[from], 'owner_draft'];
}

export interface ReviewGateInput {
  from: ArtifactReviewState;
  to: ArtifactReviewState;
  sectionCount: number;
  approvedSectionCount: number;
  emptySectionCount: number;
  /** Teaser leak findings. A teaser cannot be approved while these exist. */
  disclosureViolationCount: number;
}

export interface ReviewGateResult {
  allowed: boolean;
  reason: string | null;
}

/**
 * The gate. Approval is the only expensive one, and deliberately so — it is
 * the moment a document becomes something a stranger can read.
 */
export function checkReviewTransition(
  input: ReviewGateInput,
): ReviewGateResult {
  const {
    from,
    to,
    sectionCount,
    approvedSectionCount,
    emptySectionCount,
    disclosureViolationCount,
  } = input;

  if (from === to) {
    return { allowed: false, reason: 'This version is already at that stage.' };
  }

  if (!allowedReviewTransitions(from).includes(to)) {
    return {
      allowed: false,
      reason: `A version at "${REVIEW_STATE_LABEL[from]}" cannot move straight to "${REVIEW_STATE_LABEL[to]}".`,
    };
  }

  if (sectionCount === 0) {
    return {
      allowed: false,
      reason: 'There is nothing in this version yet. Write a section first.',
    };
  }

  if (to === 'cpa_review' || to === 'broker_review') {
    if (emptySectionCount > 0) {
      return {
        allowed: false,
        reason: `${emptySectionCount} section${emptySectionCount === 1 ? ' is' : 's are'} still blank. Fill them in or remove them before sending this out for review.`,
      };
    }
  }

  if (to === 'approved') {
    if (approvedSectionCount < sectionCount) {
      const outstanding = sectionCount - approvedSectionCount;
      return {
        allowed: false,
        reason: `${outstanding} section${outstanding === 1 ? '' : 's'} still need${outstanding === 1 ? 's' : ''} to be marked approved.`,
      };
    }

    if (disclosureViolationCount > 0) {
      return {
        allowed: false,
        reason:
          'This teaser still contains identifying details. Clear them before approving it for disclosure.',
      };
    }
  }

  return { allowed: true, reason: null };
}

/** Plain-language next step for the owner, shown on the artifact page. */
export function nextReviewStepHint(
  state: ArtifactReviewState,
): string {
  switch (state) {
    case 'owner_draft':
      return 'Read it end to end, fix what is wrong, then send it to your accountant.';
    case 'cpa_review':
      return 'Your accountant is checking the figures. Nothing to do until they come back.';
    case 'broker_review':
      return 'Your broker is checking how this reads to a buyer.';
    case 'approved':
      return 'This version can be attached to a share link.';
    case 'disclosed':
      return 'A buyer has read this version. Changes go into a new version.';
    case 'superseded':
      return 'Kept for the record. Work on the newest version instead.';
  }
}
