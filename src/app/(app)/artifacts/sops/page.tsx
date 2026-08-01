import type { Metadata } from 'next';
import Link from 'next/link';

import {
  ARTIFACT_TEMPLATES,
  CreateArtifactForm,
  SOP_REQUIRED_ELEMENTS,
  listArtifacts,
  loadGenerationPacket,
  mineSopCandidates,
} from '@/features/artifacts';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  LinkButton,
  PageContainer,
  PageHeader,
  ProgressBar,
  Stack,
  TBody,
  Table,
  TableEmptyRow,
  THead,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { formatPct } from '@/lib/format';

import { requirePageOrg } from '../_lib/guard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'SOP library',
};

export default async function SopLibraryPage() {
  const guard = await requirePageOrg();
  if (!guard.ok) return guard.node;

  const { context } = guard;

  const packet = await loadGenerationPacket({
    orgId: context.orgId,
    orgName: context.orgName,
  });

  const existing = await listArtifacts(context.orgId, { type: 'sop' });

  // An SOP records the process it documents in a comment on its first section,
  // which is how the library pairs a procedure back to the process it came
  // from without inventing a second table.
  const existingByName = new Map(
    existing.map((summary) => [
      summary.artifact.title.replace(/^.*?:\s*/, '').trim().toLowerCase(),
      summary.artifact.id,
    ]),
  );

  const library = mineSopCandidates(packet);

  const candidates = library.candidates.map((candidate) => ({
    ...candidate,
    artifactId:
      candidate.artifactId ??
      existingByName.get(candidate.name.trim().toLowerCase()) ??
      null,
  }));

  const written = candidates.filter((candidate) => candidate.artifactId).length;

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          breadcrumbs={[
            { label: 'Documents', href: '/artifacts' },
            { label: 'SOP library' },
          ]}
          title="SOP library"
          description="The procedures this business runs on, worst gap first. A written procedure is what turns twenty-two years of knowing how into something a buyer can pay for."
        />

        {candidates.length === 0 ? (
          <EmptyState
            title="No procedures have been identified yet"
            description="Procedures are drawn from the interview — the tasks you describe doing, the processes you name, and the systems you run them on. Once you have been through the operations part of the interview, they will appear here ranked by which one matters most."
            action={
              <LinkButton href="/interview" size="sm">
                Continue the interview
              </LinkButton>
            }
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Procedures identified"
                value={String(candidates.length)}
              />
              <StatCard
                label="Written up"
                value={`${written} of ${candidates.length}`}
              />
              <StatCard
                label="Critical ones covered"
                value={formatPct(library.criticalCoveragePct, { decimals: 0 })}
                tone={library.criticalUndocumented > 0 ? 'critical' : 'positive'}
              />
            </div>

            {library.criticalUndocumented > 0 ? (
              <Alert tone="critical" title="Critical procedures with nothing written">
                {library.criticalUndocumented} procedure
                {library.criticalUndocumented === 1 ? '' : 's'} the business
                cannot run without{' '}
                {library.criticalUndocumented === 1 ? 'is' : 'are'} not written
                down anywhere. A buyer reads that as a reason to keep you on for
                a year.
              </Alert>
            ) : null}

            <Card>
              <CardHeader
                title="What needs writing"
                description="Ordered by urgency: how critical it is, whether anything is written down, how much of your week it takes, and whether anyone else can do it."
              />
              <CardBody padding="none">
                <Table>
                  <THead>
                    <Tr>
                      <Th>Procedure</Th>
                      <Th>Held by</Th>
                      <Th>Written down</Th>
                      <Th>Urgency</Th>
                      <Th>
                        <span className="sr-only">Action</span>
                      </Th>
                    </Tr>
                  </THead>
                  <TBody>
                    {candidates.length === 0 ? (
                      <TableEmptyRow colSpan={5}>
                        Nothing identified yet.
                      </TableEmptyRow>
                    ) : (
                      candidates.map((candidate) => (
                        <Tr key={candidate.entityId}>
                          <Td>
                            <span className="font-medium text-ink-strong">
                              {candidate.name}
                            </span>
                            <span className="mt-0.5 block text-2xs text-ink-faint">
                              {candidate.urgencyReason}
                            </span>
                            {candidate.quote ? (
                              <span className="mt-1 block max-w-prose text-2xs text-ink-muted italic">
                                &ldquo;{candidate.quote}&rdquo;
                              </span>
                            ) : null}
                          </Td>
                          <Td muted>
                            {candidate.performedBy ?? 'Not established'}
                            {candidate.hoursPerWeek !== null ? (
                              <span className="block text-2xs text-ink-faint">
                                {candidate.hoursPerWeek} hrs a week
                              </span>
                            ) : null}
                          </Td>
                          <Td>
                            <Badge
                              tone={
                                candidate.documented === true
                                  ? 'positive'
                                  : candidate.documented === false
                                    ? 'critical'
                                    : 'neutral'
                              }
                              size="sm"
                            >
                              {candidate.documented === true
                                ? candidate.testedWithin12Months === false
                                  ? 'Written, never tested'
                                  : 'Written'
                                : candidate.documented === false
                                  ? 'Nothing written'
                                  : 'Not established'}
                            </Badge>
                          </Td>
                          <Td>
                            <ProgressBar
                              value={candidate.urgency}
                              size="xs"
                              label="Urgency"
                              tone={
                                candidate.urgency >= 70
                                  ? 'critical'
                                  : candidate.urgency >= 40
                                    ? 'caution'
                                    : 'neutral'
                              }
                            />
                          </Td>
                          <Td align="right">
                            {candidate.artifactId ? (
                              <Link
                                href={`/artifacts/${candidate.artifactId}`}
                                className="text-xs text-accent underline underline-offset-2"
                              >
                                Open
                              </Link>
                            ) : (
                              <span className="text-2xs text-ink-faint">
                                Not started
                              </span>
                            )}
                          </Td>
                        </Tr>
                      ))
                    )}
                  </TBody>
                </Table>
              </CardBody>
            </Card>
          </>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Write one up"
              description="Each procedure becomes its own document with its own version history, and prints as a one-page sheet you can pin up in the shop."
            />
            <CardBody>
              <CreateArtifactForm
                options={[
                  {
                    type: 'sop',
                    label: ARTIFACT_TEMPLATES.sop.label,
                    description:
                      'One procedure, written so somebody who has never done it can.',
                    sectionCount: ARTIFACT_TEMPLATES.sop.sections.length,
                  },
                ]}
                fixedType="sop"
                canWrite={context.canWrite}
                submitLabel="Start this procedure"
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="What a usable procedure has to answer" level={3} />
            <CardBody>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink">
                {SOP_REQUIRED_ELEMENTS.map((element) => (
                  <li key={element}>{element}</li>
                ))}
              </ul>
              <p className="mt-3 text-2xs text-ink-faint">
                A procedure never records a password, an alarm code or a key. It
                records who holds the access and how it is handed over.
              </p>
            </CardBody>
          </Card>
        </div>
      </Stack>
    </PageContainer>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'critical' | 'positive';
}) {
  return (
    <Card>
      <CardBody>
        <p className="text-2xs text-ink-muted">{label}</p>
        <p
          className={
            tone === 'critical'
              ? 'mt-1 text-xl font-semibold text-critical'
              : tone === 'positive'
                ? 'mt-1 text-xl font-semibold text-accent'
                : 'mt-1 text-xl font-semibold text-ink-strong'
          }
        >
          {value}
        </p>
      </CardBody>
    </Card>
  );
}
