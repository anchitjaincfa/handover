'use client';

/**
 * The owner's side of sharing: make a staged link, see who opened it, and pull
 * it back.
 *
 * Client-side only because the token has to be shown once and copied, and
 * because `useActionState` gives the owner an inline result instead of a page
 * reload. Everything it calls is a Server Action; nothing here talks to
 * Supabase.
 */

import { useActionState, useId, useState } from 'react';

import type { DisclosureStage } from '@/contracts/domain';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  EmptyState,
  Field,
  Input,
  Select,
  TBody,
  Table,
  TableEmptyRow,
  THead,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';

import {
  createShareLinkAction,
  revokeShareLinkAction,
} from './actions';
import { EMPTY_SHARE_STATE } from './action-state';
import {
  DENIAL_REASON_LABEL,
  DISCLOSURE_STAGE_DESCRIPTION,
  DISCLOSURE_STAGE_LABEL,
  DISCLOSURE_STAGE_ORDER,
  DISCLOSURE_STAGE_SHORT,
  SHARE_STATUS_LABEL,
  SHARE_STATUS_TONE,
  type ShareAccessEntry,
  type ShareLinkRecord,
} from './types';

export interface ShareTargetVersion {
  id: string;
  version: number;
  reviewState: string;
  label: string;
}

export interface ShareTarget {
  artifactId: string;
  title: string;
  stage: DisclosureStage;
  /** Only approved versions can be attached; the RPC refuses anything else. */
  approvedVersions: ShareTargetVersion[];
}

export interface ShareManagerProps {
  targets: readonly ShareTarget[];
  links: readonly ShareLinkRecord[];
  accessLog: readonly ShareAccessEntry[];
  canAdminister: boolean;
  /** Origin for building the copyable URL. */
  origin: string;
  defaultExpiresLocal: string;
}

