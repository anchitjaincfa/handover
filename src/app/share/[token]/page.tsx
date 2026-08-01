import type { Metadata } from 'next';
import Link from 'next/link';

import {
  ArtifactDocument,
  DocumentDisclaimer,
  DocumentEvidenceKey,
  parseStoredProvenance,
  type DocumentSection,
} from '@/features/artifacts';
import {
  DISCLOSURE_STAGE_LABEL,
  DisclosureFooter,
  ShareGate,
  Watermarked,
  buildWatermarkText,
  requestFingerprint,
  resolveShareRequest,
} from '@/features/sharing';
import { PublicShell } from '@/components/app-shell';
import {
  Badge,
  Card,
  CardBody,
  LinkButton,
  PageContainer,
  ScreenOnly,
  Stack,
} from '@/components/ui';
import { formatDate } from '@/lib/format';

/**
 * The buyer-facing view of a shared document.
 *
 * Never indexed, never cached. A disclosure-staged link is the whole security
 * model, and a cached render would outlive a revocation.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shared document',
  robots: { index: false, follow: false, nocache: true },
};

interface PageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SharedArtifactPage({
  params,
  searchParams,
}: PageProps) {
  const { token } = await params;
  const query = await searchParams;
  const opened = query.open === '1';

  const result = await resolveShareRequest({
    token,
    opened,
    requestPath: `/share/${token}`,
  });

  if (result.outcome === 'needs_passcode') {
    return (
      <PublicShell>
        <ShareGate token={token} />
      </PublicShell>
    );
  }

  // A denial is DATA, not an exception — the RPC audited it inside the same
  // transaction. It never says whether the link or the passcode was the
  // problem, and neither does this page.
  if (result.outcome === 'denied') {
    return (
      <PublicShell>
        <ShareGate token={token} denied />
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

  const body = (
    <PageContainer className="max-w-4xl">
      <Stack gap="lg">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={view.stage === 'teaser' ? 'neutral' : 'info'} size="sm">
              {stageLabel}
            </Badge>
            <span className="text-2xs text-ink-faint">
              Version {view.version}
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-ink-strong">
            {view.title}
          </h1>

          <p className="text-sm text-ink-muted">
            {view.stage === 'teaser'
              ? 'An anonymous summary. The business is not named at this stage.'
              : view.orgName}
          </p>
        </header>

        <ScreenOnly>
          <div className="flex flex-wrap items-center gap-3">
            <LinkButton
              href={`/print/share/${token}?open=1`}
              variant="secondary"
              size="sm"
            >
              Print / Save as PDF
            </LinkButton>
            <span className="text-2xs text-ink-faint">
              Opens a clean copy in your browser&rsquo;s print dialog, where you
              can choose &ldquo;Save as PDF&rdquo;.
            </span>
          </div>
        </ScreenOnly>

        {sections.length === 0 ? (
          <Card>
            <CardBody>
              <p className="text-sm text-ink-muted">
                Nothing in this document has been approved for release yet. The
                person who shared it will let you know when it is ready.
              </p>
            </CardBody>
          </Card>
        ) : (
          <>
            <ArtifactDocument
              sections={sections}
              showProvenance={view.stage !== 'teaser'}
            />

            {view.stage !== 'teaser' ? (
              <ScreenOnly>
                <DocumentEvidenceKey />
              </ScreenOnly>
            ) : null}
          </>
        )}

        <DocumentDisclaimer />

        <DisclosureFooter
          orgName={view.stage === 'teaser' ? 'the seller' : view.orgName}
          stageLabel={stageLabel}
          watermarkText={watermarkText}
          expiresAt={view.expiresAt}
        />

        <ScreenOnly className="text-2xs text-ink-faint">
          <p>
            This link stops working on {formatDate(view.expiresAt, 'long')}.{' '}
            <Link href="/" className="underline underline-offset-2">
              What is Handover?
            </Link>
          </p>
        </ScreenOnly>
      </Stack>
    </PageContainer>
  );

  return (
    <PublicShell>
      {watermarkText ? (
        <Watermarked text={watermarkText}>{body}</Watermarked>
      ) : (
        body
      )}
    </PublicShell>
  );
}
