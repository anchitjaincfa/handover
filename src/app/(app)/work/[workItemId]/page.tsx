import Link from 'next/link';

import {
  EmptyState,
  PageContainer,
  PageHeader,
  Stack,
  buttonClasses,
} from '@/components/ui';
import {
  COMMENT_TARGET,
  CommentPanel,
  WorkspaceGate,
  resolveWorkspace,
} from '@/features/collaboration';
import { WorkItemDetailView, loadWorkItem } from '@/features/work';

export const metadata = {
  title: 'Work item',
};

export default async function WorkItemPage({
  params,
}: {
  params: Promise<{ workItemId: string }>;
}) {
  const { workItemId } = await params;
  const resolution = await resolveWorkspace();

  if (resolution.status !== 'ok') {
    return <WorkspaceGate resolution={resolution} title="Work item" />;
  }

  const context = resolution.context;
  const detail = await loadWorkItem(context, workItemId);

  if (!detail) {
    return (
      <PageContainer>
        <PageHeader title="Work item" />
        <EmptyState
          title="That job is not available to you"
          description="It may have been removed, or it may belong to a part of the business your login does not cover. Go back to the plan to see what you can work on."
          action={
            <Link href="/work" className={buttonClasses({ size: 'md' })}>
              Back to the action plan
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const path = `/work/${workItemId}`;

  return (
    <PageContainer>
      <PageHeader
        title={detail.item.title}
        breadcrumbs={[
          { label: 'Work items', href: '/work' },
          { label: detail.item.title },
        ]}
        description={detail.item.freshness.label}
      />

      <Stack gap="lg">
        <WorkItemDetailView
          detail={detail}
          canWrite={context.canWrite}
          canSeeMoney={context.canSeeMoney}
          path={path}
        />

        <CommentPanel
          orgId={context.org.id}
          targetType={COMMENT_TARGET.WORK_ITEM}
          targetId={detail.item.id}
          path={path}
          canWrite={context.canWrite}
          description="Questions, decisions and hand-offs about this job. Nothing here goes to a buyer."
        />
      </Stack>
    </PageContainer>
  );
}
