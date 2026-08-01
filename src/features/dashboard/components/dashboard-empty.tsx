import Link from 'next/link';

import {
  Card,
  CardBody,
  CardHeader,
  PageHeader,
  SourceNote,
  Stack,
  buttonClasses,
} from '@/components/ui';
import {
  PREPARATION_GAP_PAIR,
  formatBenchmarkSource,
} from '@/data/benchmarks';

/**
 * The brand-new organization.
 *
 * A dashboard full of dashes tells an owner nothing. This screen says exactly
 * what will appear, in what order, and roughly how long each part takes — and
 * then gets out of the way with one button.
 */

interface Step {
  title: string;
  detail: string;
  duration: string;
}

const STEPS: readonly Step[] = [
  {
    title: 'Tell us the basics',
    detail:
      'Legal name, what the business does, roughly what it bills in a year, and how many people work there. Nothing here needs to be exact.',
    duration: 'About 5 minutes',
  },
  {
    title: 'The first conversation — transferability',
    detail:
      'How much of the business is you. Who your biggest customers are and who they call. What your crew could run without you. This is the heaviest part of the score, so it is asked first.',
    duration: '45 to 60 minutes, and you can stop and come back',
  },
  {
    title: 'Your first readiness score',
    detail:
      'As soon as enough of the file is answered to publish it, the score and the eight pillars appear here, marked provisional until every pillar has enough evidence. Evidence completeness is shown separately, so an honest "I do not know" never costs you points.',
    duration: 'Immediately after the first conversation',
  },
  {
    title: 'The second conversation — diligence',
    detail:
      'Financials, suppliers, systems, equipment, leases and legal. Upload a profit and loss if you have one; if you do not, we ask instead.',
    duration: '60 to 75 minutes, usually across two sittings',
  },
  {
    title: 'Your gaps, priced',
    detail:
      'Every gap ranked by what it is worth in enterprise value, with the three most expensive at the top of this page and a written plan for each one.',
    duration: 'Immediately after the second conversation',
  },
  {
    title: 'The documents a buyer asks for',
    detail:
      'An operating playbook, an objection pack, a diligence question-and-answer set, and a teaser. Every claim in them points back at a fact you stated and the evidence behind it.',
    duration: 'A few minutes each to generate, then yours to edit',
  },
];

export function DashboardEmpty({
  orgName,
  intakeHref = '/intake',
  interviewHref = '/interview',
  demoHref = '/demo',
}: {
  orgName: string;
  intakeHref?: string;
  interviewHref?: string;
  demoHref?: string;
}) {
  return (
    <Stack gap="lg">
      <PageHeader
        title={`${orgName} is set up. Nothing has been asked yet.`}
        description="Handover interviews you about how the business actually runs, scores how ready it is to sell, and writes the documents a buyer will ask for. Here is exactly what appears on this page, and when."
        actions={
          <Link
            href={intakeHref}
            className={buttonClasses({ variant: 'primary' })}
          >
            Start with the basics
          </Link>
        }
      />

      <Card>
        <CardHeader
          title="What will appear here"
          description="In this order. You can stop at any point and pick up later — nothing is lost between sittings."
        />
        <CardBody padding="none">
          <ol className="divide-y divide-line">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4 px-5 py-4">
                <span
                  aria-hidden="true"
                  data-numeric=""
                  className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-surface-sunken text-2xs font-semibold text-ink-muted"
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-strong">
                    {step.title}
                  </p>
                  <p className="measure mt-1 text-sm text-ink-muted">
                    {step.detail}
                  </p>
                  <p className="mt-1 text-2xs tracking-wide text-ink-faint uppercase">
                    {step.duration}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Why this is worth an afternoon" />
        <CardBody>
          <Stack gap="sm">
            {PREPARATION_GAP_PAIR.map((record) => (
              <div key={record.key}>
                <p className="measure text-sm text-ink">{record.statement}</p>
                <SourceNote
                  className="mt-1"
                  source={formatBenchmarkSource(record)}
                  asOf={record.asOf}
                  sampleSize={record.sampleSize}
                />
                {record.caveat ? (
                  <p className="measure mt-1 text-2xs text-ink-faint">
                    {record.caveat}
                  </p>
                ) : null}
              </div>
            ))}
          </Stack>

          <div className="mt-5 flex flex-wrap gap-3 border-t border-line pt-4">
            <Link
              href={interviewHref}
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              Start the interview
            </Link>
            <Link
              href={demoHref}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              See a finished example first
            </Link>
          </div>
        </CardBody>
      </Card>
    </Stack>
  );
}
