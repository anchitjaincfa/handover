'use client';

import { useState } from 'react';

import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
} from '@/components/ui';
import { formatDate } from '@/lib/format';
import {
  CONFLICT_RESOLUTION_LABEL,
  type ConflictCardView,
  type ConflictResolution,
} from '@/features/interview/client';

interface ConflictCardProps {
  conflict: ConflictCardView;
  onResolved?: (conflictId: string) => void;
}

/**
 * The resolution card.
 *
 * Both claims are quoted with their dates, side by side, and nothing is
 * overwritten until the owner picks. "These are two different things" is a
 * first-class answer: it dismisses the contradiction without discarding
 * either value, because a difference of scope or date is not a mistake.
 */
export function ConflictCard({ conflict, onResolved }: ConflictCardProps) {
  const [busy, setBusy] = useState<ConflictResolution | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<ConflictResolution | null>(null);

  async function resolve(resolution: ConflictResolution): Promise<void> {
    setBusy(resolution);
    setError(null);

    try {
      const response = await fetch('/api/interview/conflict', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ conflictId: conflict.id, resolution }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as {
          error?: { message: string };
        };
        setError(payload.error?.message ?? 'That could not be saved.');
        return;
      }

      setDone(resolution);
      onResolved?.(conflict.id);
    } catch {
      setError('That could not be saved. Check your connection.');
    } finally {
      setBusy(null);
    }
  }

  if (done) {
    return (
      <Alert tone="positive" title="Sorted" live="polite">
        {CONFLICT_RESOLUTION_LABEL[done]} — recorded for {conflict.factLabel.toLowerCase()}.
      </Alert>
    );
  }

  return (
    <Card elevation="raised">
      <CardHeader
        title="Two answers disagree"
        description={`${conflict.factLabel} for ${conflict.entityName}`}
        level={3}
      />
      <CardBody>
        <div className="grid gap-3 sm:grid-cols-2">
          <ClaimBlock
            heading="What we had"
            value={conflict.currentDisplay}
            asOf={conflict.currentAsOf}
            quote={conflict.currentQuote}
          />
          <ClaimBlock
            heading="What you just said"
            value={conflict.proposedDisplay}
            asOf={conflict.proposedAsOf}
            quote={conflict.proposedQuote}
          />
        </div>

        <p className="mt-3 text-xs text-ink-muted">
          Nothing changes until you choose. A buyer will find this, so it is
          better sorted now than in diligence.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            loading={busy === 'keep_current'}
            onClick={() => void resolve('keep_current')}
          >
            {CONFLICT_RESOLUTION_LABEL.keep_current}
          </Button>
          <Button
            size="sm"
            variant="primary"
            loading={busy === 'accept_proposed'}
            onClick={() => void resolve('accept_proposed')}
          >
            {CONFLICT_RESOLUTION_LABEL.accept_proposed}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            loading={busy === 'dismiss'}
            onClick={() => void resolve('dismiss')}
          >
            {CONFLICT_RESOLUTION_LABEL.dismiss}
          </Button>
        </div>

        {error ? (
          <Alert className="mt-3" tone="critical" live="assertive">
            {error}
          </Alert>
        ) : null}
      </CardBody>
    </Card>
  );
}

function ClaimBlock({
  heading,
  value,
  asOf,
  quote,
}: {
  heading: string;
  value: string;
  asOf: string | null;
  quote: string | null;
}) {
  return (
    <div className="rounded-md border border-line bg-surface-sunken p-3">
      <p className="text-2xs uppercase tracking-wide text-ink-muted">
        {heading}
      </p>
      <p className="mt-1 text-sm font-medium">{value}</p>
      <p className="mt-0.5 text-2xs text-ink-muted">
        {asOf ? `As of ${formatDate(asOf)}` : 'No date recorded'}
      </p>
      {quote ? (
        <p className="mt-2 border-l-2 border-accent/40 pl-2 text-2xs italic text-ink-muted">
          “{quote.slice(0, 200)}
          {quote.length > 200 ? '…' : ''}”
        </p>
      ) : null}
    </div>
  );
}
