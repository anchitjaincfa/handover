import 'server-only';

import { createClient } from '@/lib/supabase/server';

import {
  readEmployeeScopes,
  readPendingEmployeeScopes,
  type WorkspaceContext,
} from './access';
import type { KnowledgeDomain } from './domains';

export interface ContributorRow {
  userId: string;
  displayName: string;
  domain: KnowledgeDomain | null;
  assignedAt: string | null;
  joinedAt: string;
}

export interface PendingContributorRow {
  inviteId: string;
  email: string;
  domain: KnowledgeDomain | null;
  status: string;
  expiresAt: string;
  createdAt: string;
}

export interface ContributorBoard {
  contributors: ContributorRow[];
  pending: PendingContributorRow[];
}

/**
 * Everyone in the org with role `employee`, plus the outstanding employee
 * invitations and the domain each one was scoped to.
 */
export async function loadContributorBoard(
  context: WorkspaceContext,
): Promise<ContributorBoard> {
  const supabase = await createClient();

  const scopes = readEmployeeScopes(context.org.settings);
  const pendingScopes = readPendingEmployeeScopes(context.org.settings);

  const { data: members } = await supabase
    .from('er_member')
    .select('user_id, display_name, created_at')
    .eq('org_id', context.org.id)
    .eq('role', 'employee');

  const contributors: ContributorRow[] = (members ?? []).map((row) => ({
    userId: row.user_id,
    displayName:
      row.display_name && row.display_name.trim().length > 0
        ? row.display_name.trim()
        : 'Unnamed contributor',
    domain: scopes[row.user_id]?.domain ?? null,
    assignedAt: scopes[row.user_id]?.assignedAt ?? null,
    joinedAt: row.created_at,
  }));

  contributors.sort((a, b) => a.displayName.localeCompare(b.displayName));

  // `er_invite` SELECT is owner-only at the database level, so a collaborator
  // simply sees an empty pending list rather than an error.
  const { data: invites } = await supabase
    .from('er_invite')
    .select('id, email, role, status, expires_at, created_at')
    .eq('org_id', context.org.id)
    .eq('role', 'employee')
    .order('created_at', { ascending: false });

  const pending: PendingContributorRow[] = (invites ?? [])
    .filter((row) => row.status === 'pending')
    .map((row) => ({
      inviteId: row.id,
      email: row.email,
      domain: pendingScopes[row.email.toLowerCase()] ?? null,
      status: row.status,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    }));

  return { contributors, pending };
}
