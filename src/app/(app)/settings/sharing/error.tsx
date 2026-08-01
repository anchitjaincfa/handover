'use client';

import {
  Button,
  Card,
  CardBody,
  EmptyState,
  PageHeader,
  Stack,
} from '@/components/ui';

export default function SharingSettingsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Sharing"
        description="Create controlled links for buyer-ready documents and see when each link was opened."
      />

      <Card>
        <CardBody padding="roomy">
          <EmptyState
            bare
            title="Sharing could not be loaded"
            description="No link was created or withdrawn. Try loading the page again before you share a document."
            action={<Button onClick={reset}>Try again</Button>}
          />
        </CardBody>
      </Card>
    </Stack>
  );
}
