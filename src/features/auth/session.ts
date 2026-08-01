import 'server-only';

import { redirect } from 'next/navigation';

import { createClient, getVerifiedClaims } from '@/lib/supabase/server';

/**
 * Reading the signed-in person on the server.
 *
 * Two rules, both non-negotiable:
 *   1. Never read the user off `getSession()`. That object comes from a cookie
 *      the browser controls and is not verified.
 *   2. `getClaims()` verifies the JWT locally and is the cheap check.
 *      `getUser()` asks the auth server and is the one that knows whether the
 *      email address has actually been confirmed — `er_accept_invite` refuses
 *      unconfirmed addresses, so invite acceptance needs the expensive call.
 */

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  /** Auth-server truth. `er_accept_invite` rejects this being false. */
  emailConfirmed: boolean;
  displayName: string | null;
  createdAt: string | null;
  lastSignInAt: string | null;
}

/** Cheap: verifies the token, returns the subject id. No network round trip. */
export async function getUserId(): Promise<string | null> {
  const claims = await getVerifiedClaims();
  const subject = claims?.sub;

  return typeof subject === 'string' && subject.length > 0 ? subject : null;
}

/** Authoritative: asks the auth server. Use when confirmation state matters. */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) return null;

  const metadata = data.user.user_metadata ?? {};
  const rawName = metadata.full_name ?? metadata.name ?? null;

  return {
    id: data.user.id,
    email: data.user.email ?? null,
    emailConfirmed: Boolean(data.user.email_confirmed_at),
    displayName: typeof rawName === 'string' && rawName.trim() ? rawName.trim() : null,
    createdAt: data.user.created_at ?? null,
    lastSignInAt: data.user.last_sign_in_at ?? null,
  };
}

/**
 * Guard for authenticated screens. Sends anyone without a session to the
 * sign-in page and brings them back to where they were trying to go.
 *
 * This lives in the route-group layout, never in `proxy.ts`: the public demo,
 * share links, print routes and the legal pages must never be redirected.
 */
export async function requireAuthenticatedUser(
  returnTo?: string,
): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();

  if (!user) {
    const next =
      returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//')
        ? `?next=${encodeURIComponent(returnTo)}`
        : '';

    redirect(`/login${next}`);
  }

  return user;
}
