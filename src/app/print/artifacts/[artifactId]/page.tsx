import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import {
  ArtifactDocument,
  DocumentCover,
  DocumentEvidenceKey,
  getArtifactDetail,
  getOrgContext,
  getVersionDetail,
  toDocumentSections,
} from '@/features/artifacts';
import {
  DISCLOSURE_STAGE_LABEL,
  DisclosureFooter,
} from '@/features/sharing';
import { Alert, PageContainer } from '@/components/ui';

import { PrintFrame } from '../../print-frame';

/**
 * The owner's own printable copy. Unlike the share route this shows every
 * section whatever its approval state, because the owner is allowed to print a
 * draft and mark it up on paper — which is how most of them will read it.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Print document',
  robots: { index: false, follow: false },
};

interface PageProps {
  params: Promise<{ artifactId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PrintArtifactPage({
  params,
  searchParams,
}: PageProps) {
  const { artifactId } = await params;
  const query = await searchParams;
  const requestedVersionId =
    typeof query.version === 'string' ? query.version : null;

  const context = await getOrgContext();

  if (!context) {
    return (
      <PageContainer className="max-w-lg">
        <Alert tone="critical" title="Please sign in">
          You need to be signed in to print a document from your own business.
        </Alert>
      </PageContainer>
    );
  }

  const detail = await getArtifactDetail(context.orgId, artifactId);
  if (!detail) notFound();

  const versionDetail = requestedVersionId
    ? await getVersionDetail(context.orgId, artifactId, requestedVersionId)
    : detail.current;

  if (!versionDetail) {
    return (
      <PageContainer className="max-w-lg">
        <Alert tone="caution" title="Nothing to print yet">
          This document has no version to print. Write a section first.
        </Alert>
      </PageContainer>
    );
  }

  const stageLabel =
    DISCLOSURE_STAGE_LABEL[detail.artifact.disclosureStage];

  const watermarkText =
    detail.artifact.disclosureStage === 'buyer_only'
      ? 'Confidential — internal working copy'
      : null;

  const isDraft = versionDetail.version.reviewState !== 'approved' &&
    versionDetail.version.reviewState !== 'disclosed';

  return (
    <PrintFrame
      documentTitle={detail.artifact.title}
      contextLabel={context.orgName}
      footerLeft={`${stageLabel} · Version ${versionDetail.version.version}${isDraft ? ' · DRAFT' : ''}`}
      footerRight={watermarkText}
      watermarkText={isDraft ? 'DRAFT — not approved for disclosure' : watermarkText}
    >
      {isDraft ? (
        <Alert
          tone="caution"
          title="This is a draft"
          className="mb-6"
          data-print="keep"
        >
          This version has not been approved for disclosure. Do not send it to a
          buyer.
        </Alert>
      ) : null}

      <DocumentCover
        title={detail.artifact.title}
        orgName={context.orgName}
        stage={detail.artifact.disclosureStage}
        stageLabel={stageLabel}
        version={versionDetail.version.version}
        versionDate={versionDetail.version.createdAt}
        watermarkText={
          isDraft ? 'DRAFT — not approved for disclosure' : watermarkText
        }
      />

      <div className="mt-8">
        <ArtifactDocument
          sections={toDocumentSections(versionDetail.sections)}
          showProvenance={detail.artifact.disclosureStage !== 'teaser'}
          pageBreakBetweenSections
          emptySectionMessage="Not written yet."
        />
      </div>

      {detail.artifact.disclosureStage !== 'teaser' ? (
        <DocumentEvidenceKey className="mt-10" />
      ) : null}

      <DisclosureFooter
        orgName={context.orgName}
        stageLabel={stageLabel}
        watermarkText={watermarkText}
        expiresAt={null}
      />
    </PrintFrame>
  );
}
