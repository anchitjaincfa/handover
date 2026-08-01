import 'server-only';

import { redirect } from 'next/navigation';

import {
  MEMBER_ROLE,
  ORG_KIND,
  type InviteStatus,
  type MemberRole,
  type OrgKind,
  type OrgStatus,
} from '@/contracts/domain';
import { createClient } from '@/lib/supabase/server';

import {
  getAuthenticatedUser,
  requireAuthenticatedUser,
  type AuthenticatedUser,
} from '@/features/auth';

import { readActiveOrgCookie } from './cookie';
import { canWriteRole, isAdminRole } from './roles';
import type {
  InviteSummary,
  MemberSummary,
  OrgContext,
  OrgSummary,
} from './types';

/**
 * Reads for organizations and membership.
 *
 * Every one of these runs through the request-scoped Supabase client, so RLS
 * is doing the real enforcement. The role checks here decide what the screen
 * offers, not what the database allows.
 */

/** Every organization this person belongs to, most recently joined first. */
export async function listMemberships(
  userId: string,
): Promise<OrgSummary[]> {
  const supabase = await createClient();

  const { data: memberships, error } = await supabase
    .from('er_member')
    .select('org_id, role, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !memberships || memberships.length === 0) return [];

  const { data: orgs } = await supabase
    .from('er_org')
    .select('id, slug, name, kind, status, is_demo')
    .in(
      'id',
      memberships.map((membership) => membership.org_id),
    );

  const byId = new Map((orgs ?? []).map((org) => [org.id, org]));

  return memberships
    .map((membership) => {
      const org = byId.get(membership.org_id);
      if (!org) return null;

      return {
        id: org.id,
        slug: org.slug,
        name: org.name,
        kind: org.kind as OrgKind,
        status: org.status as OrgStatus,
        isDemo: org.is_demo,
        role: membership.role as MemberRole,
      } satisfies OrgSummary;
    })
    .filter((org): org is OrgSummary => org !== null);
}

/**
 * Has this organization recorded anything about the business yet?
 *
 * One current fact is enough. Advisor organizations never do intake — they
 * hold a portfolio of client businesses, not a business of their own.
 */
export async function hasBusinessProfile(
  org: Pick<OrgSummary, 'id' | 'kind'>,
): Promise<boolean> {
  if (org.kind === ORG_KIND.ADVISOR) return true;

  const supabase = await createClient();

  const { count, error } = await supabase
    .from('er_fact')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', org.id)
    .eq('status', 'current');

  // A read failure must not push someone into intake they do not need.
  if (error) return true;

  return (count ?? 0) > 0;
}

/**
 * The one call the authenticated layout makes.
 *
 * Sends anyone without a session to sign-in, and anyone without an
 * organization to the create-an-organization screen. Both destinations sit
 * outside the authenticated route group, so neither can loop.
 */
async function buildOrgContext(
  user: AuthenticatedUser,
): Promise<OrgContext | null> {
  const memberships = await listMemberships(user.id);

  if (memberships.length === 0) return null;

  const preferredId = await readActiveOrgCookie();
  const org =
    memberships.find((candidate) => candidate.id === preferredId) ??
    memberships[0];

  return {
    user: {
      id: user.id,
      email: user.email,
      emailConfirmed: user.emailConfirmed,
      displayName: user.displayName,
    },
    org,
    memberships,
    canWrite: canWriteRole(org.role),
    isAdmin: isAdminRole(org.role),
    hasBusinessProfile: await hasBusinessProfile(org),
  };
}

/**
 * Resolve the signed-in person's active organization without redirecting.
 *
 * The `handover.org` cookie is only a preference. The selected id must still
 * appear in the caller's RLS-protected membership list; a stale or forged
 * value falls back to their newest membership. Public print routes use this
 * optional form so they can render their own signed-out state.
 */
export async function getOrgContext(): Promise<OrgContext | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  return buildOrgContext(user);
}

export async function requireOrgContext(
  returnTo?: string,
): Promise<OrgContext> {
  const user = await requireAuthenticatedUser(returnTo);
  const context = await buildOrgContext(user);

  if (!context) {
    redirect('/onboarding');
  }

  return context;
}

export async function listMembers(
  orgId: string,
  currentUserId: string,
): Promise<MemberSummary[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('er_member')
    .select('user_id, role, display_name, created_at')
    .eq('org_id', orgId)
    .order('created_at', { ascending: true });

  if (error || !data) return [];

  return data.map((row) => ({
    userId: row.user_id,
    role: row.role as MemberRole,
    displayName: row.display_name,
    createdAt: row.created_at,
    isSelf: row.user_id === currentUserId,
  }));
}

/**
 * Invitations for this organization.
 *
 * `er_invite`'s select policy is owner-only, so a collaborator gets an empty
 * list rather than an error. The caller should not offer the invite form to
 * anyone who is not an admin in the first place.
 */
export async function listInvites(orgId: string): Promise<InviteSummary[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('er_invite')
    .select('id, email, role, status, created_at, expires_at, accepted_at')
    .eq('org_id', orgId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  const now = Date.now();

  return data.map((row) => ({
    id: row.id,
    email: row.email,
    role: row.role as MemberRole,
    status: row.status as InviteStatus,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    acceptedAt: row.accepted_at,
    isExpired: new Date(row.expires_at).getTime() <= now,
  }));
}

/**
 * The count of owners, used to stop the last owner removing or demoting
 * themselves and locking everyone out of the business.
 */
export async function countOwners(orgId: string): Promise<number> {
  const supabase = await createClient();

  const { count } = await supabase
    .from('er_member')
    .select('user_id', { count: 'exact', head: true })
    .eq('org_id', orgId)
    .eq('role', MEMBER_ROLE.OWNER);

  return count ?? 0;
}

/** Full organization record for the settings screen. */
export async function getOrganization(orgId: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from('er_org')
    .select('id, slug, name, kind, status, is_demo, created_at, updated_at, settings')
    .eq('id', orgId)
    .maybeSingle();

  return data;
}
