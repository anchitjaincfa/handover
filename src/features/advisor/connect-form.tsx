'use client';

import { useActionState } from 'react';

import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  RadioGroup,
  Select,
} from '@/components/ui';

import {
  connectAdvisor,
} from './actions';
import {
  IDLE_ADVISOR_RESULT,
  type AdvisorActionResult,
} from './action-state';

export function ConnectAdvisorForm({
  advisorOrgId,
  advisorLabel,
  businesses,
  path,
}: {
  advisorOrgId: string;
  /** As supplied in the link. Unverified — the copy says so. */
  advisorLabel: string;
  businesses: ReadonlyArray<{ id: string; name: string }>;
  path: string;
}) {
  const [state, formAction, pending] = useActionState<
    AdvisorActionResult,
    FormData
  >(connectAdvisor, IDLE_ADVISOR_RESULT);

  return (
    <Card>
      <CardHeader
        title={`Give ${advisorLabel} access to your business`}
        description="They will see your readiness score, your answers, your documents and your action plan at the level you choose below."
      />
      <CardBody className="space-y-4">
        <Alert tone="caution" title="Check who sent you this link">
          The name above came from the link itself, not from us, so it is not
          proof of identity. Only continue if you were expecting this from your
          accountant, attorney or broker.
        </Alert>

        {businesses.length === 0 ? (
          <Alert tone="info">
            You do not own a business workspace yet, so there is nothing to
            connect. Set your business up first, then open this link again.
          </Alert>
        ) : (
          <form action={formAction} className="space-y-4">
            <input
              type="hidden"
              name="advisorOrgId"
              value={advisorOrgId}
            />
            <input type="hidden" name="path" value={path} />

            <Field label="Which business" required>
              <Select
                name="businessOrgId"
                required
                defaultValue={businesses[0]?.id}
                options={businesses.map((business) => ({
                  value: business.id,
                  label: business.name,
                }))}
              />
            </Field>

            <Field label="What they can do" required>
              <RadioGroup
                name="accessLevel"
                legend="Access level"
                variant="card"
                defaultValue="read"
                options={[
                  {
                    value: 'read',
                    label: 'Read only',
                    hint: 'They can see everything, and change nothing.',
                  },
                  {
                    value: 'comment',
                    label: 'Read and comment',
                    hint: 'They can also leave notes on your documents and jobs.',
                  },
                  {
                    value: 'edit',
                    label: 'Read, comment and edit',
                    hint: 'They can change your answers and documents. Use this for a CPA who is doing the work with you.',
                  },
                ]}
              />
            </Field>

            {state.message ? (
              <Alert tone={state.ok ? 'positive' : 'critical'} live="polite">
                {state.message}
              </Alert>
            ) : null}

            <div className="flex justify-end">
              <Button type="submit" loading={pending}>
                Connect this advisor
              </Button>
            </div>
          </form>
        )}
      </CardBody>
    </Card>
  );
}
