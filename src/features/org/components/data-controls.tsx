'use client';

import { useActionState, useId, useState } from 'react';

import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  Stack,
  Textarea,
} from '@/components/ui';

import { deleteOrgDataAction, requestDataExportAction } from '../actions';
import { IDLE_ACTION } from '../action-state';

export function DataExportRequest({ orgId }: { orgId: string }) {
  const [state, action, pending] = useActionState(
    requestDataExportAction,
    IDLE_ACTION,
  );
  const reasonId = useId();

  return (
    <form action={action}>
      <Stack gap="md">
        {state.status !== 'idle' && state.message ? (
          <Alert
            tone={state.status === 'error' ? 'critical' : 'positive'}
            title={state.status === 'error' ? 'That did not work' : 'Request recorded'}
            live={state.status === 'error' ? 'assertive' : 'polite'}
          >
            {state.message}
          </Alert>
        ) : null}

        <input type="hidden" name="orgId" value={orgId} />

        <p className="measure text-sm text-ink-muted">
          You can ask for a copy of everything Handover holds about your
          business: your answers, the documents you uploaded, the figures we
          worked out, and every version of every write-up. A person prepares it
          and emails it to the address on your account. It is not instant.
        </p>

        <Field
          htmlFor={reasonId}
          label="What do you need it for?"
          hint="Optional. It helps us send the copy in a format you can actually use."
        >
          <Textarea
            id={reasonId}
            name="reason"
            rows={3}
            maxLength={500}
            placeholder="My accountant asked for the add-back schedule."
          />
        </Field>

        <div>
          <Button type="submit" variant="secondary" loading={pending}>
            Request a copy
          </Button>
        </div>
      </Stack>
    </form>
  );
}

export interface DeleteOrgPanelProps {
  orgId: string;
  orgName: string;
  canDelete: boolean;
  isDemo: boolean;
}

/**
 * Delete everything, for real.
 *
 * Every `er_*` table hangs off `er_org` with `on delete cascade`, so this is
 * not a flag on a row — the interview, the facts, the financials, the
 * documents and the artifacts all go. The confirmation is the exact business
 * name, typed, because a checkbox is not a decision.
 */
export function DeleteOrgPanel({
  orgId,
  orgName,
  canDelete,
  isDemo,
}: DeleteOrgPanelProps) {
  const [state, action, pending] = useActionState(
    deleteOrgDataAction,
    IDLE_ACTION,
  );
  const [typed, setTyped] = useState('');
  const confirmId = useId();

  const armed = typed.trim() === orgName.trim();

  return (
    <Card className="border-critical/30">
      <CardHeader
        title="Delete this business and everything in it"
        description="There is no undo and no copy kept."
      />

      <CardBody>
        <Stack gap="md">
          {state.status === 'error' && state.message ? (
            <Alert tone="critical" title="Nothing was deleted" live="assertive">
              {state.message}
            </Alert>
          ) : null}

          <div className="measure space-y-2 text-sm text-ink-muted">
            <p>This removes, permanently:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>every answer you and your team gave, and the interview transcript</li>
              <li>every figure Handover worked out, and every score</li>
              <li>the playbook, the SOPs and every other document, in every version</li>
              <li>every share link, so anyone holding one loses access immediately</li>
              <li>access for everyone you invited</li>
            </ul>
            <p>
              If you want a copy first, request one above and wait for it to
              arrive. After you press the button below it cannot be recovered.
            </p>
          </div>

          {isDemo ? (
            <Alert tone="info" title="This is the demonstration business">
              Cascade Pest Control is the public example. It cannot be deleted.
            </Alert>
          ) : !canDelete ? (
            <Alert tone="info" title="Only an owner can do this">
              Ask an owner of {orgName} if the business needs to be removed.
            </Alert>
          ) : (
            <form action={action}>
              <Stack gap="md">
                <input type="hidden" name="orgId" value={orgId} />

                <Field
                  htmlFor={confirmId}
                  label={`Type ${orgName} to confirm`}
                  hint="It has to match exactly, including punctuation."
                  error={state.fieldErrors.confirmation}
                >
                  <Input
                    id={confirmId}
                    name="confirmation"
                    value={typed}
                    onChange={(event) => setTyped(event.currentTarget.value)}
                    autoComplete="off"
                    spellCheck={false}
                    invalid={Boolean(state.fieldErrors.confirmation)}
                  />
                </Field>

                <div>
                  <Button
                    type="submit"
                    variant="danger"
                    disabled={!armed}
                    loading={pending}
                  >
                    Delete {orgName} permanently
                  </Button>
                </div>
              </Stack>
            </form>
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}
