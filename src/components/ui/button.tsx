import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';

import { cx } from './cx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md ' +
  'border font-medium transition-colors duration-150 ' +
  'disabled:pointer-events-none disabled:opacity-45 ' +
  'aria-disabled:pointer-events-none aria-disabled:opacity-45';

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    'border-accent bg-accent text-ink-inverse hover:bg-accent-strong hover:border-accent-strong',
  secondary:
    'border-line-strong bg-surface text-ink hover:bg-surface-sunken',
  ghost:
    'border-transparent bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink',
  danger:
    'border-critical bg-critical text-ink-inverse hover:opacity-90',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-xs',
  md: 'h-9 px-3.5 text-sm',
  lg: 'h-11 px-5 text-base',
};

const ICON_SIZE: Record<ButtonSize, string> = {
  sm: 'h-7 w-7 p-0',
  md: 'h-9 w-9 p-0',
  lg: 'h-11 w-11 p-0',
};

export interface ButtonOwnProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Stretch to the width of the parent. */
  block?: boolean;
  /** Square icon-only button. Requires `aria-label`. */
  iconOnly?: boolean;
  /** Renders a busy state and blocks pointer events. */
  loading?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
}

export type ButtonProps = ButtonOwnProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'>;

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  block = false,
  iconOnly = false,
  className,
}: ButtonOwnProps & { className?: string } = {}): string {
  return cx(
    BASE,
    VARIANT[variant],
    iconOnly ? ICON_SIZE[size] : SIZE[size],
    block && 'w-full',
    className,
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  iconOnly = false,
  loading = false,
  leading,
  trailing,
  className,
  children,
  type = 'button',
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled ?? loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, block, iconOnly, className })}
    >
      {loading ? <Spinner /> : leading}
      {!iconOnly && children}
      {!loading && trailing}
    </button>
  );
}

export type LinkButtonProps = ButtonOwnProps &
  AnchorHTMLAttributes<HTMLAnchorElement>;

/**
 * An `<a>` styled as a button. Use with `next/link`'s `href` directly — Next 16
 * renders `<Link>` as an anchor, so `<Link className={buttonClasses()}>` is the
 * preferred form inside features. This exists for plain external links.
 */
export function LinkButton({
  variant = 'primary',
  size = 'md',
  block = false,
  iconOnly = false,
  leading,
  trailing,
  className,
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <a
      {...rest}
      className={buttonClasses({ variant, size, block, iconOnly, className })}
    >
      {leading}
      {!iconOnly && children}
      {trailing}
    </a>
  );
}

/** A quiet inline action that reads as text, not as a control. */
export function TextButton({
  className,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      type={type}
      className={cx(
        'inline text-left text-sm font-medium text-accent underline decoration-accent/30 underline-offset-2',
        'hover:decoration-accent disabled:opacity-45',
        className,
      )}
    />
  );
}

function Spinner() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="h-3.5 w-3.5 animate-spin"
      fill="none"
    >
      <circle
        cx="8"
        cy="8"
        r="6.5"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2"
      />
      <path
        d="M14.5 8A6.5 6.5 0 0 0 8 1.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
