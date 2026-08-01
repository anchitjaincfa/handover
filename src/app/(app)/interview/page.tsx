import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  KeyValueList,
  PageContainer,
  PageHeader,
  ProgressRing,
  Stack,
  buttonClasses,
} from '@/components/ui';
import { formatDateTime, formatRelativeAge } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import {
  ARC_META,
  SESSION_PHASE,
  SESSION_PHASE_LABEL,
  buildRequirementViews,
  buildCoverage,
  getInterviewOrg,
  listSessions,
  loadSessionContext,
} from '@/features/interview';
import { StartInterviewButtons } from './components/start-interview-buttons';

export const metadata: Metadata = {
  title: 'Exit interview',
};

const PHASE_TONE = {
  draft: 'neutral',
  active: 'info',
  paused: 'caution',
  review: 'positive',
  complete: 'positive',
  abandoned: 'neutral',
} as const;

/**
 * The interview home. Three states, all of which must render:
 *   - no session yet          → what the interview is and how to begin
 *   - a session in progress   → resume it, with what is left
 *   - everything finished     → the summary and the refresh offer
 */
export default async function InterviewPage() {
  const org = await getInterviewOrg();

  if (!org) redirect('/login');

  const db = await createClient();
  const sessions = await listSessions(db, org.orgId);

  const live = sessions.find(
    (session) =>
      session.phase === SESSION_PHASE.ACTIVE ||
      session.phase === SESSION_PHASE.PAUSED ||
      session.phase === SESSION_PHASE.DRAFT ||
      session.phase === SESSION_PHASE.REVIEW,
  );

  // Coverage is org-wide, so it can be read from any session's context.
  const reference = live ?? sessions[0];
  const context = reference
    ? await loadSessionContext(db, org, reference.id)
    : null;

  const coverage = context
    ? buildCoverage(
        buildRequirementViews(context),
        context.session.metadata.domainTurnCounts,
      )
    : null;

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          title="Exit interview"
          description="A buyer will ask you a few hundred questions. This asks them first, one at a time, and writes down the answers in a form a buyer can check."
          status={
            org.canWrite ? undefined : <Badge tone="neutral">Read only</Badge>
          }
          actions={
            org.canWrite ? (
              <StartInterviewButtons
                hasLiveSession={Boolean(live)}
                liveSessionId={live?.id ?? null}
              />
            ) : undefined
          }
        />

        {coverage ? (
          <Card>
            <CardHeader
              title="Where you are"
              description="Three conversations, fourteen subjects, eighty-eight things a buyer will want covered."
            />
            <CardBody>
              <div className="grid gap-6 sm:grid-cols-3">
                {coverage.arcs.map((arc) => (
                  <div key={arc.arc} className="flex items-center gap-4">
                    <ProgressRing
                      value={arc.coveragePct}
                      size={64}
                      label={`${arc.label} coverage`}
                    />
                    <div>
                      <p className="text-sm font-medium">{arc.label}</p>
                      <p className="text-xs text-ink-muted">
                        {ARC_META[arc.arc].typicalMinutes}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardHeader
            title="Your sittings"
            description="The interview is meant to be done in stages. Stop whenever you like; it picks up where you left off."
          />
          <CardBody padding={sessions.length === 0 ? 'roomy' : 'default'}>
            {sessions.length === 0 ? (
              <EmptyState
                bare
                title="No sittings yet"
                description="Once you start, every question and every answer is recorded here, and you can pause and come back as often as you need."
                action={
                  org.canWrite ? (
                    <StartInterviewButtons
                      hasLiveSession={false}
                      liveSessionId={null}
                    />
                  ) : undefined
                }
              />
            ) : (
              <Stack gap="sm">
                {sessions.map((session) => (
                  <Link
                    key={session.id}
                    href={`/interview/${session.id}`}
                    className="block rounded-md border border-line p-4 transition-colors hover:border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">{session.title}</p>
                        <p className="text-xs text-ink-muted">
                          Started {formatDateTime(session.startedAt)} ·{' '}
                          {session.turnCount} question
                          {session.turnCount === 1 ? '' : 's'} answered ·
                          last touched {formatRelativeAge(session.updatedAt)}
                        </p>
                      </div>
                      <Badge tone={PHASE_TONE[session.phase]}>
                        {SESSION_PHASE_LABEL[session.phase]}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </Stack>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="What to expect" />
          <CardBody>
            <KeyValueList
              divided
              items={[
                {
                  key: 'how-long',
                  label: 'How long',
                  value:
                    'Two to three hours in total, usually across three or four sittings. No sitting has to be longer than you want.',
                },
                {
                  key: 'handy',
                  label: 'What to have handy',
                  value:
                    'Nothing. If a question needs a number you do not have, say so and it is written down as something to find later.',
                },
                {
                  key: 'never',
                  label: 'What is never asked',
                  value:
                    'Passwords, alarm codes, PINs, bank logins or recovery phrases. If you offer one it is removed before anything is saved. What gets recorded is whose name an account is in and how control passes to a new owner.',
                },
                {
                  key: 'unknown',
                  label: '"I do not know"',
                  value:
                    'A complete answer. It is recorded once, as a gap with a reason, and you are not asked again.',
                },
              ]}
            />
          </CardBody>
        </Card>

        <p className="text-xs text-ink-muted">
          <Link className="underline" href="/interview/coverage">
            See every question and where it stands
          </Link>
          {' · '}
          <Link className="underline" href="/interview/conflicts">
            Review answers that disagree
          </Link>
        </p>
      </Stack>
    </PageContainer>
  );
}
