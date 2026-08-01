import { NextResponse, type NextRequest } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { CALLBACK_ERROR, safeRedirect } from '@/features/auth';

/**
 * The magic-link half of email sign-in.
 *
 * Supabase puts both a six-digit code and a link in the same email. Plenty of
 * people click the link before they read the number, so both have to work.
 *
 * Two shapes arrive here:
 *   - `?token_hash=...&type=email` — the standard OTP link
 *   - `?code=...` — a PKCE code, if the project is configured that way
 *
 * A failure never dumps the provider's message on screen. It redirects back to
 * `/login` with one of a small closed set of reasons, and the sign-in page
 * renders a sentence that says what to do next.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const next = safeRedirect(url.searchParams.get('next') ?? undefined);

  const failure = (reason: string) =>
    NextResponse.redirect(
      new URL(`/login?error=${reason}&next=${encodeURIComponent(next)}`, url.origin),
    );

  // The provider can report its own refusal before we ever get a token.
  if (url.searchParams.get('error')) {
    const description = url.searchParams.get('error_description') ?? '';

    return failure(
      /expired/i.test(description)
        ? CALLBACK_ERROR.EXPIRED
        : CALLBACK_ERROR.DENIED,
    );
  }

  const tokenHash = url.searchParams.get('token_hash');
  const code = url.searchParams.get('code');

  if (!tokenHash && !code) {
    return failure(CALLBACK_ERROR.MISSING);
  }

  const supabase = await createClient();

  if (tokenHash) {
    const type = url.searchParams.get('type');
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type:
        type === 'recovery' ||
        type === 'invite' ||
        type === 'magiclink' ||
        type === 'signup' ||
        type === 'email_change'
          ? type
          : 'email',
    });

    if (error) {
      return failure(
        /expired|invalid/i.test(error.message)
          ? CALLBACK_ERROR.EXPIRED
          : CALLBACK_ERROR.EXCHANGE,
      );
    }

    return NextResponse.redirect(new URL(next, url.origin));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code as string);

  if (error) {
    return failure(CALLBACK_ERROR.EXCHANGE);
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
