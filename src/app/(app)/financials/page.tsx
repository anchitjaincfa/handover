import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { FinancialsView } from '@/features/financials';
import { financialContext } from '@/features/financials/server';

export const metadata: Metadata = {
  title: 'Financials',
};

export default async function FinancialsPage() {
  const { bundle, canWrite } = await financialContext('/financials');

  return (
    <PageContainer>
      <PageHeader
        title="Financials"
        description="The statements behind the earnings, valuation and proceeds numbers. Missing periods stay missing; they are never treated as zero."
      />
      <FinancialsView bundle={bundle} canWrite={canWrite} />
    </PageContainer>
  );
}
