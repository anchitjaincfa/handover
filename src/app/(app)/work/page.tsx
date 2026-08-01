import {
  Accordion,
  AccordionItem,
  Card,
  CardBody,
  CardHeader,
  PageContainer,
  PageHeader,
  Stack,
} from '@/components/ui';
import {
  EmployeeScopeBanner,
  WorkspaceGate,
  domainLabel,
  resolveWorkspace,
} from '@/features/collaboration';
import {
  CreateWorkItemForm,
  GapRegisterView,
  ScoreTrajectoryCard,
  WorkBoard,
  WorkList,
  WorkSummaryStats,
  WorkToolbar,
  loadGapRegister,
  loadScoreTrajectory,
  loadWorkBoard,
  parseWorkFilters,
} from '@/features/work';

export const metadata = {
  title: 'Work items',
};

export default async function WorkItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const resolution = await resolveWorkspace();

  if (resolution.status !== 'ok') {
    return <WorkspaceGate resolution={resolution} title="Work items" />;
  }

  const context = resolution.context;
  const filters = parseWorkFilters(params);

  const board = await loadWorkBoard(context, filters);
  const [trajectory, gapRegister] = await Promise.all([
    loadScoreTrajectory(context, board.summary),
    loadGapRegister(context),
  ]);

  return (
    <PageContainer>
      <PageHeader
        title="Work items"
        description="Everything standing between this business and a clean sale, in one list, ordered by what it costs you."
      />

      <Stack gap="lg">
        <EmployeeScopeBanner context={context} />

        {board.scopedToDomain ? (
          <p className="text-sm text-ink-muted">
            You are seeing only the jobs in{' '}
            <span className="font-medium text-ink">
              {domainLabel(board.scopedToDomain)}
            </span>
            .
          </p>
        ) : null}

        <WorkSummaryStats
          summary={board.summary}
          canSeeMoney={context.canSeeMoney}
        />

        <WorkToolbar
          filters={filters}
          people={board.people}
          basePath="/work"
        />

        {filters.view === 'board' ? (
          <WorkBoard items={board.items} canSeeMoney={context.canSeeMoney} />
        ) : (
          <WorkList
            orgId={context.org.id}
            path="/work"
            items={board.items}
            people={board.people}
            canWrite={context.canWrite}
            canSeeMoney={context.canSeeMoney}
          />
        )}

        <ScoreTrajectoryCard trajectory={trajectory} />

        <Card>
          <CardHeader
            title="Gap register"
            description="The buyer’s checklist, and which parts of it you cannot answer yet."
          />
          <CardBody>
            <GapRegisterView
              register={gapRegister}
              orgId={context.org.id}
              path="/work"
              canWrite={context.canWrite}
              canSeeMoney={context.canSeeMoney}
            />
          </CardBody>
        </Card>

        {context.canWrite ? (
          <Card>
            <CardBody padding="none">
              <Accordion>
                <AccordionItem
                  title="Add a job by hand"
                  description="For something you already know needs doing that the interview has not surfaced."
                >
                  <div className="pt-2">
                    <CreateWorkItemForm
                      orgId={context.org.id}
                      path="/work"
                      people={board.people}
                    />
                  </div>
                </AccordionItem>
              </Accordion>
            </CardBody>
          </Card>
        ) : null}
      </Stack>
    </PageContainer>
  );
}
