import type { ReactNode } from 'react';

import { Avatar, cx } from '@/components/ui';

export interface OrgSummary {
  id: string;
  slug: string;
  name: string;
  /** Shown under the name: the member's role, or "Demo". */
  caption?: string;
}

export interface OrgSwitcherProps {
  /** The organization currently in context. `null` before one is chosen. */
  current: OrgSummary | null;
  /**
   * SLOT. The shell does not know how switching works — membership loading,
   * advisor-linked orgs, and the create-org flow all belong to feature agents.
   * Pass a menu, a dialog trigger, or a `<Link>`; it renders to the right of
   * the current organization.
   */
  action?: ReactNode;
  className?: string;
}

/**
 * The organization identity block at the top of the sidebar. Deliberately a
 * slot rather than a working switcher: whoever owns membership owns the menu.
 * With no `action` it degrades to a read-only identity block, which is the
 * correct rendering for a single-org owner and for the public demo.
 */
export function OrgSwitcher({ current, action, className }: OrgSwitcherProps) {
  return (
    <div
      className={cx(
        'flex items-center gap-2.5 rounded-md border border-line bg-surface px-2.5 py-2',
        className,
      )}
    >
      <Avatar
        name={current?.name ?? 'No organization'}
        shape="square"
        size="md"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink-strong">
          {current?.name ?? 'No organization'}
        </p>
        <p className="truncate text-2xs text-ink-faint">
          {current?.caption ?? 'Choose an organization to continue'}
        </p>
      </div>

      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
