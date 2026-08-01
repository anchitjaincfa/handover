import type { ReactNode } from 'react';

import { cx } from './cx';

export interface TooltipProps {
  /** The tooltip text. Keep it to one short sentence. */
  content: ReactNode;
  children: ReactNode;
  side?: 'top' | 'bottom';
  align?: 'start' | 'center' | 'end';
  className?: string;
  /** Width cap for the bubble. */
  width?: number;
}

/**
 * CSS-only tooltip: shows on hover and on keyboard focus, no JavaScript, so it
 * works in a Server Component. The trigger is a `<span tabindex=0>` carrying
 * `aria-describedby`, which is what actually announces the content — the
 * visual bubble is decorative.
 *
 * For anything longer than a sentence use `ProvenanceQuote` or a `Drawer`.
 */
export function Tooltip({
  content,
  children,
  side = 'top',
  align = 'center',
  width = 260,
  className,
}: TooltipProps) {
  return (
    <span className={cx('group/tt relative inline-flex', className)}>
      <span tabIndex={0} className="inline-flex cursor-help items-center">
        {children}
      </span>

      <span
        role="tooltip"
        className={cx(
          'pointer-events-none absolute z-50 hidden w-max rounded-md border border-line bg-surface-raised px-2.5 py-1.5',
          'text-xs leading-snug text-ink shadow-raised',
          'group-hover/tt:block group-focus-within/tt:block',
          side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
          align === 'start'
            ? 'left-0'
            : align === 'end'
              ? 'right-0'
              : 'left-1/2 -translate-x-1/2',
        )}
        style={{ maxWidth: width }}
      >
        {content}
      </span>
    </span>
  );
}

/**
 * The small circled question mark that opens a definition. Every unfamiliar
 * term in this product ("SDE", "add-back", "HHI") should carry one.
 */
export function InfoHint({
  label,
  children,
  side = 'top',
}: {
  /** What the hint is about, for screen readers: "What is SDE?". */
  label: string;
  children: ReactNode;
  side?: 'top' | 'bottom';
}) {
  return (
    <Tooltip content={children} side={side}>
      <span
        aria-label={label}
        className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-line-strong text-[9px] leading-none font-semibold text-ink-faint"
      >
        ?
      </span>
    </Tooltip>
  );
}
