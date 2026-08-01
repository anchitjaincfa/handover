import type {
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';

import { cx } from './cx';

/**
 * Wide tables never make the page scroll sideways. `Table` always ships inside
 * its own `overflow-x:auto` container, and that container is unwrapped for
 * print so nothing is clipped on paper.
 */
export interface TableProps extends TableHTMLAttributes<HTMLTableElement> {
  /** Accessible caption. Visually hidden unless `showCaption`. */
  caption?: ReactNode;
  showCaption?: boolean;
  density?: 'compact' | 'default' | 'roomy';
  /** Sticky header when the table scrolls inside a fixed-height parent. */
  stickyHeader?: boolean;
  /** Classes for the scroll wrapper. */
  wrapperClassName?: string;
}

export function Table({
  caption,
  showCaption = false,
  density = 'default',
  stickyHeader = false,
  wrapperClassName,
  className,
  children,
  ...rest
}: TableProps) {
  return (
    <div className={cx('scroll-x -mx-px', wrapperClassName)}>
      <table
        {...rest}
        data-density={density}
        data-sticky-header={stickyHeader ? '' : undefined}
        className={cx('w-full border-collapse text-left text-sm', className)}
      >
        {caption ? (
          <caption
            className={cx(
              'px-4 pb-2 text-left text-xs text-ink-muted',
              !showCaption && 'sr-only',
            )}
          >
            {caption}
          </caption>
        ) : null}
        {children}
      </table>
    </div>
  );
}

export function THead({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      {...rest}
      className={cx('border-b border-line bg-surface-sunken', className)}
    >
      {children}
    </thead>
  );
}

export function TBody({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody {...rest} className={cx('divide-y divide-line', className)}>
      {children}
    </tbody>
  );
}

export function TFoot({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tfoot
      {...rest}
      className={cx(
        'border-t border-line-strong bg-surface-sunken font-medium',
        className,
      )}
    >
      {children}
    </tfoot>
  );
}

export interface TrProps extends HTMLAttributes<HTMLTableRowElement> {
  /** Draws attention without colour-coding a whole row. */
  emphasis?: boolean;
}

export function Tr({ emphasis = false, className, children, ...rest }: TrProps) {
  return (
    <tr
      {...rest}
      className={cx(
        'transition-colors',
        emphasis ? 'bg-surface-sunken' : 'hover:bg-surface-sunken/60',
        className,
      )}
    >
      {children}
    </tr>
  );
}

export type CellAlign = 'left' | 'right' | 'center';

const ALIGN: Record<CellAlign, string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
};

const PADDING = 'px-4 py-2.5';

export interface ThProps extends ThHTMLAttributes<HTMLTableCellElement> {
  align?: CellAlign;
  /** Right-align and use tabular numerals — every numeric column should. */
  numeric?: boolean;
  /** Reflects the current sort so the header can render an affordance. */
  sort?: 'asc' | 'desc' | 'none';
  width?: string | number;
}

export function Th({
  align,
  numeric = false,
  sort,
  width,
  className,
  style,
  children,
  scope = 'col',
  ...rest
}: ThProps) {
  const resolved = align ?? (numeric ? 'right' : 'left');

  return (
    <th
      {...rest}
      scope={scope}
      style={{ width, ...style }}
      aria-sort={
        sort === 'asc'
          ? 'ascending'
          : sort === 'desc'
            ? 'descending'
            : sort === 'none'
              ? 'none'
              : undefined
      }
      className={cx(
        PADDING,
        ALIGN[resolved],
        'text-2xs font-semibold tracking-wide whitespace-nowrap text-ink-muted uppercase',
        '[[data-sticky-header]_&]:sticky [[data-sticky-header]_&]:top-0 [[data-sticky-header]_&]:z-10 [[data-sticky-header]_&]:bg-surface-sunken',
        numeric && 'tabular-nums',
        className,
      )}
    >
      {children}
    </th>
  );
}

export interface TdProps extends TdHTMLAttributes<HTMLTableCellElement> {
  align?: CellAlign;
  numeric?: boolean;
  /** Quieter text for secondary columns. */
  muted?: boolean;
  /** Prevents wrapping — use for dates, money, and short codes. */
  nowrap?: boolean;
}

export function Td({
  align,
  numeric = false,
  muted = false,
  nowrap = false,
  className,
  children,
  ...rest
}: TdProps) {
  const resolved = align ?? (numeric ? 'right' : 'left');

  return (
    <td
      {...rest}
      data-numeric={numeric ? '' : undefined}
      className={cx(
        PADDING,
        ALIGN[resolved],
        'align-top',
        numeric && 'tabular-nums',
        muted ? 'text-ink-muted' : 'text-ink',
        nowrap && 'whitespace-nowrap',
        className,
      )}
    >
      {children}
    </td>
  );
}

/** A row header cell (`scope="row"`) for the leftmost identifying column. */
export function ThRow({
  className,
  children,
  ...rest
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      {...rest}
      scope="row"
      className={cx(
        PADDING,
        'text-left align-top text-sm font-medium text-ink-strong',
        className,
      )}
    >
      {children}
    </th>
  );
}

/** A full-width row explaining why a table has nothing in it. */
export function TableEmptyRow({
  colSpan,
  children,
}: {
  colSpan: number;
  children: ReactNode;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-4 py-10 text-center text-sm text-ink-muted"
      >
        {children}
      </td>
    </tr>
  );
}
