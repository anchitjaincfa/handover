import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { GrowthView } from '@/features/analysis';

import { analysisContext } from '../_lib/context';

export const metadata: Metadata = {
  title: 'Growth story',
};

export default async function GrowthPage() {
  const { bundle, snapshot } = await analysisContext('/analysis/growth');

  return (
    <PageContainer>
      <PageHeader
        title="Growth story"
        description="Upside a buyer can test is worth money. Upside you can only describe is not."
        breadcrumbs={[
          { label: 'Exit readiness', href: '/analysis/readiness' },
          { label: 'Growth story' },
        ]}
      />
      <GrowthView bundle={bundle} snapshot={snapshot} />
    </PageContainer>
  );
}
