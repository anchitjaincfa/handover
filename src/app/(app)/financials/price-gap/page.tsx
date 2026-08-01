import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { PriceGapView } from '@/features/financials';
import { financialContext } from '@/features/financials/server';

export const metadata: Metadata = {
  title: 'Price expectation gap',
};

export default async function PriceGapPage() {
  const { bundle } = await financialContext('/financials/price-gap');

  return (
    <PageContainer>
      <PageHeader
        title="Price expectation gap"
        description="The distance between the owner's asking price and the range supported by defensible earnings today."
        breadcrumbs={[
          { label: 'Financials', href: '/financials' },
          { label: 'Price expectation gap' },
        ]}
      />
      <PriceGapView bundle={bundle} />
    </PageContainer>
  );
}
