import { PageContainer, PageHeader, Stack } from '@/components/ui';
import {
  EmployeeScopeBanner,
  WorkspaceGate,
  resolveWorkspace,
} from '@/features/collaboration';
import { DataRoomView, loadDataRoom } from '@/features/work';

export const metadata = {
  title: 'Data room checklist',
};

export default async function DataRoomPage() {
  const resolution = await resolveWorkspace();

  if (resolution.status !== 'ok') {
    return (
      <WorkspaceGate resolution={resolution} title="Data room checklist" />
    );
  }

  const context = resolution.context;
  const board = await loadDataRoom(context);

  return (
    <PageContainer>
      <PageHeader
        title="Data room checklist"
        description="The documents a buyer, their accountant and their lender will ask you to produce. Track who owns each one, when it is due, and where it lives."
      />

      <Stack gap="lg">
        <EmployeeScopeBanner context={context} />

        <DataRoomView
          board={board}
          orgId={context.org.id}
          path="/work/data-room"
          canWrite={context.canWrite}
        />
      </Stack>
    </PageContainer>
  );
}
