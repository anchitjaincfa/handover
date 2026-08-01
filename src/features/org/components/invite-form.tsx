'use client';

import { useActionState, useId, useState } from 'react';

import { MEMBER_ROLE } from '@/contracts/domain';
import {
  Alert,
  Button,
  Card,
  CardBody,
  Field,
  Input,
  RadioGroup,
  Select,
  Stack,
} from '@/components/ui';
import { formatDate } from '@/lib/format';

import { inviteMemberAction } from '../actions';
import { IDLE_INVITE } from '../action-state';
import { ROLE_DESCRIPTORS, ROLE_ORDER } from '../roles';

import { CopyField } from './copy-field';

export interface InviteFormProps {
  orgId: string;
  orgName: string;
}

/**
 * Create an invitation.
 *
 * Handover has no mail server. That is stated plainly before the form, not
 * discovered afterwards, because an owner who thinks an email went out will
 * sit and wait for their accountant to appear.
 */
export function InviteForm({ orgId, orgName }: InviteFormProps) {
  const [state, action, pending] = useActionState(
    inviteMemberAction,
    IDLE_INVITE,
  );
  const [role, setRole] = useState<string>(MEMBER_ROLE.COLLABORATOR);
  const emailId = useId();
  const expiryId = useId();

  const descriptor = ROLE_DESCRIPTORS[role as keyof typeof ROLE_DESCRIPTORS];

  return (
    <Stack gap="md">
      <Alert tone="caution" title="Nothing is emailed">
        Handover does not send mail. When you create an invitation you get a
        link. Copy it and send it to the person yourself, however you normally
        reach them.
      </Alert>

      <form action={action} noValidate>
        <Stack gap="md">
          {state.status === 'error' && state.message ? (
            <Alert tone="critical" title="That did not work" live="assertive">
              {state.message}
            </Alert>
          ) : null}

          <input type="hidden" name="orgId" value={orgId} />

          <Field
            htmlFor={emailId}
            label="Their email address"
            hint="It has to be the address they will sign in with. Handover checks the two match before it lets them in."
            required
            error={state.fieldErrors.email}
          >
            <Input
              id={emailId}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="off"
              spellCheck={false}
              required
              placeholder="name@example.com"
              invalid={Boolean(state.fieldErrors.email)}
            />
          </Field>

          <fieldset>
            <legend className="text-sm font-medium text-ink-strong">
              What should they be able to do?
            </legend>

            <div className="mt-2">
              <RadioGroup
                name="role"
                legend="What should they be able to do?"
                variant="card"
                value={role}
                onChange={setRole}
                options={ROLE_ORDER.filter(
                  (option) => option !== MEMBER_ROLE.EMPLOYEE,
                ).map((option) => ({
                  value: option,
                  label: ROLE_DESCRIPTORS[option].label,
                  hint: ROLE_DESCRIPTORS[option].summary,
                }))}
              />
            </div>

            {descriptor ? (
              <p className="mt-2 text-xs text-ink-muted">
                {descriptor.permissions}
              </p>
            ) : null}
          </fieldset>

          <Field
            htmlFor={expiryId}
            label="How long should the link work?"
            hint="Shorter is safer. Anyone holding the link can use it once, and only from the email address above."
          >
            <Select
              id={expiryId}
              name="expiresInDays"
              defaultValue="7"
              className="max-w-48"
              options={[
                { value: '1', label: '1 day' },
                { value: '3', label: '3 days' },
                { value: '7', label: '7 days' },
                { value: '14', label: '14 days' },
                { value: '30', label: '30 days' },
              ]}
            />
          </Field>

          <div>
            <Button type="submit" loading={pending}>
              Create invitation link
            </Button>
          </div>
        </Stack>
      </form>

      {state.invite ? (
        <Card elevation="raised">
          <CardBody>
            <Stack gap="sm">
              <p className="text-sm text-ink">
                Invitation created for{' '}
                <strong className="font-medium text-ink-strong">
                  {state.invite.email}
                </strong>{' '}
                as a {ROLE_DESCRIPTORS[state.invite.role].label.toLowerCase()} of{' '}
                {orgName}. It stops working on{' '}
                {formatDate(state.invite.expiresAt)}.
              </p>

              <CopyField
                label="Send them this link"
                hint="This is the only time we can show it. If you lose it, withdraw the invitation and make a new one."
                value={state.invite.url}
              />

              <p className="text-xs text-ink-muted">
                No email has been sent. The link only works for{' '}
                {state.invite.email}, and only once.
              </p>
            </Stack>
          </CardBody>
        </Card>
      ) : null}
    </Stack>
  );
}
