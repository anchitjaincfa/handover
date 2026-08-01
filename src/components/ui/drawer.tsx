'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { Button } from './button';
import { cx } from './cx';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  side?: 'right' | 'left';
  width?: 'sm' | 'md' | 'lg';
  className?: string;
}

const WIDTH = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-2xl',
} as const;

/**
 * A side panel for evidence, provenance, and record detail — the place a
 * figure explains itself without losing the table behind it.
 *
 * Also a native modal `<dialog>`, positioned to a full-height edge sheet, so
 * it inherits the same focus trap and Escape behaviour as `Dialog`.
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  side = 'right',
  width = 'md',
  className,
}: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleClose = () => onClose();
    element.addEventListener('close', handleClose);

    return () => element.removeEventListener('close', handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cx(
        'h-dvh max-h-dvh w-full max-w-none border-line bg-surface p-0 text-ink shadow-overlay',
        'backdrop:bg-[rgb(20_18_15/0.45)]',
        side === 'right'
          ? 'mr-0 ml-auto border-l'
          : 'mr-auto ml-0 border-r',
        WIDTH[width],
        className,
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-ink-strong">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-ink-muted">{description}</p>
            ) : null}
          </div>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            aria-label="Close panel"
            onClick={onClose}
          >
            <svg
              viewBox="0 0 14 14"
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="none"
            >
              <path
                d="M3 3l8 8M11 3l-8 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm">
          {children}
        </div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface-sunken px-5 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
