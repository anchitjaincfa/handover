import 'server-only';

import { z } from 'zod';

import { getVerifiedClaims } from '@/lib/supabase/server';

/**
 * The admin surface is gated on an explicit email allowlist, and it is honest
 * about what it is: a LOCAL view over the organizations this account can
 * already read. There is no service-role key in this product and no
 * cross-tenant superuser, so `/admin/metrics` cannot see an org the signed-in
 * account is not a member of. Row-level security is doing the work, and the
 * allowlist only decides who gets the aggregate view of their own reach.
 *
 * `HANDOVER_ADMIN_EMAILS` is a comma-separated list. It is deliberately NOT in
 * `src/config/env.ts` (a frozen file) — see INTEGRATION_NOTES for the request
 * to fold it in.
 */

const allowlistSchema = z
  .string()
  .optional()
  .transform((value) =>
    (value ?? '')
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter((entry) => entry.length > 0),
  );

export function adminAllowlist(): string[] {
  return allowlistSchema.parse(process.env.HANDOVER_ADMIN_EMAILS);
}

export type AdminGate =
  | { status: 'allowed'; email: string }
  | { status: 'signed_out' }
  | { status: 'not_configured' }
  | { status: 'denied'; email: string | null };

export async function checkAdminAccess(): Promise<AdminGate> {
  const allowed = adminAllowlist();

  if (allowed.length === 0) {
    return { status: 'not_configured' };
  }

  const claims = await getVerifiedClaims();

  if (!claims?.sub) return { status: 'signed_out' };

  const email =
    typeof claims.email === 'string' ? claims.email.toLowerCase() : null;

  if (!email || !allowed.includes(email)) {
    return { status: 'denied', email };
  }

  return { status: 'allowed', email };
}
