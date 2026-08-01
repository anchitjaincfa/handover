import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EvidenceBadge,
  EvidenceLegend,
  PageHeader,
  ProgressBar,
  Stack,
  buttonClasses,
  cx,
} from '@/components/ui';
import { DisabledAction, TraceDisclosure } from '@/features/dashboard';
import { formatDate, formatNumber } from '@/lib/format';

import { DEMO_READ_ONLY_REASON } from '../adapt';
import type { ResolvedTourStep, TourMeasure } from '../tour';
import { TOUR_STEP_COUNT } from '../tour';

/**
 * The guided tour.
 *
 * Server-rendered and driven by `?step=`, so every step is a real URL a
 * visitor can bookmark, share or open in a new tab, it works with JavaScript
 * off, and it costs nothing to render. There is no client state here and no
 * model call anywhere in it.
 */
export function TourView({
  steps,
  active,
  businessName,
}: {
  steps: readonly ResolvedTourStep[];
  /** 1-based, already clamped. */
  active: number;
  businessName: string;
}) {
  const step = steps[active - 1] ?? steps[0];

  if (!step) return null;

  const previous = active > 1 ? active - 1 : null;
  const next = active < steps.length ? active + 1 : null;

  return (
    <Stack gap="lg">
      <PageHeader
        title="How Handover turns an answer into a price"
        description={`One loop of the product, followed end to end through ${businessName}. Every figure on these seven screens is read live from the demonstration dataset; the words around them are the fixture's own.`}
        breadcrumbs={[
          { label: 'Demonstration', href: '/demo' },
          { label: 'Guided tour' },
        ]}
        actions={
          <Link
            href="/demo"
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            Explore freely instead
          </Link>
        }
      />

      <StepRail steps={steps} active={active} />

      <Card elevation="raised">
        <CardHeader
          level={2}
          title={step.title}
          description={step.lede}
          actions={
            <Badge tone="info">
              Step {formatNumber(step.ordinal)} of{' '}
              {formatNumber(TOUR_STEP_COUNT)}
            </Badge>
          }
        >
          <p className="mt-1 text-2xs font-semibold tracking-wide text-accent uppercase">
            {step.stage}
          </p>
        </CardHeader>

        <CardBody padding="roomy">
          <Stack gap="md">
            {step.question ? <QuestionBlock step={step} /> : null}
            {step.quote ? <QuoteBlock step={step} /> : null}
            {step.facts.length > 0 || step.factsEmpty ? (
              <FactsBlock step={step} />
            ) : null}
            {step.measures.length > 0 && !step.action ? (
              <MeasureGrid
                title="What the facts now measure"
                measures={step.measures}
              />
            ) : null}
            {step.objection ? <ObjectionBlock step={step} /> : null}
            {step.playbook ? <PlaybookBlock step={step} /> : null}
            {step.action ? <ActionBlock step={step} /> : null}
            {step.outcome.length > 0 ? (
              <MeasureGrid
                title="What it is worth"
                measures={step.outcome}
              />
            ) : null}
          </Stack>

          <Alert tone="info" className="mt-6" live="off">
            <p className="measure">{step.takeaway}</p>
          </Alert>
        </CardBody>

        <CardFooter>
          <div className="flex flex-wrap items-center gap-2">
            {previous ? (
              <Link
                href={`/demo/tour?step=${previous}`}
                className={buttonClasses({ variant: 'secondary', size: 'sm' })}
              >
                Back
              </Link>
            ) : (
              <Link
                href="/demo"
                className={buttonClasses({ variant: 'secondary', size: 'sm' })}
              >
                Back to the dashboard
              </Link>
            )}

            {next ? (
              <Link
                href={`/demo/tour?step=${next}`}
                className={buttonClasses({ variant: 'primary', size: 'sm' })}
              >
                {nextLabel(steps, next)}
              </Link>
            ) : (
              <Link
                href="/demo"
                className={buttonClasses({ variant: 'primary', size: 'sm' })}
              >
                See the whole dashboard
              </Link>
            )}
          </div>

          <span>
            {next
              ? `Next: ${steps[next - 1]?.stage}`
              : 'That is the loop. The dashboard runs it across the whole business.'}
          </span>
        </CardFooter>
      </Card>

      {active === TOUR_STEP_COUNT ? <TourClosing /> : null}
    </Stack>
  );
}

function nextLabel(steps: readonly ResolvedTourStep[], next: number): string {
  const stage = steps[next - 1]?.stage;
  return stage ? `Next — ${stage.toLowerCase()}` : 'Next';
}

// ---------------------------------------------------------------------------
// The rail
// ---------------------------------------------------------------------------

