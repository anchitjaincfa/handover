import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { RelationshipsView } from '@/features/analysis';

import { analysisContext } from '../_lib/context';

export const metadata: Metadata = {
  title: 'Relationship transferability',
};

export default async function RelationshipsPage() {
  const { bundle } = await analysisContext('/analysis/relationships');

  return (
    <PageContainer>
      <PageHeader
        title="Relationship transferability"
        description="Which relationships come with the business, and which ones are yours personally. The second kind is the revenue most likely to leave in year one."
        breadcrumbs={[
          { label: 'Exit readiness', href: '/analysis/readiness' },
          { label: 'Relationships' },
        ]}
      />
      <RelationshipsView bundle={bundle} />
    </PageContainer>
  );
}
