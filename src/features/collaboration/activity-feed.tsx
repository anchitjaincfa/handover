import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Select,
  Timeline,
  type TimelineEntry,
} from '@/components/ui';
import { formatDate, formatDateTime } from '@/lib/format';

import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_LABEL,
  ACTIVITY_WINDOWS,
  ACTIVITY_WINDOW_LABEL,
  type ActivityPage,
} from './activity';

/** GET form — the filters live in the URL, so a feed view is shareable. */
export function ActivityFilterBar({ page }: { page: ActivityPage }) {
  return (
    <form
      method="get"
      data-print="hide"
      className="flex flex-wrap items-end gap-3 rounded-md border border-line bg-surface px-4 py-3"
    >
      <label className="flex min-w-44 flex-1 flex-col gap-1">
        <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
          Show
        </span>
        <Select
          name="category"
          size="sm"
          defaultValue={page.filters.category}
          options={ACTIVITY_CATEGORIES.map((value) => ({
            value,
            label: ACTIVITY_CATEGORY_LABEL[value],
          }))}
        />
      </label>

      <label className="flex min-w-40 flex-1 flex-col gap-1">
        <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
          When
        </span>
        <Select
          name="window"
          size="sm"
          defaultValue={page.filters.window}
          options={ACTIVITY_WINDOWS.map((value) => ({
            value,
            label: ACTIVITY_WINDOW_LABEL[value],
          }))}
        />
      </label>

      <label className="flex min-w-44 flex-1 flex-col gap-1">
        <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
          Who
        </span>
        <Select
          name="actor"
          size="sm"
          defaultValue={page.filters.actorUserId ?? 'all'}
          options={[
            { value: 'all', label: 'Anyone' },
            ...page.people.map((person) => ({
              value: person.userId,
              label: person.displayName,
            })),
          ]}
        />
      </label>

      <Button type="submit" variant="secondary" size="sm">
        Apply
      </Button>
    </form>
  );
}

function groupByDay(page: ActivityPage) {
  const groups = new Map<string, TimelineEntry[]>();

  for (const entry of page.entries) {
    const day = entry.occurredAt.slice(0, 10);
    const list = groups.get(day) ?? [];

    list.push({
      id: entry.id,
      timestamp: formatDateTime(entry.occurredAt),
      title: entry.title,
      description: entry.detail ?? undefined,
      actor: entry.actorName,
      tone: entry.tone,
      aside: <Badge tone="neutral">{entry.eventType}</Badge>,
    });

    groups.set(day, list);
  }

  return [...groups.entries()];
}

export function ActivityFeed({ page }: { page: ActivityPage }) {
  if (page.entries.length === 0) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            bare
            title="Nothing recorded in this window"
            description="Every answer, comment, completed job, generated document and share link appears here with who did it and when. Widen the date range, or start an interview sitting to put the first entry on the record."
          />
        </CardBody>
      </Card>
    );
  }

  const groups = groupByDay(page);

  return (
    <div className="space-y-6">
      {page.truncated ? (
        <Alert tone="info">
          Showing the most recent {page.totalShown} entries. Narrow the filters
          to see further back.
        </Alert>
      ) : null}

      {groups.map(([day, entries]) => (
        <Card key={day}>
          <CardHeader
            title={formatDate(day, 'long')}
            level={3}
            actions={
              <span className="text-xs text-ink-muted">
                {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
              </span>
            }
          />
          <CardBody>
            <Timeline entries={entries} />
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
