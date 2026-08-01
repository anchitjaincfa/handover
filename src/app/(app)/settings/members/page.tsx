import type { Metadata } from 'next';

import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  PageHeader,
  Stack,
} from '@/components/ui';
import {
  InviteForm,
  InviteList,
  MembersTable,
  ROLE_DESCRIPTORS,
  ROLE_ORDER,
  listInvites,
  listMembers,
  requireOrgContext,
} from '@/features/org';

export const metadata: Metadata = {
  title: 'Members and invites',
  robots: { index: false, follow: false },
};

export default async function MembersSettingsPage() {
  const context = await requireOrgContext('/settings/members');

  const [members, invites] = await Promise.all([
    listMembers(context.org.id, context.user.id),
    context.isAdmin ? listInvites(context.org.id) : Promise.resolve([]),
  ]);

  return (
    <Stack gap="lg">
      <PageHeader
        title="People"
        description="Who can open this business in Handover, and what each of them can do."
      />

      <Card>
        <CardHeader title="Who has access" />
        <CardBody padding="none">
          <MembersTable
            orgId={context.org.id}
            members={members}
            canManage={context.isAdmin && !context.org.isDemo}
          />
        </CardBody>
      </Card>

      {context.isAdmin ? (
        <>
          <Card>
            <CardHeader
              title="Invite someone"
              description="Your spouse, your bookkeeper, your CPA, or a manager who knows the parts you do not."
            />
            <CardBody>
              <InviteForm orgId={context.org.id} orgName={context.org.name} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Invitations" />
            <CardBody padding="none">
              <InviteList orgId={context.org.id} invites={invites} />
            </CardBody>
          </Card>
        </>
      ) : (
        <Alert tone="info" title="Only an owner can invite people">
          Ask an owner of {context.org.name} to send an invitation.
        </Alert>
      )}

      <Card>
        <CardHeader
          title="What each seat can do"
          description="Handover enforces this in the database, not just in the screens."
        />
        <CardBody>
          <dl className="space-y-4">
            {ROLE_ORDER.map((role) => {
              const descriptor = ROLE_DESCRIPTORS[role];

              return (
                <div key={role}>
                  <dt className="text-sm font-medium text-ink-strong">
                    {descriptor.label}
                  </dt>
                  <dd className="measure mt-0.5 text-sm text-ink-muted">
                    {descriptor.permissions}
                  </dd>
                </div>
              );
            })}
          </dl>
        </CardBody>
      </Card>
    </Stack>
  );
}
