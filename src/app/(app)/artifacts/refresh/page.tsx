import type { Metadata } from 'next';
import Link from 'next/link';

import {
  ARTIFACT_TEMPLATES,
  CreateArtifactForm,
  ReviewStateBadge,
  listArtifacts,
  loadGenerationPacket,
} from '@/features/artifacts';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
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
import { formatDate, formatRelativeAge } from '@/lib/format';

import { requirePageOrg } from '../_lib/guard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Refresh and changelog',
};

/** Anything older than this is worth a second look before a buyer reads it. */
const STALE_AFTER_DAYS = 90;

export default async function RefreshPage() {
  const guard = await requirePageOrg();
  if (!guard.ok) return guard.node;

  const { context } = guard;

  const summaries = await listArtifacts(context.orgId);
  const packet = await loadGenerationPacket({
    orgId: context.orgId,
    orgName: context.orgName,
  });

  const now = Date.now();

  // Staleness is derived on read. There is no cron in this system, and a
  // document does not become out of date on a schedule anyway — it becomes out
  // of date when the facts underneath it move.
  const rows = summaries.map((summary) => {
    const versionDate = summary.latestVersion?.createdAt ?? null;
    const ageDays = versionDate
      ? Math.floor((now - new Date(versionDate).getTime()) / 86_400_000)
      : null;

    const snapshotDrift =
      summary.latestVersion &&
      packet.snapshotId &&
      summary.latestVersion.snapshotId !== packet.snapshotId;

    return {
      summary,
      versionDate,
      ageDays,
      snapshotDrift: Boolean(snapshotDrift),
      stale:
        Boolean(snapshotDrift) ||
        (ageDays !== null && ageDays > STALE_AFTER_DAYS),
    };
  });

  const staleCount = rows.filter((row) => row.stale).length;
  const changelogs = summaries.filter(
    (summary) => summary.artifact.type === 'refresh_changelog',
  );

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          breadcrumbs={[
            { label: 'Documents', href: '/artifacts' },
            { label: 'Refresh and changelog' },
          ]}
          title="Refresh and changelog"
          description="A playbook written in March and shown to a buyer in November is a liability. This is what has moved underneath your documents since they were last written."
        />

        {summaries.length === 0 ? (
          <EmptyState
            title="Nothing to refresh yet"
            description="Once you have written a document, this page will tell you when the facts underneath it have changed and which sections need rewriting."
          />
        ) : (
          <>
            {staleCount > 0 ? (
              <Alert tone="caution" title="Some documents are behind the facts">
                {staleCount} document{staleCount === 1 ? '' : 's'}{' '}
                {staleCount === 1 ? 'was' : 'were'} written against an older
                view of the business. Read{' '}
                {staleCount === 1 ? 'it' : 'them'} before anyone else does.
              </Alert>
            ) : (
              <Alert tone="positive" title="Everything is current">
                Every document was written against the analysis as it stands
                today.
              </Alert>
            )}

            <Card>
              <CardHeader
                title="Where each document stands"
                description="Freshness is worked out when you open this page, against the newest analysis snapshot."
              />
              <CardBody padding="none">
                <Table>
                  <THead>
                    <Tr>
                      <Th>Document</Th>
                      <Th>Review</Th>
                      <Th>Last written</Th>
                      <Th>Freshness</Th>
                      <Th>What changed since</Th>
                    </Tr>
                  </THead>
                  <TBody>
                    {rows.map((row) => (
                      <Tr key={row.summary.artifact.id}>
                        <Td>
                          <Link
                            href={`/artifacts/${row.summary.artifact.id}`}
                            className="font-medium text-ink-strong underline-offset-2 hover:underline"
                          >
                            {row.summary.artifact.title}
                          </Link>
                        </Td>
                        <Td>
                          {row.summary.latestVersion ? (
                            <ReviewStateBadge
                              state={row.summary.latestVersion.reviewState}
                            />
                          ) : (
                            <Badge tone="neutral" size="sm">
                              Not started
                            </Badge>
                          )}
                        </Td>
                        <Td muted nowrap>
                          {row.versionDate
                            ? formatRelativeAge(row.versionDate)
                            : 'Never'}
                        </Td>
                        <Td>
                          <Badge
                            tone={row.stale ? 'caution' : 'positive'}
                            size="sm"
                          >
                            {row.stale ? 'Behind' : 'Current'}
                          </Badge>
                        </Td>
                        <Td muted className="max-w-sm">
                          {row.snapshotDrift
                            ? 'The analysis has been recalculated since this was written. Figures in it may no longer match the dashboards.'
                            : row.stale
                              ? `Written ${formatDate(row.versionDate, 'medium')}. Nothing has changed underneath it, but it is old enough to reread.`
                              : '—'}
                        </Td>
                      </Tr>
                    ))}
                  </TBody>
                </Table>
              </CardBody>
            </Card>

            {packet.openConflictCount > 0 ? (
              <Alert tone="critical" title="Unresolved contradictions">
                {packet.openConflictCount} answer
                {packet.openConflictCount === 1 ? '' : 's'} in the file
                contradict{packet.openConflictCount === 1 ? 's' : ''} an earlier
                one. Documents written now will carry the contradiction into
                whatever a buyer reads.{' '}
                <Link
                  href="/interview/conflicts"
                  className="underline underline-offset-2"
                >
                  Settle them first.
                </Link>
              </Alert>
            ) : null}
          </>
        )}

        <Card>
          <CardHeader
            title="Changelogs on file"
            description="A written record of what moved between two points in time, for a buyer who came back after six months."
          />
          <CardBody padding="none">
            <Table>
              <THead>
                <Tr>
                  <Th>Changelog</Th>
                  <Th>Review</Th>
                  <Th>Created</Th>
                </Tr>
              </THead>
              <TBody>
                {changelogs.length === 0 ? (
                  <TableEmptyRow colSpan={3}>
                    None yet. Write one when you go back to market after a
                    period of work, so a returning buyer can see exactly what
                    you fixed.
                  </TableEmptyRow>
                ) : (
                  changelogs.map((summary) => (
                    <Tr key={summary.artifact.id}>
                      <Td>
                        <Link
                          href={`/artifacts/${summary.artifact.id}`}
                          className="font-medium text-ink-strong underline-offset-2 hover:underline"
                        >
                          {summary.artifact.title}
                        </Link>
                      </Td>
                      <Td>
                        {summary.latestVersion ? (
                          <ReviewStateBadge
                            state={summary.latestVersion.reviewState}
                          />
                        ) : null}
                      </Td>
                      <Td muted nowrap>
                        {formatDate(summary.artifact.createdAt, 'medium')}
                      </Td>
                    </Tr>
                  ))
                )}
              </TBody>
            </Table>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Write a changelog" level={3} />
          <CardBody>
            <CreateArtifactForm
              options={[
                {
                  type: 'refresh_changelog',
                  label: ARTIFACT_TEMPLATES.refresh_changelog.label,
                  description:
                    'What has changed since the last time these documents were current.',
                  sectionCount:
                    ARTIFACT_TEMPLATES.refresh_changelog.sections.length,
                },
              ]}
              fixedType="refresh_changelog"
              canWrite={context.canWrite}
              submitLabel="Start a changelog"
            />
          </CardBody>
        </Card>
      </Stack>
    </PageContainer>
  );
}
