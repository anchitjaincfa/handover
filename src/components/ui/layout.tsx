import type { ElementType, HTMLAttributes, ReactNode } from 'react';

import { initials as toInitials } from '@/lib/format';

import { cx } from './cx';

// ---------------------------------------------------------------------------
// PageHeader
// ---------------------------------------------------------------------------

export interface Breadcrumb {
  label: string;
  href?: string;
}

export interface PageHeaderProps
  extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  /** One sentence explaining what this page is for. Written for the owner. */
  description?: ReactNode;
  breadcrumbs?: readonly Breadcrumb[];
  actions?: ReactNode;
  /** A Badge or status chip beside the title. */
  status?: ReactNode;
  /** Rendered under the description, full width — e.g. a Stat row. */
  children?: ReactNode;
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  status,
  className,
  children,
  ...rest
}: PageHeaderProps) {
  return (
    <header {...rest} className={cx('pb-6', className)}>
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <nav aria-label="Breadcrumb" className="mb-2">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
            {breadcrumbs.map((crumb, index) => (
              <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
                {index > 0 ? (
                  <span aria-hidden="true" className="text-ink-faint">
                    /
                  </span>
                ) : null}
                {crumb.href ? (
                  <a href={crumb.href} className="hover:text-ink hover:underline">
                    {crumb.label}
                  </a>
                ) : (
                  <span aria-current="page">{crumb.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-medium tracking-tight text-ink-strong">
              {title}
            </h1>
            {status}
          </div>
          {description ? (
            <p className="measure mt-2 text-sm text-ink-muted">{description}</p>
          ) : null}
        </div>

        {actions ? (
          <div
            data-print="hide"
            className="flex shrink-0 flex-wrap items-center gap-2"
          >
            {actions}
          </div>
        ) : null}
      </div>

      {children ? <div className="mt-5">{children}</div> : null}
    </header>
  );
}

// ---------------------------------------------------------------------------
// SectionHeader
// ---------------------------------------------------------------------------

export interface SectionHeaderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  level?: 2 | 3 | 4;
  /** Adds a hairline under the header. */
  divided?: boolean;
}

export function SectionHeader({
  title,
  description,
  actions,
  level = 2,
  divided = false,
  className,
  ...rest
}: SectionHeaderProps) {
  const Heading = (`h${level}` as const) satisfies ElementType;

  return (
    <div
      {...rest}
      className={cx(
        'flex flex-wrap items-end justify-between gap-3',
        divided && 'border-b border-line pb-3',
        className,
      )}
    >
      <div className="min-w-0">
        <Heading
          className={cx(
            'font-medium tracking-tight text-ink-strong',
            level === 2 ? 'text-lg' : level === 3 ? 'text-base' : 'text-sm',
          )}
        >
          {title}
        </Heading>
        {description ? (
          <p className="measure mt-1 text-sm text-ink-muted">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Toolbar
// ---------------------------------------------------------------------------

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
  /** Accessible name, e.g. "Filter work items". */
  label: string;
  /** Right-aligned group. */
  end?: ReactNode;
  /** Sticks to the top of the scroll container. */
  sticky?: boolean;
}

export function Toolbar({
  label,
  end,
  sticky = false,
  className,
  children,
  ...rest
}: ToolbarProps) {
  return (
    <div
      {...rest}
      role="toolbar"
      aria-label={label}
      data-print="hide"
      className={cx(
        'flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface px-3 py-2',
        sticky && 'sticky top-0 z-20',
        className,
      )}
    >
      <div className="flex flex-1 flex-wrap items-center gap-2">{children}</div>
      {end ? <div className="flex items-center gap-2">{end}</div> : null}
    </div>
  );
}

export function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />;
}

// ---------------------------------------------------------------------------
// KeyValueList
// ---------------------------------------------------------------------------

export interface KeyValueItem {
  key: string;
  label: ReactNode;
  value: ReactNode;
  /** Rendered small, under the value — e.g. an evidence line. */
  note?: ReactNode;
}

export interface KeyValueListProps extends HTMLAttributes<HTMLDListElement> {
  items: readonly KeyValueItem[];
  /** `stacked` on narrow columns, `inline` when there is horizontal room. */
  layout?: 'stacked' | 'inline';
  /** Hairlines between rows. */
  divided?: boolean;
  columns?: 1 | 2;
}

export function KeyValueList({
  items,
  layout = 'inline',
  divided = true,
  columns = 1,
  className,
  ...rest
}: KeyValueListProps) {
  return (
    <dl
      {...rest}
      className={cx(
        columns === 2 ? 'grid grid-cols-1 gap-x-8 sm:grid-cols-2' : '',
        divided && columns === 1 && 'divide-y divide-line',
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.key}
          className={cx(
            'py-2.5',
            divided && columns === 2 && 'border-b border-line',
            layout === 'inline'
              ? 'flex items-baseline justify-between gap-6'
              : 'space-y-0.5',
          )}
        >
          <dt className="shrink-0 text-sm text-ink-muted">{item.label}</dt>
          <dd
            className={cx(
              'min-w-0 text-sm text-ink-strong',
              layout === 'inline' && 'text-right',
            )}
          >
            <span data-numeric="">{item.value}</span>
            {item.note ? (
              <span className="mt-0.5 block text-xs font-normal text-ink-muted">
                {item.note}
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------

export interface TimelineEntry {
  id: string;
  /** Pre-formatted. Use `formatDateTime`. */
  timestamp: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Who did it. */
  actor?: ReactNode;
  /** Colour of the node marker. */
  tone?: 'neutral' | 'positive' | 'caution' | 'critical' | 'info';
  /** Arbitrary trailing content — a Badge, a diff, a link. */
  aside?: ReactNode;
}

const NODE_TONE = {
  neutral: 'bg-line-strong',
  positive: 'bg-accent',
  caution: 'bg-caution',
  critical: 'bg-critical',
  info: 'bg-info',
} as const;

export function Timeline({
  entries,
  className,
  ...rest
}: { entries: readonly TimelineEntry[] } & HTMLAttributes<HTMLOListElement>) {
  return (
    <ol {...rest} className={cx('relative space-y-0', className)}>
      {entries.map((entry, index) => (
        <li key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
          <div className="relative flex w-3 shrink-0 justify-center">
            {index < entries.length - 1 ? (
              <span
                aria-hidden="true"
                className="absolute top-3 bottom-[-1.25rem] w-px bg-line"
              />
            ) : null}
            <span
              aria-hidden="true"
              className={cx(
                'relative mt-1.5 h-2 w-2 rounded-full ring-3 ring-surface',
                NODE_TONE[entry.tone ?? 'neutral'],
              )}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="text-sm font-medium text-ink-strong">{entry.title}</p>
              <time className="shrink-0 text-2xs text-ink-faint">
                {entry.timestamp}
              </time>
            </div>

            {entry.description ? (
              <p className="mt-0.5 text-sm text-ink-muted">{entry.description}</p>
            ) : null}

            {entry.actor ? (
              <p className="mt-1 text-xs text-ink-faint">{entry.actor}</p>
            ) : null}

            {entry.aside ? <div className="mt-2">{entry.aside}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Avatar
// ---------------------------------------------------------------------------

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  name: string;
  /** Optional image. Falls back to initials when absent or broken. */
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Square with a small radius — used for organizations, not people. */
  shape?: 'circle' | 'square';
}

const AVATAR_SIZE = {
  xs: 'h-5 w-5 text-[9px]',
  sm: 'h-6 w-6 text-2xs',
  md: 'h-8 w-8 text-xs',
  lg: 'h-11 w-11 text-sm',
} as const;

export function Avatar({
  name,
  src,
  size = 'md',
  shape = 'circle',
  className,
  ...rest
}: AvatarProps) {
  return (
    <span
      {...rest}
      title={name}
      className={cx(
        'inline-flex shrink-0 items-center justify-center overflow-hidden border border-line bg-surface-sunken font-medium text-ink-muted select-none',
        shape === 'circle' ? 'rounded-full' : 'rounded-sm',
        AVATAR_SIZE[size],
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- avatars are
        // remote, tiny, and must not go through the image optimizer.
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{toInitials(name)}</span>
      )}
      <span className="sr-only">{name}</span>
    </span>
  );
}

/** Overlapping avatars for "3 people have access". */
export function AvatarStack({
  people,
  max = 4,
  size = 'sm',
  className,
}: {
  people: readonly { name: string; src?: string | null }[];
  max?: number;
  size?: AvatarProps['size'];
  className?: string;
}) {
  const shown = people.slice(0, max);
  const overflow = people.length - shown.length;

  return (
    <span className={cx('inline-flex items-center', className)}>
      {shown.map((person, index) => (
        <Avatar
          key={`${person.name}-${index}`}
          name={person.name}
          src={person.src}
          size={size}
          className={index > 0 ? '-ml-1.5 ring-2 ring-surface' : 'ring-2 ring-surface'}
        />
      ))}
      {overflow > 0 ? (
        <span className="ml-1.5 text-xs text-ink-muted">+{overflow}</span>
      ) : null}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Layout primitives
// ---------------------------------------------------------------------------

/** Standard page container. Every route body should sit inside one. */
export function PageContainer({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx('mx-auto w-full max-w-6xl px-5 py-8 lg:px-8', className)}>
      {children}
    </div>
  );
}

/** Vertical rhythm between sections of a page. */
export function Stack({
  gap = 'md',
  className,
  children,
  ...rest
}: { gap?: 'sm' | 'md' | 'lg' } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cx(
        gap === 'sm' ? 'space-y-3' : gap === 'lg' ? 'space-y-10' : 'space-y-6',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A hairline rule with optional centred label. */
export function Divider({
  label,
  className,
}: {
  label?: ReactNode;
  className?: string;
}) {
  if (!label) {
    return <hr className={cx('border-t border-line', className)} />;
  }

  return (
    <div className={cx('flex items-center gap-3', className)}>
      <hr className="flex-1 border-t border-line" />
      <span className="text-2xs tracking-wide text-ink-faint uppercase">
        {label}
      </span>
      <hr className="flex-1 border-t border-line" />
    </div>
  );
}
