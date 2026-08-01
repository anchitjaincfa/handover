import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { SeasonalityView } from '@/features/analysis';

import { analysisContext } from '../_lib/context';

export const metadata: Metadata = {
  title: 'Seasonality',
};

export default async function SeasonalityPage() {
  const { bundle } = await analysisContext('/analysis/seasonality');

  return (
    <PageContainer>
      <PageHeader
        title="Seasonality"
        description="Which months carry the year, which months do not cover their own costs, and when the bank balance is at its lowest. This is what sets the working capital a buyer has to bring."
        breadcrumbs={[
          { label: 'Exit readiness', href: '/analysis/readiness' },
          { label: 'Seasonality' },
        ]}
      />
      <SeasonalityView bundle={bundle} />
    </PageContainer>
  );
}
