import type { HTMLAttributes, ReactNode } from 'react';

import { cx } from './cx';
import { TONE_SOFT, TONE_VAR, type Tone } from './tone';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  size?: 'sm' | 'md';
  /** A small filled dot before the label. Useful in dense tables. */
  dot?: boolean;
  /** Fully rounded instead of the default 3px. */
  pill?: boolean;
  children?: ReactNode;
}

export function Badge({
  tone = 'neutral',
  size = 'sm',
  dot = false,
  pill = false,
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      {...rest}
      className={cx(
        'inline-flex items-center gap-1.5 border font-medium whitespace-nowrap',
        pill ? 'rounded-full' : 'rounded-sm',
        size === 'sm' ? 'px-1.5 py-0.5 text-2xs' : 'px-2 py-1 text-xs',
        TONE_SOFT[tone],
        className,
      )}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: TONE_VAR[tone] }}
        />
      ) : null}
      {children}
    </span>
  );
}

/** A count next to a nav item or a tab. Neutral by default; never shouty. */
export function CountBadge({
  value,
  tone = 'neutral',
  className,
  ...rest
}: { value: number; tone?: Tone } & HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...rest}
      className={cx(
        'inline-flex min-w-5 items-center justify-center rounded-full border px-1.5 py-0.5 text-2xs font-medium tabular-nums',
        TONE_SOFT[tone],
        className,
      )}
    >
      {value.toLocaleString('en-US')}
    </span>
  );
}
