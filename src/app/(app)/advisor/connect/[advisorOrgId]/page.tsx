import { PageContainer, PageHeader, Stack } from '@/components/ui';
import { WorkspaceGate, resolveWorkspace } from '@/features/collaboration';
import {
  ConnectAdvisorForm,
  getAdvisorOrgSummary,
  listOwnedBusinesses,
} from '@/features/advisor';

export const metadata = {
  title: 'Connect an advisor',
};

/**
 * The client side of the advisor invite. Not in the frozen route manifest —
 * it exists because `er_advisor_link` can only be written by an admin of the
 * BUSINESS org, so the connection has to be confirmed by the client.
 */
export default async function ConnectAdvisorPage({
  params,
  searchParams,
}: {
  params: Promise<{ advisorOrgId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { advisorOrgId } = await params;
  const query = await searchParams;

  const resolution = await resolveWorkspace();

  if (resolution.status !== 'ok') {
    return <WorkspaceGate resolution={resolution} title="Connect an advisor" />;
  }

  const context = resolution.context;

  // Usually null for a client: row-level security only lets you read an
  // organization you belong to, so the practice name comes from the link.
  const advisor = await getAdvisorOrgSummary(advisorOrgId);
  const nameParam = query.name;
  const suppliedName = Array.isArray(nameParam) ? nameParam[0] : nameParam;

  const label =
    advisor?.branding.name ??
    advisor?.name ??
    (suppliedName && suppliedName.trim().length > 0
      ? suppliedName.trim()
      : 'this advisor');

  const businesses = await listOwnedBusinesses(context);
  const path = `/advisor/connect/${advisorOrgId}`;

  return (
    <PageContainer>
      <PageHeader
        title="Connect an advisor"
        description="Someone has asked to see your exit-readiness file. Nothing is shared until you choose a business and confirm."
      />

      <Stack gap="lg">
        <ConnectAdvisorForm
          advisorOrgId={advisorOrgId}
          advisorLabel={label}
          businesses={businesses}
          path={path}
        />
      </Stack>
    </PageContainer>
  );
}
