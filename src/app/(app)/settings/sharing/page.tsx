import type { Metadata } from 'next';
import { headers } from 'next/headers';

import {
  listArtifacts,
  listVersions,
  type ArtifactSummary,
  type ArtifactVersionRecord,
} from '@/features/artifacts';
import {
  ShareManager,
  defaultExpiry,
  listAccessLog,
  listShareLinks,
  toDateTimeLocal,
  type ShareAccessEntry,
  type ShareLinkRecord,
  type ShareTarget,
} from '@/features/sharing';
import { requireOrgContext } from '@/features/org';
import { Alert, Badge, PageHeader, Stack } from '@/components/ui';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Sharing and access log',
  robots: { index: false, follow: false },
};

interface ReadResult<T> {
  value: T;
  unavailable: boolean;
}

async function readSafely<T>(
  read: () => Promise<T>,
  fallback: T,
): Promise<ReadResult<T>> {
  try {
    return { value: await read(), unavailable: false };
  } catch {
    return { value: fallback, unavailable: true };
  }
}

async function requestOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const forwardedHost = requestHeaders
    .get('x-forwarded-host')
    ?.split(',')[0]
    ?.trim();
  const host = forwardedHost || requestHeaders.get('host')?.trim();
  const forwardedProto = requestHeaders
    .get('x-forwarded-proto')
    ?.split(',')[0]
    ?.trim();
  const localHost =
    host?.startsWith('localhost') || host?.startsWith('127.0.0.1');
  const protocol =
    forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : localHost
        ? 'http'
        : 'https';

  return host ? `${protocol}://${host}` : '';
}

async function loadShareTargets(
  orgId: string,
  artifacts: readonly ArtifactSummary[],
): Promise<{
  targets: ShareTarget[];
  unavailable: boolean;
}> {
  const versionReads = await Promise.all(
    artifacts.map(async ({ artifact }) => ({
      artifact,
      versions: await readSafely<ArtifactVersionRecord[]>(
        () => listVersions(orgId, artifact.id),
        [],
      ),
    })),
  );

  const targets = versionReads.flatMap(({ artifact, versions }) => {
    const approvedVersions = versions.value
      .filter(
        (version) =>
          version.reviewState === 'approved' ||
          version.reviewState === 'disclosed',
      )
      .map((version) => ({
        id: version.id,
        version: version.version,
        reviewState: version.reviewState,
        label: `Version ${version.version} — ${formatDate(version.createdAt, 'medium')}`,
      }));

    if (approvedVersions.length === 0) return [];

    return [
      {
        artifactId: artifact.id,
        title: artifact.title,
        stage: artifact.disclosureStage,
        approvedVersions,
      } satisfies ShareTarget,
    ];
  });

  return {
    targets,
    unavailable: versionReads.some(({ versions }) => versions.unavailable),
  };
}

/**
 * One owner-facing place for disclosure-staged links and their access history.
 *
 * The shared manager performs all mutations through server actions. This page
 * only assembles approved document versions and request-scoped, RLS-protected
 * reads; it never handles a share token or passcode itself.
 */
export default async function SharingSettingsPage() {
  const context = await requireOrgContext('/settings/sharing');

  if (context.org.isDemo) {
    return (
      <Stack gap="lg">
        <PageHeader
          title="Sharing"
          description="Create controlled links for buyer-ready documents and see when each link was opened."
          status={<Badge tone="neutral">Demonstration</Badge>}
        />

        <Alert tone="info" title="Sharing is off for the demonstration business">
          The demonstration data is public and cannot be sent through a private
          buyer link. Switch to your own business to create a link with an
          expiry date, passcode, watermark and access log.
        </Alert>
      </Stack>
    );
  }

  if (!context.isAdmin) {
    return (
      <Stack gap="lg">
        <PageHeader
          title="Sharing"
          description="Create controlled links for buyer-ready documents and see when each link was opened."
          status={<Badge tone="neutral">Read only</Badge>}
        />

        <ShareManager
          targets={[]}
          links={[]}
          accessLog={[]}
          canAdminister={false}
          origin=""
          defaultExpiresLocal={toDateTimeLocal(defaultExpiry(30))}
        />
      </Stack>
    );
  }

  const [artifactsRead, linksRead, accessLogRead, origin] = await Promise.all([
    readSafely<ArtifactSummary[]>(
      () => listArtifacts(context.org.id),
      [],
    ),
    readSafely<ShareLinkRecord[]>(
      () => listShareLinks(context.org.id),
      [],
    ),
    readSafely<ShareAccessEntry[]>(
      () => listAccessLog(context.org.id, { limit: 100 }),
      [],
    ),
    requestOrigin(),
  ]);

  const targetRead = await loadShareTargets(
    context.org.id,
    artifactsRead.value,
  );
  const hasUnavailableData =
    artifactsRead.unavailable ||
    linksRead.unavailable ||
    accessLogRead.unavailable ||
    targetRead.unavailable;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Sharing"
        description="Create controlled links for buyer-ready documents and see when each link was opened."
        status={<Badge tone="info">Owner controls</Badge>}
      />

      <Alert tone="caution" title="Send the passcode separately">
        A shared document can contain sensitive business information. If you
        require a passcode, send it by text or in a different message from the
        link. Withdrawing a link stops it immediately.
      </Alert>

      {hasUnavailableData ? (
        <Alert tone="critical" title="Some sharing information is unavailable">
          No records were changed. Refresh the page before creating or
          withdrawing a link so you can see the latest documents and access
          history.
        </Alert>
      ) : null}

      <ShareManager
        targets={targetRead.targets}
        links={linksRead.value}
        accessLog={accessLogRead.value}
        canAdminister
        origin={origin}
        defaultExpiresLocal={toDateTimeLocal(defaultExpiry(30))}
      />
    </Stack>
  );
}
