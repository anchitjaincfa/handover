import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { OwnerDependencyView } from '@/features/analysis';

import { analysisContext } from '../_lib/context';

export const metadata: Metadata = {
  title: 'Owner dependency',
};

export default async function OwnerDependencyPage() {
  const { bundle } = await analysisContext('/analysis/owner-dependency');

  return (
    <PageContainer>
      <PageHeader
        title="Owner dependency"
        description="Everything you personally do, how many hours it takes, and how hard each piece is to hand over. This inventory is the transition plan."
        breadcrumbs={[
          { label: 'Exit readiness', href: '/analysis/readiness' },
          { label: 'Owner dependency' },
        ]}
      />
      <OwnerDependencyView bundle={bundle} />
    </PageContainer>
  );
}
