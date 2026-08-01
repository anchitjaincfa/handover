'use client';

import {
  Button,
  Card,
  CardBody,
  EmptyState,
  PageContainer,
  PageHeader,
  Stack,
} from '@/components/ui';

export default function InterviewCoverageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          title="Interview coverage"
          description="Every question a buyer will ask, and whether you have answered it."
        />

        <Card>
          <CardBody padding="roomy">
            <EmptyState
              bare
              title="Coverage could not be loaded"
              description="Your answers are still saved. Try loading the question list again."
              action={<Button onClick={reset}>Try again</Button>}
            />
          </CardBody>
        </Card>
      </Stack>
    </PageContainer>
  );
}
