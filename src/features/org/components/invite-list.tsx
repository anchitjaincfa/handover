'use client';

import { useActionState } from 'react';

import { INVITE_STATUS, type InviteStatus } from '@/contracts/domain';
import {
  Alert,
  Badge,
  Button,
  Stack,
  TBody,
  THead,
  Table,
  TableEmptyRow,
  Td,
  Th,
  ThRow,
  Tr,
  type Tone,
} from '@/components/ui';
import { formatDate, formatRelativeAge } from '@/lib/format';

import { revokeInviteAction } from '../actions';
import { IDLE_ACTION } from '../action-state';
import { ROLE_DESCRIPTORS } from '../roles';
import type { InviteSummary } from '../types';

export interface InviteListProps {
  orgId: string;
  invites: readonly InviteSummary[];
}

const STATUS_TONE: Record<InviteStatus, Tone> = {
  pending: 'caution',
  accepted: 'positive',
  revoked: 'neutral',
  expired: 'neutral',
};

const STATUS_LABEL: Record<InviteStatus, string> = {
  pending: 'Waiting',
  accepted: 'Accepted',
  revoked: 'Withdrawn',
  expired: 'Expired',
};

export function InviteList({ orgId, invites }: InviteListProps) {
  const [state, action] = useActionState(revokeInviteAction, IDLE_ACTION);

  return (
    <Stack gap="sm">
      {state.status !== 'idle' && state.message ? (
        <Alert
          tone={state.status === 'error' ? 'critical' : 'positive'}
          title={
            state.status === 'error'
              ? 'We could not withdraw that invitation'
              : 'Done'
          }
          live={state.status === 'error' ? 'assertive' : 'polite'}
        >
          {state.message}
        </Alert>
      ) : null}

      <Table caption="Invitations you have created">
        <THead>
          <Tr>
            <Th>Sent to</Th>
            <Th>Seat</Th>
            <Th>State</Th>
            <Th>Link stops working</Th>
            <Th align="right">Withdraw</Th>
          </Tr>
        </THead>

        <TBody>
          {invites.length === 0 ? (
            <TableEmptyRow colSpan={5}>
              No invitations yet. Anything you create will be listed here with
              its expiry date, so you can see who is still waiting.
            </TableEmptyRow>
          ) : (
            invites.map((invite) => {
              const status: InviteStatus =
                invite.status === INVITE_STATUS.PENDING && invite.isExpired
                  ? INVITE_STATUS.EXPIRED
                  : invite.status;

              return (
                <Tr key={invite.id}>
                  <ThRow>
                    <span className="block truncate">{invite.email}</span>
                    <span className="block text-2xs font-normal text-ink-faint">
                      Created {formatRelativeAge(invite.createdAt)}
                    </span>
                  </ThRow>

                  <Td>{ROLE_DESCRIPTORS[invite.role].label}</Td>

                  <Td>
                    <Badge tone={STATUS_TONE[status]} dot>
                      {STATUS_LABEL[status]}
                    </Badge>
                  </Td>

                  <Td muted nowrap>
                    {status === 'accepted' && invite.acceptedAt
                      ? `Used ${formatDate(invite.acceptedAt)}`
                      : formatDate(invite.expiresAt)}
                  </Td>

                  <Td align="right">
                    {status === INVITE_STATUS.PENDING ? (
                      <form action={action}>
                        <input type="hidden" name="orgId" value={orgId} />
                        <input type="hidden" name="inviteId" value={invite.id} />
                        <Button type="submit" variant="ghost" size="sm">
                          Withdraw
                        </Button>
                      </form>
                    ) : (
                      <span className="text-xs text-ink-faint">—</span>
                    )}
                  </Td>
                </Tr>
              );
            })
          )}
        </TBody>
      </Table>
    </Stack>
  );
}
