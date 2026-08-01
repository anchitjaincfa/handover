import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { SdeView } from '@/features/financials';
import { financialContext } from '@/features/financials/server';

export const metadata: Metadata = {
  title: 'SDE and add-backs',
};

export default async function SdePage() {
  const { bundle } = await financialContext('/financials/sde');

  return (
    <PageContainer>
      <PageHeader
        title="SDE and add-backs"
        description="The bridge from book net income to what a buyer is likely to accept as seller's discretionary earnings."
        breadcrumbs={[
          { label: 'Financials', href: '/financials' },
          { label: 'SDE and add-backs' },
        ]}
      />
      <SdeView bundle={bundle} />
    </PageContainer>
  );
}
