import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import {
  Card,
  CardBody,
  PageContainer,
  PageHeader,
  Stack,
} from '@/components/ui';
import {
  CoveragePanel,
  INTAKE_STEPS,
  StepForm,
  StepRail,
  coverageForStep,
  findStep,
  loadIntakeState,
  overallProgress,
  stepIndex,
} from '@/features/intake';
import { requireOrgContext } from '@/features/org';

interface PageProps {
  params: Promise<{ step: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { step: stepId } = await params;
  const step = findStep(stepId);

  return {
    title: step ? `${step.title} · Business profile` : 'Business profile',
    robots: { index: false, follow: false },
  };
}

export default async function IntakeStepPage({ params }: PageProps) {
  const { step: stepId } = await params;
  const step = findStep(stepId);

  if (!step) notFound();

  const context = await requireOrgContext(`/intake/${stepId}`);
  const state = await loadIntakeState(context.org.id);

  const index = stepIndex(step.id);
  const previous = index > 0 ? INTAKE_STEPS[index - 1] : null;
  const isLast = index === INTAKE_STEPS.length - 1;
  const overall = overallProgress(state.progress);

  return (
    <PageContainer>
      <PageHeader
        title={step.title}
        description={step.description}
        breadcrumbs={[
          { label: 'Business profile', href: '/intake' },
          { label: step.title },
        ]}
      >
        <p className="text-xs text-ink-faint">
          Step {index + 1} of {INTAKE_STEPS.length} · about {step.minutes}{' '}
          minutes · {overall.visited} of {overall.total} steps done so far
        </p>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_20rem]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <StepRail currentStepId={step.id} progress={state.progress} />
        </div>

        <div className="min-w-0">
          <Card>
            <CardBody padding="roomy">
              <StepForm
                step={step}
                draft={state.draft}
                previousHref={previous ? `/intake/${previous.id}` : null}
                isLastStep={isLast}
                canWrite={context.canWrite}
              />
            </CardBody>
          </Card>
        </div>

        <div className="min-w-0 xl:sticky xl:top-20 xl:self-start">
          <Stack gap="md">
            <CoveragePanel
              contributions={coverageForStep(step, state.coverage)}
            />

            <Card>
              <CardBody>
                <p className="measure text-xs text-ink-muted">
                  Nothing here is a commitment and nothing is shared. If you do
                  not know an answer, tick &ldquo;I don&rsquo;t know&rdquo; — it
                  is recorded as something to find out, and it never counts
                  against your readiness score.
                </p>
              </CardBody>
            </Card>
          </Stack>
        </div>
      </div>
    </PageContainer>
  );
}
