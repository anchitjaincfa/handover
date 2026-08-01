import type { ReactNode } from 'react';

import { buttonClasses, cx } from '@/components/ui';
import type { ButtonSize, ButtonVariant } from '@/components/ui';

/**
 * A write action that cannot be performed here.
 *
 * The rule for the demo is that write actions are **disabled and explained**,
 * never hidden. A hidden button teaches the visitor nothing about the product;
 * a disabled one with a sentence under it shows the whole shape of the thing
 * and says exactly why it will not fire.
 */
export function DisabledAction({
  label,
  reason,
  variant = 'secondary',
  size = 'sm',
  block = false,
  leading,
  className,
}: {
  label: ReactNode;
  /** One sentence. Say what it would do and why it is off. */
  reason: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  leading?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex min-w-0 flex-col gap-1',
        block && 'w-full',
        className,
      )}
    >
      <button
        type="button"
        disabled
        aria-describedby={undefined}
        title={reason}
        className={buttonClasses({ variant, size, block })}
      >
        {leading}
        {label}
      </button>
      <span className="max-w-[36ch] text-2xs leading-snug text-ink-faint">
        {reason}
      </span>
    </span>
  );
}

/** A row of disabled actions with one shared explanation underneath. */
export function DisabledActionRow({
  actions,
  reason,
  className,
}: {
  actions: readonly { label: string; variant?: ButtonVariant }[];
  reason: string;
  className?: string;
}) {
  return (
    <div className={cx('min-w-0', className)}>
      <div className="flex flex-wrap items-center gap-2">
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            disabled
            title={reason}
            className={buttonClasses({
              variant: action.variant ?? 'secondary',
              size: 'sm',
            })}
          >
            {action.label}
          </button>
        ))}
      </div>
      <p className="measure mt-1.5 text-2xs text-ink-faint">{reason}</p>
    </div>
  );
}
