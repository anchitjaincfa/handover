'use client';

import { useId, useState } from 'react';

import { Button, Field, Input, cx } from '@/components/ui';

export interface CopyFieldProps {
  label: string;
  hint?: string;
  value: string;
  className?: string;
}

/**
 * A read-only value with a copy button and a select-all fallback.
 *
 * Used for invitation links, which we can only show once. The fallback
 * matters: `navigator.clipboard` is unavailable over plain HTTP and in some
 * locked-down browsers, and an owner who cannot copy the link cannot invite
 * their accountant.
 */
export function CopyField({ label, hint, value, className }: CopyFieldProps) {
  const id = useId();
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');

  async function copy() {
    const input = document.getElementById(id);

    if (input instanceof HTMLInputElement) {
      input.focus();
      input.select();
    }

    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      // No clipboard permission. The text is selected, so Ctrl-C still works.
      setState('manual');
    }
  }

  return (
    <Field
      htmlFor={id}
      label={label}
      hint={hint}
      className={cx('min-w-0', className)}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id={id}
          readOnly
          value={value}
          spellCheck={false}
          onFocus={(event) => event.currentTarget.select()}
          className="min-w-0 flex-1 font-mono text-xs"
        />
        <Button type="button" variant="secondary" onClick={copy}>
          Copy
        </Button>
      </div>

      <p aria-live="polite" className="text-xs text-ink-muted">
        {state === 'copied'
          ? 'Copied. Paste it into an email or a text message.'
          : state === 'manual'
            ? 'Your browser would not let us copy for you. The link is selected — press Ctrl-C, or Command-C on a Mac.'
            : ''}
      </p>
    </Field>
  );
}
