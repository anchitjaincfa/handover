'use client';

import { useActionState, useId, useState } from 'react';

import { ORG_KIND, type OrgKind } from '@/contracts/domain';
import {
  Alert,
  Button,
  Field,
  Input,
  RadioGroup,
  Stack,
} from '@/components/ui';

import { createOrgAction } from '../actions';
import { IDLE_ACTION } from '../action-state';

export interface CreateOrgFormProps {
  /** Copy changes for the very first organization someone creates. */
  first?: boolean;
  defaultKind?: OrgKind;
  submitLabel?: string;
}

export function CreateOrgForm({
  first = false,
  defaultKind = ORG_KIND.BUSINESS,
  submitLabel,
}: CreateOrgFormProps) {
  const [state, action, pending] = useActionState(createOrgAction, IDLE_ACTION);
  const [kind, setKind] = useState<string>(defaultKind);
  const nameId = useId();
  const slugId = useId();

  return (
    <form action={action} noValidate>
      <Stack gap="md">
        {state.status === 'error' && state.message ? (
          <Alert tone="critical" title="That did not work" live="assertive">
            {state.message}
          </Alert>
        ) : null}

        <Field
          htmlFor={nameId}
          label="What is the business called?"
          hint="Use the name on your bank account and your tax return. You can change it later."
          required
          error={state.fieldErrors.name}
        >
          <Input
            id={nameId}
            name="name"
            autoComplete="organization"
            autoFocus
            required
            maxLength={120}
            placeholder="Cascade Pest Control, Inc."
            invalid={Boolean(state.fieldErrors.name)}
          />
        </Field>

        <fieldset>
          <legend className="text-sm font-medium text-ink-strong">
            What are you setting up?
          </legend>
          <p className="mt-1 mb-2 text-xs text-ink-muted">
            Most people are here for their own business.
          </p>

          <RadioGroup
            name="kind"
            legend="What are you setting up?"
            variant="card"
            value={kind}
            onChange={setKind}
            options={[
              {
                value: ORG_KIND.BUSINESS,
                label: 'My own business',
                hint: 'You own it, or you run it day to day.',
              },
              {
                value: ORG_KIND.ADVISOR,
                label: 'My advisory practice',
                hint: 'You are a CPA, attorney, or broker working across several client businesses.',
              },
            ]}
          />
        </fieldset>

        <details className="rounded-md border border-line px-3 py-2">
          <summary className="cursor-pointer text-sm text-ink-muted">
            Choose the web address yourself
          </summary>

          <div className="pt-3">
            <Field
              htmlFor={slugId}
              label="Web address"
              hint="Lower-case letters, numbers and hyphens. Leave this alone and we will pick one for you."
              error={state.fieldErrors.slug}
            >
              <Input
                id={slugId}
                name="slug"
                inputMode="url"
                spellCheck={false}
                maxLength={60}
                placeholder="cascade-pest-control"
                invalid={Boolean(state.fieldErrors.slug)}
              />
            </Field>
          </div>
        </details>

        <div>
          <Button type="submit" loading={pending}>
            {submitLabel ?? (first ? 'Create and start' : 'Create business')}
          </Button>
        </div>
      </Stack>
    </form>
  );
}
