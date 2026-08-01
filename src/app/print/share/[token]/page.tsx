import type { Metadata } from 'next';

import {
  ArtifactDocument,
  DocumentCover,
  parseStoredProvenance,
  type DocumentSection,
} from '@/features/artifacts';
import {
  DISCLOSURE_STAGE_LABEL,
  DisclosureFooter,
  ShareGate,
  buildWatermarkText,
  requestFingerprint,
  resolveShareRequest,
} from '@/features/sharing';
import { PublicShell } from '@/components/app-shell';

import { PrintFrame } from '../../print-frame';

/** A printable copy of a shared document, behind the same link and passcode. */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Print shared document',
  robots: { index: false, follow: false, nocache: true },
};

interface PageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PrintSharedArtifactPage({
  params,
  searchParams,
}: PageProps) {
  const { token } = await params;
  const query = await searchParams;

  const result = await resolveShareRequest({
    token,
    opened: query.open === '1',
    requestPath: `/print/share/${token}`,
  });

  // Same rule as the screen route: a denial is data, and it never explains
  // itself to the visitor.
  if (result.outcome !== 'granted') {
    return (
      <PublicShell>
        <ShareGate
          token={token}
          print
          denied={result.outcome === 'denied'}
        />
      </PublicShell>
    );
  }

  const { view } = result;
  const ipAddress = await requestFingerprint();

  const watermarkText = view.watermark
    ? buildWatermarkText({ label: view.watermark, ipAddress })
    : null;

  const sections: DocumentSection[] = view.sections.map((section) => ({
    key: section.key,
    title: section.title,
    position: section.position,
    markdown: section.markdown,
    provenance: parseStoredProvenance(section.provenance),
  }));

  const stageLabel = DISCLOSURE_STAGE_LABEL[view.stage];
  const orgLabel = view.stage === 'teaser' ? 'Confidential' : view.orgName;

  return (
    <PrintFrame
      documentTitle={view.title}
      contextLabel={orgLabel}
      footerLeft={`${stageLabel} · Version ${view.version}`}
      footerRight={watermarkText}
      watermarkText={watermarkText}
    >
      <DocumentCover
        title={view.title}
        orgName={orgLabel}
        stage={view.stage}
        stageLabel={stageLabel}
        version={view.version}
        versionDate={view.expiresAt}
        watermarkText={watermarkText}
      />

      <div className="mt-8">
        <ArtifactDocument
          sections={sections}
          showProvenance={view.stage !== 'teaser'}
          pageBreakBetweenSections
          emptySectionMessage="This section has not been released."
        />
      </div>

      <DisclosureFooter
        orgName={view.stage === 'teaser' ? 'the seller' : view.orgName}
        stageLabel={stageLabel}
        watermarkText={watermarkText}
        expiresAt={view.expiresAt}
      />
    </PrintFrame>
  );
}
