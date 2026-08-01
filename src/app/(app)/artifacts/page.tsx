import type { Metadata } from 'next';
import Link from 'next/link';

import {
  ARTIFACT_TEMPLATE_LIST,
  CreateArtifactForm,
  ReviewStateBadge,
  listArtifacts,
  type CreateArtifactOption,
} from '@/features/artifacts';
import { DISCLOSURE_STAGE_SHORT } from '@/features/sharing';
import {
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
import { formatDate } from '@/lib/format';

import { requirePageOrg } from './_lib/guard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Documents',
};

const TEMPLATE_BLURB: Record<string, string> = {
  playbook:
    'The operating manual. Everything a stranger would need to run the business on Monday.',
  sop: 'One procedure, written so somebody who has never done it can.',
  objection_pack:
    'What each kind of buyer will object to, and the answer that holds up.',
  diligence_qa:
    'The standard buyer question list, filled in from what you have already told us.',
  teaser: 'A one-page anonymous summary. Nothing that identifies the business.',
  cim: 'The full confidential memorandum, for a buyer who has signed an NDA.',
  action_plan: 'What to fix, in what order, and what each fix is worth.',
  refresh_changelog: 'What has changed since the last time this was current.',
  net_proceeds:
    'An illustrative walk from price to what actually reaches your bank account.',
};

export default async function ArtifactLibraryPage() {
  const guard = await requirePageOrg();
  if (!guard.ok) return guard.node;

  const { context } = guard;
  const summaries = await listArtifacts(context.orgId);

  const options: CreateArtifactOption[] = ARTIFACT_TEMPLATE_LIST.map(
    (template) => ({
      type: template.type,
      label: template.label,
      description: TEMPLATE_BLURB[template.type] ?? template.label,
      sectionCount: template.sections.length,
    }),
  );

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          title="Documents"
          description="Everything a buyer will read, built from what you have told us. Each one keeps its own version history, and nothing leaves the building until you approve it."
          actions={
            <LinkButton href="/artifacts/diligence" variant="secondary" size="sm">
              Diligence Q&amp;A
            </LinkButton>
          }
        />

        <Card>
          <CardHeader title="Your documents" />
          <CardBody padding="none">
            <Table>
              <THead>
                <Tr>
                  <Th>Document</Th>
                  <Th>Stage</Th>
                  <Th>Review</Th>
                  <Th>Written</Th>
                  <Th numeric>Versions</Th>
                  <Th numeric>Links</Th>
                  <Th>Updated</Th>
                </Tr>
              </THead>
              <TBody>
                {summaries.length === 0 ? (
                  <TableEmptyRow colSpan={7}>
                    Nothing here yet. Start with the playbook — it is the one a
                    buyer reads first, and everything else draws on the same
                    material.
                  </TableEmptyRow>
                ) : (
                  summaries.map((summary) => {
                    const written = summary.sectionCount
                      ? (summary.generatedSectionCount /
                          summary.sectionCount) *
                        100
                      : 0;

                    return (
                      <Tr key={summary.artifact.id}>
                        <Td>
                          <Link
                            href={`/artifacts/${summary.artifact.id}`}
                            className="font-medium text-ink-strong underline-offset-2 hover:underline"
                          >
                            {summary.artifact.title}
                          </Link>
                        </Td>
                        <Td muted>
                          {
                            DISCLOSURE_STAGE_SHORT[
                              summary.artifact.disclosureStage
                            ]
                          }
                        </Td>
                        <Td>
                          {summary.latestVersion ? (
                            <ReviewStateBadge
                              state={summary.latestVersion.reviewState}
                            />
                          ) : (
                            <Badge tone="neutral" size="sm">
                              Not started
                            </Badge>
                          )}
                        </Td>
                        <Td>
                          <ProgressBar
                            value={written}
                            size="xs"
                            label={`${summary.generatedSectionCount} of ${summary.sectionCount} sections`}
                            tone={written === 100 ? 'positive' : 'caution'}
                          />
                        </Td>
                        <Td numeric>{summary.versionCount}</Td>
                        <Td numeric>{summary.shareLinkCount}</Td>
                        <Td muted nowrap>
                          {formatDate(summary.artifact.updatedAt, 'medium')}
                        </Td>
                      </Tr>
                    );
                  })
                )}
              </TBody>
            </Table>
          </CardBody>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Card>
            <CardHeader
              title="Start a new document"
              description="Each one is built from the same set of facts, so they cannot contradict each other."
            />
            <CardBody>
              <CreateArtifactForm
                options={options}
                canWrite={context.canWrite}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Elsewhere" level={3} />
            <CardBody className="space-y-3 text-sm">
              <LibraryLink
                href="/artifacts/sops"
                title="SOP library"
                blurb="Procedures mined from what you have described, worst gap first."
              />
              <LibraryLink
                href="/artifacts/objections"
                title="Objection simulator"
                blurb="Practise against three kinds of buyer before you meet one."
              />
              <LibraryLink
                href="/artifacts/diligence"
                title="Diligence Q&amp;A"
                blurb="The standard question list, with the gaps in red."
              />
              <LibraryLink
                href="/artifacts/data-room"
                title="Data-room checklist"
                blurb="Every document a buyer will ask for, and where yours is."
              />
              <LibraryLink
                href="/artifacts/registry"
                title="Relationship registry"
                blurb="Who holds each customer and vendor, and who inherits them."
              />
              <LibraryLink
                href="/artifacts/refresh"
                title="Refresh and changelog"
                blurb="What has changed since these were written."
              />
            </CardBody>
          </Card>
        </div>

        {summaries.length === 0 ? (
          <EmptyState
            title="Why the playbook comes first"
            description="Seven out of ten small businesses that go to market never sell, and the most common reason is that the business runs on one person's memory. Writing it down is the single highest-value thing you can do before a buyer asks."
          />
        ) : null}
      </Stack>
    </PageContainer>
  );
}

function LibraryLink({
  href,
  title,
  blurb,
}: {
  href: string;
  title: string;
  blurb: string;
}) {
  return (
    <Link href={href} className="block rounded-md p-2 hover:bg-surface-sunken">
      <span className="block font-medium text-ink-strong">{title}</span>
      <span className="mt-0.5 block text-xs text-ink-muted">{blurb}</span>
    </Link>
  );
}
