'use client';

import { useActionState, useId } from 'react';

import {
  Alert,
  Button,
  Field,
  FieldRow,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import { WORK_ITEM_TYPE } from '@/contracts/domain';
import type { OrgPerson } from '@/features/collaboration/client';

import {
  createWorkItem,
} from './actions';
import {
  IDLE_WORK_RESULT,
  type WorkActionResult,
} from './action-state';
import {
  EFFORT_LABEL,
  HORIZON_LABEL,
  HORIZON_ORDER,
  SEVERITY_LABEL,
  WORK_TYPE_LABEL,
} from './copy';

export function CreateWorkItemForm({
  orgId,
  path,
  people,
}: {
  orgId: string;
  path: string;
  people: readonly OrgPerson[];
}) {
  const [state, formAction, pending] = useActionState<
    WorkActionResult,
    FormData
  >(createWorkItem, IDLE_WORK_RESULT);

  const titleId = useId();
  const descriptionId = useId();

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="orgId" value={orgId} />
      <input type="hidden" name="path" value={path} />

      <Field htmlFor={titleId} label="What needs doing" required>
        <Input
          id={titleId}
          name="title"
          required
          minLength={3}
          maxLength={300}
          placeholder="Get the shop lease amended to market rent"
        />
      </Field>

      <Field
        htmlFor={descriptionId}
        label="What a buyer sees, and what fixing it looks like"
        hint="Start a paragraph with “Buyer view:”, “Cost:” or “Fix:” and it will be laid out under those headings on the job page."
      >
        <Textarea
          id={descriptionId}
          name="description"
          rows={4}
          maxLength={4000}
        />
      </Field>

      <FieldRow columns={3}>
        <Field label="Kind of job" required>
          <Select
            name="workType"
            defaultValue="cleanup"
            options={Object.values(WORK_ITEM_TYPE).map((value) => ({
              value,
              label: WORK_TYPE_LABEL[value],
            }))}
          />
        </Field>

        <Field label="How serious" required>
          <Select
            name="priority"
            defaultValue="3"
            options={[1, 2, 3, 4, 5].map((value) => ({
              value: String(value),
              label: SEVERITY_LABEL[value],
            }))}
          />
        </Field>

        <Field label="Effort">
          <Select
            name="effort"
            defaultValue=""
            options={[
              { value: '', label: 'Not sized' },
              ...(['small', 'medium', 'large'] as const).map((value) => ({
                value,
                label: EFFORT_LABEL[value],
              })),
            ]}
          />
        </Field>
      </FieldRow>

      <FieldRow columns={3}>
        <Field label="Timeframe">
          <Select
            name="horizon"
            defaultValue=""
            options={[
              { value: '', label: 'No timeframe' },
              ...HORIZON_ORDER.map((value) => ({
                value,
                label: HORIZON_LABEL[value],
              })),
            ]}
          />
        </Field>

        <Field label="Owner">
          <Select
            name="assignee"
            defaultValue="unassigned"
            options={[
              { value: 'unassigned', label: 'Nobody yet' },
              ...people.map((person) => ({
                value: person.userId,
                label: person.displayName,
              })),
            ]}
          />
        </Field>

        <Field label="Due date">
          <Input name="dueDate" type="date" />
        </Field>
      </FieldRow>

      <p className="text-xs text-ink-muted">
        Score lift and value impact are deliberately not fields here. Only the
        readiness scorer sets them, so a typed-in guess can never look like a
        traceable figure.
      </p>

      {state.message ? (
        <Alert tone={state.ok ? 'positive' : 'critical'} live="polite">
          {state.message}
        </Alert>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={pending}>
          Add to the plan
        </Button>
      </div>
    </form>
  );
}
