import Link from 'next/link';

import {
  EmptyState,
  PageContainer,
  PageHeader,
  buttonClasses,
} from '@/components/ui';

import type { WorkspaceResolution } from './access';

/**
 * The three states every authenticated page has to handle before it has data:
 * signed out, signed in with no organization, and pointed at an organization
 * the member cannot reach. Rendering a real page instead of throwing keeps the
 * EMPTY-data pass in the verification bar honest.
 */
export function WorkspaceGate({
  resolution,
  title,
}: {
  resolution: Exclude<WorkspaceResolution, { status: 'ok' }>;
  title: string;
}) {
  if (resolution.status === 'signed_out') {
    return (
      <PageContainer>
        <PageHeader title={title} />
        <EmptyState
          title="Sign in to continue"
          description="This page belongs to a business workspace. Sign in with the email address you used, and it will open where you left off."
          action={
            <Link href="/login" className={buttonClasses({ size: 'md' })}>
              Sign in
            </Link>
          }
        />
      </PageContainer>
    );
  }

  if (resolution.status === 'no_membership') {
    return (
      <PageContainer>
        <PageHeader title={title} />
        <EmptyState
          title="You are not part of a business workspace yet"
          description="Create one for your business, or open the invitation link the owner sent you. If you were expecting access, ask them to send the link again."
          action={
            <Link href="/intake" className={buttonClasses({ size: 'md' })}>
              Set up my business
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader title={title} />
      <EmptyState
        title="That business is not one of yours"
        description="You are signed in, but this workspace is not on your list. Switch to one of your own, or ask the owner for access."
        action={
          <Link href="/dashboard" className={buttonClasses({ size: 'md' })}>
            Back to my dashboard
          </Link>
        }
      />
    </PageContainer>
  );
}
