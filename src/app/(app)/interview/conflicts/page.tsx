import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import {
  Alert,
  Card,
  CardBody,
  EmptyState,
  PageContainer,
  PageHeader,
  Stack,
  buttonClasses,
} from '@/components/ui';
import { createClient } from '@/lib/supabase/server';
import { getInterviewOrg, loadOpenConflicts } from '@/features/interview';

import { ConflictCard } from '../components/conflict-card';

export const metadata: Metadata = {
  title: 'Conflicting answers',
};

/**
 * Everywhere two answers disagree about the same thing.
 *
 * Nothing here is resolved automatically. A buyer will find a contradiction
 * in diligence and price it; the owner deciding now, with both claims and both
 * dates in front of them, is the whole point.
 */
export default async function InterviewConflictsPage() {
  const org = await getInterviewOrg();
  if (!org) redirect('/login');

  const db = await createClient();
  const conflicts = await loadOpenConflicts(db, org.orgId);

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          title="Answers that disagree"
          description="Two things you said cannot both be true as stated. Pick the right one, or tell us they are measuring different things."
          breadcrumbs={[
            { label: 'Exit interview', href: '/interview' },
            { label: 'Conflicts' },
          ]}
          actions={
            <Link
              href="/interview"
              className={buttonClasses({ variant: 'secondary' })}
            >
              Back to the interview
            </Link>
          }
        />

        {!org.canWrite ? (
          <Alert tone="info" title="Read-only seat">
            You can see these but only the owner or a collaborator can settle
            them.
          </Alert>
        ) : null}

        {conflicts.length === 0 ? (
          <Card>
            <CardBody padding="roomy">
              <EmptyState
                bare
                title="Nothing is in dispute"
                description="If a later answer contradicts an earlier one, it appears here with both claims and their dates, and nothing is overwritten until you choose."
                action={
                  <Link
                    href="/interview"
                    className={buttonClasses({ variant: 'primary' })}
                  >
                    Carry on with the interview
                  </Link>
                }
              />
            </CardBody>
          </Card>
        ) : (
          <Stack gap="sm">
            {conflicts.map((conflict) => (
              <ConflictCard key={conflict.id} conflict={conflict} />
            ))}
          </Stack>
        )}
      </Stack>
    </PageContainer>
  );
}
