'use client';

import { useRouter, useSelectedLayoutSegment } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { Card, CardBody, PageContainer, Stack } from '@/components/ui';

/** Segments a person with no business profile is still allowed to open. */
const ALWAYS_ALLOWED = new Set(['intake', 'settings', 'advisor']);

export interface ProfileGateProps {
  /** False until the intake wizard has recorded its first answers. */
  hasProfile: boolean;
  children: ReactNode;
}

/**
 * Sends someone with an empty business straight to the intake wizard.
 *
 * A Next 16 layout cannot see the pathname on the server, and the redirect
 * target (`/intake`) is a child of this very layout, so a server redirect
 * would loop. `useSelectedLayoutSegment` gives the active child segment, which
 * is exactly the one piece of information needed to redirect everywhere except
 * intake itself.
 *
 * Access control is **not** done here — that is the layout's job, server-side,
 * before this ever renders. This only decides which authenticated screen a
 * person lands on first, so doing it on the client is safe.
 */
export function ProfileGate({ hasProfile, children }: ProfileGateProps) {
  const segment = useSelectedLayoutSegment();
  const router = useRouter();

  const blocked =
    !hasProfile && (segment === null || !ALWAYS_ALLOWED.has(segment));

  useEffect(() => {
    if (blocked) router.replace('/intake');
  }, [blocked, router]);

  if (blocked) {
    return (
      <PageContainer>
        <Card>
          <CardBody padding="roomy">
            <Stack gap="sm">
              <h1 className="text-lg font-medium text-ink-strong">
                Let us start with your business
              </h1>
              <p className="measure text-sm text-ink-muted">
                There is nothing recorded here yet, so there is nothing to
                show. Taking you to the short set of questions that gets us
                going. If nothing happens,{' '}
                <a href="/intake" className="underline hover:text-ink">
                  open the business profile
                </a>
                .
              </p>
            </Stack>
          </CardBody>
        </Card>
      </PageContainer>
    );
  }

  return <>{children}</>;
}
