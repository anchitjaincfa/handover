export interface ContributorInviteResult {
  ok: boolean;
  message: string | null;
  /** Relative path the owner copies and sends themselves. Never emailed. */
  inviteUrl: string | null;
}

export const IDLE_CONTRIBUTOR_INVITE: ContributorInviteResult = {
  ok: false,
  message: null,
  inviteUrl: null,
};
