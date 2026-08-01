'use client';

import Link from 'next/link';
import { useActionState } from 'react';

import {
  Alert,
  Button,
  Card,
  CardBody,
  Stack,
  buttonClasses,
} from '@/components/ui';

import { acceptInviteAction } from '../actions';
import { IDLE_ACTION } from '../action-state';

export interface AcceptInvitePanelProps {
  token: string;
  /** The address the person is currently signed in with. */
  signedInAs: string | null;
  /** Auth-server truth. `er_accept_invite` refuses when this is false. */
  emailConfirmed: boolean;
}

/**
 * The accept-invitation screen.
 *
 * Two things go wrong here in practice, and both are told straight:
 * the invitation was issued to a different address, or the signed-in address
 * has never been confirmed. `er_accept_invite` refuses both, and a vague
 * "something went wrong" would leave the person guessing.
 */
export function AcceptInvitePanel({
  token,
  signedInAs,
  emailConfirmed,
}: AcceptInvitePanelProps) {
  const [state, action, pending] = useActionState(
    acceptInviteAction,
    IDLE_ACTION,
  );

  return (
    <Card>
      <CardBody padding="roomy">
        <Stack gap="md">
          {state.status === 'error' && state.message ? (
            <Alert
              tone="critical"
              title="We could not add you to this business"
              live="assertive"
            >
              {state.message}
            </Alert>
          ) : null}

          {!emailConfirmed ? (
            <Alert tone="caution" title="Confirm your email address first">
              Handover will not add you to someone else&apos;s business until it
              knows the address belongs to you. Sign out, sign in again with{' '}
              {signedInAs ?? 'the address the invitation was sent to'}, and
              enter the six-digit code we email you. Then come back to this
              page.
            </Alert>
          ) : null}

          <div>
            <p className="text-sm text-ink">
              You are signed in as{' '}
              <strong className="font-medium text-ink-strong">
                {signedInAs ?? 'an account with no email address'}
              </strong>
              .
            </p>
            <p className="measure mt-2 text-sm text-ink-muted">
              An invitation only works for the exact address it was sent to. If
              that is not this one, sign out and sign back in with the right
              address before accepting.
            </p>
          </div>

          <form action={action}>
            <input type="hidden" name="token" value={token} />

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" loading={pending} disabled={!emailConfirmed}>
                Accept invitation
              </Button>

              <Link
                href="/dashboard"
                className={buttonClasses({ variant: 'ghost' })}
              >
                Not now
              </Link>
            </div>
          </form>
        </Stack>
      </CardBody>
    </Card>
  );
}
