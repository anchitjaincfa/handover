import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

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
import { getInterviewOrg, loadInterviewBundle } from '@/features/interview';

import { InterviewRoom } from './interview-room';

export const metadata: Metadata = {
  title: 'Interview sitting',
};

interface InterviewSessionPageProps {
  params: Promise<{ sessionId: string }>;
}

/**
 * One sitting of the exit interview.
 *
 * The server does the reading; the room is a Client Component because the
 * conversation streams. No Supabase client and no auth ever crosses that
 * boundary — only the resolved bundle.
 */
export default async function InterviewSessionPage({
  params,
}: InterviewSessionPageProps) {
  const { sessionId } = await params;

  const org = await getInterviewOrg();
  if (!org) redirect('/login');

  const db = await createClient();
  const bundle = await loadInterviewBundle(db, org, sessionId);

  if (!bundle) notFound();

  return (
    <PageContainer>
      <Stack gap="md">
        <PageHeader
          title="Exit interview"
          description={`${bundle.businessName} — answer in your own words. You can pause at any point.`}
          breadcrumbs={[
            { label: 'Exit interview', href: '/interview' },
            { label: bundle.session.title },
          ]}
        />

        {!org.canWrite ? (
          <Alert tone="info" title="You are reading this, not answering it">
            Your seat can see the interview but cannot add to it. Ask the owner
            for a collaborator seat if you need to answer.
          </Alert>
        ) : null}

        {bundle.pendingQuestion?.recovered ? (
          <Alert tone="caution" title="Picking up a lost question">
            Your last answer was saved, but the next question never made it to
            the screen. Here it is again — nothing was lost.
          </Alert>
        ) : null}

        {!bundle.aiEnabled ? (
          <Alert tone="info" title="Running on the written question list">
            The written interview is running end to end. Every question is the
            same one a buyer asks; only the wording is fixed rather than
            conversational.
          </Alert>
        ) : null}

        {org.canWrite ? (
          <InterviewRoom bundle={bundle} />
        ) : (
          <Card>
            <CardBody>
              {bundle.messages.length === 0 ? (
                <EmptyState
                  bare
                  title="Nothing said yet"
                  description="Once the owner starts answering, the whole conversation appears here."
                  action={
                    <Link
                      href="/interview"
                      className={buttonClasses({ variant: 'secondary' })}
                    >
                      Back to the interview
                    </Link>
                  }
                />
              ) : (
                <ol className="space-y-4">
                  {bundle.messages.map((message) => (
                    <li key={message.id}>
                      <p className="text-2xs uppercase tracking-wide text-ink-muted">
                        {message.role === 'user' ? 'Owner' : 'Handover'}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                        {message.content}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardBody>
          </Card>
        )}
      </Stack>
    </PageContainer>
  );
}
