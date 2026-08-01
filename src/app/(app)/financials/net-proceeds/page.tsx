import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { NetProceedsView } from '@/features/financials';
import { financialContext } from '@/features/financials/server';

export const metadata: Metadata = {
  title: 'Net proceeds',
};

export default async function NetProceedsPage() {
  const { bundle } = await financialContext('/financials/net-proceeds');

  return (
    <PageContainer>
      <PageHeader
        title="Net proceeds to owner"
        description="What may reach you after debt, transaction costs, estimated tax and the cash held back at closing."
        breadcrumbs={[
          { label: 'Financials', href: '/financials' },
          { label: 'Net proceeds' },
        ]}
      />
      <NetProceedsView bundle={bundle} />
    </PageContainer>
  );
}
