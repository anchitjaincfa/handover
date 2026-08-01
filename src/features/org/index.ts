/**
 * Organizations, membership and invitations.
 *
 * Import from this barrel only — `@/features/org`. Nothing outside this
 * feature should reach into `./queries` or `./actions` directly.
 *
 * Three facts worth knowing before you use it:
 *   1. There is no service-role key. Creating an organization, creating an
 *      invitation and accepting one go through `er_create_org`,
 *      `er_create_invite` and `er_accept_invite`. Everything else runs as the
 *      signed-in person under RLS.
 *   2. There is no mail server. `inviteMemberAction` hands back a link and the
 *      UI says plainly that nothing was emailed.
 *   3. `er_accept_invite` refuses an unconfirmed email address. That failure
 *      is surfaced as its own sentence, not folded into a generic error.
 */

export { ACTIVE_ORG_COOKIE } from './cookie';

export {
  countOwners,
  getOrgContext,
  getOrganization,
  hasBusinessProfile,
  listInvites,
  listMembers,
  listMemberships,
  requireOrgContext,
} from './queries';

export {
  acceptInviteAction,
  changeMemberRoleAction,
  createOrgAction,
  deleteOrgDataAction,
  inviteMemberAction,
  removeMemberAction,
  requestDataExportAction,
  revokeInviteAction,
  switchOrgAction,
  updateOrgAction,
} from './actions';

export {
  IDLE_ACTION,
  IDLE_INVITE,
  type ActionState,
  type CreatedInvite,
  type InviteActionState,
} from './action-state';

export {
  ROLE_DESCRIPTORS,
  ROLE_ORDER,
  ROLE_SELECT_OPTIONS,
  canWriteRole,
  isAdminRole,
  roleLabel,
  type RoleDescriptor,
} from './roles';

export {
  acceptInviteSchema,
  createOrgSchema,
  deleteOrgSchema,
  inviteSchema,
  memberRoleSchema,
  orgNameSchema,
  orgSlugSchema,
  slugFromName,
  updateOrgSchema,
} from './schemas';

export type {
  InviteSummary,
  MemberSummary,
  OrgContext,
  OrgSummary,
} from './types';

export { AcceptInvitePanel } from './components/accept-invite-panel';
export { CopyField } from './components/copy-field';
export { CreateOrgForm } from './components/create-org-form';
export {
  DataExportRequest,
  DeleteOrgPanel,
} from './components/data-controls';
export { InviteForm } from './components/invite-form';
export { InviteList } from './components/invite-list';
export { MembersTable } from './components/members-table';
export { OrgDetailsForm } from './components/org-details-form';
export { OrgSwitcherMenu } from './components/org-switcher-menu';
export { ProfileGate } from './components/profile-gate';
