'use client';

import {
  useCallback,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { cx } from './cx';

export interface TabItem {
  id: string;
  label: ReactNode;
  /** Optional right-hand count, e.g. number of open conflicts. */
  badge?: ReactNode;
  disabled?: boolean;
  content: ReactNode;
}

export interface TabsProps {
  items: readonly TabItem[];
  /** Uncontrolled initial tab. Defaults to the first enabled tab. */
  defaultTabId?: string;
  /** Controlled selection. Supply `onChange` alongside it. */
  tabId?: string;
  onChange?: (tabId: string) => void;
  /** `line` for page-level sections, `enclosed` inside a card. */
  variant?: 'line' | 'enclosed';
  /** Accessible name for the tablist. */
  label: string;
  className?: string;
  panelClassName?: string;
}

/**
 * Roving-tabindex tabs following the WAI-ARIA authoring pattern:
 * arrows move, Home/End jump, only the active tab is in the tab order.
 * Panels are mounted only when selected — a hidden pillar chart should not
 * cost layout on first paint.
 */
export function Tabs({
  items,
  defaultTabId,
  tabId,
  onChange,
  variant = 'line',
  label,
  className,
  panelClassName,
}: TabsProps) {
  const baseId = useId();
  const enabled = items.filter((item) => !item.disabled);
  const fallback = defaultTabId ?? enabled[0]?.id ?? items[0]?.id ?? '';
  const [internalId, setInternalId] = useState(fallback);
  const listRef = useRef<HTMLDivElement>(null);

  const activeId = tabId ?? internalId;
  const active = items.find((item) => item.id === activeId) ?? items[0];

  const select = useCallback(
    (next: string) => {
      if (tabId === undefined) setInternalId(next);
      onChange?.(next);
    },
    [onChange, tabId],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(event.key)) return;

    event.preventDefault();

    const order = items.filter((item) => !item.disabled);
    const current = order.findIndex((item) => item.id === activeId);

    let nextIndex = current;
    if (event.key === 'ArrowLeft') nextIndex = (current - 1 + order.length) % order.length;
    if (event.key === 'ArrowRight') nextIndex = (current + 1) % order.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = order.length - 1;

    const next = order[nextIndex];
    if (!next) return;

    select(next.id);
    listRef.current
      ?.querySelector<HTMLButtonElement>(`#${CSS.escape(`${baseId}-tab-${next.id}`)}`)
      ?.focus();
  };

  return (
    <div className={className}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className={cx(
          'flex items-stretch gap-1 overflow-x-auto',
          variant === 'line'
            ? 'border-b border-line'
            : 'rounded-md border border-line bg-surface-sunken p-1',
        )}
      >
        {items.map((item) => {
          const selected = item.id === activeId;

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-controls={`${baseId}-panel-${item.id}`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              disabled={item.disabled}
              onClick={() => select(item.id)}
              className={cx(
                'inline-flex items-center gap-2 whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors',
                'disabled:cursor-not-allowed disabled:opacity-45',
                variant === 'line'
                  ? selected
                    ? '-mb-px border-b-2 border-accent text-ink-strong'
                    : '-mb-px border-b-2 border-transparent text-ink-muted hover:text-ink'
                  : selected
                    ? 'rounded-sm bg-surface text-ink-strong shadow-card'
                    : 'rounded-sm text-ink-muted hover:text-ink',
              )}
            >
              {item.label}
              {item.badge}
            </button>
          );
        })}
      </div>

      {active ? (
        <div
          role="tabpanel"
          id={`${baseId}-panel-${active.id}`}
          aria-labelledby={`${baseId}-tab-${active.id}`}
          tabIndex={0}
          className={cx('pt-4 focus-visible:outline-none', panelClassName)}
        >
          {active.content}
        </div>
      ) : null}
    </div>
  );
}
