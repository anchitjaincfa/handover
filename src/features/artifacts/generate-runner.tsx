'use client';

/**
 * "Write the whole thing."
 *
 * The loop lives in the browser, and each iteration is its own authenticated
 * POST that writes one section and commits it before returning. That is what
 * makes generation user-request-bound: there is no job, nothing runs after the
 * owner closes the tab, and a failure halfway through leaves every section
 * written so far safely on disk.
 */

import { useState } from 'react';

import { Alert, Button, ProgressBar } from '@/components/ui';

interface SectionTarget {
  key: string;
  title: string;
  hasText: boolean;
}

export interface GenerateRunnerProps {
  artifactId: string;
  versionId: string;
  sections: readonly SectionTarget[];
  enabled: boolean;
  disabledReason: string | null;
  personaId?: string | null;
  subjectEntityId?: string | null;
}

type RunState =
  | { phase: 'idle' }
  | { phase: 'running'; done: number; total: number; current: string }
  | { phase: 'finished'; written: number; failed: string[] };

export function GenerateRunner({
  artifactId,
  versionId,
  sections,
  enabled,
  disabledReason,
  personaId = null,
  subjectEntityId = null,
}: GenerateRunnerProps) {
  const [state, setState] = useState<RunState>({ phase: 'idle' });

  const outstanding = sections.filter((section) => !section.hasText);

  if (!enabled) {
    return (
      <Alert tone="neutral" title="Writing is turned off">
        {disabledReason ??
          'Saved versions still open, print and share exactly as they are.'}
      </Alert>
    );
  }

  const run = async (targets: readonly SectionTarget[]) => {
    if (targets.length === 0) return;

    const failed: string[] = [];
    let written = 0;

    for (const [index, section] of targets.entries()) {
      setState({
        phase: 'running',
        done: index,
        total: targets.length,
        current: section.title,
      });

      try {
        const response = await fetch('/api/artifacts/generate', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            artifactId,
            versionId,
            sectionKey: section.key,
            personaId,
            subjectEntityId,
          }),
        });

        const payload = (await response.json()) as { ok?: boolean };

        if (response.ok && payload.ok) written += 1;
        else failed.push(section.title);
      } catch {
        failed.push(section.title);
      }
    }

    setState({ phase: 'finished', written, failed });

    if (written > 0) window.location.reload();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={() => void run(outstanding)}
          disabled={state.phase === 'running' || outstanding.length === 0}
          loading={state.phase === 'running'}
        >
          {outstanding.length === 0
            ? 'Every section is written'
            : `Write the ${outstanding.length} remaining section${outstanding.length === 1 ? '' : 's'}`}
        </Button>

        {sections.length > outstanding.length ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => void run(sections)}
            disabled={state.phase === 'running'}
          >
            Rewrite everything
          </Button>
        ) : null}
      </div>

      {state.phase === 'running' ? (
        <div className="space-y-2">
          <ProgressBar
            value={(state.done / state.total) * 100}
            label={`Writing ${state.current}`}
          />
          <p className="text-2xs text-ink-muted" aria-live="polite">
            Section {state.done + 1} of {state.total}. Each one is saved as it
            finishes, so nothing is lost if you have to stop. Leave this page
            open.
          </p>
        </div>
      ) : null}

      {state.phase === 'finished' && state.failed.length > 0 ? (
        <Alert tone="caution" title="Some sections did not come back">
          {state.failed.join(', ')}. Everything else was saved. Try those again
          on their own.
        </Alert>
      ) : null}
    </div>
  );
}
