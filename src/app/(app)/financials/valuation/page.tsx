import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { ValuationView } from '@/features/financials';
import { financialContext } from '@/features/financials/server';

export const metadata: Metadata = {
  title: 'Valuation range',
};

export default async function ValuationPage() {
  const { bundle } = await financialContext('/financials/valuation');

  return (
    <PageContainer>
      <PageHeader
        title="Indicative valuation range"
        description="Defensible earnings multiplied by a recorded, sourced band. This is an estimate for planning, not a formal appraisal."
        breadcrumbs={[
          { label: 'Financials', href: '/financials' },
          { label: 'Valuation range' },
        ]}
      />
      <ValuationView bundle={bundle} />
    </PageContainer>
  );
}
