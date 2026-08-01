import type { Metadata } from 'next';
import Link from 'next/link';

import {
  ARTIFACT_TEMPLATES,
  CreateArtifactForm,
  GrillSession,
  OBJECTION_SEVERITY_LABEL,
  OBJECTION_SEVERITY_TONE,
  PERSONA_LIST,
  generationAvailability,
  getArtifactDetail,
  listArtifacts,
  summarizeObjectionPack,
  type ObjectionSeverity,
} from '@/features/artifacts';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  LinkButton,
  PageContainer,
  PageHeader,
  Stack,
  TBody,
  Table,
  TableEmptyRow,
  THead,
  Td,
  Th,
  Tr,
} from '@/components/ui';

import { requirePageOrg } from '../_lib/guard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Objection simulator',
};

export default async function ObjectionsPage() {
  const guard = await requirePageOrg();
  if (!guard.ok) return guard.node;

  const { context } = guard;
  const availability = generationAvailability();

  const packs = await listArtifacts(context.orgId, { type: 'objection_pack' });
  const latest = packs[0] ?? null;

  const detail = latest
    ? await getArtifactDetail(context.orgId, latest.artifact.id)
    : null;

  const summary = detail?.current
    ? summarizeObjectionPack(detail.current.sections)
    : null;

  const allObjections = detail?.current
    ? detail.current.sections.flatMap((section) =>
        summarizeObjectionPack([section]).dealBreakers.length ||
        section.markdown.includes('|')
          ? []
          : [],
      )
    : [];

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          breadcrumbs={[
            { label: 'Documents', href: '/artifacts' },
            { label: 'Objection simulator' },
          ]}
          title="Objection simulator"
          description="Three kinds of buyer look at the same business and object to three different things. Rehearse against each of them before you meet one, then keep the prepared answers in a pack."
          actions={
            latest ? (
              <LinkButton
                href={`/artifacts/${latest.artifact.id}`}
                variant="secondary"
                size="sm"
              >
                Open the pack
              </LinkButton>
            ) : null
          }
        />

        <div className="grid gap-4 md:grid-cols-3">
          {PERSONA_LIST.map((persona) => (
            <Card key={persona.id}>
              <CardBody className="space-y-2">
                <h2 className="text-sm font-semibold text-ink-strong">
                  {persona.name}
                </h2>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {persona.summary}
                </p>
                <p className="text-2xs leading-relaxed text-ink-faint">
                  <span className="font-medium">Walks away over:</span>{' '}
                  {persona.walkAwayTriggers[0]}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>

        {summary && summary.total > 0 ? (
          <Card>
            <CardHeader
              title="Your objection pack"
              description={`${summary.total} objections recorded across the three buyer types.`}
              actions={
                <div className="flex flex-wrap gap-1.5">
                  {(
                    Object.entries(summary.bySeverity) as Array<
                      [ObjectionSeverity, number]
                    >
                  )
                    .filter(([, count]) => count > 0)
                    .map(([severity, count]) => (
                      <Badge
                        key={severity}
                        tone={OBJECTION_SEVERITY_TONE[severity] ?? 'neutral'}
                        size="sm"
                      >
                        {count} {OBJECTION_SEVERITY_LABEL[severity] ?? severity}
                      </Badge>
                    ))}
                </div>
              }
            />
            <CardBody padding="none">
              <Table>
                <THead>
                  <Tr>
                    <Th>Objection</Th>
                    <Th>What triggers it here</Th>
                    <Th>The fix that removes it</Th>
                  </Tr>
                </THead>
                <TBody>
                  {summary.dealBreakers.length === 0 ? (
                    <TableEmptyRow colSpan={3}>
                      No deal-breakers in the pack. Everything recorded so far
                      affects price or structure rather than whether a deal
                      happens at all.
                    </TableEmptyRow>
                  ) : (
                    summary.dealBreakers.map((row, index) => (
                      <Tr key={index}>
                        <Td>
                          <span className="font-medium text-ink-strong">
                            {row.objection}
                          </span>
                        </Td>
                        <Td muted>{row.trigger}</Td>
                        <Td muted>{row.fix}</Td>
                      </Tr>
                    ))
                  )}
                </TBody>
              </Table>
            </CardBody>
          </Card>
        ) : (
          <Card>
            <CardHeader
              title="Build the objection pack"
              description="One generator, three buyers. Each section is written for a different kind of buyer using the same evidence, so nothing in one contradicts another."
            />
            <CardBody className="space-y-4">
              <p className="text-sm text-ink-muted">
                The pack holds between twenty-five and forty objections. Each
                one carries how badly it hurts, the thing in this business that
                provokes it, an answer that stands up to the evidence, and the
                work that removes it for good.
              </p>
              <CreateArtifactForm
                options={[
                  {
                    type: 'objection_pack',
                    label: ARTIFACT_TEMPLATES.objection_pack.label,
                    description:
                      'What each kind of buyer will object to, and the answer that holds up.',
                    sectionCount:
                      ARTIFACT_TEMPLATES.objection_pack.sections.length,
                  },
                ]}
                fixedType="objection_pack"
                canWrite={context.canWrite}
                submitLabel="Start the objection pack"
              />
            </CardBody>
          </Card>
        )}

        {allObjections.length > 0 ? null : null}

        <div>
          <h2 className="text-lg font-semibold tracking-tight text-ink-strong">
            Grill me
          </h2>
          <p className="mt-1 max-w-prose text-sm text-ink-muted">
            The buyer asks a hard question drawn from your own file, you answer
            it in your own words, and they tell you how it landed and how they
            would rather have heard it. Nothing here is saved.
          </p>
        </div>

        <GrillSession
          personas={PERSONA_LIST.map((persona) => ({
            id: persona.id,
            name: persona.name,
            summary: persona.summary,
          }))}
          enabled={availability.enabled}
          disabledReason={availability.reason}
        />

        {latest ? (
          <p className="text-2xs text-ink-faint">
            Answers worth keeping belong in{' '}
            <Link
              href={`/artifacts/${latest.artifact.id}`}
              className="underline underline-offset-2"
            >
              the objection pack
            </Link>
            , which is versioned and can be shared.
          </p>
        ) : null}

        <Alert tone="neutral">
          These are simulated buyers, built from what a real one in each
          category typically cares about. They are a rehearsal, not a
          prediction, and they are not a substitute for a deal advisor.
        </Alert>
      </Stack>
    </PageContainer>
  );
}
