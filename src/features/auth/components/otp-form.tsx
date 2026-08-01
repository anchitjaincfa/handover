'use client';

import Link from 'next/link';
import { useActionState, useEffect, useId, useRef, useState } from 'react';

import {
  Alert,
  Button,
  Field,
  Input,
  Stack,
  TextButton,
} from '@/components/ui';

import { sendCodeAction, verifyCodeAction } from '../actions';
import { AUTH_INTENT, type AuthIntent } from '../schemas';
import { initialAuthState } from '../state';

const RESEND_SECONDS = 45;

export interface OtpFormProps {
  intent: AuthIntent;
  /** Same-origin path to land on once signed in. */
  redirectTo: string;
  /** Pre-fills the email box, e.g. from an invitation link. */
  defaultEmail?: string;
}

/**
 * Sign in, or create an account, with a six-digit code.
 *
 * Two Server Actions rather than one with a mode flag: the email step and the
 * code step have different validation and different failure copy, and mixing
 * them produces the "please check your details" screens this product exists to
 * avoid.
 */
export function OtpForm({ intent, redirectTo, defaultEmail }: OtpFormProps) {
  const [state, send, sending] = useActionState(
    sendCodeAction,
    initialAuthState(intent, redirectTo),
  );

  if (state.stage === 'code') {
    return (
      <CodeStep
        email={state.email}
        redirectTo={state.redirectTo}
        notice={state.notice}
        sendError={state.error}
        sendCount={state.sendCount}
        resend={send}
        resending={sending}
      />
    );
  }

  return (
    <EmailStep
      intent={intent}
      redirectTo={redirectTo}
      defaultEmail={defaultEmail ?? state.email}
      fieldError={state.fieldError}
      error={state.error}
      action={send}
      pending={sending}
    />
  );
}

function EmailStep({
  intent,
  redirectTo,
  defaultEmail,
  fieldError,
  error,
  action,
  pending,
}: {
  intent: AuthIntent;
  redirectTo: string;
  defaultEmail: string;
  fieldError: string | null;
  error: { title: string; detail: string } | null;
  action: (formData: FormData) => void;
  pending: boolean;
}) {
  const emailId = useId();
  const signingUp = intent === AUTH_INTENT.SIGN_UP;

  return (
    <form action={action} noValidate>
      <Stack gap="md">
        {error ? (
          <Alert tone="critical" title={error.title} live="assertive">
            {error.detail}
          </Alert>
        ) : null}

        <input type="hidden" name="intent" value={intent} />
        <input type="hidden" name="redirectTo" value={redirectTo} />

        <Field
          htmlFor={emailId}
          label="Your email address"
          hint="We send you a six-digit number to type in. There is no password to remember."
          required
          error={fieldError}
        >
          <Input
            id={emailId}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="off"
            spellCheck={false}
            required
            autoFocus
            defaultValue={defaultEmail}
            placeholder="you@yourbusiness.com"
            size="lg"
            invalid={Boolean(fieldError)}
          />
        </Field>

        <Button type="submit" size="lg" block loading={pending}>
          {signingUp ? 'Create my account' : 'Email me a code'}
        </Button>

        <p className="text-center text-xs text-ink-muted">
          {signingUp ? (
            <>
              Already started?{' '}
              <Link href="/login" className="underline hover:text-ink">
                Sign in instead
              </Link>
            </>
          ) : (
            <>
              First time here?{' '}
              <Link href="/signup" className="underline hover:text-ink">
                Create an account
              </Link>
            </>
          )}
        </p>
      </Stack>
    </form>
  );
}

function CodeStep({
  email,
  redirectTo,
  notice,
  sendError,
  sendCount,
  resend,
  resending,
}: {
  email: string;
  redirectTo: string;
  notice: string | null;
  sendError: { title: string; detail: string } | null;
  sendCount: number;
  resend: (formData: FormData) => void;
  resending: boolean;
}) {
  const [state, verify, verifying] = useActionState(
    verifyCodeAction,
    initialAuthState(AUTH_INTENT.SIGN_IN, redirectTo),
  );
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const codeId = useId();
  const formRef = useRef<HTMLFormElement>(null);

  // Restart the cooldown whenever a new code actually goes out.
  useEffect(() => {
    setSeconds(RESEND_SECONDS);
  }, [sendCount]);

  useEffect(() => {
    if (seconds <= 0) return;

    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  const error = state.error ?? sendError;

  return (
    <Stack gap="md">
      {error ? (
        <Alert tone="critical" title={error.title} live="assertive">
          {error.detail}
        </Alert>
      ) : null}

      {notice && !error ? (
        <Alert tone="info" title="Code sent">
          {notice}
        </Alert>
      ) : null}

      <form ref={formRef} action={verify} noValidate>
        <Stack gap="md">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="redirectTo" value={redirectTo} />

          <Field
            htmlFor={codeId}
            label="Enter the six numbers we emailed you"
            hint={`Sent to ${email}. It can take a minute to arrive, and it sometimes lands in junk mail.`}
            required
            error={state.fieldError}
          >
            <Input
              id={codeId}
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              // 24 rather than 6: people paste "123 456" and " 123456 ", and a
              // hard maxLength of 6 silently eats half of it.
              maxLength={24}
              required
              autoFocus
              placeholder="123456"
              size="lg"
              className="text-center text-lg tracking-[0.4em]"
              invalid={Boolean(state.fieldError)}
              onChange={(event) => {
                const digits = event.currentTarget.value.replace(/\D/g, '');
                if (digits.length === 6) formRef.current?.requestSubmit();
              }}
            />
          </Field>

          <Button type="submit" size="lg" block loading={verifying}>
            Sign in
          </Button>
        </Stack>
      </form>

      <form action={resend} className="text-center">
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="redirectTo" value={redirectTo} />
        <input type="hidden" name="intent" value={AUTH_INTENT.SIGN_IN} />

        {seconds > 0 ? (
          <p className="text-xs text-ink-muted" aria-live="polite">
            You can ask for another code in {seconds} second
            {seconds === 1 ? '' : 's'}.
          </p>
        ) : (
          <TextButton type="submit" disabled={resending}>
            {resending ? 'Sending a new code…' : 'Send me another code'}
          </TextButton>
        )}
      </form>

      <p className="text-center text-xs text-ink-muted">
        Wrong address?{' '}
        <Link href="/login" className="underline hover:text-ink">
          Start again
        </Link>
      </p>
    </Stack>
  );
}
