import 'server-only';

/**
 * Which organization this request is acting on.
 *
 * INTEGRATION: this is a placeholder for the real org resolver that the
 * auth/orgs package owns. It is deliberately one small file with one exported
 * function so swapping it is a one-line change in every caller's import. It
 * uses only the request-scoped Supabase client and RLS — there is no
 * service-role path here and there must never be one.
 */

import { cookies } from 'next/headers';

import type { MemberRole } from '@/contracts/domain';
import { createClient } from '@/lib/supabase/server';

export const ACTIVE_ORG_COOKIE = 'handover_org';

export interface OrgContext {
  orgId: string;
  orgSlug: string;
  orgName: string;
  isDemo: boolean;
  role: MemberRole;
  userId: string;
  /** Owners can create share links and approve versions. */
  canAdminister: boolean;
  /** Owners and collaborators can write artifacts. */
  canWrite: boolean;
}

export async function getOrgContext(): Promise<OrgContext | null> {
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (typeof userId !== 'string' || userId === '') return null;

  const cookieStore = await cookies();
  const preferred = cookieStore.get(ACTIVE_ORG_COOKIE)?.value ?? null;

  const { data: memberships, error } = await supabase
    .from('er_member')
    .select('org_id, role, er_org!inner(id, slug, name, is_demo, status)')
    .eq('user_id', userId);

  if (error || !memberships || memberships.length === 0) return null;

  const usable = memberships.filter(
    (row) => row.er_org && row.er_org.status === 'active',
  );

  if (usable.length === 0) return null;

  const selected =
    usable.find((row) => row.org_id === preferred) ??
    usable.find((row) => row.role === 'owner') ??
    usable[0];

  const role = selected.role as MemberRole;

  return {
    orgId: selected.org_id,
    orgSlug: selected.er_org.slug,
    orgName: selected.er_org.name,
    isDemo: selected.er_org.is_demo,
    role,
    userId,
    canAdminister: role === 'owner',
    canWrite: role === 'owner' || role === 'collaborator',
  };
}

/** Throwing variant, for route handlers and server actions. */
export async function requireOrgContext(): Promise<OrgContext> {
  const context = await getOrgContext();

  if (!context) {
    throw new Error('No organization is available for this user.');
  }

  return context;
}
