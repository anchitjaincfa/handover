'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { clearActiveOrgCookie } from '@/features/org/cookie';

import { describeAuthError, UNKNOWN_AUTH_FAILURE } from './messages';
import { AUTH_INTENT, requestCodeSchema, verifyCodeSchema } from './schemas';
import type { AuthFormState } from './state';

/**
 * Sign-in is a Supabase Auth **email one-time code**. There is no password
 * anywhere in Handover, so there is nothing for an owner to write on a sticky
 * note and nothing for us to leak.
 */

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

function firstIssue(issues: readonly { message: string }[]): string {
  return issues[0]?.message ?? 'Check that answer and try again.';
}

/**
 * Step one: ask Supabase to email a six-digit code.
 *
 * `shouldCreateUser` is the only difference between signing in and signing up.
 * They stay separate intents so the copy can be honest about which one is
 * happening, rather than silently creating an account for a typo.
 */
export async function sendCodeAction(
  previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = requestCodeSchema.safeParse({
    email: formData.get('email'),
    intent: formData.get('intent') ?? previous.intent,
    redirectTo: formData.get('redirectTo') ?? previous.redirectTo,
  });

  if (!parsed.success) {
    return {
      ...previous,
      stage: 'email',
      email: String(formData.get('email') ?? ''),
      fieldError: firstIssue(parsed.error.issues),
      error: null,
      notice: null,
    };
  }

  const { email, intent, redirectTo } = parsed.data;
  const resend = previous.stage === 'code' && previous.email === email;
  const supabase = await createClient();
  const origin = await siteOrigin();
  const next = redirectTo ?? previous.redirectTo;

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: intent === AUTH_INTENT.SIGN_UP,
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    return {
      ...previous,
      email,
      intent,
      redirectTo: next,
      fieldError: null,
      error: describeAuthError(error),
      notice: null,
    };
  }

  return {
    stage: 'code',
    email,
    intent,
    redirectTo: next,
    sendCount: previous.sendCount + 1,
    fieldError: null,
    error: null,
    notice: resend
      ? 'A new code is on its way. The older one has stopped working.'
      : null,
  };
}

/** Step two: exchange the six digits for a session. */
export async function verifyCodeAction(
  previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = verifyCodeSchema.safeParse({
    email: formData.get('email') ?? previous.email,
    code: formData.get('code'),
    redirectTo: formData.get('redirectTo') ?? previous.redirectTo,
  });

  if (!parsed.success) {
    return {
      ...previous,
      stage: 'code',
      fieldError: firstIssue(parsed.error.issues),
      error: null,
      notice: null,
    };
  }

  const { email, code, redirectTo } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: 'email',
  });

  if (error || !data.session) {
    return {
      ...previous,
      stage: 'code',
      email,
      fieldError: null,
      error: error ? describeAuthError(error) : UNKNOWN_AUTH_FAILURE,
      notice: null,
    };
  }

  redirect(redirectTo ?? previous.redirectTo);
}

/**
 * Sign out. Clears the Supabase session cookies and the remembered
 * organization, so the next person at this computer starts clean.
 */
export async function signOutAction(): Promise<void> {
  const supabase = await createClient();

  await supabase.auth.signOut();
  await clearActiveOrgCookie();

  redirect('/');
}
