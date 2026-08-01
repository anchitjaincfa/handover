'use client';

import { useActionState, useId, useState } from 'react';

import type { ArtifactType } from '@/contracts/domain';
import { Alert, Button, Field, Input, Select } from '@/components/ui';

import { EMPTY_ARTIFACT_STATE } from './action-state';
import { createArtifactAction } from './actions';

export interface CreateArtifactOption {
  type: ArtifactType;
  label: string;
  description: string;
  sectionCount: number;
}

export interface CreateArtifactFormProps {
  options: readonly CreateArtifactOption[];
  /** Preselect and lock the type — used from the SOP and objection pages. */
  fixedType?: ArtifactType;
  subjectEntityId?: string | null;
  subjectName?: string | null;
  submitLabel?: string;
  canWrite: boolean;
}

export function CreateArtifactForm({
  options,
  fixedType,
  subjectEntityId = null,
  subjectName = null,
  submitLabel = 'Create the document',
  canWrite,
}: CreateArtifactFormProps) {
  const [state, action, pending] = useActionState(
    createArtifactAction,
    EMPTY_ARTIFACT_STATE,
  );
  const formId = useId();
  const [type, setType] = useState<string>(fixedType ?? options[0]?.type ?? '');

  const selected = options.find((option) => option.type === type);

  if (!canWrite) {
    return (
      <Alert tone="info">
        You can read everything here. Creating a new document is done by the
        owner of the business.
      </Alert>
    );
  }

  return (
    <form action={action} className="space-y-4">
      {fixedType ? (
        <input type="hidden" name="type" value={fixedType} />
      ) : (
        <Field
          label="What do you want to make"
          hint={selected?.description}
          htmlFor={`${formId}-type`}
          required
        >
          <Select
            id={`${formId}-type`}
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value)}
            options={options.map((option) => ({
              value: option.type,
              label: `${option.label} — ${option.sectionCount} sections`,
            }))}
          />
        </Field>
      )}

      {subjectEntityId ? (
        <input type="hidden" name="subjectEntityId" value={subjectEntityId} />
      ) : null}
      {subjectName ? (
        <input type="hidden" name="subjectName" value={subjectName} />
      ) : null}

      <Field
        label="Name it"
        hint="Optional. Leave it empty and we will use the standard name."
        htmlFor={`${formId}-title`}
      >
        <Input
          id={`${formId}-title`}
          name="title"
          placeholder={
            subjectName
              ? `${selected?.label ?? 'Document'}: ${subjectName}`
              : (selected?.label ?? 'Document')
          }
        />
      </Field>

      <Button type="submit" loading={pending}>
        {submitLabel}
      </Button>

      {state.message ? (
        <Alert tone={state.ok ? 'positive' : 'critical'} live="polite">
          {state.message}
        </Alert>
      ) : null}
    </form>
  );
}
