'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { Alert, Button } from '@/components/ui';

interface StartInterviewButtonsProps {
  hasLiveSession: boolean;
  liveSessionId: string | null;
}

/**
 * Starting a sitting is a write, so it goes through the API route rather than
 * a link. The refresh option creates a shorter session that only revisits the
 * things that drift: staff, prices, top customers, revenue and new risks.
 */
export function StartInterviewButtons({
  hasLiveSession,
  liveSessionId,
}: StartInterviewButtonsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(kind: 'exit_interview' | 'refresh') {
    setBusy(true);
    setError(null);

    try {
      const response = await fetch('/api/interview/session', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind }),
      });

      const payload = (await response.json()) as {
        session?: { id: string };
        error?: { message: string };
      };

      if (!response.ok || !payload.session) {
        setError(
          payload.error?.message ?? 'The interview could not be started.',
        );
        return;
      }

      const sessionId = payload.session.id;
      startTransition(() => router.push(`/interview/${sessionId}`));
    } catch {
      setError('The interview could not be started. Check your connection.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2">
      <div className="flex flex-wrap gap-2">
        {hasLiveSession && liveSessionId ? (
          <Button
            variant="primary"
            onClick={() =>
              startTransition(() => router.push(`/interview/${liveSessionId}`))
            }
            loading={pending}
          >
            Carry on where you left off
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={() => void start('exit_interview')}
            loading={busy || pending}
          >
            Start the interview
          </Button>
        )}

        <Button
          variant="secondary"
          onClick={() => void start('refresh')}
          loading={busy}
        >
          Short check-in instead
        </Button>
      </div>

      {error ? (
        <Alert tone="critical" live="assertive">
          {error}
        </Alert>
      ) : null}
    </div>
  );
}
