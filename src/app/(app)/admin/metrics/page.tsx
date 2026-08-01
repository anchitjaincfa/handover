import Link from 'next/link';

import {
  PageContainer,
  PageHeader,
  Stack,
  buttonClasses,
} from '@/components/ui';
import {
  AdminGateNotice,
  AdminMetricsView,
  LocalAdminNotice,
  checkAdminAccess,
  loadAdminMetrics,
  loadAdminScope,
} from '@/features/admin';

export const metadata = {
  title: 'Admin metrics',
};

export default async function AdminMetricsPage() {
  const gate = await checkAdminAccess();

  if (gate.status !== 'allowed') {
    return (
      <PageContainer>
        <PageHeader title="Admin metrics" />
        <AdminGateNotice gate={gate} />
      </PageContainer>
    );
  }

  const scope = await loadAdminScope();

  if (!scope) {
    return (
      <PageContainer>
        <PageHeader title="Admin metrics" />
        <AdminGateNotice gate={{ status: 'signed_out' }} />
      </PageContainer>
    );
  }

  const metrics = await loadAdminMetrics(scope);

  return (
    <PageContainer>
      <PageHeader
        title="Admin metrics"
        description={`Signed in as ${gate.email}.`}
        actions={
          <Link
            href="/admin/ai"
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            AI cost ledger
          </Link>
        }
      />

      <Stack gap="lg">
        <LocalAdminNotice />
        <AdminMetricsView
          metrics={metrics}
          scopeOrgCount={scope.orgIds.length}
        />
      </Stack>
    </PageContainer>
  );
}
