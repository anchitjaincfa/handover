import Link from 'next/link';

import {
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  TBody,
  THead,
  Table,
  Td,
  Th,
  ThRow,
  Tr,
} from '@/components/ui';
import { formatDate, formatMoneyRange, formatNumber } from '@/lib/format';

import {
  EFFORT_LABEL,
  HORIZON_LABEL,
  WORK_TYPE_LABEL,
  type DashboardWorkItem,
} from '../model';
import { TraceDisclosure } from './trace';

/**
 * Next best actions, taken straight from the work-item list. Nothing is
 * re-ranked here: the order is the priority the projection assigned.
 */
export function NextActions({
  items,
  workHref,
  readOnly,
  limit = 5,
  className,
}: {
  items: readonly DashboardWorkItem[];
  workHref: string;
  /** The demo. Write controls are disabled and explained, never removed. */
  readOnly: boolean;
  limit?: number;
  className?: string;
}) {
  const open = items
    .filter((item) => item.status === 'open' || item.status === 'in_progress')
    .slice(0, limit);

  return (
    <Card className={className} flush>
      <CardHeader
        title="Do these next"
        description="Ordered by the priority the gap ranking assigned, not by when they were added."
      />

      {open.length === 0 ? (
        <CardBody>
          <EmptyState
            bare
            title="Nothing queued"
            description="Work items are created automatically from the gaps the interview finds, from conflicting answers, and from what a buyer's diligence list will ask for. The first ones appear as soon as the interview has covered a domain."
          />
        </CardBody>
      ) : (
        <Table
          caption="Next best actions"
          density="default"
          wrapperClassName="border-t border-line"
        >
          <THead>
            <Tr>
              <Th>Action</Th>
              <Th>Type</Th>
              <Th>Effort</Th>
              <Th numeric>Score</Th>
              <Th numeric>Value if fixed</Th>
              <Th>Due</Th>
            </Tr>
          </THead>
          <TBody>
            {open.map((item) => (
              <Tr key={item.id}>
                <ThRow>
                  {item.href && !readOnly ? (
                    <Link
                      href={item.href}
                      className="text-ink-strong hover:underline"
                    >
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                  {item.description ? (
                    <span className="mt-0.5 block max-w-prose text-xs font-normal text-ink-muted">
                      {item.description}
                    </span>
                  ) : null}
                  {item.trace ? (
                    <span className="mt-1.5 block">
                      <TraceDisclosure
                        record={item.trace}
                        label="Why this is on the list"
                      />
                    </span>
                  ) : null}
                </ThRow>

                <Td>
                  <Badge tone={badgeTone(item)}>
                    {WORK_TYPE_LABEL[item.workType]}
                  </Badge>
                  {item.status === 'in_progress' ? (
                    <span className="mt-1 block text-2xs text-ink-faint">
                      In progress
                    </span>
                  ) : null}
                </Td>

                <Td muted nowrap>
                  {item.effort ? EFFORT_LABEL[item.effort] : 'Not sized'}
                  {item.horizon ? (
                    <span className="mt-0.5 block text-2xs text-ink-faint">
                      {HORIZON_LABEL[item.horizon]}
                    </span>
                  ) : null}
                </Td>

                <Td numeric nowrap>
                  {item.scoreLift === null
                    ? '—'
                    : `+${formatNumber(item.scoreLift)}`}
                </Td>

                <Td numeric nowrap>
                  {formatMoneyRange(item.impactLow, item.impactHigh, {
                    compact: true,
                    fallback: '—',
                  })}
                </Td>

                <Td muted nowrap>
                  {item.dueDate
                    ? formatDate(item.dueDate, 'medium')
                    : 'No date set'}
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      )}

      <CardFooter>
        <span>
          {readOnly
            ? 'This is a read-only demonstration. Marking an item done is disabled here.'
            : 'Marking an item done recalculates the score on your next page load.'}
        </span>
        <Link
          href={workHref}
          className="font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
        >
          Open the action plan
        </Link>
      </CardFooter>
    </Card>
  );
}

function badgeTone(item: DashboardWorkItem) {
  if (item.workType === 'conflict') return 'critical' as const;
  if (item.workType === 'objection_fix') return 'caution' as const;
  if (item.priority <= 2) return 'caution' as const;
  return 'neutral' as const;
}
