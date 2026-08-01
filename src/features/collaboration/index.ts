/**
 * Collaboration — who is in the workspace, what they may see, comments,
 * mentions, the activity feed, and single-domain employee contribution links.
 *
 * `access.ts` is the query-layer guard for the whole application. Any feature
 * that reads org data should start with `resolveWorkspace()` and respect
 * `context.canSeeMoney` / `context.employeeDomain`. Import from this barrel
 * only — never deep-import a file in this directory.
 */

export {
  ACTIVE_ORG_COOKIE,
  AGING_AFTER_DAYS,
  STALE_AFTER_DAYS,
  assertOwnerFinancialAccess,
  freshnessFrom,
  freshnessTone,
  isAdvisorWorkspace,
  readEmployeeDomain,
  readEmployeeScopes,
  readPendingEmployeeScopes,
  resolveWorkspace,
  type EmployeeScopeAssignment,
  type Freshness,
  type FreshnessResult,
  type MembershipSummary,
  type OrgSummary,
  type WorkspaceContext,
  type WorkspaceResolution,
} from './access';

export {
  CONTRIBUTABLE_DOMAINS,
  DOMAIN_DESCRIPTORS,
  KNOWLEDGE_DOMAINS,
  domainLabel,
  isContributableDomain,
  isKnowledgeDomain,
  type DomainDescriptor,
  type KnowledgeDomain,
} from './domains';

export { EVENT_TYPE, appendEvent, type EventType } from './events';

export {
  COMMENT_MAX_LENGTH,
  COMMENT_TARGET,
  extractMentions,
  toHandle,
  type CommentRecord,
  type CommentTarget,
  type CommentThread,
  type OrgPerson,
} from './comment-model';

export {
  countOpenComments,
  listOrgPeople,
  loadCommentThread,
} from './comments';

export {
  postComment,
  setCommentResolved,
} from './comment-actions';

export {
  IDLE_COMMENT_RESULT,
  type CommentActionResult,
} from './comment-action-state';

export { CommentPanel, type CommentPanelProps } from './comment-panel';
export { CommentComposer, type CommentComposerProps } from './comment-composer';
export { MentionText } from './mention-text';

export {
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_LABEL,
  ACTIVITY_WINDOWS,
  ACTIVITY_WINDOW_LABEL,
  lastActivityAt,
  loadActivity,
  parseActivityFilters,
  type ActivityCategory,
  type ActivityEntry,
  type ActivityFilters,
  type ActivityPage,
  type ActivityWindow,
} from './activity';

export { ActivityFeed, ActivityFilterBar } from './activity-feed';

export {
  loadContributorBoard,
  type ContributorBoard,
  type ContributorRow,
  type PendingContributorRow,
} from './employee-scope';

export {
  assignContributorDomain,
  createContributorInvite,
} from './employee-scope-actions';

export {
  IDLE_CONTRIBUTOR_INVITE,
  type ContributorInviteResult,
} from './employee-scope-action-state';

export {
  ContributorPanel,
  EmployeeScopeBanner,
} from './contributor-panel';

export { ContributorInviteForm } from './contributor-invite-form';

export { WorkspaceGate } from './workspace-gate';
