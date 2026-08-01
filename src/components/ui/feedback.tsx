import type { HTMLAttributes, ReactNode } from 'react';

import { cx } from './cx';
import { TONE_SOFT, TONE_VAR, type Tone } from './tone';

// ---------------------------------------------------------------------------
// Alert
// ---------------------------------------------------------------------------

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: Tone;
  title?: ReactNode;
  /** Right-aligned actions. Keep to one. */
  actions?: ReactNode;
  /** `assertive` for things the user must not miss. Default `polite`. */
  live?: 'off' | 'polite' | 'assertive';
  children?: ReactNode;
}

export function Alert({
  tone = 'info',
  title,
  actions,
  live = 'polite',
  className,
  children,
  ...rest
}: AlertProps) {
  return (
    <div
      {...rest}
      role={tone === 'critical' ? 'alert' : 'status'}
      aria-live={live === 'off' ? undefined : live}
      className={cx(
        'flex items-start gap-3 rounded-md border px-4 py-3 text-sm',
        TONE_SOFT[tone],
        className,
      )}
    >
      <AlertGlyph tone={tone} />

      <div className="min-w-0 flex-1">
        {title ? (
          <p className="font-medium text-current">{title}</p>
        ) : null}
        {children ? (
          <div className={cx('text-current/85', title && 'mt-1')}>{children}</div>
        ) : null}
      </div>

      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}

function AlertGlyph({ tone }: { tone: Tone }) {
  const color = TONE_VAR[tone];

  if (tone === 'positive') {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
        <circle cx="8" cy="8" r="6.6" stroke={color} strokeWidth="1.3" />
        <path d="m5.3 8.2 1.9 1.9 3.5-4" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (tone === 'caution' || tone === 'critical') {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
        <path d="M8 1.9 15 13.6H1L8 1.9Z" stroke={color} strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M8 6.3v3" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="8" cy="11.4" r="0.8" fill={color} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
      <circle cx="8" cy="8" r="6.6" stroke={color} strokeWidth="1.3" />
      <path d="M8 7.3v4" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="4.9" r="0.8" fill={color} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// EmptyState
// ---------------------------------------------------------------------------

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode;
  /**
   * What will appear here and how it gets here. Required by the build rules —
   * an empty list must always explain itself.
   */
  description: ReactNode;
  action?: ReactNode;
  /** Small illustrative mark. Keep it abstract; no emoji. */
  icon?: ReactNode;
  size?: 'sm' | 'md';
  /** Renders without the dashed frame, for use inside an existing card. */
  bare?: boolean;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  size = 'md',
  bare = false,
  className,
  ...rest
}: EmptyStateProps) {
  return (
    <div
      {...rest}
      className={cx(
        'flex flex-col items-center text-center',
        size === 'sm' ? 'px-4 py-8' : 'px-6 py-14',
        !bare && 'rounded-lg border border-dashed border-line',
        className,
      )}
    >
      {icon ? <div className="mb-3 text-ink-faint">{icon}</div> : null}

      <p className="text-sm font-medium text-ink-strong">{title}</p>
      <p className="mt-1.5 max-w-[46ch] text-sm text-ink-muted">{description}</p>

      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /** CSS width. Numbers are pixels. */
  width?: string | number;
  height?: string | number;
  shape?: 'line' | 'block' | 'circle';
}

export function Skeleton({
  width,
  height,
  shape = 'line',
  className,
  style,
  ...rest
}: SkeletonProps) {
  return (
    <div
      {...rest}
      aria-hidden="true"
      data-print="hide"
      className={cx(
        'animate-pulse bg-surface-sunken',
        shape === 'circle' ? 'rounded-full' : shape === 'block' ? 'rounded-md' : 'rounded-xs',
        className,
      )}
      style={{
        width: width ?? '100%',
        height: height ?? (shape === 'line' ? '0.75rem' : '100%'),
        ...style,
      }}
    />
  );
}

/** A block of skeleton lines with a natural ragged right edge. */
export function SkeletonText({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  const widths = ['100%', '96%', '88%', '92%', '72%'];

  return (
    <div className={cx('space-y-2', className)} aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} width={widths[index % widths.length]} />
      ))}
    </div>
  );
}

/**
 * The standard loading shell for a page section. Announces politely so a
 * screen-reader user knows something is coming.
 */
export function LoadingBlock({
  label = 'Loading',
  lines = 4,
  className,
}: {
  label?: string;
  lines?: number;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      <SkeletonText lines={lines} />
    </div>
  );
}