export function ShareManager({
  targets,
  links,
  accessLog,
  canAdminister,
  origin,
  defaultExpiresLocal,
}: ShareManagerProps) {
  const [createState, createAction, creating] = useActionState(
    createShareLinkAction,
    EMPTY_SHARE_STATE,
  );

  const formId = useId();
  const [artifactId, setArtifactId] = useState(
    targets[0]?.artifactId ?? '',
  );
  const [usePasscode, setUsePasscode] = useState(true);

  const selected = targets.find((target) => target.artifactId === artifactId);
  const titleById = new Map(
    targets.map((target) => [target.artifactId, target.title]),
  );

  if (!canAdminister) {
    return (
      <Alert tone="info" title="Sharing is the owner's decision">
        Only the owner of the business can create or withdraw a share link. You
        can still open anything that has already been shared with you.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Share a document"
          description="One document per link. Choose who the link is for, and it will carry the matching disclosure stage."
        />
        <CardBody>
          {targets.length === 0 ? (
            <EmptyState
              bare
              title="Nothing is ready to share yet"
              description="A document can only be shared once a version has been approved for disclosure. Approve one on its own page, then come back."
            />
          ) : (
            <form action={createAction} className="space-y-5">
              <Field label="Document" htmlFor={`${formId}-artifact`} required>
                <Select
                  id={`${formId}-artifact`}
                  name="artifactId"
                  value={artifactId}
                  onChange={(event) => setArtifactId(event.target.value)}
                  options={targets.map((target) => ({
                    value: target.artifactId,
                    label: target.title,
                    disabled: target.approvedVersions.length === 0,
                  }))}
                />
              </Field>

              <Field
                label="Version"
                hint="Pin a version, or let the link always show the newest approved one."
                htmlFor={`${formId}-version`}
              >
                <Select
                  id={`${formId}-version`}
                  name="artifactVersionId"
                  defaultValue=""
                  options={[
                    { value: '', label: 'Always the newest approved version' },
                    ...(selected?.approvedVersions ?? []).map((version) => ({
                      value: version.id,
                      label: version.label,
                    })),
                  ]}
                />
              </Field>

              <Field
                label="Who is this link for"
                hint={DISCLOSURE_STAGE_DESCRIPTION[
                  selected?.stage ?? 'buyer_only'
                ]}
                htmlFor={`${formId}-stage`}
                required
              >
                <Select
                  id={`${formId}-stage`}
                  name="stage"
                  defaultValue={selected?.stage ?? 'nda'}
                  options={DISCLOSURE_STAGE_ORDER.map((stage) => ({
                    value: stage,
                    label: DISCLOSURE_STAGE_LABEL[stage],
                  }))}
                />
              </Field>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Stops working on"
                  htmlFor={`${formId}-expires`}
                  required
                >
                  <Input
                    id={`${formId}-expires`}
                    name="expiresAt"
                    type="datetime-local"
                    defaultValue={defaultExpiresLocal}
                  />
                </Field>

                <Field
                  label="View limit"
                  hint="Leave empty for no limit."
                  htmlFor={`${formId}-max`}
                >
                  <Input
                    id={`${formId}-max`}
                    name="maxAccesses"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="No limit"
                  />
                </Field>
              </div>

              <Field
                label="Label"
                hint="For your own list. The reader never sees it."
                htmlFor={`${formId}-label`}
              >
                <Input
                  id={`${formId}-label`}
                  name="label"
                  placeholder="e.g. Bend buyer, sent 12 August"
                />
              </Field>

              <Field
                label="Watermark"
                hint="Stamped across every page and printed in the footer. Put the reader's name or firm here."
                htmlFor={`${formId}-watermark`}
              >
                <Input
                  id={`${formId}-watermark`}
                  name="watermark"
                  placeholder="e.g. Confidential — J. Marsh, Cascade Search Partners"
                />
              </Field>

              <div className="space-y-3 rounded-md border border-line bg-surface-sunken p-4">
                <Checkbox
                  label="Require a passcode"
                  hint="Send it separately from the link — a text message, not the same email."
                  checked={usePasscode}
                  onChange={(event) => setUsePasscode(event.target.checked)}
                />

                {usePasscode ? (
                  <Input
                    name="passcode"
                    type="text"
                    autoComplete="off"
                    placeholder="Passcode"
                    aria-label="Passcode"
                  />
                ) : null}

                <p className="text-2xs leading-relaxed text-ink-faint">
                  After five wrong passcodes a link locks itself for fifteen
                  minutes. Every attempt, right or wrong, appears in the access
                  log below.
                </p>
              </div>

              <Button type="submit" loading={creating}>
                Create the link
              </Button>
            </form>
          )}

          {createState.message ? (
            <Alert
              className="mt-5"
              tone={createState.ok ? 'positive' : 'critical'}
              live="polite"
            >
              {createState.message}
            </Alert>
          ) : null}

          {createState.token ? (
            <TokenReveal
              url={`${origin}/share/${createState.token}`}
            />
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Links you have shared"
          description="Withdrawing a link stops it working immediately, including for someone who already has the page open."
        />
        <CardBody padding="none">
          <Table>
            <THead>
              <Tr>
                <Th>Document</Th>
                <Th>For</Th>
                <Th>Status</Th>
                <Th numeric>Views</Th>
                <Th>Expires</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </Tr>
            </THead>
            <TBody>
              {links.length === 0 ? (
                <TableEmptyRow colSpan={6}>
                  Nothing has been shared yet. Links you create will be listed
                  here with a running count of how often each has been opened.
                </TableEmptyRow>
              ) : (
                links.map((link) => (
                  <Tr key={link.id}>
                    <Td>
                      <span className="font-medium text-ink-strong">
                        {titleById.get(link.artifactId) ?? 'Document'}
                      </span>
                      {link.label ? (
                        <span className="mt-0.5 block text-2xs text-ink-faint">
                          {link.label}
                        </span>
                      ) : null}
                    </Td>
                    <Td muted>{DISCLOSURE_STAGE_SHORT[link.stage]}</Td>
                    <Td>
                      <Badge tone={SHARE_STATUS_TONE[link.status]} size="sm">
                        {SHARE_STATUS_LABEL[link.status]}
                      </Badge>
                    </Td>
                    <Td numeric>
                      {formatNumber(link.accessCount)}
                      {link.maxAccesses !== null ? (
                        <span className="text-ink-faint">
                          {' / '}
                          {formatNumber(link.maxAccesses)}
                        </span>
                      ) : null}
                    </Td>
                    <Td muted nowrap>
                      {formatDate(link.expiresAt, 'medium')}
                    </Td>
                    <Td align="right">
                      {link.status === 'revoked' ? null : (
                        <RevokeButton
                          shareLinkId={link.id}
                          artifactId={link.artifactId}
                        />
                      )}
                    </Td>
                  </Tr>
                ))
              )}
            </TBody>
          </Table>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Access log"
          description="Every time a link was opened, and every time one was refused."
        />
        <CardBody padding="none">
          <Table>
            <THead>
              <Tr>
                <Th>When</Th>
                <Th>Outcome</Th>
                <Th>Reason</Th>
                <Th>From</Th>
              </Tr>
            </THead>
            <TBody>
              {accessLog.length === 0 ? (
                <TableEmptyRow colSpan={4}>
                  No one has opened a link yet. When they do, the time, the
                  network address and the outcome appear here.
                </TableEmptyRow>
              ) : (
                accessLog.map((entry) => (
                  <Tr key={entry.id}>
                    <Td muted nowrap>
                      {formatDateTime(entry.accessedAt)}
                    </Td>
                    <Td>
                      <Badge
                        tone={
                          entry.outcome === 'granted' ? 'positive' : 'critical'
                        }
                        size="sm"
                      >
                        {entry.outcome === 'granted' ? 'Opened' : 'Refused'}
                      </Badge>
                    </Td>
                    <Td muted>
                      {entry.denialReason
                        ? (DENIAL_REASON_LABEL[entry.denialReason] ??
                          entry.denialReason)
                        : '—'}
                    </Td>
                    <Td muted nowrap>
                      {entry.ipAddress ?? 'Unknown'}
                    </Td>
                  </Tr>
                ))
              )}
            </TBody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}

function TokenReveal({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="mt-4 rounded-md border border-accent/40 bg-surface-sunken p-4">
      <p className="text-xs font-medium text-ink-strong">
        The link. Copy it now — it cannot be shown again.
      </p>
      <p className="mt-2 font-mono text-xs break-all text-ink">{url}</p>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="mt-3"
        onClick={() => {
          void navigator.clipboard?.writeText(url).then(
            () => setCopied(true),
            () => setCopied(false),
          );
        }}
      >
        {copied ? 'Copied' : 'Copy link'}
      </Button>
    </div>
  );
}

function RevokeButton({
  shareLinkId,
  artifactId,
}: {
  shareLinkId: string;
  artifactId: string;
}) {
  const [state, action, pending] = useActionState(
    revokeShareLinkAction,
    EMPTY_SHARE_STATE,
  );

  return (
    <form action={action} className="inline-flex items-center gap-2">
      <input type="hidden" name="shareLinkId" value={shareLinkId} />
      <input type="hidden" name="artifactId" value={artifactId} />
      {state.message && !state.ok ? (
        <span className="text-2xs text-critical">{state.message}</span>
      ) : null}
      <Button type="submit" size="sm" variant="danger" loading={pending}>
        Withdraw
      </Button>
    </form>
  );
}
