import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import type { Database } from '@/contracts/database';
import { env } from '@/config/env';

export async function updateSession(
  request: NextRequest,
): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet, responseHeaders) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }

          response = NextResponse.next({ request });

          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }

          if (responseHeaders) {
            for (const [name, value] of Object.entries(responseHeaders)) {
              response.headers.set(name, value);
            }
          }
        },
      },
    },
  );

  // Keep this immediately after client creation.
  await supabase.auth.getClaims();

  // Authorization and redirects belong in authenticated layouts/routes.
  // This helper only refreshes and propagates session cookies.
  return response;
}
