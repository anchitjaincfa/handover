'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { MEMBER_ROLE, ORG_KIND, type MemberRole } from '@/contracts/domain';
import { createClient } from '@/lib/supabase/server';

import { requireAuthenticatedUser } from '@/features/auth/session';

import {
  actionError,
  actionSuccess,
  type ActionState,
  type InviteActionState,
} from './action-state';
import { clearActiveOrgCookie, writeActiveOrgCookie } from './cookie';
import { countOwners, listMemberships } from './queries';
import {
  acceptInviteSchema,
  createOrgSchema,
  deleteOrgSchema,
  exportRequestSchema,
  inviteSchema,
  memberRoleChangeSchema,
  removeMemberSchema,
  revokeInviteSchema,
  slugFromName,
  switchOrgSchema,
  updateOrgSchema,
} from './schemas';

/**
 * Every mutation for organizations, membership and invitations.
 *
 * There is **no service-role key in this product**. Creating an organization,
 * creating an invitation and accepting one all go through the three
 * `SECURITY DEFINER` RPCs in `src/contracts/rpc.ts`; everything else runs as
 * the signed-in person and is policed by RLS.
 */

interface PostgrestLikeError {
  message?: string;
  code?: string;
  details?: string;
}

function fieldIssues(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const issue of issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!errors[key]) errors[key] = issue.message;
  }

  return errors;
}

function firstMessage(
  issues: readonly { message: string }[],
): string {
  return issues[0]?.message ?? 'Check the form and try again.';
}

/** Postgres errors, translated. Never show `error.message` to an owner. */
function describeDbError(error: unknown, fallback: string): string {
  const raw = error as PostgrestLikeError;
  const code = raw?.code;
  const message = raw?.message ?? '';

  if (code === '23505' || /duplicate key/i.test(message)) {
    return 'Something with that name or web address already exists. Pick a different one.';
  }

  if (code === '42501' || /permission denied|forbidden|row-level security/i.test(message)) {
    return 'Your account is not allowed to do that. Ask an owner of this business to do it for you.';
  }

  if (code === '28000' || /authentication required/i.test(message)) {
    return 'Your sign-in has expired. Sign in again and repeat what you were doing.';
  }

  if (/invite expired/i.test(message)) {
    return 'That invitation has expired. Ask whoever sent it to send a new one.';
  }

  if (/confirmed email required/i.test(message)) {
    return 'Confirm your email address before accepting an invitation. Sign out, sign in again with the address the invitation was sent to, and enter the code we email you.';
  }

  if (/invite email does not match/i.test(message)) {
    return 'This invitation was sent to a different email address. Sign in with the address it was sent to, then open the link again.';
  }

  if (/invalid invite/i.test(message)) {
    return 'That invitation is no longer valid. It may already have been used or withdrawn.';
  }

  return fallback;
}

async function siteOrigin(): Promise<string> {
  const headerList = await headers();
  const forwardedHost = headerList.get('x-forwarded-host');
  const host = forwardedHost ?? headerList.get('host') ?? 'localhost:3000';
  const proto =
    headerList.get('x-forwarded-proto') ??
    (host.startsWith('localhost') || host.startsWith('127.0.0.1')
      ? 'http'
      : 'https');

  return `${proto}://${host}`;
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

/**
 * Create an organization through `er_create_org`, which also makes the caller
 * its owner in the same transaction. Doing it as two client statements would
 * leave an orphan organization nobody can read if the second one failed.
 */
export async function createOrgAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAuthenticatedUser();

  const parsed = createOrgSchema.safeParse({
    name: formData.get('name'),
    slug: formData.get('slug') || undefined,
    kind: formData.get('kind') ?? ORG_KIND.BUSINESS,
  });

  if (!parsed.success) {
    return actionError(
      firstMessage(parsed.error.issues),
      fieldIssues(parsed.error.issues),
    );
  }

  const { name, kind } = parsed.data;
  const supabase = await createClient();

  // One retry: the slug is derived from the name, and two businesses called
  // "Miller Plumbing" is an ordinary thing, not an error worth showing.
  let orgId: string | null = null;
  let lastError: unknown = null;

  for (const slug of [parsed.data.slug ?? slugFromName(name), slugFromName(name)]) {
    const { data, error } = await supabase.rpc('er_create_org', {
      p_name: name,
      p_slug: slug,
      p_kind: kind,
    });

    if (!error && typeof data === 'string') {
      orgId = data;
      break;
    }

    lastError = error;

    // A slug the person typed themselves should not be silently replaced.
    if (parsed.data.slug) break;
  }

  if (!orgId) {
    return actionError(
      describeDbError(lastError, 'We could not create that business. Try again in a moment.'),
      { slug: 'That web address is already taken.' },
    );
  }

  await writeActiveOrgCookie(orgId);

  redirect(kind === ORG_KIND.ADVISOR ? '/advisor' : '/intake');
}