function StepRail({
  steps,
  active,
}: {
  steps: readonly ResolvedTourStep[];
  active: number;
}) {
  return (
    <nav aria-label="Tour steps" data-print="hide">
      <ol className="scroll-x flex gap-2 pb-1">
        {steps.map((step) => {
          const isActive = step.ordinal === active;
          const isDone = step.ordinal < active;

          return (
            <li key={step.id} className="min-w-0 flex-1">
              <Link
                href={`/demo/tour?step=${step.ordinal}`}
                aria-current={isActive ? 'step' : undefined}
                className={cx(
                  'block min-w-[9rem] rounded-md border px-3 py-2 transition-colors',
                  isActive
                    ? 'border-accent bg-accent-soft'
                    : isDone
                      ? 'border-line bg-surface-sunken hover:border-line-strong'
                      : 'border-line bg-surface hover:border-line-strong',
                )}
              >
                <span
                  data-numeric=""
                  className={cx(
                    'block text-2xs font-semibold',
                    isActive ? 'text-accent-ink' : 'text-ink-faint',
                  )}
                >
                  {step.ordinal}
                </span>
                <span
                  className={cx(
                    'mt-0.5 block text-xs leading-snug font-medium',
                    isActive ? 'text-accent-ink' : 'text-ink-muted',
                  )}
                >
                  {step.stage}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      <ProgressBar
        className="mt-2"
        value={(active / TOUR_STEP_COUNT) * 100}
        size="xs"
        label="Tour progress"
      />
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

function BlockHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="text-2xs font-semibold tracking-wide text-ink-muted uppercase">
      {children}
    </h3>
  );
}

function QuestionBlock({ step }: { step: ResolvedTourStep }) {
  if (!step.question) return null;

  return (
    <section>
      <BlockHeading>Handover asks</BlockHeading>
      <p className="measure mt-2 border-l-2 border-line-strong pl-4 text-lg leading-relaxed text-ink-strong">
        {step.question.text}
      </p>
      <div className="mt-3 rounded-md border border-line bg-surface-sunken px-4 py-3">
        <p className="text-2xs font-semibold tracking-wide text-ink-muted uppercase">
          Why a buyer asks this
        </p>
        <p className="measure mt-1 text-sm text-ink-muted">
          {step.question.whyBuyersAsk}
        </p>
      </div>
    </section>
  );
}

function QuoteBlock({ step }: { step: ResolvedTourStep }) {
  const quote = step.quote;
  if (!quote) return null;

  return (
    <section>
      <BlockHeading>The owner answers</BlockHeading>
      <figure className="mt-2 rounded-md border-l-2 border-accent/50 bg-surface-sunken px-4 py-3.5">
        <blockquote className="measure text-base leading-relaxed text-ink italic">
          &ldquo;{quote.text}&rdquo;
        </blockquote>
        <figcaption className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-ink-faint not-italic">
          <cite className="not-italic">
            {quote.speaker} · {quote.source} · {formatDate(quote.date, 'medium')}
          </cite>
          <EvidenceBadge grade="owner_stated" variant="full" />
        </figcaption>
      </figure>
      <p className="measure mt-2 text-xs text-ink-muted">
        {quote.establishes}
      </p>
    </section>
  );
}

function FactsBlock({ step }: { step: ResolvedTourStep }) {
  return (
    <section>
      <BlockHeading>What was extracted</BlockHeading>

      {step.facts.length === 0 ? (
        <p className="measure mt-2 rounded-md border border-dashed border-line px-4 py-3 text-sm text-ink-muted">
          {step.factsEmpty}
        </p>
      ) : (
        <>
          <ul className="mt-2 space-y-2">
            {step.facts.map((fact) => (
              <li
                key={fact.id}
                className="rounded-md border border-line bg-surface px-4 py-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <span className="text-sm font-medium text-ink-strong">
                    {fact.label ?? fact.factKey}
                    {fact.subject ? (
                      <span className="font-normal text-ink-muted">
                        {' '}
                        · {fact.subject}
                      </span>
                    ) : null}
                  </span>
                  <span
                    data-numeric=""
                    className="text-sm font-medium text-ink-strong"
                  >
                    {fact.display}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-ink-faint">
                  <EvidenceBadge
                    grade={fact.grade}
                    variant="full"
                    asOf={fact.asOf}
                  />
                  <span className="font-mono">{fact.factKey}</span>
                </div>
              </li>
            ))}
          </ul>
          <EvidenceLegend className="mt-3" />
        </>
      )}
    </section>
  );
}

function MeasureGrid({
  title,
  measures,
}: {
  title: string;
  measures: readonly TourMeasure[];
}) {
  return (
    <section>
      <BlockHeading>{title}</BlockHeading>
      <div className="mt-2 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {measures.map((measure) => (
          <div key={measure.key} className="bg-surface px-4 py-3.5">
            <p className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
              {measure.label}
            </p>
            <p
              data-numeric=""
              className={cx(
                'mt-1 text-2xl font-medium tracking-tight',
                measure.display ? 'text-ink-strong' : 'text-ink-faint',
              )}
            >
              {measure.display ?? 'Not in this dataset'}
            </p>
            <p className="mt-1 text-xs text-ink-muted">{measure.note}</p>
            {measure.trace ? (
              <div className="mt-2">
                <TraceDisclosure record={measure.trace} />
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

function ObjectionBlock({ step }: { step: ResolvedTourStep }) {
  const objection = step.objection;
  if (!objection) return null;

  return (
    <section>
      <BlockHeading>What the buyer says</BlockHeading>

      <div className="mt-2 rounded-md border border-critical/25 bg-critical-soft px-4 py-4">
        <p className="text-2xs text-critical-ink/80">{objection.persona}</p>
        <p className="mt-2 text-lg font-medium tracking-tight text-critical-ink">
          &ldquo;{objection.headline}&rdquo;
        </p>
        <p className="measure mt-2 text-sm text-critical-ink/90">
          {objection.says}
        </p>
      </div>

      <div className="mt-2 rounded-md border border-line bg-surface-sunken px-4 py-3">
        <p className="text-2xs font-semibold tracking-wide text-ink-muted uppercase">
          And what they do about it
        </p>
        <p className="measure mt-1 text-sm text-ink">{objection.does}</p>
      </div>
    </section>
  );
}

function PlaybookBlock({ step }: { step: ResolvedTourStep }) {
  const playbook = step.playbook;
  if (!playbook) return null;

  return (
    <section>
      <BlockHeading>What goes in the playbook</BlockHeading>

      <article className="mt-2 rounded-md border border-line bg-surface px-5 py-4">
        <p className="text-2xs tracking-wide text-ink-faint uppercase">
          {playbook.artifact}
        </p>
        <h4 className="mt-0.5 text-base font-medium tracking-tight text-ink-strong">
          {playbook.section}
        </h4>

        <div className="measure mt-3 space-y-3">
          {playbook.body.map((paragraph, index) => (
            <p key={index} className="text-sm leading-relaxed text-ink">
              {paragraph}
            </p>
          ))}
        </div>

        <p className="mt-4 border-t border-line pt-3 text-2xs text-ink-faint">
          {playbook.provenance}
        </p>
      </article>

      <div className="mt-2">
        <DisabledAction
          label="Regenerate this section"
          reason={DEMO_READ_ONLY_REASON}
        />
      </div>
    </section>
  );
}

function ActionBlock({ step }: { step: ResolvedTourStep }) {
  const action = step.action;
  if (!action) return null;

  const item = action.item;

  return (
    <section>
      <BlockHeading>What to do about it</BlockHeading>

      <div className="mt-2 rounded-md border border-accent/25 bg-accent-soft px-4 py-4">
        <p className="text-base font-medium text-accent-ink">
          {item?.title ?? action.fallback}
        </p>
        {item?.description ? (
          <p className="measure mt-1.5 text-sm text-accent-ink/90">
            {item.description}
          </p>
        ) : null}
        {!item ? (
          <p className="mt-2 text-2xs text-accent-ink/80">
            No matching work item is in the demonstration dataset, so the action
            above is shown from the playbook section rather than from the work
            list.
          </p>
        ) : null}
      </div>

      {step.measures.length > 0 ? (
        <MeasureGrid title="Sized and priced" measures={step.measures} />
      ) : null}

      <div className="mt-3">
        <DisabledAction
          label="Mark this done"
          reason="Disabled in the demonstration. In your own account, marking it done recalculates the readiness score on your next page load."
        />
      </div>
    </section>
  );
}

function TourClosing() {
  return (
    <Card>
      <CardBody padding="roomy">
        <h2 className="text-lg font-medium tracking-tight text-ink-strong">
          That was one gap. A finished file has dozens.
        </h2>
        <p className="measure mt-2 text-sm text-ink-muted">
          Cascade has eight of them that matter and roughly ten more behind
          those: an operating licence held personally by the owner, a
          succession candidate who has never seen the profit and loss, nine
          thousand paper service tickets a year that cannot answer a single
          diligence question, and a wage-and-hour exposure that was settled and
          then left unchanged. Every one runs through the same seven steps you
          just followed.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/demo" className={buttonClasses({ variant: 'primary' })}>
            See the whole dashboard
          </Link>
          <Link
            href="/login"
            className={buttonClasses({ variant: 'secondary' })}
          >
            Start your own
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}
