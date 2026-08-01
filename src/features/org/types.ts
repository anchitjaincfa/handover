import type {
  InviteStatus,
  MemberRole,
  OrgKind,
  OrgStatus,
} from '@/contracts/domain';

/** One organization the signed-in person can open. */
export interface OrgSummary {
  id: string;
  slug: string;
  name: string;
  kind: OrgKind;
  status: OrgStatus;
  isDemo: boolean;
  /** The signed-in person's seat in this organization. */
  role: MemberRole;
}

/**
 * Everything the authenticated layout needs to render the shell, in one
 * object. Loaded once per request and passed down; feature pages should take
 * this rather than re-querying membership.
 */
export interface OrgContext {
  user: {
    id: string;
    email: string | null;
    emailConfirmed: boolean;
    displayName: string | null;
  };
  org: OrgSummary;
  /** Every organization this person belongs to, newest first. */
  memberships: OrgSummary[];
  /** True when the seat may change facts. Mirrors `er_can_write_org`. */
  canWrite: boolean;
  /** True when the seat may invite, remove and delete. `er_is_org_admin`. */
  isAdmin: boolean;
  /** False until the business intake has recorded its first answers. */
  hasBusinessProfile: boolean;
}

export interface MemberSummary {
  userId: string;
  role: MemberRole;
  displayName: string | null;
  createdAt: string;
  /** True for the row belonging to the person looking at the screen. */
  isSelf: boolean;
}

export interface InviteSummary {
  id: string;
  email: string;
  role: MemberRole;
  status: InviteStatus;
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  /** True when `expires_at` is already in the past. */
  isExpired: boolean;
}
