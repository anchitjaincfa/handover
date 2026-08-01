'use client';

/**
 * Per-section controls: edit the markdown, mark it reviewed or approved, and
 * rewrite it.
 *
 * A textarea, deliberately. A rich-text editor would fight the markdown that
 * the model produces and that the print route depends on, and an owner who
 * wants to fix a sentence does not need a toolbar to do it.
 */

import { useActionState, useState } from 'react';

import type { SectionApprovalState } from '@/contracts/domain';
import {
  Alert,
  Badge,
  Button,
  Textarea,
} from '@/components/ui';

import {
  saveSectionAction,
  setSectionApprovalAction,
} from './actions';
import { EMPTY_ARTIFACT_STATE } from './action-state';
import { SECTION_APPROVAL_LABEL } from './review';

const APPROVAL_TONE: Record<
  SectionApprovalState,
  'neutral' | 'info' | 'positive'
> = {
  draft: 'neutral',
  reviewed: 'info',
  approved: 'positive',
};

export interface SectionControlsProps {
  artifactId: string;
  versionId: string;
  sectionKey: string;
  sectionTitle: string;
  markdown: string;
  approvalState: SectionApprovalState;
  canWrite: boolean;
  /** False when the version is approved or superseded. */
  editable: boolean;
  generationEnabled: boolean;
  generationDisabledReason: string | null;
}

export function SectionControls({
  artifactId,
  versionId,
  sectionKey,
  sectionTitle,
  markdown,
  approvalState,
  canWrite,
  editable,
  generationEnabled,
  generationDisabledReason,
}: SectionControlsProps) {
  const [editing, setEditing] = useState(false);
  const [saveState, saveAction, saving] = useActionState(
    saveSectionAction,
    EMPTY_ARTIFACT_STATE,
  );
  const [, approvalAction, approving] = useActionState(
    setSectionApprovalAction,
    EMPTY_ARTIFACT_STATE,
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Badge tone={APPROVAL_TONE[approvalState]} size="sm">
          {SECTION_APPROVAL_LABEL[approvalState]}
        </Badge>

        {canWrite && editable ? (
          <>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditing((value) => !value)}
            >
              {editing ? 'Cancel' : 'Edit'}
            </Button>

            <SectionGenerateButton
              artifactId={artifactId}
              versionId={versionId}
              sectionKey={sectionKey}
              sectionTitle={sectionTitle}
              hasText={markdown.trim() !== ''}
              enabled={generationEnabled}
              disabledReason={generationDisabledReason}
            />

            <form action={approvalAction} className="inline-flex gap-2">
              <input type="hidden" name="artifactId" value={artifactId} />
              <input type="hidden" name="versionId" value={versionId} />
              <input type="hidden" name="sectionKey" value={sectionKey} />
              <input
                type="hidden"
                name="state"
                value={approvalState === 'approved' ? 'draft' : 'approved'}
              />
              <Button
                type="submit"
                size="sm"
                variant={approvalState === 'approved' ? 'ghost' : 'secondary'}
                loading={approving}
                disabled={markdown.trim() === ''}
              >
                {approvalState === 'approved' ? 'Unapprove' : 'Approve section'}
              </Button>
            </form>
          </>
        ) : null}
      </div>

      {editing ? (
        <form action={saveAction} className="space-y-3">
          <input type="hidden" name="artifactId" value={artifactId} />
          <input type="hidden" name="versionId" value={versionId} />
          <input type="hidden" name="sectionKey" value={sectionKey} />

          <Textarea
            name="markdown"
            defaultValue={markdown}
            rows={18}
            className="font-mono text-xs"
            aria-label={`Markdown for ${sectionTitle}`}
          />

          <p className="text-2xs text-ink-faint">
            Plain markdown. Headings with <code>##</code>, lists with{' '}
            <code>-</code>, tables with pipes. A marker like{' '}
            <code>[[c1]]</code> is a source citation — leave it attached to the
            sentence it belongs to.
          </p>

          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" loading={saving}>
              Save section
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {saveState.message ? (
        <Alert tone={saveState.ok ? 'positive' : 'critical'} live="polite">
          {saveState.message}
        </Alert>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// One-section generation
// ---------------------------------------------------------------------------

interface SectionGenerateButtonProps {
  artifactId: string;
  versionId: string;
  sectionKey: string;
  sectionTitle: string;
  hasText: boolean;
  enabled: boolean;
  disabledReason: string | null;
}

function SectionGenerateButton({
  artifactId,
  versionId,
  sectionKey,
  hasText,
  enabled,
  disabledReason,
}: SectionGenerateButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!enabled) {
    return (
      <span
        className="text-2xs text-ink-faint"
        title={disabledReason ?? undefined}
      >
        Writing unavailable
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2">
      {error ? <span className="text-2xs text-critical">{error}</span> : null}
      <Button
        type="button"
        size="sm"
        variant="secondary"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);

          try {
            const response = await fetch('/api/artifacts/generate', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ artifactId, versionId, sectionKey }),
            });

            const payload = (await response.json()) as {
              ok?: boolean;
              error?: string;
            };

            if (!response.ok || !payload.ok) {
              setError(payload.error ?? 'It did not work. Try again.');
            } else {
              window.location.reload();
            }
          } catch {
            setError('It did not work. Try again.');
          } finally {
            setBusy(false);
          }
        }}
      >
        {hasText ? 'Rewrite' : 'Write this'}
      </Button>
    </span>
  );
}
