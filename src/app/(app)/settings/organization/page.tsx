import type { Metadata } from 'next';

import { ORG_KIND } from '@/contracts/domain';
import {
  Card,
  CardBody,
  CardHeader,
  KeyValueList,
  PageHeader,
  Stack,
} from '@/components/ui';
import { formatDate } from '@/lib/format';
import {
  CreateOrgForm,
  OrgDetailsForm,
  ROLE_DESCRIPTORS,
  getOrganization,
  requireOrgContext,
} from '@/features/org';

export const metadata: Metadata = {
  title: 'Organization',
  robots: { index: false, follow: false },
};

export default async function OrganizationSettingsPage() {
  const context = await requireOrgContext('/settings/organization');
  const org = await getOrganization(context.org.id);
  const descriptor = ROLE_DESCRIPTORS[context.org.role];

  return (
    <Stack gap="lg">
      <PageHeader
        title="Business"
        description="The name on every document Handover writes, and the details that identify this business inside the product."
      />

      <Card>
        <CardHeader title="Details" />
        <CardBody>
          <OrgDetailsForm
            orgId={context.org.id}
            name={context.org.name}
            canEdit={context.isAdmin && !context.org.isDemo}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="On record"
          description="Set when the business was created. These cannot be changed here."
        />
        <CardBody>
          <KeyValueList
            layout="inline"
            items={[
              {
                key: 'kind',
                label: 'Type',
                value:
                  context.org.kind === ORG_KIND.ADVISOR
                    ? 'Advisory practice'
                    : 'Operating business',
              },
              {
                key: 'slug',
                label: 'Web address',
                value: context.org.slug,
                note: 'Used in links Handover generates for you.',
              },
              {
                key: 'role',
                label: 'Your seat',
                value: descriptor.label,
                note: descriptor.permissions,
              },
              {
                key: 'created',
                label: 'Added to Handover',
                value: org?.created_at ? formatDate(org.created_at) : 'Not established',
              },
              {
                key: 'demo',
                label: 'Demonstration business',
                value: context.org.isDemo ? 'Yes' : 'No',
                note: context.org.isDemo
                  ? 'Every figure here is fictional and visible to the public. It cannot be edited or deleted.'
                  : undefined,
              },
            ]}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Add another business"
          description="If you own more than one, keep them apart. Each gets its own interview, its own score and its own documents."
        />
        <CardBody>
          <CreateOrgForm submitLabel="Create it" />
        </CardBody>
      </Card>
    </Stack>
  );
}
