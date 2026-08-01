import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Card, CardBody, Stack } from '@/components/ui';
import {
  AUTH_INTENT,
  OtpForm,
  getUserId,
  safeRedirect,
} from '@/features/auth';

export const metadata: Metadata = {
  title: 'Create an account',
  description:
    'Start an exit-readiness assessment for your business. No password, no card.',
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Sign-up is the same one-time code as sign-in; the only difference is that
 * the account is created if it does not exist. They stay separate screens so
 * neither one has to hedge: "sign in or create an account" is the wording that
 * makes people stop and wonder which one they are doing.
 */
export default async function SignUpPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const next = safeRedirect(params.next, '/onboarding');

  if (await getUserId()) {
    redirect(next);
  }

  const emailParam = params.email;

  return (
    <Stack gap="lg">
      <header>
        <h1 className="text-2xl font-medium tracking-tight text-ink-strong">
          Start your assessment
        </h1>
        <p className="measure mt-2 text-sm text-ink-muted">
          It takes an afternoon, not a quarter. Nothing is shared with anyone
          until you decide to share it, and you can stop and come back at any
          point.
        </p>
      </header>

      <Card elevation="raised">
        <CardBody padding="roomy">
          <OtpForm
            intent={AUTH_INTENT.SIGN_UP}
            redirectTo={next}
            defaultEmail={
              typeof emailParam === 'string' ? emailParam : undefined
            }
          />
        </CardBody>
      </Card>

      <p className="measure text-xs text-ink-faint">
        By creating an account you agree to our terms and privacy notice.
        Handover never asks for a password, a bank login, an alarm code, or any
        other credential, and it will refuse one if you offer it.
      </p>
    </Stack>
  );
}