// ---------------------------------------------------------------------------
// Switch / rename
// ---------------------------------------------------------------------------

export async function switchOrgAction(formData: FormData): Promise<void> {
  const user = await requireAuthenticatedUser();
  const parsed = switchOrgSchema.safeParse({ orgId: formData.get('orgId') });

  if (!parsed.success) redirect('/dashboard');

  const memberships = await listMemberships(user.id);
  const target = memberships.find(
    (membership) => membership.id === parsed.data.orgId,
  );

  // Silently ignoring an unknown id is right: the cookie is a preference, and
  // RLS is what actually protects the data.
  if (target) {
    await writeActiveOrgCookie(target.id);
  }

  redirect(target?.kind === ORG_KIND.ADVISOR ? '/advisor' : '/dashboard');
}

export async function updateOrgAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAuthenticatedUser();

  const parsed = updateOrgSchema.safeParse({
    orgId: formData.get('orgId'),
    name: formData.get('name'),
  });

  if (!parsed.success) {
    return actionError(
      firstMessage(parsed.error.issues),
      fieldIssues(parsed.error.issues),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('er_org')
    .update({ name: parsed.data.name, updated_at: new Date().toISOString() })
    .eq('id', parsed.data.orgId);

  if (error) {
    return actionError(
      describeDbError(error, 'We could not save that name. Try again in a moment.'),
    );
  }

  revalidatePath('/settings/organization');

  return actionSuccess('Saved.');
}

// ---------------------------------------------------------------------------
// Invitations
// ---------------------------------------------------------------------------

/**
 * Create an invitation and hand the link back.
 *
 * **Nothing is emailed.** Handover has no mail backend, and the RPC returns
 * the raw token exactly once — only its SHA-256 hash is stored. If this
 * response is lost, the invitation cannot be recovered and has to be replaced.
 */
export async function inviteMemberAction(
  _previous: InviteActionState,
  formData: FormData,
): Promise<InviteActionState> {
  await requireAuthenticatedUser();

  const parsed = inviteSchema.safeParse({
    orgId: formData.get('orgId'),
    email: formData.get('email'),
    role: formData.get('role'),
    expiresInDays: formData.get('expiresInDays') ?? 7,
  });

  if (!parsed.success) {
    return {
      ...actionError(
        firstMessage(parsed.error.issues),
        fieldIssues(parsed.error.issues),
      ),
      invite: null,
    };
  }

  const { orgId, email, role, expiresInDays } = parsed.data;
  const expiresAt = new Date(
    Date.now() + expiresInDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('er_create_invite', {
    p_org_id: orgId,
    p_email: email,
    p_role: role,
    p_expires_at: expiresAt,
  });

  if (error || !data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      ...actionError(
        describeDbError(
          error,
          'We could not create that invitation. Try again in a moment.',
        ),
      ),
      invite: null,
    };
  }

  const record = data as Record<string, unknown>;
  const inviteId = typeof record.invite_id === 'string' ? record.invite_id : null;
  const token = typeof record.token === 'string' ? record.token : null;

  if (!inviteId || !token) {
    return {
      ...actionError(
        'The invitation was created but the link did not come back. Withdraw it on this page and create another one.',
      ),
      invite: null,
    };
  }

  const origin = await siteOrigin();

  revalidatePath('/settings/members');

  return {
    status: 'success',
    message:
      'Invitation created. Nothing has been emailed — copy the link below and send it to them yourself.',
    fieldErrors: {},
    invite: {
      id: inviteId,
      email,
      role: role as MemberRole,
      url: `${origin}/invite/${token}`,
      expiresAt,
    },
  };
}

/**
 * Withdraw a pending invitation.
 *
 * Invite writes stay RPC-only: authenticated users deliberately have no
 * direct UPDATE grant on `er_invite`. The function is owner-gated, scoped to
 * the explicit organization and invitation ids, idempotent, and records the
 * transition in `er_event`.
 */
export async function revokeInviteAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAuthenticatedUser();

  const parsed = revokeInviteSchema.safeParse({
    orgId: formData.get('orgId'),
    inviteId: formData.get('inviteId'),
  });

  if (!parsed.success) {
    return actionError('We could not tell which invitation that was.');
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc('er_revoke_invite', {
      p_invite_id: parsed.data.inviteId,
      p_org_id: parsed.data.orgId,
    });

  if (error) {
    return actionError(
      describeDbError(
        error,
        'Handover could not withdraw this invitation. The link is single-use, only works for the address it was issued to, and stops working on its expiry date.',
      ),
    );
  }

  const result =
    data && typeof data === 'object' && !Array.isArray(data) ? data : null;

  if (!result || result.status !== 'revoked') {
    return actionError(
      'Handover could not confirm that the invitation was withdrawn. Refresh the page before trying again.',
    );
  }

  revalidatePath('/settings/members');

  return actionSuccess(
    result.revoked === false
      ? 'Invitation was already withdrawn. The link no longer works.'
      : 'Invitation withdrawn. The link no longer works.',
  );
}

/**
 * Accept an invitation.
 *
 * `er_accept_invite` refuses an unconfirmed email address and refuses an
 * address that does not match the invitation. Both are surfaced as-is: a
 * vague "something went wrong" here sends people round in circles.
 */
export async function acceptInviteAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireAuthenticatedUser();
  const parsed = acceptInviteSchema.safeParse({ token: formData.get('token') });

  if (!parsed.success) {
    return actionError(
      'That invitation link is not complete. Ask for a fresh one — some email programs cut long links in half.',
    );
  }

  if (!user.emailConfirmed) {
    return actionError(
      'Confirm your email address first. Sign out, sign in again with the address the invitation was sent to, and enter the code we email you. Handover cannot add you to a business until the address is confirmed.',
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('er_accept_invite', {
    p_token: parsed.data.token,
  });

  if (error || typeof data !== 'string') {
    return actionError(
      describeDbError(
        error,
        'We could not accept that invitation. Ask whoever sent it to send a new one.',
      ),
    );
  }

  await writeActiveOrgCookie(data);

  redirect('/dashboard');
}

// ---------------------------------------------------------------------------
// Membership
// ---------------------------------------------------------------------------

export async function changeMemberRoleAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireAuthenticatedUser();

  const parsed = memberRoleChangeSchema.safeParse({
    orgId: formData.get('orgId'),
    userId: formData.get('userId'),
    role: formData.get('role'),
  });

  if (!parsed.success) {
    return actionError(firstMessage(parsed.error.issues));
  }

  const { orgId, userId, role } = parsed.data;

  if (userId === user.id && role !== MEMBER_ROLE.OWNER) {
    const owners = await countOwners(orgId);

    if (owners <= 1) {
      return actionError(
        'You are the only owner. Make someone else an owner first, otherwise nobody could invite people or delete this business.',
      );
    }
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('er_member')
    .update({ role })
    .eq('org_id', orgId)
    .eq('user_id', userId);

  if (error) {
    return actionError(
      describeDbError(error, 'We could not change that role. Try again in a moment.'),
    );
  }

  revalidatePath('/settings/members');

  return actionSuccess('Role updated.');
}

export async function removeMemberAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireAuthenticatedUser();

  const parsed = removeMemberSchema.safeParse({
    orgId: formData.get('orgId'),
    userId: formData.get('userId'),
  });

  if (!parsed.success) {
    return actionError('We could not tell which person that was.');
  }

  const { orgId, userId } = parsed.data;
  const owners = await countOwners(orgId);

  if (owners <= 1 && userId === user.id) {
    return actionError(
      'You are the only owner. Make someone else an owner before you remove yourself.',
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('er_member')
    .delete()
    .eq('org_id', orgId)
    .eq('user_id', userId);

  if (error) {
    return actionError(
      describeDbError(error, 'We could not remove that person. Try again in a moment.'),
    );
  }

  revalidatePath('/settings/members');

  return actionSuccess('That person no longer has access.');
}

// ---------------------------------------------------------------------------
// Data export and deletion
// ---------------------------------------------------------------------------

/**
 * Record a request for a copy of everything. There is no file pipeline yet, so
 * the honest thing is to log the request and say a person will follow up —
 * not to hand back a spinner that never resolves.
 */
export async function requestDataExportAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireAuthenticatedUser();

  const parsed = exportRequestSchema.safeParse({
    orgId: formData.get('orgId'),
    reason: formData.get('reason') || undefined,
  });

  if (!parsed.success) {
    return actionError('We could not record that request. Try again.');
  }

  const supabase = await createClient();
  const { error } = await supabase.from('er_event').insert({
    org_id: parsed.data.orgId,
    event_type: 'data_export.requested',
    actor_user_id: user.id,
    subject_type: 'org',
    subject_id: parsed.data.orgId,
    payload: {
      requestedBy: user.email,
      reason: parsed.data.reason ?? null,
    },
  });

  if (error) {
    return actionError(
      describeDbError(error, 'We could not record that request. Try again in a moment.'),
    );
  }

  revalidatePath('/settings/data');

  return actionSuccess(
    'Request recorded. Someone will send your copy to the email address on your account within five working days.',
  );
}

/**
 * Delete the business and everything recorded about it.
 *
 * This really deletes. Every `er_*` table hangs off `er_org` with
 * `on delete cascade`, so one row goes and the interview, the facts, the
 * financials, the documents and the artifacts go with it. There is no
 * recycle bin and no undo, and the screen says so before the button is armed.
 */
export async function deleteOrgDataAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireAuthenticatedUser();

  const parsed = deleteOrgSchema.safeParse({
    orgId: formData.get('orgId'),
    confirmation: formData.get('confirmation'),
  });

  if (!parsed.success) {
    return actionError(
      'Type the name of the business exactly as it is shown, then press delete.',
      { confirmation: 'This does not match.' },
    );
  }

  const supabase = await createClient();
  const { data: org } = await supabase
    .from('er_org')
    .select('id, name, is_demo')
    .eq('id', parsed.data.orgId)
    .maybeSingle();

  if (!org) {
    return actionError('We could not find that business.');
  }

  if (org.is_demo) {
    return actionError(
      'This is the public demonstration business. It cannot be deleted.',
    );
  }

  if (org.name.trim() !== parsed.data.confirmation.trim()) {
    return actionError('That name does not match.', {
      confirmation: `Type ${org.name} exactly.`,
    });
  }

  const { error } = await supabase.from('er_org').delete().eq('id', org.id);

  if (error) {
    return actionError(
      describeDbError(
        error,
        'We could not delete the business. Nothing was removed. Try again, and email help@handover.app if it happens twice.',
      ),
    );
  }

  const remaining = await listMemberships(user.id);

  if (remaining.length > 0) {
    await writeActiveOrgCookie(remaining[0].id);
    redirect('/dashboard');
  }

  await clearActiveOrgCookie();
  redirect('/onboarding?deleted=1');
}
