'use client';

import Link from 'next/link';
import { useActionState, useId, useState } from 'react';

import {
  Alert,
  Button,
  Checkbox,
  Field,
  InfoHint,
  Input,
  Select,
  Stack,
  buttonClasses,
} from '@/components/ui';

import { saveIntakeStepAction } from '../actions';
import type { IntakeField, IntakeStep } from '../steps';
import type { IntakeDraft, IntakeSaveState } from '../types';

const IDLE: IntakeSaveState = {
  status: 'idle',
  message: null,
  fieldErrors: {},
  stepId: null,
};

export interface StepFormProps {
  step: IntakeStep;
  draft: IntakeDraft;
  previousHref: string | null;
  isLastStep: boolean;
  canWrite: boolean;
}

export function StepForm({
  step,
  draft,
  previousHref,
  isLastStep,
  canWrite,
}: StepFormProps) {
  const [state, action, pending] = useActionState(saveIntakeStepAction, IDLE);

  return (
    <form action={action} noValidate>
      <input type="hidden" name="stepId" value={step.id} />

      <Stack gap="lg">
        {state.status === 'error' && state.message ? (
          <Alert tone="critical" title="Have another look" live="assertive">
            {state.message}
          </Alert>
        ) : null}

        {state.status === 'success' && state.message ? (
          <Alert tone="positive" title="Saved">
            {state.message}
          </Alert>
        ) : null}

        {!canWrite ? (
          <Alert tone="info" title="You can read this, but not change it">
            Your seat in this business does not include editing. Ask an owner
            to fill the profile in, or to make you a collaborator.
          </Alert>
        ) : null}

        <Stack gap="md">
          {step.fields.map((field) => (
            <QuestionRow
              key={field.name}
              field={field}
              draft={draft[field.name]}
              error={state.fieldErrors[field.name]}
              disabled={!canWrite}
            />
          ))}
        </Stack>

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <Button
            type="submit"
            name="intent"
            value="next"
            loading={pending}
            disabled={!canWrite}
          >
            {isLastStep ? 'Finish the profile' : 'Save and continue'}
          </Button>

          <Button
            type="submit"
            name="intent"
            value="save"
            variant="secondary"
            disabled={!canWrite || pending}
          >
            Save and stop here
          </Button>

          {previousHref ? (
            <Link
              href={previousHref}
              className={buttonClasses({ variant: 'ghost' })}
            >
              Back
            </Link>
          ) : null}
        </div>
      </Stack>
    </form>
  );
}

/**
 * One question, its control, and its "I don't know" escape hatch.
 *
 * The escape hatch is a first-class control, not a footnote. Ticking it hides
 * the input, so nobody sits staring at a box they cannot fill; the answer is
 * still recorded, as an unknown with a reason, and turns up in the gap
 * register with a specific thing to go and find out.
 */
function QuestionRow({
  field,
  draft,
  error,
  disabled,
}: {
  field: IntakeField;
  draft: { kind: 'value'; value: string | number } | { kind: 'unknown'; reason: string } | undefined;
  error: string | undefined;
  disabled: boolean;
}) {
  const controlId = useId();
  const unknownId = useId();
  const reasonId = useId();

  const [unknown, setUnknown] = useState(draft?.kind === 'unknown');
  const defaultValue = draft?.kind === 'value' ? String(draft.value) : '';
  const allowUnknown = field.allowUnknown !== false;

  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-4">
      <Field
        htmlFor={controlId}
        label={field.label}
        hint={field.hint}
        required={field.hard}
        error={error}
        aside={
          field.buyerReason ? (
            <InfoHint label="Why a buyer asks this">
              {field.buyerReason}
            </InfoHint>
          ) : undefined
        }
      >
        {unknown ? (
          <div className="space-y-2">
            <p className="rounded-md border border-line bg-surface-sunken px-3 py-2 text-sm text-ink-muted">
              Recorded as something you do not know yet. It will show up on your
              list of things to find out.
            </p>

            <label htmlFor={reasonId} className="block text-xs text-ink-muted">
              Anything worth noting? (optional)
            </label>
            <Input
              id={reasonId}
              name={`${field.name}__reason`}
              size="sm"
              maxLength={240}
              disabled={disabled}
              defaultValue={draft?.kind === 'unknown' ? draft.reason : ''}
              placeholder="My bookkeeper would know this."
            />
          </div>
        ) : (
          <Control
            id={controlId}
            field={field}
            defaultValue={defaultValue}
            invalid={Boolean(error)}
            disabled={disabled}
          />
        )}
      </Field>

      {allowUnknown ? (
        <div className="mt-3">
          <Checkbox
            id={unknownId}
            name={`${field.name}__unknown`}
            label="I don’t know"
            hint="An honest gap is worth more to a buyer than a made-up number."
            checked={unknown}
            disabled={disabled}
            onChange={(event) => setUnknown(event.currentTarget.checked)}
          />
        </div>
      ) : null}
    </div>
  );
}

function Control({
  id,
  field,
  defaultValue,
  invalid,
  disabled,
}: {
  id: string;
  field: IntakeField;
  defaultValue: string;
  invalid: boolean;
  disabled: boolean;
}) {
  if (field.kind === 'enum') {
    return (
      <Select
        id={id}
        name={field.name}
        defaultValue={defaultValue}
        placeholder="Choose one"
        invalid={invalid}
        disabled={disabled}
        options={field.options ?? []}
      />
    );
  }

  if (field.kind === 'month') {
    return (
      <Input
        id={id}
        name={field.name}
        type="month"
        // A month input serialises as YYYY-MM; the stored fact is a full date.
        defaultValue={defaultValue.slice(0, 7)}
        invalid={invalid}
        disabled={disabled}
        className="max-w-56"
      />
    );
  }

  const numeric =
    field.kind === 'money' ||
    field.kind === 'percent' ||
    field.kind === 'integer' ||
    field.kind === 'year';

  return (
    <Input
      id={id}
      name={field.name}
      // `inputMode` rather than `type="number"`: number inputs silently
      // discard "$1,420,300" and scroll-wheel over the value by accident.
      inputMode={numeric ? 'decimal' : 'text'}
      autoComplete="off"
      defaultValue={defaultValue}
      placeholder={field.placeholder}
      prefix={field.prefix}
      suffix={field.suffix}
      maxLength={field.kind === 'text' ? (field.max ?? 240) : 20}
      invalid={invalid}
      disabled={disabled}
      className={numeric ? 'max-w-64' : undefined}
    />
  );
}
