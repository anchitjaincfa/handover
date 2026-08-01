import Link from 'next/link';

import { Badge, Card, CardBody, CardHeader, EmptyState } from '@/components/ui';
import { domainLabel } from '@/features/collaboration';
import { formatDate, formatMoneyRange, formatNumber } from '@/lib/format';

import {
  BOARD_COLUMNS,
  WORK_STATUS_LABEL,
  WORK_TYPE_LABEL,
  WORK_TYPE_TONE,
  severityLabel,
  severityTone,
} from './copy';
import type { WorkItemRecord } from './types';

/**
 * The board is the same rows as the list, grouped by status. Moving a card is
 * a status change on the item detail page — deliberately not drag-and-drop,
 * which does not survive a phone or a printed page.
 */
export function WorkBoard({
  items,
  canSeeMoney,
}: {
  items: readonly WorkItemRecord[];
  canSeeMoney: boolean;
}) {
  if (items.length === 0) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="The board is empty"
            description="Jobs appear here as the interview finds gaps, as evidence goes stale, and as buyer objections are generated. Clear your filters if you expected to see something."
          />
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="scroll-x">
      <div className="grid min-w-[52rem] grid-cols-4 gap-4">
        {BOARD_COLUMNS.map((status) => {
          const column = items.filter((item) => item.status === status);

          return (
            <Card key={status} className="flex flex-col">
              <CardHeader
                title={WORK_STATUS_LABEL[status]}
                level={3}
                actions={
                  <span className="text-xs text-ink-muted">
                    {formatNumber(column.length)}
                  </span>
                }
              />
              <CardBody className="space-y-3">
                {column.length === 0 ? (
                  <p className="py-4 text-center text-xs text-ink-muted">
                    Nothing here.
                  </p>
                ) : (
                  column.map((item) => (
                    <BoardCard
                      key={item.id}
                      item={item}
                      canSeeMoney={canSeeMoney}
                    />
                  ))
                )}
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function BoardCard({
  item,
  canSeeMoney,
}: {
  item: WorkItemRecord;
  canSeeMoney: boolean;
}) {
  return (
    <Link
      href={`/work/${item.id}`}
      className="block rounded-md border border-line bg-surface px-3 py-2.5 transition-colors hover:border-line-strong"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={severityTone(item.priority)}>
          {severityLabel(item.priority)}
        </Badge>
        <Badge tone={WORK_TYPE_TONE[item.workType]}>
          {WORK_TYPE_LABEL[item.workType]}
        </Badge>
      </div>

      <p className="mt-2 text-sm font-medium text-ink-strong">{item.title}</p>

      <p className="mt-1 text-xs text-ink-muted">
        {domainLabel(item.domain)}
        {item.assigneeName ? ` · ${item.assigneeName}` : ' · nobody yet'}
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-2xs">
        <span className={item.overdue ? 'text-critical' : 'text-ink-faint'}>
          {item.dueDate ? formatDate(item.dueDate) : 'No date'}
        </span>
        <span className="text-ink-faint" data-numeric="">
          {canSeeMoney
            ? formatMoneyRange(item.impactLow, item.impactHigh, {
                compact: true,
                fallback: '',
              })
            : ''}
          {item.scoreLift !== null
            ? ` +${formatNumber(item.scoreLift, { decimals: 1 })} pts`
            : ''}
        </span>
      </div>
    </Link>
  );
}
