import type { Metadata } from 'next';

import { PageContainer, Stack } from '@/components/ui';
import {
  PILLAR_LABEL,
  PillarDetail,
  toPillarKey,
} from '@/features/dashboard';
import {
  DEMO_ORG_SLUG,
  DemoNav,
  DemoUnavailable,
  readDemoOrg,
  toDemoDashboardModel,
} from '@/features/demo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pillar: string }>;
}): Promise<Metadata> {
  const { pillar } = await params;
  const key = toPillarKey(pillar);

  return {
    title: key
      ? `${PILLAR_LABEL[key]} — Cascade Pest Control demonstration`
      : 'Pillar — Cascade Pest Control demonstration',
  };
}

/**
 * One pillar of the readiness score, opened up: the banded metrics, the facts
 * behind each metric with their evidence grades and the owner's own words, and
 * the work that would move it.
 *
 * Renders through the same `PillarDetail` the authenticated analysis routes
 * use, so the demo cannot show a shape the product does not have.
 */
export default async function DemoPillarPage({
  params,
}: {
  params: Promise<{ pillar: string }>;
}) {
  const { pillar } = await params;
  const key = toPillarKey(pillar);

  const { payload, problem } = await readDemoOrg(DEMO_ORG_SLUG);

  if (!payload) {
    return (
      <PageContainer>
        <Stack gap="lg">
          <DemoNav current="pillars" />
          <DemoUnavailable
            problem={problem ?? 'The demonstration data is unavailable.'}
          />
        </Stack>
      </PageContainer>
    );
  }

  const { model, context } = toDemoDashboardModel(payload);
  const found =
    key === null
      ? null
      : (model.score?.pillars.find((row) => row.pillarKey === key) ?? null);

  return (
    <PageContainer>
      <Stack gap="lg">
        <DemoNav current="pillars" />

        <PillarDetail
          pillar={found}
          traceIndex={context.traceIndex}
          workItems={model.workItems}
          backHref="/demo"
          backLabel="Back to the demonstration dashboard"
          breadcrumbs={[
            { label: 'Demonstration', href: '/demo' },
            { label: 'Pillars' },
          ]}
        />
      </Stack>
    </PageContainer>
  );
}
