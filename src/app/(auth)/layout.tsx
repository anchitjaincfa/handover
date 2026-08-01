import type { ReactNode } from 'react';

import { PublicShell } from '@/components/app-shell';

/**
 * The account route group: sign in, sign up, create your first organization,
 * and accept an invitation.
 *
 * These pages sit outside `(app)` on purpose. The authenticated layout
 * redirects anyone with no session to `/login` and anyone with no
 * organization to `/onboarding`; if either destination lived inside that
 * layout the redirect would loop forever.
 *
 * `PublicShell` rather than `AppShell` — there is no organization in context
 * out here, so there is nothing to put in a sidebar.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <PublicShell>
      <div className="mx-auto w-full max-w-lg px-5 py-12 lg:py-20">
        {children}
      </div>
    </PublicShell>
  );
}
