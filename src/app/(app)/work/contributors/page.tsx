import { PageContainer, PageHeader, Stack } from '@/components/ui';
import {
  ContributorPanel,
  WorkspaceGate,
  resolveWorkspace,
} from '@/features/collaboration';

export const metadata = {
  title: 'Contributors',
};

/**
 * Employee contribution links live next to the work they exist to get done.
 * `ContributorPanel` is exported from `@/features/collaboration`, so the
 * members-and-invites page can mount the same panel without duplicating it.
 */
export default async function ContributorsPage() {
  const resolution = await resolveWorkspace();

  if (resolution.status !== 'ok') {
    return <WorkspaceGate resolution={resolution} title="Contributors" />;
  }

  return (
    <PageContainer>
      <PageHeader
        title="Contributors"
        description="Bring in the people who know the work, without showing them what you earn or what you are asking for the business."
      />

      <Stack gap="lg">
        <ContributorPanel
          context={resolution.context}
          path="/work/contributors"
        />
      </Stack>
    </PageContainer>
  );
}
