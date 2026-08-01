import Link from 'next/link';

import {
  Alert,
  EmptyState,
  PageContainer,
  PageHeader,
  Stack,
  buttonClasses,
} from '@/components/ui';
import { WorkspaceGate, resolveWorkspace } from '@/features/collaboration';
import {
  BrandingForm,
  InviteClientPanel,
  PortfolioView,
  loadAdvisorPortfolio,
} from '@/features/advisor';

export const metadata = {
  title: 'Advisor portfolio',
};

export default async function AdvisorPortfolioPage() {
  const resolution = await resolveWorkspace();

  if (resolution.status !== 'ok') {
    return <WorkspaceGate resolution={resolution} title="Advisor portfolio" />;
  }

  const context = resolution.context;

  if (context.org.kind !== 'advisor') {
    return (
      <PageContainer>
        <PageHeader title="Advisor portfolio" />
        <EmptyState
          title="This workspace is a business, not an advisory practice"
          description="The portfolio lists the client businesses that have connected to an advisory practice. Create a practice workspace, or switch to one you already belong to."
          action={
            <Link href="/dashboard" className={buttonClasses({ size: 'md' })}>
              Back to my dashboard
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const portfolio = await loadAdvisorPortfolio(context);

  return (
    <PageContainer>
      <PageHeader
        title="Client portfolio"
        description="Every business that has connected to your practice, with how sellable it is today and what is holding it back."
      />

      <Stack gap="lg">
        {context.role === 'employee' ? (
          <Alert tone="caution">
            Your seat in this practice is a contributor seat, so some client
            detail is hidden from you.
          </Alert>
        ) : null}

        <PortfolioView portfolio={portfolio} />

        <InviteClientPanel
          advisorOrgId={context.org.id}
          advisorName={portfolio.branding.name ?? context.org.name}
        />

        <BrandingForm
          advisorOrgId={context.org.id}
          branding={portfolio.branding}
          path="/advisor"
          canEdit={context.isOwner}
        />
      </Stack>
    </PageContainer>
  );
}
