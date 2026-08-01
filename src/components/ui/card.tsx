import type { ElementType, HTMLAttributes, ReactNode } from 'react';

import { cx } from './cx';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** `flat` for lists of many cards, `raised` for a single focal card. */
  elevation?: 'flat' | 'raised';
  /** Renders as `<section>` by default. */
  as?: ElementType;
  /** Removes the internal padding so a table can sit flush to the edge. */
  flush?: boolean;
}

export function Card({
  elevation = 'flat',
  as: Component = 'section',
  flush = false,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <Component
      {...rest}
      data-print="block"
      className={cx(
        'rounded-lg border border-line bg-surface',
        elevation === 'raised' ? 'shadow-raised' : 'shadow-card',
        flush && 'overflow-hidden',
        className,
      )}
    >
      {children}
    </Component>
  );
}

export interface CardHeaderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode;
  description?: ReactNode;
  /** Right-aligned actions. Keep to one or two controls. */
  actions?: ReactNode;
  /** Heading level for the title. Default 2. */
  level?: 2 | 3 | 4;
}

export function CardHeader({
  title,
  description,
  actions,
  level = 2,
  className,
  children,
  ...rest
}: CardHeaderProps) {
  const Heading = (`h${level}` as const) satisfies ElementType;

  return (
    <div
      {...rest}
      className={cx(
        'flex items-start justify-between gap-4 border-b border-line px-5 py-4',
        className,
      )}
    >
      <div className="min-w-0">
        {title ? (
          <Heading className="truncate text-sm font-semibold tracking-tight text-ink-strong">
            {title}
          </Heading>
        ) : null}
        {description ? (
          <p className="mt-1 text-xs text-ink-muted">{description}</p>
        ) : null}
        {children}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

export interface CardBodyProps extends HTMLAttributes<HTMLDivElement> {
  /** `none` when the child is a table or chart that manages its own padding. */
  padding?: 'none' | 'tight' | 'default' | 'roomy';
}

const BODY_PADDING = {
  none: '',
  tight: 'px-5 py-3',
  default: 'px-5 py-4',
  roomy: 'px-6 py-6',
} as const;

export function CardBody({
  padding = 'default',
  className,
  children,
  ...rest
}: CardBodyProps) {
  return (
    <div {...rest} className={cx(BODY_PADDING[padding], className)}>
      {children}
    </div>
  );
}

export function CardFooter({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cx(
        'flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-sunken px-5 py-3 text-xs text-ink-muted',
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * The line a card carries when its numbers came from somewhere. Every figure
 * in this product must be traceable, so most cards end with one of these.
 */
export interface SourceNoteProps extends HTMLAttributes<HTMLParagraphElement> {
  source: string;
  asOf?: string;
  sampleSize?: number | null;
}

export function SourceNote({
  source,
  asOf,
  sampleSize,
  className,
  ...rest
}: SourceNoteProps) {
  const parts = [source];
  if (asOf) parts.push(asOf);
  if (sampleSize !== null && sampleSize !== undefined) {
    parts.push(`n = ${sampleSize.toLocaleString('en-US')}`);
  }

  return (
    <p {...rest} className={cx('text-2xs text-ink-faint', className)}>
      Source: {parts.join(' · ')}
    </p>
  );
}
