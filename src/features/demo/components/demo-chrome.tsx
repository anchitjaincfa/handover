import Link from 'next/link';

import {
  Alert,
  Badge,
  Card,
  CardBody,
  EmptyState,
  buttonClasses,
  cx,
} from '@/components/ui';
import { DisabledActionRow } from '@/features/dashboard';

import { DEMO_READ_ONLY_REASON } from '../adapt';

/**
 * Furniture shared by every demo screen.
 *
 * The rule the whole demo obeys: this is a fictional business, shown
 * read-only, and every write control stays visible and disabled with a written
 * explanation. Hiding controls would make the product look smaller than it is
 * and would teach a visitor nothing.
 */

export type DemoSection = 'dashboard' | 'tour' | 'pillars';

const NAV = [
  { section: 'dashboard', href: '/demo', label: 'The dashboard' },
  { section: 'tour', href: '/demo/tour', label: 'Guided tour' },
  {
    section: 'pillars',
    href: '/demo/pillars/owner_dependency',
    label: 'A pillar, opened up',
  },
] as const satisfies readonly {
  section: DemoSection;
  href: string;
  label: string;
}[];

export function DemoNav({ current }: { current: DemoSection }) {
  return (
    <nav
      aria-label="Demonstration sections"
      data-print="hide"
      className="flex flex-wrap items-center gap-1 border-b border-line pb-3"
    >
      {NAV.map((item) => {
        const active = current === item.section;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'rounded-sm px-2.5 py-1.5 text-sm font-medium transition-colors',
              active
                ? 'bg-surface-sunken text-ink-strong'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            {item.label}
          </Link>
        );
      })}

      <span className="ml-auto">
        <Badge tone="caution" dot>
          Read-only
        </Badge>
      </span>
    </nav>
  );
}

/**
 * The invitation to the tour, shown at the top of the free-exploration
 * dashboard. The tour is the point of the demo; free exploration is what a
 * visitor does after it, or instead of it if they are in a hurry.
 */
export function TourInvitation({
  href = '/demo/tour',
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Card className={className} elevation="raised">
      <CardBody padding="roomy">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 max-w-prose">
            <p className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
              Start here
            </p>
            <h2 className="mt-1 text-lg font-medium tracking-tight text-ink-strong">
              Seven steps, one loop: an answer becomes a number, a number
              becomes a price
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Follow one story through the whole product — the question Ray was
              asked, the facts pulled out of his answer, the risk those facts
              made measurable, the objection a buyer raises with it, the section
              of the playbook that answers it, the afternoon of work that
              removes it, and what that afternoon is worth. Takes about four
              minutes.
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2">
            <Link
              href={href}
              className={buttonClasses({ variant: 'primary' })}
            >
              Take the guided tour
            </Link>
            <span className="text-2xs text-ink-faint">
              Or scroll on and explore freely.
            </span>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

/** Header actions for the demo dashboard — all disabled, all explained. */
export function DemoHeaderActions() {
  return (
    <DisabledActionRow
      reason={DEMO_READ_ONLY_REASON}
      actions={[
        { label: 'Continue the interview', variant: 'primary' },
        { label: 'Upload a statement' },
        { label: 'Generate the playbook' },
        { label: 'Share with a buyer' },
      ]}
    />
  );
}

/** What a visitor sees when the demo org is not seeded in this environment. */
export function DemoUnavailable({ problem }: { problem: string }) {
  return (
    <Card>
      <CardBody padding="roomy">
        <EmptyState
          bare
          title="The demonstration is not available right now"
          description={problem}
          action={
            <Link href="/" className={buttonClasses({ variant: 'secondary' })}>
              Back to the home page
            </Link>
          }
        />
      </CardBody>
    </Card>
  );
}

/** The standing explanation of what this business is. */
export function DemoPreamble() {
  return (
    <Alert
      tone="caution"
      title="Everything on this page belongs to a business that does not exist"
      live="off"
    >
      <p className="measure">
        Cascade Pest Control, Inc. of Bend, Oregon is a fixture invented for
        this demonstration. Its owner, its staff, its customers, its accounts
        and every figure shown are fictional, and the financials were written to
        reconcile line by line so the analysis has something real to work on.
        You are seeing a completed assessment exactly as an owner would, with
        every control that writes anything switched off.
      </p>
    </Alert>
  );
}
