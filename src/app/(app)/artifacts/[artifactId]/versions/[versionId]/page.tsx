import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import {
  ArtifactDocument,
  ReviewStateBadge,
  collapseUnchanged,
  diffSections,
  diffStats,
  getVersionDetail,
  listVersions,
  toDocumentSections,
  type DiffRow,
  type SectionDiff,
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
  cx,
} from '@/components/ui';
import { formatDateTime } from '@/lib/format';

import { requirePageOrg } from '../../../_lib/guard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Document version',
};

interface PageProps {
  params: Promise<{ artifactId: string; versionId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ArtifactVersionPage({
  params,
  searchParams,
}: PageProps) {
  const { artifactId, versionId } = await params;
  const query = await searchParams;
  const compareId = typeof query.compare === 'string' ? query.compare : null;

  const guard = await requirePageOrg();
  if (!guard.ok) return guard.node;

  const { context } = guard;

  const detail = await getVersionDetail(context.orgId, artifactId, versionId);
  if (!detail) notFound();

  const allVersions = await listVersions(context.orgId, artifactId);

  const comparison = compareId
    ? await getVersionDetail(context.orgId, artifactId, compareId)
    : null;

  const sectionDiffs = comparison
    ? diffSections(comparison.sections, detail.sections)
    : [];

  const changed = sectionDiffs.filter(
    (section) => section.status !== 'unchanged',
  );

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          breadcrumbs={[
            { label: 'Documents', href: '/artifacts' },
            { label: detail.artifact.title, href: `/artifacts/${artifactId}` },
            { label: `Version ${detail.version.version}` },
          ]}
          title={`${detail.artifact.title} — version ${detail.version.version}`}
          description={
            comparison
              ? `Compared against version ${comparison.version.version}.`
              : 'Pick another version below to see what changed.'
          }
          status={<ReviewStateBadge state={detail.version.reviewState} />}
          actions={
            <LinkButton
              href={`/print/artifacts/${artifactId}?version=${versionId}`}
              variant="secondary"
              size="sm"
            >
              Print / Save as PDF
            </LinkButton>
          }
        />

        {detail.version.changelog ? (
          <Alert tone="info" title="What changed in this version">
            {detail.version.changelog}
          </Alert>
        ) : null}

        <Card>
          <CardHeader title="Compare with" level={3} />
          <CardBody className="flex flex-wrap gap-2">
            {allVersions
              .filter((version) => version.id !== versionId)
              .map((version) => (
                <Link
                  key={version.id}
                  href={`/artifacts/${artifactId}/versions/${versionId}?compare=${version.id}`}
                  className={cx(
                    'rounded-md border px-3 py-1.5 text-xs',
                    compareId === version.id
                      ? 'border-accent bg-accent text-ink-inverse'
                      : 'border-line text-ink hover:bg-surface-sunken',
                  )}
                >
                  Version {version.version} ·{' '}
                  {formatDateTime(version.createdAt)}
                </Link>
              ))}
            {allVersions.length <= 1 ? (
              <p className="text-sm text-ink-muted">
                This is the only version so far. Once you start a second one,
                you will be able to see the two side by side.
              </p>
            ) : null}
          </CardBody>
        </Card>

        {comparison ? (
          <Card>
            <CardHeader
              title="Differences"
              description={`${changed.length} of ${sectionDiffs.length} sections changed. The left column is version ${comparison.version.version}; the right is version ${detail.version.version}.`}
            />
            <CardBody className="space-y-8">
              {changed.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  Nothing in the text changed between these two versions.
                </p>
              ) : (
                changed.map((section) => (
                  <SectionDiffView key={section.sectionKey} section={section} />
                ))
              )}
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardHeader title="This version, as it reads" />
          <CardBody>
            <ArtifactDocument
              sections={toDocumentSections(detail.sections)}
              showProvenance
            />
          </CardBody>
        </Card>
      </Stack>
    </PageContainer>
  );
}

function SectionDiffView({ section }: { section: SectionDiff }) {
  const rows = collapseUnchanged(section.rows, 2);
  const stats = diffStats(section.rows);

  return (
    <section>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink-strong">
          {section.title}
        </h3>
        <span className="flex items-center gap-2 text-2xs">
          <Badge
            tone={
              section.status === 'added'
                ? 'positive'
                : section.status === 'removed'
                  ? 'critical'
                  : 'info'
            }
            size="sm"
          >
            {section.status === 'added'
              ? 'New section'
              : section.status === 'removed'
                ? 'Removed'
                : 'Rewritten'}
          </Badge>
          <span className="text-ink-faint">
            +{stats.added + stats.changed} / −{stats.removed + stats.changed}
          </span>
        </span>
      </header>

      <div className="scroll-x mt-3 overflow-x-auto rounded-md border border-line">
        <table className="w-full table-fixed border-collapse font-mono text-2xs">
          <caption className="sr-only">
            Side-by-side comparison of {section.title}
          </caption>
          <tbody>
            {rows.map((row, index) => {
              if (row.op === 'collapsed') {
                return (
                  <tr key={`c${index}`}>
                    <td
                      colSpan={2}
                      className="border-y border-line bg-surface-sunken px-3 py-1 text-center text-ink-faint"
                    >
                      {row.count} unchanged line{row.count === 1 ? '' : 's'}
                    </td>
                  </tr>
                );
              }

              return <DiffRowView key={index} row={row} />;
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DiffRowView({ row }: { row: DiffRow }) {
  const leftTone =
    row.op === 'removed' || row.op === 'changed'
      ? 'bg-critical-soft text-ink'
      : '';
  const rightTone =
    row.op === 'added' || row.op === 'changed'
      ? 'bg-accent-soft text-ink'
      : '';

  return (
    <tr className="align-top">
      <td
        className={cx(
          'w-1/2 border-r border-line px-3 py-1 break-words whitespace-pre-wrap',
          leftTone,
        )}
      >
        {row.left ?? ''}
      </td>
      <td className={cx('w-1/2 px-3 py-1 break-words whitespace-pre-wrap', rightTone)}>
        {row.right ?? ''}
      </td>
    </tr>
  );
}
