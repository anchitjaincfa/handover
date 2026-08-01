'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { Button } from './button';
import { cx } from './cx';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Footer actions, right-aligned. */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Hide the header close button when the dialog demands a decision. */
  dismissible?: boolean;
  className?: string;
}

const SIZE = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
} as const;

/**
 * Native `<dialog showModal()>`. The platform gives us the top layer, the
 * backdrop, focus trapping, inert background, and Escape handling; we only
 * have to keep React state and the element in sync.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  dismissible = true,
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (open && !element.open) {
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // Covers Escape and any other platform-initiated close.
    const handleClose = () => onClose();
    const handleCancel = (event: Event) => {
      if (!dismissible) {
        event.preventDefault();
        return;
      }
      onClose();
    };

    element.addEventListener('close', handleClose);
    element.addEventListener('cancel', handleCancel);

    return () => {
      element.removeEventListener('close', handleClose);
      element.removeEventListener('cancel', handleCancel);
    };
  }, [dismissible, onClose]);

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      onClick={(event) => {
        if (!dismissible) return;
        // Clicks on the backdrop land on the dialog element itself.
        if (event.target === ref.current) onClose();
      }}
      className={cx(
        'm-auto w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-0 text-ink shadow-overlay',
        'backdrop:bg-[rgb(20_18_15/0.45)]',
        SIZE[size],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-ink-strong">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-sm text-ink-muted">{description}</p>
          ) : null}
        </div>
        {dismissible ? (
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            aria-label="Close"
            onClick={onClose}
          >
            <CloseGlyph />
          </Button>
        ) : null}
      </div>

      {children ? (
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4 text-sm">
          {children}
        </div>
      ) : null}

      {footer ? (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface-sunken px-5 py-3">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}

/** A destructive-confirmation shape, so features stop rebuilding it. */
export interface ConfirmDialogProps
  extends Omit<DialogProps, 'footer' | 'children'> {
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  destructive?: boolean;
  busy?: boolean;
  children?: ReactNode;
}

export function ConfirmDialog({
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  destructive = false,
  busy = false,
  children,
  ...rest
}: ConfirmDialogProps) {
  return (
    <Dialog
      {...rest}
      footer={
        <>
          <Button variant="secondary" onClick={rest.onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={busy}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}

function CloseGlyph() {
  return (
    <svg viewBox="0 0 14 14" aria-hidden="true" className="h-3.5 w-3.5" fill="none">
      <path
        d="M3 3l8 8M11 3l-8 8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
