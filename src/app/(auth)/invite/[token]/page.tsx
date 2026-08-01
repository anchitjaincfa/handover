import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Alert, Stack } from '@/components/ui';
import { getAuthenticatedUser } from '@/features/auth';
import { AcceptInvitePanel } from '@/features/org';

export const metadata: Metadata = {
  title: 'Accept an invitation',
  robots: { index: false, follow: false },
};

interface PageProps {
  params: Promise<{ token: string }>;
}

/**
 * The accept-invitation landing page.
 *
 * We deliberately show nothing about the invitation before sign-in — not the
 * business name, not the seat. The token is a bearer credential that may have
 * been forwarded, and `er_invite` is readable only by an owner of the
 * organization, so there is nothing to look up anyway. Everything is checked
 * inside `er_accept_invite`, which is where it belongs.
 */
export default async function InvitePage({ params }: PageProps) {
  const { token } = await params;
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  }

  return (
    <Stack gap="lg">
      <header>
        <h1 className="text-2xl font-medium tracking-tight text-ink-strong">
          You have been invited to a business on Handover
        </h1>
        <p className="measure mt-2 text-sm text-ink-muted">
          Accepting adds your account to it. You will see whatever the person
          who invited you decided you should see, and nothing else.
        </p>
      </header>

      <Alert tone="info" title="Before you accept">
        An invitation only works for the exact email address it was sent to,
        and only once. If the address below is not the one you were invited on,
        sign out and sign back in with the right one.
      </Alert>

      <AcceptInvitePanel
        token={token}
        signedInAs={user.email}
        emailConfirmed={user.emailConfirmed}
      />
    </Stack>
  );
}
