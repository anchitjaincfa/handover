import type { Metadata } from 'next';

import { PageContainer, Stack } from '@/components/ui';
import {
  DEMO_ORG_SLUG,
  DemoNav,
  DemoUnavailable,
  TourView,
  buildTourSteps,
  normaliseStep,
  readDemoOrg,
  toDemoDashboardModel,
} from '@/features/demo';

export const metadata: Metadata = {
  title: 'Guided tour — how an answer becomes a price',
  description:
    'Seven steps through Handover, followed end to end on a fictional pest-control business: owner’s answer, extracted fact, measurable risk, buyer objection, playbook section, corrective action, improved readiness.',
};

/**
 * The guided tour.
 *
 * Driven entirely by `?step=`, so every step is a shareable URL, the whole
 * thing is a Server Component, and it works with JavaScript disabled. No model
 * is called. Anonymous reads go through `er_demo_read`.
 */
export default async function DemoTourPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const active = normaliseStep(params.step);

  const { payload, problem } = await readDemoOrg(DEMO_ORG_SLUG);

  if (!payload) {
    return (
      <PageContainer>
        <Stack gap="lg">
          <DemoNav current="tour" />
          <DemoUnavailable
            problem={problem ?? 'The demonstration data is unavailable.'}
          />
        </Stack>
      </PageContainer>
    );
  }

  const { model, context } = toDemoDashboardModel(payload);
  const steps = buildTourSteps(context, model.workItems);

  return (
    <PageContainer>
      <Stack gap="lg">
        <DemoNav current="tour" />
        <TourView
          steps={steps}
          active={active}
          businessName={model.org.name}
        />
      </Stack>
    </PageContainer>
  );
}
