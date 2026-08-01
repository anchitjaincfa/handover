'use client';

import { useActionState, useId } from 'react';

import type { MemberRole } from '@/contracts/domain';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Label,
  Select,
  Stack,
  TBody,
  THead,
  Table,
  TableEmptyRow,
  Td,
  Th,
  ThRow,
  Tr,
} from '@/components/ui';
import { formatDate } from '@/lib/format';

import { changeMemberRoleAction, removeMemberAction } from '../actions';
import { IDLE_ACTION } from '../action-state';
import { ROLE_DESCRIPTORS, ROLE_ORDER } from '../roles';
import type { MemberSummary } from '../types';

export interface MembersTableProps {
  orgId: string;
  members: readonly MemberSummary[];
  /** Only an owner may change roles or remove people. */
  canManage: boolean;
}

export function MembersTable({ orgId, members, canManage }: MembersTableProps) {
  const [roleState, roleAction] = useActionState(
    changeMemberRoleAction,
    IDLE_ACTION,
  );
  const [removeState, removeAction] = useActionState(
    removeMemberAction,
    IDLE_ACTION,
  );

  const banner =
    roleState.status !== 'idle'
      ? roleState
      : removeState.status !== 'idle'
        ? removeState
        : null;

  return (
    <Stack gap="sm">
      {banner && banner.message ? (
        <Alert
          tone={banner.status === 'error' ? 'critical' : 'positive'}
          title={banner.status === 'error' ? 'That did not work' : 'Done'}
          live={banner.status === 'error' ? 'assertive' : 'polite'}
        >
          {banner.message}
        </Alert>
      ) : null}

      <Table caption="People who can open this business in Handover">
        <THead>
          <Tr>
            <Th>Person</Th>
            <Th>What they can do</Th>
            <Th>Added</Th>
            {canManage ? <Th align="right">Change</Th> : null}
          </Tr>
        </THead>

        <TBody>
          {members.length === 0 ? (
            <TableEmptyRow colSpan={canManage ? 4 : 3}>
              Nobody else has access yet. Invite your spouse, your bookkeeper,
              or your accountant below and they will appear here.
            </TableEmptyRow>
          ) : (
            members.map((member) => (
              <MemberRow
                key={member.userId}
                orgId={orgId}
                member={member}
                canManage={canManage}
                roleAction={roleAction}
                removeAction={removeAction}
              />
            ))
          )}
        </TBody>
      </Table>
    </Stack>
  );
}

function MemberRow({
  orgId,
  member,
  canManage,
  roleAction,
  removeAction,
}: {
  orgId: string;
  member: MemberSummary;
  canManage: boolean;
  roleAction: (formData: FormData) => void;
  removeAction: (formData: FormData) => void;
}) {
  const selectId = useId();
  const descriptor = ROLE_DESCRIPTORS[member.role];
  const name =
    member.displayName ?? (member.isSelf ? 'You' : 'Team member');

  return (
    <Tr>
      <ThRow>
        <span className="flex items-center gap-2.5">
          <Avatar name={name} size="sm" />
          <span className="min-w-0">
            <span className="block truncate">{name}</span>
            {member.isSelf ? (
              <span className="block text-2xs font-normal text-ink-faint">
                This is you
              </span>
            ) : null}
          </span>
        </span>
      </ThRow>

      <Td>
        <Badge tone={descriptor.isAdmin ? 'info' : 'neutral'}>
          {descriptor.label}
        </Badge>
        <span className="mt-1 block text-xs text-ink-muted">
          {descriptor.summary}
        </span>
      </Td>

      <Td muted nowrap>
        {formatDate(member.createdAt)}
      </Td>

      {canManage ? (
        <Td align="right">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <form action={roleAction} className="flex items-center gap-2">
              <input type="hidden" name="orgId" value={orgId} />
              <input type="hidden" name="userId" value={member.userId} />

              <Label htmlFor={selectId} className="sr-only">
                Change what {name} can do
              </Label>
              <Select
                id={selectId}
                name="role"
                size="sm"
                defaultValue={member.role}
                options={ROLE_ORDER.map((role: MemberRole) => ({
                  value: role,
                  label:
                    role === 'employee'
                      ? 'Employee (access paused)'
                      : ROLE_DESCRIPTORS[role].label,
                  disabled: role === 'employee',
                }))}
                className="w-36"
              />

              <Button type="submit" variant="secondary" size="sm">
                Save
              </Button>
            </form>

            <form action={removeAction}>
              <input type="hidden" name="orgId" value={orgId} />
              <input type="hidden" name="userId" value={member.userId} />
              <Button type="submit" variant="ghost" size="sm">
                {member.isSelf ? 'Leave' : 'Remove'}
              </Button>
            </form>
          </div>
        </Td>
      ) : null}
    </Tr>
  );
}
