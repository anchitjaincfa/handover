import 'server-only';

import { cookies } from 'next/headers';

/**
 * Which organization the person is currently looking at.
 *
 * A cookie rather than a URL segment because every authenticated route in the
 * frozen manifest (`/dashboard`, `/analysis/...`, `/financials/...`) is
 * org-implicit. The value is never trusted on its own: the authenticated
 * layout re-checks membership against `er_member` on every request, and RLS
 * refuses anything the membership check would have missed.
 */
export const ACTIVE_ORG_COOKIE = 'handover.org';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export async function readActiveOrgCookie(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(ACTIVE_ORG_COOKIE)?.value;

  return value && value.length > 0 ? value : null;
}

export async function writeActiveOrgCookie(orgId: string): Promise<void> {
  const store = await cookies();

  store.set(ACTIVE_ORG_COOKIE, orgId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
  });
}

export async function clearActiveOrgCookie(): Promise<void> {
  const store = await cookies();

  store.set(ACTIVE_ORG_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}
