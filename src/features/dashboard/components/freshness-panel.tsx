import Link from 'next/link';

import {
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
} from '@/components/ui';
import { formatDate } from '@/lib/format';

import type { FreshnessSubject } from '../model';
import { countNeedingAttention, readFreshness } from '../staleness';

const LEVEL_LABEL = {
  fresh: 'Current',
  aging: 'Getting old',
  stale: 'Out of date',
  unknown: 'Never updated',
} as const;

/**
 * Staleness warnings, computed on read.
 *
 * There is no cron in this system. Age is derived from `updated_at` at render
 * time, so this panel can never disagree with the record it describes.
 */
export function FreshnessPanel({
  subjects,
  now,
  className,
}: {
  subjects: readonly FreshnessSubject[];
  /** Injected so a page renders deterministically. Defaults to now. */
  now?: Date;
  className?: string;
}) {
  const readings = readFreshness(subjects, now ?? new Date());
  const needsAttention = countNeedingAttention(readings);

  return (
    <Card className={className}>
      <CardHeader
        title="What needs refreshing"
        description="Checked every time this page loads, against the date each record was last touched."
        actions={
          needsAttention > 0 ? (
            <Badge tone="caution" dot>
              {needsAttention} out of date
            </Badge>
          ) : (
            <Badge tone="positive" dot>
              All current
            </Badge>
          )
        }
      />

      <CardBody padding={readings.length > 0 ? 'none' : 'default'}>
        {readings.length === 0 ? (
          <EmptyState
            bare
            size="sm"
            title="Nothing to watch yet"
            description="Once there are financial statements, customer records, licences and generated documents in the file, Handover tracks how old each one is and tells you before a buyer does."
          />
        ) : (
          <ul className="divide-y divide-line">
            {readings.map((reading) => (
              <li
                key={reading.id}
                className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-5 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm text-ink-strong">
                    {reading.href ? (
                      <Link href={reading.href} className="hover:underline">
                        {reading.label}
                      </Link>
                    ) : (
                      reading.label
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {reading.kind} · {reading.staleness.message}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <Badge tone={reading.staleness.tone}>
                    {LEVEL_LABEL[reading.staleness.level]}
                  </Badge>
                  <p className="mt-1 text-2xs text-ink-faint">
                    {reading.updatedAt
                      ? formatDate(reading.updatedAt, 'medium')
                      : 'No date on file'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardBody>

      <CardFooter>
        <span>
          Nothing in Handover is marked stale by a background job. Age is worked
          out when you open the page.
        </span>
      </CardFooter>
    </Card>
  );
}
