'use client';

import { useActionState, useId } from 'react';

import { Alert, Button, Field, Input, Stack } from '@/components/ui';

import { updateOrgAction } from '../actions';
import { IDLE_ACTION } from '../action-state';

export interface OrgDetailsFormProps {
  orgId: string;
  name: string;
  canEdit: boolean;
}

export function OrgDetailsForm({ orgId, name, canEdit }: OrgDetailsFormProps) {
  const [state, action, pending] = useActionState(updateOrgAction, IDLE_ACTION);
  const nameId = useId();

  return (
    <form action={action} noValidate>
      <Stack gap="md">
        {state.status !== 'idle' && state.message ? (
          <Alert
            tone={state.status === 'error' ? 'critical' : 'positive'}
            title={state.status === 'error' ? 'That did not save' : 'Saved'}
            live={state.status === 'error' ? 'assertive' : 'polite'}
          >
            {state.message}
          </Alert>
        ) : null}

        <input type="hidden" name="orgId" value={orgId} />

        <Field
          htmlFor={nameId}
          label="Business name"
          hint="This is the name on every document Handover writes for you."
          required
          error={state.fieldErrors.name}
        >
          <Input
            id={nameId}
            name="name"
            defaultValue={name}
            required
            maxLength={120}
            disabled={!canEdit}
            autoComplete="organization"
            invalid={Boolean(state.fieldErrors.name)}
          />
        </Field>

        {canEdit ? (
          <div>
            <Button type="submit" loading={pending}>
              Save name
            </Button>
          </div>
        ) : (
          <p className="text-xs text-ink-muted">
            Only an owner can change the business name.
          </p>
        )}
      </Stack>
    </form>
  );
}
