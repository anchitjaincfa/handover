import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import {
  ARTIFACT_TEMPLATES,
  ArtifactDocument,
  DocumentDisclaimer,
  DocumentEvidenceKey,
  GenerateRunner,
  ReviewControls,
  ReviewStateBadge,
  SectionControls,
  buildIdentifierList,
  findDisclosureViolations,
  generationAvailability,
  getArtifactDetail,
  loadGenerationPacket,
  personaForSectionKey,
  requiresAnonymity,
  summarizeProvenance,
  type DocumentSection,
} from '@/features/artifacts';
import {
  DISCLOSURE_STAGE_DESCRIPTION,
  DISCLOSURE_STAGE_LABEL,
  ShareManager,
  defaultExpiry,
  listAccessLog,
  listShareLinks,
  toDateTimeLocal,
} from '@/features/sharing';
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
  THead,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { formatDate, formatDateTime } from '@/lib/format';

import { requirePageOrg } from '../_lib/guard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Document',
};

interface PageProps {
  params: Promise<{ artifactId: string }>;
}

export default async function ArtifactPage({ params }: PageProps) {
  const { artifactId } = await params;
  const guard = await requirePageOrg();
  if (!guard.ok) return guard.node;

  const { context } = guard;
  const detail = await getArtifactDetail(context.orgId, artifactId);
  if (!detail) notFound();

  const { artifact, versions, current } = detail;
  const template = ARTIFACT_TEMPLATES[artifact.type];
  const availability = generationAvailability();

  const packet = await loadGenerationPacket({
    orgId: context.orgId,
    orgName: context.orgName,
    disclosureStage: artifact.disclosureStage,
  });

  // The teaser check runs on stored text, not only at generation, because a
  // person can paste a name into the editor afterwards.
  const identifiers = requiresAnonymity(artifact.disclosureStage)
    ? buildIdentifierList(packet)
    : [];

  const violationsBySection = new Map<string, number>();
  let totalViolations = 0;

  if (current && identifiers.length > 0) {
    for (const section of current.sections) {
      const count = findDisclosureViolations(
        section.markdown,
        identifiers,
      ).length;
      violationsBySection.set(section.sectionKey, count);
      totalViolations += count;
    }
  }

  const editable =
    current !== null &&
    current.version.reviewState !== 'approved' &&
    current.version.reviewState !== 'disclosed' &&
    current.version.reviewState !== 'superseded';

  const sections: DocumentSection[] = (current?.sections ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((section) => {
      const leaks = violationsBySection.get(section.sectionKey) ?? 0;
      const summary = summarizeProvenance(section.provenance);
      const persona = personaForSectionKey(section.sectionKey);

      return {
        key: section.sectionKey,
        title: section.title,
        position: section.position,
        markdown: section.markdown,
        provenance: section.provenance,
        actions: (
          <SectionControls
            artifactId={artifact.id}
            versionId={current!.version.id}
            sectionKey={section.sectionKey}
            sectionTitle={section.title}
            markdown={section.markdown}
            approvalState={section.approvalState}
            canWrite={context.canWrite}
            editable={editable}
            generationEnabled={availability.enabled}
            generationDisabledReason={availability.reason}
          />
        ),
        note: (
          <div className="space-y-2">
            {persona && artifact.type === 'objection_pack' ? (
              <p className="text-2xs text-ink-faint">{persona.summary}</p>
            ) : null}

            {summary.total > 0 ? (
              <p className="text-2xs text-ink-faint">
                {summary.total} claim{summary.total === 1 ? '' : 's'} ·{' '}
                {summary.facts} tied to a recorded fact · {summary.projections}{' '}
                calculated · {summary.assumptions} assumption
                {summary.assumptions === 1 ? '' : 's'} · {summary.quoted} with
                your own words
              </p>
            ) : null}

            {leaks > 0 ? (
              <Alert tone="critical">
                {leaks} identifying detail{leaks === 1 ? '' : 's'} in this
                section. A teaser cannot go out with {leaks === 1 ? 'it' : 'them'}{' '}
                in.
              </Alert>
            ) : null}
          </div>
        ),
      };
    });

  const headerList = await headers();
  const host = headerList.get('x-forwarded-host') ?? headerList.get('host');
  const proto = headerList.get('x-forwarded-proto') ?? 'https';
  const origin = host ? `${proto}://${host}` : '';

  const shareLinks = await listShareLinks(context.orgId, {
    artifactId: artifact.id,
  });
  const accessLog = await listAccessLog(context.orgId, { limit: 40 });

  const approvedVersions = versions
    .filter(
      (version) =>
        version.reviewState === 'approved' || version.reviewState === 'disclosed',
    )
    .map((version) => ({
      id: version.id,
      version: version.version,
      reviewState: version.reviewState,
      label: `Version ${version.version} — ${formatDate(version.createdAt, 'medium')}`,
    }));

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          breadcrumbs={[
            { label: 'Documents', href: '/artifacts' },
            { label: artifact.title },
          ]}
          title={artifact.title}
          description={template.label}
          status={
            current ? <ReviewStateBadge state={current.version.reviewState} /> : null
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <LinkButton
                href={`/print/artifacts/${artifact.id}`}
                variant="secondary"
                size="sm"
              >
                Print / Save as PDF
              </LinkButton>
            </div>
          }
        />

        <Card>
          <CardBody className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info" size="sm">
                {DISCLOSURE_STAGE_LABEL[artifact.disclosureStage]}
              </Badge>
              {packet.snapshotId ? null : (
                <Badge tone="caution" size="sm">
                  No analysis snapshot yet
                </Badge>
              )}
            </div>
            <p className="text-sm text-ink-muted">
              {DISCLOSURE_STAGE_DESCRIPTION[artifact.disclosureStage]}
            </p>
            {packet.snapshotId ? null : (
              <p className="text-xs text-ink-faint">
                The figures in this document come from the analysis, and the
                analysis has not run yet. Finish the interview first, or the
                written sections will be mostly gaps.
              </p>
            )}
          </CardBody>
        </Card>

        {!current ? (
          <Alert tone="caution" title="This document has no version yet">
            Something went wrong when it was created. Start again from the
            documents page.
          </Alert>
        ) : (
          <>
            <Card>
              <CardHeader
                title="Where this is up to"
                description="Nothing reaches a buyer until it has been through these stages."
              />
              <CardBody>
                <ReviewControls
                  artifactId={artifact.id}
                  versionId={current.version.id}
                  state={current.version.reviewState}
                  canWrite={context.canWrite}
                  canApprove={context.canAdminister}
                  sectionCount={current.sections.length}
                  approvedSectionCount={
                    current.sections.filter(
                      (section) => section.approvalState === 'approved',
                    ).length
                  }
                  emptySectionCount={
                    current.sections.filter(
                      (section) => section.markdown.trim() === '',
                    ).length
                  }
                  disclosureViolationCount={totalViolations}
                />
              </CardBody>
            </Card>

            {editable && context.canWrite ? (
              <Card>
                <CardHeader
                  title="Write it"
                  description="Each section is written and saved on its own. You can stop at any point and pick it up later."
                />
                <CardBody>
                  <GenerateRunner
                    artifactId={artifact.id}
                    versionId={current.version.id}
                    sections={current.sections.map((section) => ({
                      key: section.sectionKey,
                      title: section.title,
                      hasText: section.markdown.trim() !== '',
                    }))}
                    enabled={availability.enabled}
                    disabledReason={availability.reason}
                  />
                </CardBody>
              </Card>
            ) : null}

            <Card>
              <CardBody>
                <ArtifactDocument
                  sections={sections}
                  showProvenance
                  emptySectionMessage="Not written yet. Use “Write this” above, or type it in yourself."
                />
              </CardBody>
            </Card>

            <DocumentEvidenceKey />
            <DocumentDisclaimer />
          </>
        )}

        <Card>
          <CardHeader
            title="Version history"
            description="Every version is kept. Compare any two to see exactly what changed."
          />
          <CardBody padding="none">
            <Table>
              <THead>
                <Tr>
                  <Th>Version</Th>
                  <Th>Review</Th>
                  <Th>What changed</Th>
                  <Th>Created</Th>
                  <Th>
                    <span className="sr-only">Open</span>
                  </Th>
                </Tr>
              </THead>
              <TBody>
                {versions.map((version, index) => (
                  <Tr key={version.id}>
                    <Td>Version {version.version}</Td>
                    <Td>
                      <ReviewStateBadge state={version.reviewState} />
                    </Td>
                    <Td muted className="max-w-md">
                      {version.changelog ?? '—'}
                    </Td>
                    <Td muted nowrap>
                      {formatDateTime(version.createdAt)}
                    </Td>
                    <Td align="right">
                      <Link
                        href={
                          versions[index + 1]
                            ? `/artifacts/${artifact.id}/versions/${version.id}?compare=${versions[index + 1].id}`
                            : `/artifacts/${artifact.id}/versions/${version.id}`
                        }
                        className="text-xs text-accent underline underline-offset-2"
                      >
                        {versions[index + 1] ? 'Compare' : 'Open'}
                      </Link>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </CardBody>
        </Card>

        <ShareManager
          targets={[
            {
              artifactId: artifact.id,
              title: artifact.title,
              stage: artifact.disclosureStage,
              approvedVersions,
            },
          ]}
          links={shareLinks}
          accessLog={accessLog.filter((entry) =>
            shareLinks.some((link) => link.id === entry.shareLinkId),
          )}
          canAdminister={context.canAdminister}
          origin={origin}
          defaultExpiresLocal={toDateTimeLocal(defaultExpiry(30))}
        />
      </Stack>
    </PageContainer>
  );
}
