import Link from 'next/link';

import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageContainer,
  PageHeader,
  Stack,
  TBody,
  THead,
  Table,
  TableEmptyRow,
  Td,
  Th,
  Tr,
  buttonClasses,
} from '@/components/ui';
import { WorkspaceGate, resolveWorkspace } from '@/features/collaboration';
import { ClientCardView, loadClientDetail } from '@/features/advisor';
import { WORK_STATUS_LABEL, severityLabel } from '@/features/work';
import { formatDate } from '@/lib/format';

export const metadata = {
  title: 'Advisor client',
};

export default async function AdvisorClientPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;
  const resolution = await resolveWorkspace();

  if (resolution.status !== 'ok') {
    return <WorkspaceGate resolution={resolution} title="Advisor client" />;
  }

  const detail = await loadClientDetail(resolution.context, orgId);

  if (!detail) {
    return (
      <PageContainer>
        <PageHeader title="Advisor client" />
        <EmptyState
          title="That client is not connected to your practice"
          description="Either the link was revoked, or you are looking at the wrong practice workspace. Go back to the portfolio to see who you can open."
          action={
            <Link href="/advisor" className={buttonClasses({ size: 'md' })}>
              Back to the portfolio
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title={detail.card.orgName}
        breadcrumbs={[
          { label: 'Client portfolio', href: '/advisor' },
          { label: detail.card.orgName },
        ]}
        description={`Connected ${formatDate(detail.card.linkedAt)} at ${detail.card.accessLevel} access.`}
        status={
          <Badge tone={detail.card.readyToList ? 'positive' : 'neutral'}>
            {detail.card.readyToList ? 'Ready to list' : 'Not ready'}
          </Badge>
        }
      />

      <Stack gap="lg">
        <div className="max-w-xl">
          <ClientCardView client={detail.card} />
        </div>

        <Card flush>
          <CardHeader
            title="What is outstanding"
            description="The client’s own action plan, most serious first."
          />
          <Table caption="Outstanding work items for this client">
            <THead>
              <Tr>
                <Th>Job</Th>
                <Th>Severity</Th>
                <Th>Status</Th>
                <Th>Due</Th>
              </Tr>
            </THead>
            <TBody>
              {detail.topWorkItems.length === 0 ? (
                <TableEmptyRow colSpan={4}>
                  Nothing outstanding. Either the plan is finished, or the
                  interview has not produced one yet.
                </TableEmptyRow>
              ) : (
                detail.topWorkItems.map((item) => (
                  <Tr key={item.id}>
                    <Td>{item.title}</Td>
                    <Td muted nowrap>
                      {severityLabel(item.priority)}
                    </Td>
                    <Td muted nowrap>
                      {WORK_STATUS_LABEL[
                        item.status as keyof typeof WORK_STATUS_LABEL
                      ] ?? item.status}
                    </Td>
                    <Td muted nowrap>
                      {item.dueDate ? formatDate(item.dueDate) : 'No date'}
                    </Td>
                  </Tr>
                ))
              )}
            </TBody>
          </Table>
          <CardBody padding="tight">
            <p className="text-xs text-ink-muted">
              Opening a job, leaving a comment or changing an answer happens in
              the client&rsquo;s own workspace. Switch to it from the
              organization menu if your access level allows it.
            </p>
          </CardBody>
        </Card>
      </Stack>
    </PageContainer>
  );
}
