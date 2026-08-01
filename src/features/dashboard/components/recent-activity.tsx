import Link from 'next/link';

import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  Timeline,
} from '@/components/ui';
import { formatDateTime } from '@/lib/format';

import type { DashboardActivityEntry } from '../model';

export function RecentActivity({
  entries,
  activityHref,
  limit = 8,
  className,
}: {
  entries: readonly DashboardActivityEntry[];
  activityHref: string;
  limit?: number;
  className?: string;
}) {
  const shown = entries.slice(0, limit);

  return (
    <Card className={className}>
      <CardHeader
        title="Recent activity"
        description="Everything that changed the file, and who changed it."
      />

      <CardBody>
        {shown.length === 0 ? (
          <EmptyState
            bare
            size="sm"
            title="Nothing has happened yet"
            description="Answers, uploaded documents, resolved conflicts, generated documents and score recalculations all appear here as they happen."
          />
        ) : (
          <Timeline
            entries={shown.map((entry) => ({
              id: entry.id,
              timestamp: formatDateTime(entry.occurredAt),
              title: entry.title,
              description: entry.description ?? undefined,
              actor: entry.actor ?? undefined,
              tone: entry.tone,
            }))}
          />
        )}
      </CardBody>

      <CardFooter>
        <span>Newest first.</span>
        <Link
          href={activityHref}
          className="font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
        >
          Full activity log
        </Link>
      </CardFooter>
    </Card>
  );
}
