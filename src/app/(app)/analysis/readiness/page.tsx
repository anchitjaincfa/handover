import type { Metadata } from 'next';

import { PageContainer, PageHeader } from '@/components/ui';
import { ReadinessView } from '@/features/analysis';

import { analysisContext } from '../_lib/context';

export const metadata: Metadata = {
  title: 'Readiness score',
};

/**
 * The readiness score and the eight pillars.
 *
 * Renders against an org with no data, partial data and a full fixture: the
 * score is simply withheld until 70 points of pillar weight can be worked out.
 */
export default async function ReadinessPage() {
  const { bundle } = await analysisContext('/analysis/readiness');

  return (
    <PageContainer>
      <PageHeader
        title="Exit readiness"
        description="How sellable this business is today, and how much of that we can actually show a buyer. The two are shown side by side and never merged."
      />
      <ReadinessView bundle={bundle} />
    </PageContainer>
  );
}
