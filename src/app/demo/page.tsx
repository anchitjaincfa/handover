import type { Metadata } from 'next';

import { PageContainer, Stack } from '@/components/ui';
import { DashboardView } from '@/features/dashboard';
import {
  DEMO_ORG_SLUG,
  DemoHeaderActions,
  DemoNav,
  DemoPreamble,
  DemoUnavailable,
  TourInvitation,
  readDemoOrg,
  toDemoDashboardModel,
} from '@/features/demo';

export const metadata: Metadata = {
  title: 'Cascade Pest Control — a completed Handover assessment',
  description:
    'A fictional Bend, Oregon pest-control business, assessed end to end: readiness score, eight pillars, priced gaps and the price expectation gap. Read-only.',
};

/**
 * The demo dashboard — free exploration.
 *
 * Anonymous. Everything comes from the `er_demo_read` RPC, because `anon` has
 * no table grants and a direct query would quietly return nothing. No model is
 * called anywhere on this page.
 */
export default async function DemoPage() {
  const { payload, problem } = await readDemoOrg(DEMO_ORG_SLUG);

  if (!payload) {
    return (
      <PageContainer>
        <Stack gap="lg">
          <DemoNav current="dashboard" />
          <DemoUnavailable
            problem={problem ?? 'The demonstration data is unavailable.'}
          />
        </Stack>
      </PageContainer>
    );
  }

  const { model } = toDemoDashboardModel(payload);

  if (model.isEmpty) {
    return (
      <PageContainer>
        <Stack gap="lg">
          <DemoNav current="dashboard" />
          <DemoUnavailable problem="The demonstration organization exists in this environment but has no facts or analysis in it yet. The Cascade fixture has not finished seeding." />
        </Stack>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <Stack gap="lg">
        <DemoNav current="dashboard" />
        <DemoPreamble />

        <DashboardView
          model={model}
          title={model.org.name}
          description="A pest-control business in Bend, Oregon, twenty-two years old, run by a sixty-three-year-old owner who wants to retire. The business works. The question this page answers is whether it transfers."
          actions={<DemoHeaderActions />}
          aboveFold={<TourInvitation />}
        />
      </Stack>
    </PageContainer>
  );
}
