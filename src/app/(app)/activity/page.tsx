import { PageContainer, PageHeader, Stack } from '@/components/ui';
import {
  ActivityFeed,
  ActivityFilterBar,
  EmployeeScopeBanner,
  WorkspaceGate,
  loadActivity,
  parseActivityFilters,
  resolveWorkspace,
} from '@/features/collaboration';

export const metadata = {
  title: 'Activity',
};

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const resolution = await resolveWorkspace();

  if (resolution.status !== 'ok') {
    return <WorkspaceGate resolution={resolution} title="Activity" />;
  }

  const context = resolution.context;
  const filters = parseActivityFilters(params);
  const page = await loadActivity(context.org.id, filters);

  return (
    <PageContainer>
      <PageHeader
        title="Activity"
        description="Everything that has happened in this workspace, with who did it and when. This is the record a buyer’s counsel would ask you to produce."
      />

      <Stack gap="lg">
        <EmployeeScopeBanner context={context} />
        <ActivityFilterBar page={page} />
        <ActivityFeed page={page} />
      </Stack>
    </PageContainer>
  );
}
