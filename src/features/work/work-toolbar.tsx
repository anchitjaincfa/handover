import Link from 'next/link';

import { Button, Select, buttonClasses } from '@/components/ui';
import { WORK_ITEM_TYPE } from '@/contracts/domain';
import type { OrgPerson } from '@/features/collaboration';

import {
  HORIZON_LABEL,
  HORIZON_ORDER,
  SEVERITY_LABEL,
  WORK_STATUS_LABEL,
  WORK_TYPE_LABEL,
} from './copy';
import { workFiltersToQuery } from './queries';
import { WORK_SORT_LABEL, WORK_SORTS, type WorkFilters } from './types';

/**
 * A GET form, so every filtered view is a URL the owner can bookmark or send
 * to their CPA. No client JavaScript is involved.
 */
export function WorkToolbar({
  filters,
  people,
  basePath,
}: {
  filters: WorkFilters;
  people: readonly OrgPerson[];
  basePath: string;
}) {
  const otherView = filters.view === 'list' ? 'board' : 'list';
  const otherViewHref = `${basePath}${workFiltersToQuery({
    ...filters,
    view: otherView,
  })}`;

  return (
    <form
      method="get"
      action={basePath}
      data-print="hide"
      className="space-y-3 rounded-md border border-line bg-surface px-4 py-3"
    >
      <input type="hidden" name="view" value={filters.view} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <FilterField label="Kind of job">
          <Select
            name="type"
            size="sm"
            defaultValue={filters.type}
            options={[
              { value: 'all', label: 'Every kind' },
              ...Object.values(WORK_ITEM_TYPE).map((value) => ({
                value,
                label: WORK_TYPE_LABEL[value],
              })),
            ]}
          />
        </FilterField>

        <FilterField label="How serious">
          <Select
            name="severity"
            size="sm"
            defaultValue={
              filters.severity === 'all' ? 'all' : String(filters.severity)
            }
            options={[
              { value: 'all', label: 'Any level' },
              ...[1, 2, 3, 4, 5].map((value) => ({
                value: String(value),
                label: SEVERITY_LABEL[value],
              })),
            ]}
          />
        </FilterField>

        <FilterField label="Who owns it">
          <Select
            name="owner"
            size="sm"
            defaultValue={filters.owner}
            options={[
              { value: 'all', label: 'Anyone' },
              { value: 'unassigned', label: 'Nobody yet' },
              ...people.map((person) => ({
                value: person.userId,
                label: person.displayName,
              })),
            ]}
          />
        </FilterField>

        <FilterField label="Timeframe">
          <Select
            name="horizon"
            size="sm"
            defaultValue={filters.horizon}
            options={[
              { value: 'all', label: 'Any timeframe' },
              ...HORIZON_ORDER.map((value) => ({
                value,
                label: HORIZON_LABEL[value],
              })),
            ]}
          />
        </FilterField>

        <FilterField label="Status">
          <Select
            name="status"
            size="sm"
            defaultValue={filters.status}
            options={[
              { value: 'open_only', label: 'Everything still to do' },
              { value: 'all', label: 'Including done and set aside' },
              { value: 'open', label: WORK_STATUS_LABEL.open },
              { value: 'in_progress', label: WORK_STATUS_LABEL.in_progress },
              { value: 'blocked', label: WORK_STATUS_LABEL.blocked },
              { value: 'done', label: WORK_STATUS_LABEL.done },
              { value: 'dismissed', label: WORK_STATUS_LABEL.dismissed },
            ]}
          />
        </FilterField>

        <FilterField label="Order">
          <Select
            name="sort"
            size="sm"
            defaultValue={filters.sort}
            options={WORK_SORTS.map((value) => ({
              value,
              label: WORK_SORT_LABEL[value],
            }))}
          />
        </FilterField>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button type="submit" variant="secondary" size="sm">
            Apply
          </Button>
          <Link
            href={basePath}
            className={buttonClasses({ variant: 'ghost', size: 'sm' })}
          >
            Clear
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={otherViewHref}
            className={buttonClasses({ variant: 'ghost', size: 'sm' })}
          >
            {otherView === 'board' ? 'Board view' : 'List view'}
          </Link>
          <Link
            href="/work/action-plan"
            className={buttonClasses({ variant: 'ghost', size: 'sm' })}
          >
            Printable action plan
          </Link>
        </div>
      </div>
    </form>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
        {label}
      </span>
      {children}
    </label>
  );
}
