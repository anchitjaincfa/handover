import type { HTMLAttributes } from 'react';

import { cx } from './cx';

/**
 * Content that exists only on paper — page footers, full disclaimers, the
 * expanded provenance appendix on a printed artifact.
 *
 * `globals.css` flips `[data-print="only"]` to `display: revert` inside the
 * print media query, so this stays out of the screen render entirely.
 */
export function PrintOnly({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} data-print="only" className={cx('hidden', className)}>
      {children}
    </div>
  );
}

/** Content that must not print — toolbars, filters, share controls. */
export function ScreenOnly({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} data-print="hide" className={className}>
      {children}
    </div>
  );
}

/** Inline variants, for use inside a paragraph or a table cell. */
export function PrintOnlyInline({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span {...rest} data-print="only" className={cx('hidden', className)}>
      {children}
    </span>
  );
}

export function ScreenOnlyInline({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span {...rest} data-print="hide" className={className}>
      {children}
    </span>
  );
}

/** A hard page break before this element when printing. */
export function PageBreak() {
  return (
    <div
      aria-hidden="true"
      className="hidden"
      style={{ breakBefore: 'page', pageBreakBefore: 'always' }}
      data-print="only"
    />
  );
}
