'use client';

import { useState } from 'react';

import { Alert, Button, Card, CardBody, CardHeader } from '@/components/ui';

export function InviteClientPanel({
  advisorOrgId,
  advisorName,
}: {
  advisorOrgId: string;
  advisorName: string;
}) {
  const [copied, setCopied] = useState(false);

  const relative = `/advisor/connect/${advisorOrgId}?name=${encodeURIComponent(advisorName)}`;
  const absolute =
    typeof window === 'undefined'
      ? relative
      : new URL(relative, window.location.origin).toString();

  return (
    <Card>
      <CardHeader
        title="Invite a client"
        description="Send this link to a business owner. When they open it while signed in, they choose which of their businesses to connect and at what level of access."
      />
      <CardBody className="space-y-3">
        <Alert tone="info">
          Handover does not send email. Copy the link and send it the way you
          normally reach your client. Only they can grant access to their own
          numbers — you cannot attach yourself to a business.
        </Alert>

        <div className="flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-sm border border-line bg-surface-sunken px-2 py-1.5 text-xs text-ink">
            {absolute}
          </code>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              void navigator.clipboard
                .writeText(absolute)
                .then(() => setCopied(true))
                .catch(() => setCopied(false));
            }}
          >
            {copied ? 'Copied' : 'Copy link'}
          </Button>
        </div>

        <p className="text-2xs text-ink-faint">
          The link does not expire and carries no secret. It identifies your
          practice only — the client still has to be signed in as the owner of
          the business they are connecting.
        </p>
      </CardBody>
    </Card>
  );
}
