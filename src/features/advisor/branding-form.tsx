'use client';

import { useActionState, useId } from 'react';

import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
} from '@/components/ui';

import {
  saveAdvisorBranding,
} from './actions';
import {
  IDLE_ADVISOR_RESULT,
  type AdvisorActionResult,
} from './action-state';
import type { AdvisorBranding } from './queries';

export function BrandingForm({
  advisorOrgId,
  branding,
  path,
  canEdit,
}: {
  advisorOrgId: string;
  branding: AdvisorBranding;
  path: string;
  canEdit: boolean;
}) {
  const [state, formAction, pending] = useActionState<
    AdvisorActionResult,
    FormData
  >(saveAdvisorBranding, IDLE_ADVISOR_RESULT);

  const nameId = useId();
  const logoId = useId();

  return (
    <Card>
      <CardHeader
        title="Your branding on printed documents"
        description="The print routes put this name and logo at the top of anything your client prints or saves as a PDF."
      />
      <CardBody>
        {!canEdit ? (
          <Alert tone="info">
            Only the owner of the advisory practice can change these.
          </Alert>
        ) : (
          <form action={formAction} className="space-y-4">
            <input
              type="hidden"
              name="advisorOrgId"
              value={advisorOrgId}
            />
            <input type="hidden" name="path" value={path} />

            <Field
              htmlFor={nameId}
              label="Practice name"
              hint="How you want to be credited. Leave it blank to print nothing."
            >
              <Input
                id={nameId}
                name="name"
                maxLength={160}
                defaultValue={branding.name ?? ''}
                placeholder="Cascade Advisory Group"
              />
            </Field>

            <Field
              htmlFor={logoId}
              label="Logo address"
              hint="A full https:// link to an image you already host. Handover does not store files."
            >
              <Input
                id={logoId}
                name="logoUrl"
                type="url"
                inputMode="url"
                maxLength={2000}
                defaultValue={branding.logoUrl ?? ''}
                placeholder="https://example.com/logo.png"
              />
            </Field>

            {branding.logoUrl ? (
              <div className="flex items-center gap-3 rounded-md border border-line bg-surface-sunken px-3 py-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- a
                    remote logo the advisor already hosts; it must not go
                    through the image optimizer. */}
                <img
                  src={branding.logoUrl}
                  alt=""
                  className="h-8 w-auto max-w-40 object-contain"
                />
                <span className="text-xs text-ink-muted">
                  Current logo. If nothing appears, the address is wrong or the
                  image is not public.
                </span>
              </div>
            ) : null}

            {state.message ? (
              <Alert tone={state.ok ? 'positive' : 'critical'} live="polite">
                {state.message}
              </Alert>
            ) : null}

            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={pending}>
                Save branding
              </Button>
            </div>
          </form>
        )}
      </CardBody>
    </Card>
  );
}
