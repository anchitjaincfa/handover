import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { PageContainer, PageHeader } from '@/components/ui';
import {
  PILLAR_SLUGS,
  PillarView,
  pillarFromSlug,
} from '@/features/analysis';
import { PILLAR_LABEL, PILLAR_QUESTION } from '@/projections';

import { analysisContext } from '../../_lib/context';

interface PillarPageProps {
  params: Promise<{ pillar: string }>;
}

export async function generateMetadata({
  params,
}: PillarPageProps): Promise<Metadata> {
  const { pillar } = await params;
  const key = pillarFromSlug(pillar);

  return { title: key ? PILLAR_LABEL[key] : 'Score pillar' };
}

export function generateStaticParams() {
  return PILLAR_SLUGS.map((pillar) => ({ pillar }));
}

/**
 * One pillar in full: every measure, the band it falls in, the facts behind
 * it with their evidence grades and the owner's own words, and what would
 * move it — with the score change recomputed rather than estimated.
 */
export default async function PillarPage({ params }: PillarPageProps) {
  const { pillar } = await params;
  const key = pillarFromSlug(pillar);

  if (!key) notFound();

  const { bundle, snapshot } = await analysisContext(
    `/analysis/pillars/${pillar}`,
  );

  return (
    <PageContainer>
      <PageHeader
        title={PILLAR_LABEL[key]}
        description={PILLAR_QUESTION[key]}
        breadcrumbs={[
          { label: 'Exit readiness', href: '/analysis/readiness' },
          { label: PILLAR_LABEL[key] },
        ]}
      />
      <PillarView pillarKey={key} bundle={bundle} snapshot={snapshot} />
    </PageContainer>
  );
}
