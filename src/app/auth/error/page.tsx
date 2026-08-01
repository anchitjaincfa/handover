import type { Metadata } from 'next';
import Link from 'next/link';

import { PublicShell } from '@/components/app-shell';
import {
  Alert,
  Card,
  CardBody,
  Stack,
  buttonClasses,
} from '@/components/ui';
import { callbackErrorCopy } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Sign-in problem',
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * A standalone landing place for a failed sign-in, for the cases where we
 * cannot get back to `/login` cleanly. It says what went wrong in a sentence
 * and offers exactly one way forward.
 */
export default async function AuthErrorPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const reason = typeof params.reason === 'string' ? params.reason : undefined;
  const failure = callbackErrorCopy(reason);

  return (
    <PublicShell>
      <div className="mx-auto w-full max-w-lg px-5 py-16">
        <Stack gap="lg">
          <h1 className="text-2xl font-medium tracking-tight text-ink-strong">
            {failure.title}
          </h1>

          <Card>
            <CardBody padding="roomy">
              <Stack gap="md">
                <Alert
                  tone={failure.retryable ? 'caution' : 'critical'}
                  title="What happened"
                >
                  {failure.detail}
                </Alert>

                <div className="flex flex-wrap gap-3">
                  <Link href="/login" className={buttonClasses()}>
                    Try signing in again
                  </Link>
                  <Link
                    href="/"
                    className={buttonClasses({ variant: 'ghost' })}
                  >
                    Back to the home page
                  </Link>
                </div>
              </Stack>
            </CardBody>
          </Card>
        </Stack>
      </div>
    </PublicShell>
  );
}
