import {
  PageContainer,
  PageHeader,
  ScreenOnly,
  Stack,
} from '@/components/ui';
import {
  EmployeeScopeBanner,
  WorkspaceGate,
  resolveWorkspace,
} from '@/features/collaboration';
import {
  ActionPlan,
  DEFAULT_WORK_FILTERS,
  loadScoreTrajectory,
  loadWorkBoard,
} from '@/features/work';

export const metadata = {
  title: 'Action plan',
};

export default async function ActionPlanPage() {
  const resolution = await resolveWorkspace();

  if (resolution.status !== 'ok') {
    return <WorkspaceGate resolution={resolution} title="Action plan" />;
  }

  const context = resolution.context;

  const board = await loadWorkBoard(context, {
    ...DEFAULT_WORK_FILTERS,
    status: 'all',
    sort: 'value',
  });

  const trajectory = await loadScoreTrajectory(context, board.summary);

  return (
    <PageContainer>
      <PageHeader
        title="Action plan"
        description="The whole plan on one page, grouped by timeframe. Print it, or save it as a PDF, and hand it to your accountant."
      />

      <Stack gap="lg">
        <ScreenOnly>
          <EmployeeScopeBanner context={context} />
        </ScreenOnly>

        <ActionPlan
          orgName={context.org.name}
          items={board.items}
          summary={board.summary}
          trajectory={trajectory}
          canSeeMoney={context.canSeeMoney}
          generatedAt={new Date().toISOString()}
        />
      </Stack>
    </PageContainer>
  );
}
