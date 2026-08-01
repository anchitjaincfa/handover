'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';

import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Select,
  TBody,
  THead,
  Table,
  TableEmptyRow,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { domainLabel, type OrgPerson } from '@/features/collaboration/client';
import {
  formatDate,
  formatMoneyRange,
  formatNumber,
} from '@/lib/format';

import {
  EFFORT_LABEL,
  HORIZON_LABEL,
  HORIZON_ORDER,
  WORK_STATUS_LABEL,
  WORK_STATUS_TONE,
  WORK_TYPE_LABEL,
  WORK_TYPE_TONE,
  severityLabel,
  severityTone,
} from './copy';
import {
  bulkUpdateWorkItems,
} from './actions';
import {
  IDLE_WORK_RESULT,
  type WorkActionResult,
} from './action-state';
import type { WorkItemRecord } from './types';

export interface WorkListProps {
  orgId: string;
  path: string;
  items: readonly WorkItemRecord[];
  people: readonly OrgPerson[];
  canWrite: boolean;
  canSeeMoney: boolean;
}

export function WorkList({
  orgId,
  path,
  items,
  people,
  canWrite,
  canSeeMoney,
}: WorkListProps) {
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [operation, setOperation] = useState('status');
  const [state, formAction, pending] = useActionState<
    WorkActionResult,
    FormData
  >(bulkUpdateWorkItems, IDLE_WORK_RESULT);

  if (items.length === 0) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="Nothing matches those filters"
            description="Your action plan is built from the answers you give in the interview, the gaps in your evidence, and the objections a buyer would raise. Clear the filters, or finish another part of the interview to generate the next set of jobs."
          />
        </CardBody>
      </Card>
    );
  }

  const allSelected = selected.length === items.length;
  const columnCount = canSeeMoney ? 9 : 8;

  return (
    <div className="space-y-3">
      {canWrite ? (
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="orgId" value={orgId} />
          <input type="hidden" name="path" value={path} />
          {selected.map((id) => (
            <input key={id} type="hidden" name="ids" value={id} />
          ))}

          <div className="flex flex-wrap items-end gap-2 rounded-md border border-line bg-surface-sunken px-3 py-2">
            <span className="text-xs text-ink-muted">
              {selected.length === 0
                ? 'Tick jobs to change several at once.'
                : `${formatNumber(selected.length)} selected`}
            </span>

            <Select
              name="operation"
              size="sm"
              aria-label="What to change"
              value={operation}
              onChange={(event) => setOperation(event.target.value)}
              className="max-w-48"
              options={[
                { value: 'status', label: 'Set status' },
                { value: 'assignee', label: 'Set owner' },
                { value: 'horizon', label: 'Set timeframe' },
                { value: 'due', label: 'Set due date' },
              ]}
            />

            {operation === 'status' ? (
              <Select
                name="status"
                size="sm"
                aria-label="Status to set"
                defaultValue="in_progress"
                className="max-w-48"
                options={(
                  ['open', 'in_progress', 'blocked', 'done', 'dismissed'] as const
                ).map((value) => ({
                  value,
                  label: WORK_STATUS_LABEL[value],
                }))}
              />
            ) : null}

            {operation === 'assignee' ? (
              <Select
                name="assignee"
                size="sm"
                aria-label="Owner to set"
                defaultValue="unassigned"
                className="max-w-48"
                options={[
                  { value: 'unassigned', label: 'Nobody' },
                  ...people.map((person) => ({
                    value: person.userId,
                    label: person.displayName,
                  })),
                ]}
              />
            ) : null}

            {operation === 'horizon' ? (
              <Select
                name="horizon"
                size="sm"
                aria-label="Timeframe to set"
                defaultValue="90d"
                className="max-w-48"
                options={HORIZON_ORDER.map((value) => ({
                  value,
                  label: HORIZON_LABEL[value],
                }))}
              />
            ) : null}

            {operation === 'due' ? (
              <input
                type="date"
                name="dueDate"
                aria-label="Due date to set"
                className="h-8 rounded-md border border-line-strong bg-surface px-2.5 text-sm text-ink"
              />
            ) : null}

            <Button
              type="submit"
              size="sm"
              variant="secondary"
              loading={pending}
              disabled={selected.length === 0}
            >
              Apply to selected
            </Button>
          </div>

          {state.message ? (
            <Alert tone={state.ok ? 'positive' : 'critical'}>
              {state.message}
            </Alert>
          ) : null}
        </form>
      ) : null}

      <Card flush>
        <CardHeader
          title="Action plan"
          description="Ordered the way a buyer would order it: what costs you the most money, first."
        />

        <Table caption="Work items" density="compact">
          <THead>
            <Tr>
              {canWrite ? (
                <Th width={36}>
                  <input
                    type="checkbox"
                    aria-label="Select every job shown"
                    checked={allSelected}
                    onChange={(event) =>
                      setSelected(
                        event.target.checked ? items.map((i) => i.id) : [],
                      )
                    }
                    className="h-4 w-4 rounded-xs border border-line-strong accent-[var(--accent)]"
                  />
                </Th>
              ) : null}
              <Th>Job</Th>
              <Th>Kind</Th>
              <Th>Severity</Th>
              <Th>Owner</Th>
              <Th>Due</Th>
              <Th numeric>Score lift</Th>
              {canSeeMoney ? <Th numeric>Value impact</Th> : null}
              <Th>Status</Th>
            </Tr>
          </THead>

          <TBody>
            {items.length === 0 ? (
              <TableEmptyRow colSpan={columnCount}>
                Nothing to show.
              </TableEmptyRow>
            ) : (
              items.map((item) => (
                <Tr key={item.id}>
                  {canWrite ? (
                    <Td>
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.title}`}
                        checked={selected.includes(item.id)}
                        onChange={(event) =>
                          setSelected((previous) =>
                            event.target.checked
                              ? [...previous, item.id]
                              : previous.filter((id) => id !== item.id),
                          )
                        }
                        className="h-4 w-4 rounded-xs border border-line-strong accent-[var(--accent)]"
                      />
                    </Td>
                  ) : null}

                  <Td>
                    <Link
                      href={`/work/${item.id}`}
                      className="font-medium text-ink-strong hover:text-accent hover:underline"
                    >
                      {item.title}
                    </Link>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {domainLabel(item.domain)}
                      {item.effort ? ` · ${EFFORT_LABEL[item.effort]}` : ''}
                      {item.openComments > 0
                        ? ` · ${item.openComments} open comment${item.openComments === 1 ? '' : 's'}`
                        : ''}
                    </span>
                  </Td>

                  <Td>
                    <Badge tone={WORK_TYPE_TONE[item.workType]}>
                      {WORK_TYPE_LABEL[item.workType]}
                    </Badge>
                  </Td>

                  <Td>
                    <Badge tone={severityTone(item.priority)}>
                      {severityLabel(item.priority)}
                    </Badge>
                  </Td>

                  <Td muted nowrap>
                    {item.assigneeName ?? 'Nobody yet'}
                  </Td>

                  <Td nowrap muted={!item.overdue}>
                    {item.dueDate ? (
                      <span className={item.overdue ? 'text-critical' : undefined}>
                        {formatDate(item.dueDate)}
                      </span>
                    ) : item.horizon ? (
                      HORIZON_LABEL[item.horizon]
                    ) : (
                      'No date'
                    )}
                  </Td>

                  <Td numeric muted={item.scoreLift === null}>
                    {item.scoreLift === null
                      ? '—'
                      : `+${formatNumber(item.scoreLift, { decimals: 1 })}`}
                  </Td>

                  {canSeeMoney ? (
                    <Td numeric muted={item.impactHigh === null}>
                      {formatMoneyRange(item.impactLow, item.impactHigh, {
                        compact: true,
                        fallback: '—',
                      })}
                    </Td>
                  ) : null}

                  <Td>
                    <Badge tone={WORK_STATUS_TONE[item.status]}>
                      {WORK_STATUS_LABEL[item.status]}
                    </Badge>
                  </Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
