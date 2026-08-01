'use client';

import { useActionState } from 'react';

import { Badge, Button, Input, Select, Td, Tr } from '@/components/ui';
import type { OrgPerson } from '@/features/collaboration/client';
import { formatDate } from '@/lib/format';

import {
  saveDataRoomRow,
} from './actions';
import {
  IDLE_WORK_RESULT,
  type WorkActionResult,
} from './action-state';
import {
  DOCUMENT_STATUSES,
  DOCUMENT_STATUS_LABEL,
  DOCUMENT_STATUS_TONE,
} from './data-room-catalog';
import type { DataRoomRow } from './queries';

export function DataRoomTableRow({
  row,
  orgId,
  path,
  people,
  canWrite,
}: {
  row: DataRoomRow;
  orgId: string;
  path: string;
  people: readonly OrgPerson[];
  canWrite: boolean;
}) {
  const [state, formAction, pending] = useActionState<
    WorkActionResult,
    FormData
  >(saveDataRoomRow, IDLE_WORK_RESULT);

  return (
    <Tr>
      <Td>
        <span className="font-medium text-ink-strong">{row.catalog.name}</span>
        <span className="mt-0.5 block text-xs text-ink-muted">
          {row.catalog.why}
        </span>
        {row.catalog.lenderCritical ? (
          <span className="mt-1 inline-block">
            <Badge tone="caution">A lender will ask for this</Badge>
          </span>
        ) : null}
        {state.message ? (
          <span
            className={`mt-1 block text-xs ${state.ok ? 'text-accent' : 'text-critical'}`}
            role="status"
          >
            {state.message}
          </span>
        ) : null}
      </Td>

      {canWrite ? (
        <Td colSpan={4}>
          <form
            action={formAction}
            className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input type="hidden" name="orgId" value={orgId} />
            <input type="hidden" name="path" value={path} />
            <input
              type="hidden"
              name="checklistKey"
              value={row.catalog.key}
            />

            <Select
              name="status"
              size="sm"
              aria-label={`Status of ${row.catalog.name}`}
              defaultValue={row.status}
              options={DOCUMENT_STATUSES.map((value) => ({
                value,
                label: DOCUMENT_STATUS_LABEL[value],
              }))}
            />

            <Select
              name="assignee"
              size="sm"
              aria-label={`Owner of ${row.catalog.name}`}
              defaultValue={row.assigneeUserId ?? 'unassigned'}
              options={[
                { value: 'unassigned', label: 'Nobody yet' },
                ...people.map((person) => ({
                  value: person.userId,
                  label: person.displayName,
                })),
              ]}
            />

            <input
              type="date"
              name="dueDate"
              aria-label={`Due date for ${row.catalog.name}`}
              defaultValue={row.dueDate ?? ''}
              className="h-8 rounded-md border border-line-strong bg-surface px-2.5 text-sm text-ink"
            />

            <Input
              name="externalUrl"
              size="sm"
              type="url"
              inputMode="url"
              aria-label={`Link for ${row.catalog.name}`}
              placeholder="https://…"
              defaultValue={row.externalUrl ?? ''}
            />

            <Button type="submit" size="sm" variant="secondary" loading={pending}>
              Save
            </Button>
          </form>
        </Td>
      ) : (
        <>
          <Td>
            <Badge tone={DOCUMENT_STATUS_TONE[row.status]}>
              {DOCUMENT_STATUS_LABEL[row.status]}
            </Badge>
          </Td>
          <Td muted nowrap>
            {row.assigneeName ?? 'Nobody yet'}
          </Td>
          <Td muted nowrap>
            {row.dueDate ? formatDate(row.dueDate) : 'No date'}
          </Td>
          <Td>
            {row.externalUrl ? (
              <a
                href={row.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
              >
                Open
              </a>
            ) : (
              <span className="text-xs text-ink-faint">No link</span>
            )}
          </Td>
        </>
      )}
    </Tr>
  );
}
