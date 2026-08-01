import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { ConcentrationView } from '@/features/analysis';

import { analysisContext } from '../_lib/context';

export const metadata: Metadata = {
  title: 'Customer concentration',
};

export default async function ConcentrationPage() {
  const { bundle } = await analysisContext('/analysis/concentration');

  return (
    <PageContainer>
      <PageHeader
        title="Customer concentration"
        description="The table every buyer and every lender builds first — plus the part they care about more, which is whether each of those accounts can actually be handed to a new owner."
        breadcrumbs={[
          { label: 'Exit readiness', href: '/analysis/readiness' },
          { label: 'Customer concentration' },
        ]}
      />
      <ConcentrationView bundle={bundle} />
    </PageContainer>
  );
}
