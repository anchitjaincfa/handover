import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ProgressBar,
  Stack,
  type Tone,
} from '@/components/ui';
import { formatRatioAsPct } from '@/lib/format';

import type { CoverageContribution } from '../types';

/**
 * What this step fills in.
 *
 * Every number here is read back out of `er_fact` after the save, so it
 * reports what the database holds rather than what the form believes it sent.
 * Declared unknowns are shown separately and never counted as coverage —
 * merging the two would reward guessing and punish an honest "I don't know",
 * which is exactly the failure this product exists to avoid.
 */
export interface CoveragePanelProps {
  contributions: readonly CoverageContribution[];
  title?: string;
  description?: string;
}

function toneFor(coverage: number): Tone {
  if (coverage >= 0.999) return 'positive';
  if (coverage > 0) return 'caution';
  return 'neutral';
}

export function CoveragePanel({
  contributions,
  title = 'What this fills in',
  description = 'The questions a buyer or a lender will ask, and how many of them you can already answer.',
}: CoveragePanelProps) {
  return (
    <Card>
      <CardHeader title={title} description={description} level={2} />

      <CardBody>
        {contributions.length === 0 ? (
          <EmptyState
            bare
            size="sm"
            title="Nothing recorded here yet"
            description="Once you answer the questions on this page, the buyer requirements they satisfy will be listed here with how far along each one is."
          />
        ) : (
          <Stack gap="md">
            {contributions.map((entry) => (
              <div key={entry.intentKey}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="measure text-sm text-ink">{entry.label}</p>

                  {entry.importance >= 5 ? (
                    <Badge tone="critical">Deal-critical</Badge>
                  ) : entry.importance >= 4 ? (
                    <Badge tone="caution">Moves the price</Badge>
                  ) : (
                    <Badge>Standard diligence</Badge>
                  )}
                </div>

                <div className="mt-2">
                  <ProgressBar
                    value={entry.coverage * 100}
                    tone={toneFor(entry.coverage)}
                    label={`${entry.label}: ${entry.known} of ${entry.requiredKeys.length} answered`}
                    valueLabel={
                      <span className="text-xs text-ink-muted">
                        {entry.known} of {entry.requiredKeys.length} —{' '}
                        {formatRatioAsPct(entry.coverage)}
                      </span>
                    }
                  />
                </div>

                {entry.declaredUnknown > 0 ? (
                  <p className="mt-1 text-xs text-ink-muted">
                    {entry.declaredUnknown} recorded as something you do not
                    know yet. That is a finding on your list, not a blank.
                  </p>
                ) : null}
              </div>
            ))}

            <p className="text-xs text-ink-faint">
              This is evidence completeness — how much we know. It is kept
              separate from your readiness score, which is how sellable the
              business is. Answering more questions never inflates the score on
              its own.
            </p>
          </Stack>
        )}
      </CardBody>
    </Card>
  );
}
