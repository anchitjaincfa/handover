import type { Metadata } from 'next';

import {
  Card,
  CardBody,
  CardHeader,
  KeyValueList,
  PageHeader,
  Stack,
} from '@/components/ui';
import { ThemeToggle } from '@/components/app-shell';
import { formatDate, formatRelativeAge } from '@/lib/format';
import { SignOutButton, requireAuthenticatedUser } from '@/features/auth';
import { ROLE_DESCRIPTORS, requireOrgContext } from '@/features/org';

export const metadata: Metadata = {
  title: 'Your account',
  robots: { index: false, follow: false },
};

export default async function ProfileSettingsPage() {
  const context = await requireOrgContext('/settings/profile');
  const user = await requireAuthenticatedUser('/settings/profile');

  return (
    <Stack gap="lg">
      <PageHeader
        title="Your account"
        description="How you sign in, and how Handover looks on this device."
      />

      <Card>
        <CardHeader title="Sign-in" />
        <CardBody>
          <KeyValueList
            items={[
              {
                key: 'email',
                label: 'Email address',
                value: user.email ?? 'Not established',
                note: 'Handover emails a six-digit code to this address. There is no password on your account, so there is nothing to reset and nothing to steal.',
              },
              {
                key: 'confirmed',
                label: 'Address confirmed',
                value: user.emailConfirmed ? 'Yes' : 'Not yet',
                note: user.emailConfirmed
                  ? undefined
                  : 'Until it is confirmed you cannot accept an invitation to someone else’s business. Signing in with a code confirms it.',
              },
              {
                key: 'created',
                label: 'Account created',
                value: user.createdAt ? formatDate(user.createdAt) : 'Not established',
              },
              {
                key: 'last',
                label: 'Last signed in',
                value: user.lastSignInAt
                  ? formatRelativeAge(user.lastSignInAt)
                  : 'Not established',
              },
            ]}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="This business"
          description="What you can do inside the business you are currently looking at."
        />
        <CardBody>
          <KeyValueList
            items={[
              {
                key: 'org',
                label: 'Business',
                value: context.org.name,
              },
              {
                key: 'seat',
                label: 'Your seat',
                value: ROLE_DESCRIPTORS[context.org.role].label,
                note: ROLE_DESCRIPTORS[context.org.role].permissions,
              },
              {
                key: 'count',
                label: 'Businesses you can open',
                value: String(context.memberships.length),
              },
            ]}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Appearance"
          description="Saved in this browser only. It does not follow you to another computer."
        />
        <CardBody>
          <div className="flex flex-wrap items-center gap-4">
            <ThemeToggle />
            <p className="text-xs text-ink-muted">
              Follow the system, or pin light or dark. Printed pages are always
              on white paper regardless of what you pick.
            </p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Sign out" />
        <CardBody>
          <div className="flex flex-wrap items-center gap-4">
            <SignOutButton size="md" label="Sign out of Handover" />
            <p className="text-xs text-ink-muted">
              This also forgets which business you were looking at, so the next
              person at this computer starts clean.
            </p>
          </div>
        </CardBody>
      </Card>
    </Stack>
  );
}
