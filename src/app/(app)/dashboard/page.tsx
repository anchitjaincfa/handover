import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import {
  Card,
  CardBody,
  EmptyState,
  PageContainer,
  Stack,
  buttonClasses,
} from '@/components/ui';
import { DashboardView } from '@/features/dashboard';
import { readDashboard } from '@/features/dashboard/server';
import { getVerifiedClaims } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Dashboard',
};

/**
 * The authenticated home.
 *
 * Renders the same `DashboardView` the public demo renders, from the same
 * model. Nothing on this page computes a business metric: the score, the
 * pillars, the gaps and the valuation are read back out of the projection
 * results exactly as `src/projections/**` wrote them.
 *
 * Handles all three data states — a brand-new org gets the onboarding screen,
 * a partly-answered org gets a provisional score with named gaps, a complete
 * org gets the full page.
 */
export default async function DashboardPage() {
  const claims = await getVerifiedClaims();

  if (!claims || typeof claims.sub !== 'string') {
    redirect('/login');
  }

  const { model, noOrganization } = await readDashboard(claims.sub);

  if (noOrganization || !model) {
    return (
      <PageContainer>
        <Card>
          <CardBody padding="roomy">
            <EmptyState
              bare
              title="No business set up yet"
              description="Handover works on one business at a time. Tell us the legal name, what it does and roughly what it bills, and the interview can start straight afterwards."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    href="/intake"
                    className={buttonClasses({ variant: 'primary' })}
                  >
                    Set up your business
                  </Link>
                  <Link
                    href="/demo"
                    className={buttonClasses({ variant: 'secondary' })}
                  >
                    See a finished example
                  </Link>
                </div>
              }
            />
          </CardBody>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <Stack gap="lg">
        <DashboardView
          model={model}
          title={model.org.name}
          description="Where the business stands today, what it is costing you, and the next thing worth doing."
        />
      </Stack>
    </PageContainer>
  );
}
