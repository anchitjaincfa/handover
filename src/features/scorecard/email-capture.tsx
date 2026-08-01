'use client';

import { useEffect, useId, useState } from 'react';

import { Alert, Button, Field, Input, TextButton } from '@/components/ui';
import { formatDateTime } from '@/lib/format';

import { clearEmail, loadEmail, looksLikeEmail, saveEmail } from './storage';

/**
 * Keeps a copy of the result in this browser, against an email address.
 *
 * There is no email backend in Handover, and this component does not pretend
 * otherwise. Nothing is transmitted. The address is written to `localStorage`
 * on this device so the result can be found again, and the copy says exactly
 * that both before and after saving. Building a form that looks like a mailing
 * list sign-up and quietly does nothing would be worse than not having one.
 */
export function ScorecardEmailCapture() {
  const inputId = useId();

  const [value, setValue] = useState('');
  const [saved, setSaved] = useState<{ email: string; savedAt: string } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [storageRefused, setStorageRefused] = useState(false);

  useEffect(() => {
    const stored = loadEmail();
    if (stored) setSaved(stored);
  }, []);

  if (saved) {
    return (
      <Alert tone="neutral" title="Saved on this device">
        <p>
          <span className="font-medium text-ink-strong">{saved.email}</span> was
          written to this browser on{' '}
          <time dateTime={saved.savedAt}>{formatDateTime(saved.savedAt)}</time>.
          It was not sent anywhere — no message was emailed, and no copy exists
          outside this browser.
        </p>
        <p className="mt-2">
          <TextButton
            onClick={() => {
              clearEmail();
              setSaved(null);
              setValue('');
            }}
          >
            Remove it from this browser
          </TextButton>
        </p>
      </Alert>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();

        if (!looksLikeEmail(value)) {
          setError('That does not look like an email address.');
          return;
        }

        setError(null);

        if (!saveEmail(value)) {
          setStorageRefused(true);
          return;
        }

        setSaved({ email: value.trim(), savedAt: new Date().toISOString() });
      }}
    >
      <Field
        htmlFor={inputId}
        label="Keep this result on this device"
        hint="Your answers are already stored in this browser. Adding an address labels them, so you can tell which business this was if you come back on the same computer."
        error={error ?? undefined}
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id={inputId}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@yourbusiness.com"
            value={value}
            invalid={error !== null}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError(null);
            }}
            className="sm:flex-1"
          />
          <Button type="submit" variant="secondary">
            Save here
          </Button>
        </div>
      </Field>

      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        <span className="font-medium text-ink-strong">
          Nothing is sent anywhere.
        </span>{' '}
        Handover has no email service connected to this page. This writes the
        address to your own browser’s storage and stops there — no message will
        arrive, and nobody will contact you.
      </p>

      {storageRefused ? (
        <p className="mt-2 text-xs text-caution-ink">
          This browser refused to store anything, which usually means private
          browsing. Nothing was saved, and nothing was sent.
        </p>
      ) : null}
    </form>
  );
}
