'use server';

/**
 * Share-link mutations.
 *
 * Two audiences in one file, and they are kept strictly apart:
 *
 * - `submitSharePasscodeAction` is public. It never touches an `er_*` table.
 *   All it does is move the passcode out of the URL and into an httpOnly,
 *   path-scoped cookie so the render can pass it to the RPC.
 * - Everything else requires an authenticated org owner.
 */

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import type { DisclosureStage } from '@/contracts/domain';
import { getOrgContext } from '@/features/artifacts';

import {
  createShareLink,
  revokeShareLink,
  updateShareLink,
} from './links';
import { PASSCODE_COOKIE_MAX_AGE, passcodeCookieName } from './read';
import { DISCLOSURE_STAGE_ORDER } from './types';

export interface ShareActionState {
  ok: boolean;
  message: string | null;
  /** Present exactly once, immediately after creation. Never persisted. */
  token?: string | null;
}

export const EMPTY_SHARE_STATE: ShareActionState = {
  ok: false,
  message: null,
  token: null,
};

// ---------------------------------------------------------------------------
// Public: the gate
// ---------------------------------------------------------------------------

/**
 * Stash the visitor's passcode and reopen the link.
 *
 * Deliberately does not validate anything. Validation happens in the RPC, in
 * one place, where the failure is audited and the response is identical
 * whatever went wrong.
 */
export async function submitSharePasscodeAction(
  formData: FormData,
): Promise<void> {
  const token = String(formData.get('token') ?? '').trim();
  const passcode = String(formData.get('passcode') ?? '');
  const print = String(formData.get('print') ?? '') === '1';

  if (!/^[a-f0-9]{32,128}$/i.test(token)) {
    redirect('/share/invalid?open=1');
  }

  const base = print ? `/print/share/${token}` : `/share/${token}`;
  const cookieStore = await cookies();

  if (passcode.length > 0) {
    cookieStore.set(passcodeCookieName(token), passcode, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: PASSCODE_COOKIE_MAX_AGE,
    });
  }

  redirect(`${base}?open=1`);
}

/** Forget a stored passcode — the "not you?" affordance on a shared device. */
export async function clearSharePasscodeAction(
  formData: FormData,
): Promise<void> {
  const token = String(formData.get('token') ?? '').trim();

  if (/^[a-f0-9]{32,128}$/i.test(token)) {
    const cookieStore = await cookies();
    cookieStore.delete(passcodeCookieName(token));
    redirect(`/share/${token}`);
  }

  redirect('/');
}

// ---------------------------------------------------------------------------
// Authenticated: link management
// ---------------------------------------------------------------------------

function isStage(value: string): value is DisclosureStage {
  return (DISCLOSURE_STAGE_ORDER as readonly string[]).includes(value);
}

export async function createShareLinkAction(
  _previous: ShareActionState,
  formData: FormData,
): Promise<ShareActionState> {
  const context = await getOrgContext();

  if (!context) {
    return { ok: false, message: 'Sign in again to share a document.' };
  }

  if (!context.canAdminister) {
    return {
      ok: false,
      message: 'Only the owner of the business can create a share link.',
    };
  }

  const artifactId = String(formData.get('artifactId') ?? '');
  const rawVersionId = String(formData.get('artifactVersionId') ?? '');
  const stage = String(formData.get('stage') ?? '');
  const expiresLocal = String(formData.get('expiresAt') ?? '');
  const passcode = String(formData.get('passcode') ?? '');
  const rawMax = String(formData.get('maxAccesses') ?? '').trim();
  const watermark = String(formData.get('watermark') ?? '');
  const label = String(formData.get('label') ?? '');

  if (!artifactId) {
    return { ok: false, message: 'Pick a document to share.' };
  }

  if (!isStage(stage)) {
    return { ok: false, message: 'Pick who this link is for.' };
  }

  const expiresAt = expiresLocal ? new Date(expiresLocal) : null;

  if (!expiresAt || Number.isNaN(expiresAt.getTime())) {
    return { ok: false, message: 'Give the link an expiry date.' };
  }

  if (expiresAt.getTime() <= Date.now()) {
    return { ok: false, message: 'The expiry date has to be in the future.' };
  }

  const maxAccesses = rawMax === '' ? null : Number(rawMax);

  if (maxAccesses !== null && (!Number.isInteger(maxAccesses) || maxAccesses < 1)) {
    return {
      ok: false,
      message: 'A view limit has to be a whole number of one or more.',
    };
  }

  try {
    const created = await createShareLink({
      orgId: context.orgId,
      artifactId,
      artifactVersionId: rawVersionId === '' ? null : rawVersionId,
      stage,
      expiresAt: expiresAt.toISOString(),
      passcode: passcode || null,
      maxAccesses,
      watermark: watermark || null,
      label: label || null,
    });

    revalidatePath(`/artifacts/${artifactId}`);
    revalidatePath('/settings/sharing');

    return {
      ok: true,
      message:
        'Link created. Copy it now — the address is shown only this once.',
      token: created.token,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : 'The link could not be created.',
    };
  }
}

export async function revokeShareLinkAction(
  _previous: ShareActionState,
  formData: FormData,
): Promise<ShareActionState> {
  const context = await getOrgContext();

  if (!context?.canAdminister) {
    return {
      ok: false,
      message: 'Only the owner of the business can withdraw a share link.',
    };
  }

  const shareLinkId = String(formData.get('shareLinkId') ?? '');
  const artifactId = String(formData.get('artifactId') ?? '');

  if (!shareLinkId) return { ok: false, message: 'Nothing to withdraw.' };

  try {
    await revokeShareLink({ orgId: context.orgId, shareLinkId });

    if (artifactId) revalidatePath(`/artifacts/${artifactId}`);
    revalidatePath('/settings/sharing');

    return {
      ok: true,
      message: 'Withdrawn. The link stops working immediately.',
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : 'It could not be withdrawn.',
    };
  }
}

export async function updateShareLinkAction(
  _previous: ShareActionState,
  formData: FormData,
): Promise<ShareActionState> {
  const context = await getOrgContext();

  if (!context?.canAdminister) {
    return {
      ok: false,
      message: 'Only the owner of the business can change a share link.',
    };
  }

  const shareLinkId = String(formData.get('shareLinkId') ?? '');
  const artifactId = String(formData.get('artifactId') ?? '');
  const expiresLocal = String(formData.get('expiresAt') ?? '');
  const rawMax = String(formData.get('maxAccesses') ?? '').trim();

  if (!shareLinkId) return { ok: false, message: 'Nothing to change.' };

  const expiresAt = expiresLocal ? new Date(expiresLocal) : null;

  if (expiresLocal && (!expiresAt || Number.isNaN(expiresAt.getTime()))) {
    return { ok: false, message: 'That expiry date is not valid.' };
  }

  try {
    await updateShareLink({
      orgId: context.orgId,
      shareLinkId,
      expiresAt: expiresAt ? expiresAt.toISOString() : undefined,
      maxAccesses: rawMax === '' ? null : Number(rawMax),
    });

    if (artifactId) revalidatePath(`/artifacts/${artifactId}`);
    revalidatePath('/settings/sharing');

    return { ok: true, message: 'Saved.' };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'It could not be saved.',
    };
  }
}
