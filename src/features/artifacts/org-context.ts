import 'server-only';

/**
 * Which organization this request is acting on.
 *
 * This adapter deliberately delegates selection to the canonical org feature.
 * That keeps documents, the authenticated shell and every other workspace on
 * the same validated `handover.org` preference, including for people who
 * belong to more than one business or advisor practice.
 */

import type { MemberRole } from '@/contracts/domain';
import {
  ACTIVE_ORG_COOKIE,
  getOrgContext as getCanonicalOrgContext,
} from '@/features/org';

export { ACTIVE_ORG_COOKIE };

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
  const context = await getCanonicalOrgContext();
  if (!context) return null;

  const role = context.org.role as MemberRole;

  return {
    orgId: context.org.id,
    orgSlug: context.org.slug,
    orgName: context.org.name,
    isDemo: context.org.isDemo,
    role,
    userId: context.user.id,
    canAdminister: context.isAdmin,
    canWrite: context.canWrite,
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
