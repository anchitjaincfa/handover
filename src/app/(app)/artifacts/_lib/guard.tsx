import 'server-only';

/**
 * Shared page scaffolding for the documents section.
 *
 * `_lib` is not a route — the underscore keeps it out of the router.
 */

import type { ReactNode } from 'react';

import { getOrgContext, type OrgContext } from '@/features/artifacts';
import { Alert, EmptyState, PageContainer } from '@/components/ui';

export async function requirePageOrg(): Promise<
  { ok: true; context: OrgContext } | { ok: false; node: ReactNode }
> {
  const context = await getOrgContext();

  if (context) return { ok: true, context };

  return {
    ok: false,
    node: (
      <PageContainer>
        <Alert tone="critical" title="Please sign in">
          Sign in to see the documents for your business. If you have just
          signed up, finish the intake first so there is a business to attach
          them to.
        </Alert>
      </PageContainer>
    ),
  };
}

export function NoDataYet({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <EmptyState title={title} description={description} action={action} />
  );
}
