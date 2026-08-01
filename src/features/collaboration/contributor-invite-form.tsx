'use client';

import { useActionState, useId, useState } from 'react';

import { Alert, Button, Field, Input, Select } from '@/components/ui';

import {
  CONTRIBUTABLE_DOMAINS,
  DOMAIN_DESCRIPTORS,
} from './domains';
import {
  IDLE_CONTRIBUTOR_INVITE,
  createContributorInvite,
  type ContributorInviteResult,
} from './employee-scope-actions';

export function ContributorInviteForm({
  orgId,
  path,
}: {
  orgId: string;
  path: string;
}) {
  const [state, formAction, pending] = useActionState<
    ContributorInviteResult,
    FormData
  >(createContributorInvite, IDLE_CONTRIBUTOR_INVITE);

  const [copied, setCopied] = useState(false);
  const emailId = useId();
  const domainId = useId();

  const absoluteUrl =
    state.inviteUrl && typeof window !== 'undefined'
      ? new URL(state.inviteUrl, window.location.origin).toString()
      : state.inviteUrl;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="orgId" value={orgId} />
      <input type="hidden" name="path" value={path} />

      <Field
        htmlFor={emailId}
        label="Their email address"
        hint="This is only used to match the invitation when they sign in. We do not send them anything."
        required
      >
        <Input
          id={emailId}
          name="email"
          type="email"
          required
          autoComplete="off"
          placeholder="name@example.com"
        />
      </Field>

      <Field
        htmlFor={domainId}
        label="The one section they can see"
        hint="They will not be able to reach your pay, your add-backs, the valuation or your asking price — by clicking or by typing a web address."
        required
      >
        <Select
          id={domainId}
          name="domain"
          required
          placeholder="Choose a section"
          defaultValue=""
          options={CONTRIBUTABLE_DOMAINS.map((key) => ({
            value: key,
            label: `${DOMAIN_DESCRIPTORS[key].label} — ${DOMAIN_DESCRIPTORS[key].purpose}`,
          }))}
        />
      </Field>

      {state.message ? (
        <Alert tone={state.ok ? 'positive' : 'critical'} live="polite">
          {state.message}
        </Alert>
      ) : null}

      {state.inviteUrl ? (
        <div className="space-y-2 rounded-md border border-line bg-surface-sunken px-3 py-3">
          <p className="text-xs font-medium text-ink-strong">
            Copy this link and send it to them yourself
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-sm border border-line bg-surface px-2 py-1.5 text-xs text-ink">
              {absoluteUrl}
            </code>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                if (!absoluteUrl) return;
                void navigator.clipboard
                  .writeText(absoluteUrl)
                  .then(() => setCopied(true))
                  .catch(() => setCopied(false));
              }}
            >
              {copied ? 'Copied' : 'Copy link'}
            </Button>
          </div>
          <p className="text-2xs text-ink-faint">
            The link expires in seven days and works only for the email address
            above.
          </p>
        </div>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={pending}>
          Create contribution link
        </Button>
      </div>
    </form>
  );
}
