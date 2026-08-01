import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Alert, Card, CardBody, Stack } from '@/components/ui';
import { requireAuthenticatedUser } from '@/features/auth';
import { CreateOrgForm, listMemberships } from '@/features/org';

export const metadata: Metadata = {
  title: 'Set up your business',
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Create the first organization.
 *
 * Outside the `(app)` route group deliberately: the authenticated layout sends
 * anyone with no membership here, and a destination inside that layout would
 * redirect to itself forever.
 */
export default async function OnboardingPage({ searchParams }: PageProps) {
  const user = await requireAuthenticatedUser('/onboarding');
  const params = await searchParams;
  const memberships = await listMemberships(user.id);
  const deleted = params.deleted === '1';

  // Someone who already has a business does not need this screen, unless they
  // have just deleted their last one.
  if (memberships.length > 0 && !deleted) {
    redirect('/dashboard');
  }

  return (
    <Stack gap="lg">
      <header>
        <h1 className="text-2xl font-medium tracking-tight text-ink-strong">
          {deleted ? 'That business has been deleted' : 'Tell us about your business'}
        </h1>
        <p className="measure mt-2 text-sm text-ink-muted">
          {deleted
            ? 'Everything it held is gone. If you want to start again, set up a new one below.'
            : 'Just the name to begin with. The questions that matter come next, and you can stop and come back at any point.'}
        </p>
      </header>

      {deleted ? (
        <Alert tone="info" title="Nothing was kept">
          The interview, the figures, the documents and every share link were
          removed. Anyone holding a link now sees nothing.
        </Alert>
      ) : null}

      <Card elevation="raised">
        <CardBody padding="roomy">
          <CreateOrgForm first />
        </CardBody>
      </Card>

      <p className="measure text-xs text-ink-faint">
        Signed in as {user.email ?? 'your account'}.
      </p>
    </Stack>
  );
}
