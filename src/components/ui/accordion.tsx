import type { HTMLAttributes, ReactNode } from 'react';

import { cx } from './cx';

/**
 * Built on native `<details>`/`<summary>`, so it works in a Server Component,
 * survives no-JS, is keyboard accessible for free, and — importantly for this
 * product — expands automatically when the user prints or uses find-in-page
 * (`hidden="until-found"` semantics in supporting browsers).
 */

export interface AccordionItemProps
  extends Omit<HTMLAttributes<HTMLDetailsElement>, 'title'> {
  title: ReactNode;
  /** Secondary line under the title, always visible. */
  description?: ReactNode;
  /** Right-aligned summary content — a Badge, a figure, a count. */
  aside?: ReactNode;
  defaultOpen?: boolean;
  /**
   * Shared name makes a group behave as an exclusive accordion (only one open
   * at a time) using the native `name` attribute. Optional.
   */
  group?: string;
  children: ReactNode;
}

export function AccordionItem({
  title,
  description,
  aside,
  defaultOpen = false,
  group,
  className,
  children,
  ...rest
}: AccordionItemProps) {
  return (
    <details
      {...rest}
      name={group}
      open={defaultOpen}
      className={cx('group border-b border-line last:border-b-0', className)}
    >
      <summary
        className={cx(
          'flex cursor-pointer list-none items-center justify-between gap-4 px-1 py-3.5',
          'marker:hidden [&::-webkit-details-marker]:hidden',
          'hover:text-ink-strong',
        )}
      >
        <span className="flex min-w-0 items-start gap-2.5">
          <Chevron />
          <span className="min-w-0">
            <span className="block text-sm font-medium text-ink-strong">
              {title}
            </span>
            {description ? (
              <span className="mt-0.5 block text-xs text-ink-muted">
                {description}
              </span>
            ) : null}
          </span>
        </span>
        {aside ? (
          <span className="shrink-0 text-xs text-ink-muted">{aside}</span>
        ) : null}
      </summary>

      <div className="pt-1 pb-4 pl-[1.6rem] text-sm text-ink">{children}</div>
    </details>
  );
}

export function Accordion({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx('divide-y divide-line', className)}>
      {children}
    </div>
  );
}

function Chevron() {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      className="mt-1 h-3 w-3 shrink-0 text-ink-faint transition-transform duration-150 group-open:rotate-90"
      fill="none"
    >
      <path
        d="M4.5 2.5 8 6l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
