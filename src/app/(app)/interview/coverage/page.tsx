import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import {
  Accordion,
  AccordionItem,
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  EvidenceBadge,
  EvidenceLegend,
  PageContainer,
  PageHeader,
  ProgressBar,
  Stack,
  buttonClasses,
} from '@/components/ui';
import { formatPct } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import {
  ARC_META,
  DOMAIN_META,
  buildCoverage,
  buildGaps,
  buildRequirementViews,
  getInterviewOrg,
  listSessions,
  loadSessionContext,
  type RequirementView,
} from '@/features/interview';

export const metadata: Metadata = {
  title: 'Interview coverage',
};

const STATE_TONE = {
  satisfied: 'positive',
  partial: 'caution',
  missing: 'neutral',
  disputed: 'critical',
  not_applicable: 'neutral',
} as const;

const STATE_LABEL = {
  satisfied: 'Answered',
  partial: 'Partly answered',
  missing: 'Not asked yet',
  disputed: 'Disagrees',
  not_applicable: 'Does not apply',
} as const;

/**
 * Every one of the 88 things a buyer will want covered, and where each stands.
 *
 * Coverage is organization-wide: the state of a requirement is whichever
 * sitting touched it last, so this page does not reset when a new sitting
 * starts.
 */
export default async function InterviewCoveragePage() {
  const org = await getInterviewOrg();
  if (!org) redirect('/login');

  const db = await createClient();
  const sessions = await listSessions(db, org.orgId);
  const context = sessions[0]
    ? await loadSessionContext(db, org, sessions[0].id)
    : null;

  if (!context) {
    return (
      <PageContainer>
        <Stack gap="lg">
          <PageHeader
            title="Interview coverage"
            description="Every question a buyer will ask, and whether you have answered it."
          />
          <Card>
            <CardBody padding="roomy">
              <EmptyState
                bare
                title="Nothing to show yet"
                description="Once the interview starts, all eighty-eight subjects appear here with their state, the evidence behind them, and what is still open."
                action={
                  <Link
                    href="/interview"
                    className={buttonClasses({ variant: 'primary' })}
                  >
                    Start the interview
                  </Link>
                }
              />
            </CardBody>
          </Card>
        </Stack>
      </PageContainer>
    );
  }

  const requirements = buildRequirementViews(context);
  const coverage = buildCoverage(
    requirements,
    context.session.metadata.domainTurnCounts,
  );
  const gaps = buildGaps(requirements, context);
  const gapKeys = new Set(gaps.map((gap) => gap.intentKey));

  const byDomain = new Map<string, RequirementView[]>();

  for (const requirement of requirements) {
    const bucket = byDomain.get(requirement.domain);
    if (bucket) bucket.push(requirement);
    else byDomain.set(requirement.domain, [requirement]);
  }

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          title="Interview coverage"
          description="Every question a buyer will ask, and whether you have answered it. An honest gap is worth more here than a guess."
          status={
            org.canWrite ? undefined : <Badge tone="neutral">Read only</Badge>
          }
          actions={
            <Link
              href="/interview"
              className={buttonClasses({ variant: 'primary' })}
            >
              Back to the interview
            </Link>
          }
        >
          <ProgressBar
            value={coverage.coveragePct}
            label="Overall question coverage"
            valueLabel={`${formatPct(coverage.coveragePct, { decimals: 0 })} of the question list`}
            tone="info"
          />
        </PageHeader>

        {!org.canWrite ? (
          <Alert tone="info" title="This seat can review coverage">
            Only an owner or collaborator can answer interview questions. You
            can still see what has been covered and where the gaps are.
          </Alert>
        ) : null}

        <EvidenceLegend />

        {coverage.arcs.map((arc) => (
          <Card key={arc.arc}>
            <CardHeader
              title={`${ARC_META[arc.arc].ordinal}. ${arc.label}`}
              description={arc.question}
              actions={
                <span className="text-xs text-ink-muted">
                  {formatPct(arc.coveragePct, { decimals: 0 })}
                </span>
              }
            />
            <CardBody padding="none">
              <Accordion>
                {arc.domains.map((domain) => {
                  const entries = byDomain.get(domain.domain) ?? [];

                  return (
                    <AccordionItem
                      key={domain.domain}
                      title={domain.label}
                      description={DOMAIN_META[domain.domain]?.purpose}
                      aside={`${domain.satisfied + domain.partial} of ${domain.total}`}
                    >
                      <ul className="space-y-3">
                        {entries.map((requirement) => (
                          <li
                            key={requirement.id}
                            className="rounded-md border border-line p-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <p className="max-w-prose text-sm">
                                {requirement.label}
                              </p>
                              <div className="flex items-center gap-2">
                                {requirement.bestEvidenceGrade ? (
                                  <EvidenceBadge
                                    grade={
                                      requirement.state === 'disputed'
                                        ? 'disputed'
                                        : requirement.bestEvidenceGrade
                                    }
                                    variant="pips"
                                  />
                                ) : null}
                                <Badge tone={STATE_TONE[requirement.state]}>
                                  {STATE_LABEL[requirement.state]}
                                </Badge>
                              </div>
                            </div>

                            {requirement.buyerReason ? (
                              <p className="mt-1.5 max-w-prose text-xs text-ink-muted">
                                {requirement.buyerReason}
                              </p>
                            ) : null}

                            <p className="mt-1.5 text-2xs text-ink-faint">
                              Importance {requirement.importance} of 5 ·
                              {requirement.timesAsked === 0
                                ? ' not asked yet'
                                : ` asked ${requirement.timesAsked} time${requirement.timesAsked === 1 ? '' : 's'}`}
                              {gapKeys.has(requirement.intentKey)
                                ? ' · recorded as a gap'
                                : ''}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </CardBody>
          </Card>
        ))}

        <Card>
          <CardHeader
            title="Open gaps"
            description="Questions you were asked and could not answer. These are findings, not blanks, and you will not be asked them again."
          />
          <CardBody padding={gaps.length === 0 ? 'roomy' : 'default'}>
            {gaps.length === 0 ? (
              <EmptyState
                bare
                size="sm"
                title="No gaps recorded"
                description="When you say you do not know something, it lands here with the reason and turns into a piece of work with a next step."
              />
            ) : (
              <ul className="space-y-2">
                {gaps.map((gap) => (
                  <li
                    key={gap.intentKey}
                    className="rounded-md border border-line px-3 py-2"
                  >
                    <p className="text-sm">{gap.label}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {gap.reason}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </Stack>
    </PageContainer>
  );
}
