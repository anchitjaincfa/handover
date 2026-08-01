import type {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

import { cx } from './cx';

const CONTROL_BASE =
  'w-full rounded-md border bg-surface text-ink placeholder:text-ink-faint ' +
  'transition-colors disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-60';

const CONTROL_SIZE = {
  sm: 'h-8 px-2.5 text-sm',
  md: 'h-10 px-3 text-sm',
  lg: 'h-11 px-3.5 text-base',
} as const;

export type ControlSize = keyof typeof CONTROL_SIZE;

function borderFor(invalid?: boolean): string {
  return invalid
    ? 'border-critical focus:border-critical'
    : 'border-line-strong hover:border-ink-faint focus:border-accent';
}

// ---------------------------------------------------------------------------
// Field — the label / hint / error wrapper
// ---------------------------------------------------------------------------

export interface FieldProps {
  /** The `id` of the control this label points at. */
  htmlFor?: string;
  label: ReactNode;
  /** Below the label, above the control. Explains what a good answer is. */
  hint?: ReactNode;
  /** Below the control. When set, the field renders as invalid. */
  error?: ReactNode;
  required?: boolean;
  /** Rendered to the right of the label, e.g. an EvidenceBadge. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Field({
  htmlFor,
  label,
  hint,
  error,
  required = false,
  aside,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cx('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={htmlFor} required={required}>
          {label}
        </Label>
        {aside}
      </div>

      {hint ? <p className="text-xs text-ink-muted">{hint}</p> : null}

      {children}

      {error ? (
        <p className="text-xs text-critical" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Label({
  required = false,
  className,
  children,
  ...rest
}: { required?: boolean } & LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      {...rest}
      className={cx('text-sm font-medium text-ink-strong', className)}
    >
      {children}
      {required ? (
        <span className="ml-1 text-critical" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}

// ---------------------------------------------------------------------------
// Input / Textarea / Select
// ---------------------------------------------------------------------------

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: ControlSize;
  invalid?: boolean;
  /** A short unit or symbol shown inside the control, e.g. "$" or "%". */
  prefix?: string;
  suffix?: string;
}

export function Input({
  size = 'md',
  invalid = false,
  prefix,
  suffix,
  className,
  type = 'text',
  ...rest
}: InputProps) {
  const control = (
    <input
      {...rest}
      type={type}
      aria-invalid={invalid || undefined}
      className={cx(
        CONTROL_BASE,
        CONTROL_SIZE[size],
        borderFor(invalid),
        (type === 'number' || prefix || suffix) && 'tabular-nums',
        prefix && 'pl-7',
        suffix && 'pr-10',
        className,
      )}
    />
  );

  if (!prefix && !suffix) return control;

  return (
    <span className="relative block">
      {prefix ? (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-ink-muted">
          {prefix}
        </span>
      ) : null}
      {control}
      {suffix ? (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-muted">
          {suffix}
        </span>
      ) : null}
    </span>
  );
}

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export function Textarea({
  invalid = false,
  className,
  rows = 4,
  ...rest
}: TextareaProps) {
  return (
    <textarea
      {...rest}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cx(
        CONTROL_BASE,
        'min-h-20 resize-y px-3 py-2 text-sm leading-relaxed',
        borderFor(invalid),
        className,
      )}
    />
  );
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'children'> {
  size?: ControlSize;
  invalid?: boolean;
  options: readonly SelectOption[];
  /** Leading placeholder option. Rendered disabled. */
  placeholder?: string;
}

export function Select({
  size = 'md',
  invalid = false,
  options,
  placeholder,
  className,
  ...rest
}: SelectProps) {
  return (
    <span className="relative block">
      <select
        {...rest}
        aria-invalid={invalid || undefined}
        className={cx(
          CONTROL_BASE,
          CONTROL_SIZE[size],
          borderFor(invalid),
          'appearance-none pr-9',
          className,
        )}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>

      <svg
        viewBox="0 0 12 12"
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 h-3 w-3 -translate-y-1/2 text-ink-faint"
        fill="none"
      >
        <path
          d="m3 4.5 3 3 3-3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Checkbox / RadioGroup
// ---------------------------------------------------------------------------

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  /** Secondary line under the label. */
  hint?: ReactNode;
}

export function Checkbox({ label, hint, className, id, ...rest }: CheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={cx(
        'flex cursor-pointer items-start gap-2.5 text-sm',
        rest.disabled && 'cursor-not-allowed opacity-60',
        className,
      )}
    >
      <input
        {...rest}
        id={id}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 rounded-xs border border-line-strong accent-[var(--accent)]"
      />
      <span className="min-w-0">
        <span className="block text-ink">{label}</span>
        {hint ? (
          <span className="mt-0.5 block text-xs text-ink-muted">{hint}</span>
        ) : null}
      </span>
    </label>
  );
}

export interface RadioOption {
  value: string;
  label: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name: string;
  options: readonly RadioOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Accessible group name. Rendered as a visually hidden legend. */
  legend: string;
  /** `card` gives each option a bordered hit area — better on touch. */
  variant?: 'plain' | 'card';
  className?: string;
  disabled?: boolean;
}

export function RadioGroup({
  name,
  options,
  value,
  defaultValue,
  onChange,
  legend,
  variant = 'plain',
  className,
  disabled = false,
}: RadioGroupProps) {
  return (
    <fieldset className={cx('space-y-2', className)} disabled={disabled}>
      <legend className="sr-only">{legend}</legend>

      {options.map((option) => {
        const id = `${name}-${option.value}`;

        return (
          <label
            key={option.value}
            htmlFor={id}
            className={cx(
              'flex cursor-pointer items-start gap-2.5 text-sm',
              variant === 'card' &&
                'rounded-md border border-line px-3 py-2.5 hover:border-line-strong has-checked:border-accent has-checked:bg-accent-soft',
              (option.disabled || disabled) && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              id={id}
              type="radio"
              name={name}
              value={option.value}
              checked={value === undefined ? undefined : value === option.value}
              defaultChecked={
                value === undefined ? defaultValue === option.value : undefined
              }
              disabled={option.disabled}
              onChange={(event) => onChange?.(event.target.value)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
            />
            <span className="min-w-0">
              <span className="block text-ink">{option.label}</span>
              {option.hint ? (
                <span className="mt-0.5 block text-xs text-ink-muted">
                  {option.hint}
                </span>
              ) : null}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** A row of related controls that should share one horizontal rhythm. */
export function FieldRow({
  columns = 2,
  className,
  children,
}: {
  columns?: 2 | 3;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cx(
        'grid grid-cols-1 gap-4',
        columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
        className,
      )}
    >
      {children}
    </div>
  );
}
