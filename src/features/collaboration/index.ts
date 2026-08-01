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
  countOpenComments,
  extractMentions,
  listOrgPeople,
  loadCommentThread,
  toHandle,
  type CommentRecord,
  type CommentTarget,
  type CommentThread,
  type OrgPerson,
} from './comments';

export {
  IDLE_COMMENT_RESULT,
  postComment,
  setCommentResolved,
  type CommentActionResult,
} from './comment-actions';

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
  IDLE_CONTRIBUTOR_INVITE,
  assignContributorDomain,
  createContributorInvite,
  type ContributorInviteResult,
} from './employee-scope-actions';

export {
  ContributorPanel,
  EmployeeScopeBanner,
} from './contributor-panel';

export { ContributorInviteForm } from './contributor-invite-form';

export { WorkspaceGate } from './workspace-gate';
