import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Alert, Card, CardBody, Stack } from '@/components/ui';
import {
  AUTH_INTENT,
  OtpForm,
  callbackErrorCopy,
  getUserId,
  safeRedirect,
} from '@/features/auth';

export const metadata: Metadata = {
  title: 'Sign in',
  description:
    'Sign in to Handover with a code we email you. There is no password.',
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const next = safeRedirect(params.next);

  // Already signed in? Nobody wants to look at a sign-in form they do not need.
  if (await getUserId()) {
    redirect(next);
  }

  const errorParam = params.error;
  const failure =
    typeof errorParam === 'string' ? callbackErrorCopy(errorParam) : null;
  const emailParam = params.email;
  const defaultEmail = typeof emailParam === 'string' ? emailParam : undefined;

  return (
    <Stack gap="lg">
      <header>
        <h1 className="text-2xl font-medium tracking-tight text-ink-strong">
          Sign in to Handover
        </h1>
        <p className="measure mt-2 text-sm text-ink-muted">
          Type your email address and we will send you a six-digit number.
          There is no password to remember, and nothing to reset.
        </p>
      </header>

      {failure ? (
        <Alert tone="critical" title={failure.title} live="assertive">
          {failure.detail}
        </Alert>
      ) : null}

      <Card elevation="raised">
        <CardBody padding="roomy">
          <OtpForm
            intent={AUTH_INTENT.SIGN_IN}
            redirectTo={next}
            defaultEmail={defaultEmail}
          />
        </CardBody>
      </Card>

      <p className="measure text-xs text-ink-faint">
        Handover produces an assessment and working documents from what you
        tell it. It is not an appraisal, a fairness opinion, or legal, tax, or
        accounting advice.
      </p>
    </Stack>
  );
}
