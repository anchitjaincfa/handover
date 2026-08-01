import type { Metadata } from 'next';
import Link from 'next/link';

import {
  Card,
  CardBody,
  CardHeader,
  PageContainer,
  PageHeader,
  Stack,
  Stat,
  StatGroup,
  buttonClasses,
} from '@/components/ui';
import {
  CoveragePanel,
  StepRail,
  loadIntakeState,
  overallProgress,
} from '@/features/intake';
import { requireOrgContext } from '@/features/org';

export const metadata: Metadata = {
  title: 'Business profile',
  robots: { index: false, follow: false },
};

/**
 * The end of the wizard.
 *
 * Deliberately not a congratulations screen. It reports what is now on record,
 * what is still unknown, and the one next thing worth doing.
 */
export default async function IntakeDonePage() {
  const context = await requireOrgContext('/intake/done');
  const state = await loadIntakeState(context.org.id);
  const overall = overallProgress(state.progress);

  const satisfied = state.coverage.filter(
    (entry) => entry.state === 'satisfied',
  ).length;
  const unknowns = state.coverage.reduce(
    (total, entry) => total + entry.declaredUnknown,
    0,
  );

  return (
    <PageContainer>
      <PageHeader
        title="Your business profile"
        description="This is what Handover knows so far. Everything from here on builds on it, and you can change any answer at any time."
        breadcrumbs={[{ label: 'Business profile' }]}
        actions={
          <Link href="/interview" className={buttonClasses()}>
            Start the exit interview
          </Link>
        }
      >
        <StatGroup>
          <Stat
            label="Steps completed"
            value={`${overall.visited} of ${overall.total}`}
          />
          <Stat label="Answers on record" value={String(overall.answered)} />
          <Stat
            label="Things to find out"
            value={String(unknowns || overall.unknown)}
            sub="Answers you marked as not known"
          />
          <Stat
            label="Buyer questions covered"
            value={`${satisfied} of ${state.coverage.length}`}
          />
        </StatGroup>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <StepRail currentStepId="" progress={state.progress} />
        </div>

        <Stack gap="md">
          <Card>
            <CardHeader
              title="What happens next"
              description="The profile is the floor, not the finished job."
            />
            <CardBody>
              <ul className="measure list-disc space-y-2 pl-5 text-sm text-ink-muted">
                <li>
                  The exit interview goes deeper: what you personally do all
                  week, who really owns each customer relationship, and what a
                  buyer will find that you have not mentioned.
                </li>
                <li>
                  Anything you marked as not known becomes a specific item on
                  your list, with who to ask.
                </li>
                <li>
                  Your readiness score stays provisional until enough of the
                  eight areas have real answers behind them. A missing answer is
                  never scored as a zero.
                </li>
              </ul>
            </CardBody>
          </Card>

          <CoveragePanel
            contributions={state.coverage}
            title="Everything this profile fills in"
            description="Each line is something a buyer or a lender will ask for. This is how much of it you can already answer."
          />
        </Stack>
      </div>
    </PageContainer>
  );
}
