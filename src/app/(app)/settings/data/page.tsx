import type { Metadata } from 'next';

import {
  Card,
  CardBody,
  CardHeader,
  PageHeader,
  Stack,
} from '@/components/ui';
import {
  DataExportRequest,
  DeleteOrgPanel,
  requireOrgContext,
} from '@/features/org';

export const metadata: Metadata = {
  title: 'Your data',
  robots: { index: false, follow: false },
};

export default async function DataSettingsPage() {
  const context = await requireOrgContext('/settings/data');

  return (
    <Stack gap="lg">
      <PageHeader
        title="Your data"
        description="Everything Handover holds about this business belongs to you. Take a copy, or remove all of it."
      />

      <Card>
        <CardHeader title="Ask for a copy" />
        <CardBody>
          <DataExportRequest orgId={context.org.id} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="What we hold"
          description="So you know what a copy contains and what deleting removes."
        />
        <CardBody>
          <ul className="measure list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
            <li>Every answer you and anyone you invited gave, with who said it and when</li>
            <li>The full interview transcript</li>
            <li>Every document you uploaded, and every figure taken from one</li>
            <li>The facts Handover derived, and the components behind each one</li>
            <li>Every score run and every version of every write-up</li>
            <li>Every share link, who opened it, and when</li>
          </ul>

          <p className="measure mt-4 text-sm text-ink-muted">
            Handover holds no passwords, PINs, alarm codes, bank logins or
            recovery codes for your business. There is nowhere in the system to
            put one, the interviewer will not ask for one, and if you offer one
            it is discarded rather than stored.
          </p>
        </CardBody>
      </Card>

      <DeleteOrgPanel
        orgId={context.org.id}
        orgName={context.org.name}
        canDelete={context.isAdmin}
        isDemo={context.org.isDemo}
      />
    </Stack>
  );
}
