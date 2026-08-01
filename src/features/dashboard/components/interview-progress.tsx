import Link from 'next/link';

import {
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  ProgressBar,
  buttonClasses,
  cx,
} from '@/components/ui';
import { formatNumber, formatRelativeAge, humanizeKey } from '@/lib/format';

import {
  ARC_LABEL,
  ARC_ORDER,
  ARC_QUESTION,
  type ArcProgress,
  type InterviewProgressModel,
} from '../model';

/**
 * Interview progress by arc and domain, with one obvious way back in.
 *
 * The owner experiences three conversations, not fourteen questionnaires, so
 * the arc is the headline and the domains sit underneath it.
 */
export function InterviewProgress({
  progress,
  interviewHref,
  readOnly,
  readOnlyReason,
  className,
}: {
  progress: InterviewProgressModel | null;
  interviewHref: string;
  readOnly: boolean;
  readOnlyReason?: string;
  className?: string;
}) {
  if (!progress || progress.arcs.length === 0) {
    return (
      <Card className={className}>
        <CardHeader title="The exit interview" />
        <CardBody>
          <EmptyState
            bare
            title="The interview has not started"
            description="Handover asks about your business the way a buyer would: three conversations, about an hour each, and you can stop and pick up later. The first one is about how much of the business is you."
            action={
              readOnly ? (
                <DisabledStart reason={readOnlyReason} />
              ) : (
                <Link
                  href={interviewHref}
                  className={buttonClasses({ variant: 'primary' })}
                >
                  Start the interview
                </Link>
              )
            }
          />
        </CardBody>
      </Card>
    );
  }

  const byArc = new Map(progress.arcs.map((arc) => [arc.arc, arc]));
  const ordered = ARC_ORDER.map((arc) => byArc.get(arc)).filter(
    (arc): arc is ArcProgress => arc !== undefined,
  );

  return (
    <Card className={className}>
      <CardHeader
        title="The exit interview"
        description="Three arcs, fourteen domains. Progress is measured against the things a buyer will ask for, not against a fixed script."
        actions={
          progress.openConflicts > 0 ? (
            <Badge tone="critical" dot>
              {formatNumber(progress.openConflicts)} answer
              {progress.openConflicts === 1 ? '' : 's'} disagree
            </Badge>
          ) : null
        }
      />

      <CardBody>
        <div className="space-y-5">
          {ordered.map((arc) => (
            <ArcRow key={arc.arc} arc={arc} />
          ))}
        </div>

        {progress.sittings.length > 0 ? (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
              Sittings so far
            </p>
            <ul className="mt-2 space-y-1.5">
              {progress.sittings.slice(0, 4).map((sitting) => (
                <li
                  key={sitting.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-xs"
                >
                  <span className="text-ink">{sitting.title}</span>
                  <span className="text-ink-faint">
                    <span data-numeric="">
                      {formatNumber(sitting.turnCount)}
                    </span>{' '}
                    questions · {sitting.status} ·{' '}
                    {formatRelativeAge(sitting.updatedAt)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardBody>

      <CardFooter>
        <span>{progress.resume.note ?? 'Pick up wherever you left off.'}</span>
        {readOnly ? (
          <DisabledStart reason={readOnlyReason} label={progress.resume.label} />
        ) : (
          <Link
            href={progress.resume.href}
            className={buttonClasses({ variant: 'primary', size: 'sm' })}
          >
            {progress.resume.label}
          </Link>
        )}
      </CardFooter>
    </Card>
  );
}

function ArcRow({ arc }: { arc: ArcProgress }) {
  const answered = arc.satisfied + arc.partial;
  const pct =
    arc.applicable > 0 ? (arc.satisfied / arc.applicable) * 100 : null;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <span className="text-sm font-medium text-ink-strong">
          {ARC_LABEL[arc.arc]}
        </span>
        <span className="text-xs text-ink-muted">
          <span data-numeric="">{formatNumber(arc.satisfied)}</span> of{' '}
          <span data-numeric="">{formatNumber(arc.applicable)}</span> covered
          {arc.partial > 0 ? (
            <span className="text-ink-faint">
              {' '}
              · <span data-numeric="">{formatNumber(arc.partial)}</span> partly
            </span>
          ) : null}
          {arc.disputed > 0 ? (
            <span className="text-critical">
              {' '}
              · <span data-numeric="">{formatNumber(arc.disputed)}</span>{' '}
              disputed
            </span>
          ) : null}
        </span>
      </div>

      <p className="measure mt-0.5 text-xs text-ink-muted">
        {ARC_QUESTION[arc.arc]}
      </p>

      <ProgressBar
        className="mt-2"
        value={pct}
        tone={arc.disputed > 0 ? 'caution' : 'positive'}
        label={`${ARC_LABEL[arc.arc]} coverage`}
      />

      {arc.domains.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {arc.domains.map((domain) => (
            <li
              key={domain.key}
              className={cx(
                'text-2xs',
                domain.satisfied >= domain.applicable && domain.applicable > 0
                  ? 'text-ink-faint'
                  : 'text-ink-muted',
              )}
            >
              {domain.label || humanizeKey(domain.key)}{' '}
              <span data-numeric="" className="text-ink-faint">
                {formatNumber(domain.satisfied)}/
                {formatNumber(domain.applicable)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <span className="sr-only">
        {formatNumber(answered)} of {formatNumber(arc.applicable)} requirements
        in this arc have at least a partial answer.
      </span>
    </div>
  );
}

function DisabledStart({
  reason,
  label = 'Continue the interview',
}: {
  reason?: string;
  label?: string;
}) {
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled
        className={buttonClasses({ variant: 'primary', size: 'sm' })}
      >
        {label}
      </button>
      <span className="text-2xs text-ink-faint">
        {reason ??
          'Disabled in the demonstration — this business is fictional and read-only.'}
      </span>
    </span>
  );
}
