import 'server-only';

/**
 * All artifact reads and writes.
 *
 * Everything goes through the request-scoped Supabase client, so RLS decides
 * what this user can see. There is no service-role client here and no
 * background job — a version exists because somebody pressed a button while
 * they were signed in.
 */

import type {
  ArtifactReviewState,
  ArtifactStatus,
  ArtifactType,
  DisclosureStage,
  SectionApprovalState,
} from '@/contracts/domain';
import type { Database, Json } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';

import { buildChangelog, diffSections } from './diff';
import { parseStoredProvenance } from './provenance';
import { ARTIFACT_TEMPLATES } from './templates';
import type {
  ArtifactDetail,
  ArtifactRecord,
  ArtifactSectionRecord,
  ArtifactSummary,
  ArtifactVersionDetail,
  ArtifactVersionRecord,
  ProvenanceCitation,
} from './types';

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

type SectionUpdate =
  Database['public']['Tables']['er_artifact_section']['Update'];

/**
 * Provenance is a plain jsonb array. The generated `Json` type is structural,
 * and our citation interface is not assignable to it without a round trip, so
 * we do the round trip rather than reach for `any`.
 */
function toJson(value: readonly ProvenanceCitation[]): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}

// ---------------------------------------------------------------------------
// Row mapping
// ---------------------------------------------------------------------------

interface ArtifactRow {
  id: string;
  org_id: string;
  artifact_type: string;
  title: string;
  disclosure_stage: string;
  status: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface VersionRow {
  id: string;
  org_id: string;
  artifact_id: string;
  version: number;
  snapshot_id: string | null;
  projection_versions: unknown;
  review_state: string;
  changelog: string | null;
  created_by: string | null;
  created_at: string;
}

interface SectionRow {
  id: string;
  org_id: string;
  artifact_version_id: string;
  section_key: string;
  title: string;
  position: number;
  content_markdown: string;
  provenance: unknown;
  approval_state: string;
  updated_at: string;
}

function toArtifact(row: ArtifactRow): ArtifactRecord {
  return {
    id: row.id,
    orgId: row.org_id,
    type: row.artifact_type as ArtifactType,
    title: row.title,
    disclosureStage: row.disclosure_stage as DisclosureStage,
    status: row.status as ArtifactStatus,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toVersion(row: VersionRow): ArtifactVersionRecord {
  const versions: Record<string, number> = {};

  if (row.projection_versions && typeof row.projection_versions === 'object') {
    for (const [key, value] of Object.entries(
      row.projection_versions as Record<string, unknown>,
    )) {
      if (typeof value === 'number') versions[key] = value;
    }
  }

  return {
    id: row.id,
    orgId: row.org_id,
    artifactId: row.artifact_id,
    version: row.version,
    snapshotId: row.snapshot_id,
    projectionVersions: versions,
    reviewState: row.review_state as ArtifactReviewState,
    changelog: row.changelog,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function toSection(row: SectionRow): ArtifactSectionRecord {
  return {
    id: row.id,
    orgId: row.org_id,
    artifactVersionId: row.artifact_version_id,
    sectionKey: row.section_key,
    title: row.title,
    position: row.position,
    markdown: row.content_markdown,
    provenance: parseStoredProvenance(row.provenance),
    approvalState: row.approval_state as SectionApprovalState,
    updatedAt: row.updated_at,
  };
}

const ARTIFACT_COLUMNS =
  'id, org_id, artifact_type, title, disclosure_stage, status, created_by, created_at, updated_at';
const VERSION_COLUMNS =
  'id, org_id, artifact_id, version, snapshot_id, projection_versions, review_state, changelog, created_by, created_at';
const SECTION_COLUMNS =
  'id, org_id, artifact_version_id, section_key, title, position, content_markdown, provenance, approval_state, updated_at';

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export async function listArtifacts(
  orgId: string,
  options: { type?: ArtifactType } = {},
): Promise<ArtifactSummary[]> {
  const supabase = await createClient();

  let query = supabase
    .from('er_artifact')
    .select(ARTIFACT_COLUMNS)
    .eq('org_id', orgId)
    .neq('status', 'archived')
    .order('updated_at', { ascending: false });

  if (options.type) query = query.eq('artifact_type', options.type);

  const { data: artifactRows, error } = await query;
  if (error || !artifactRows || artifactRows.length === 0) return [];

  const artifacts = (artifactRows as ArtifactRow[]).map(toArtifact);
  const artifactIds = artifacts.map((artifact) => artifact.id);

  const { data: versionRows } = await supabase
    .from('er_artifact_version')
    .select(VERSION_COLUMNS)
    .eq('org_id', orgId)
    .in('artifact_id', artifactIds)
    .order('version', { ascending: false });

  const versions = ((versionRows ?? []) as VersionRow[]).map(toVersion);
  const versionsByArtifact = new Map<string, ArtifactVersionRecord[]>();

  for (const version of versions) {
    const bucket = versionsByArtifact.get(version.artifactId);
    if (bucket) bucket.push(version);
    else versionsByArtifact.set(version.artifactId, [version]);
  }

  const latestVersionIds = [...versionsByArtifact.values()]
    .map((list) => list[0]?.id)
    .filter((id): id is string => Boolean(id));

  const { data: sectionRows } = latestVersionIds.length
    ? await supabase
        .from('er_artifact_section')
        .select('id, artifact_version_id, approval_state, content_markdown')
        .eq('org_id', orgId)
        .in('artifact_version_id', latestVersionIds)
    : { data: [] };

  const sectionStats = new Map<
    string,
    { total: number; approved: number; generated: number }
  >();

  for (const row of (sectionRows ?? []) as Array<{
    artifact_version_id: string;
    approval_state: string;
    content_markdown: string;
  }>) {
    const stats = sectionStats.get(row.artifact_version_id) ?? {
      total: 0,
      approved: 0,
      generated: 0,
    };

    stats.total += 1;
    if (row.approval_state === 'approved') stats.approved += 1;
    if (row.content_markdown.trim() !== '') stats.generated += 1;

    sectionStats.set(row.artifact_version_id, stats);
  }

  const { data: shareRows } = await supabase
    .from('er_share_link')
    .select('artifact_id, revoked_at')
    .eq('org_id', orgId)
    .in('artifact_id', artifactIds);

  const shareCounts = new Map<string, number>();
  for (const row of (shareRows ?? []) as Array<{
    artifact_id: string;
    revoked_at: string | null;
  }>) {
    if (row.revoked_at) continue;
    shareCounts.set(row.artifact_id, (shareCounts.get(row.artifact_id) ?? 0) + 1);
  }

  return artifacts.map((artifact) => {
    const artifactVersions = versionsByArtifact.get(artifact.id) ?? [];
    const latest = artifactVersions[0] ?? null;
    const stats = latest ? sectionStats.get(latest.id) : undefined;

    return {
      artifact,
      versionCount: artifactVersions.length,
      latestVersion: latest,
      sectionCount: stats?.total ?? 0,
      approvedSectionCount: stats?.approved ?? 0,
      generatedSectionCount: stats?.generated ?? 0,
      templateSectionCount:
        ARTIFACT_TEMPLATES[artifact.type].sections.length,
      shareLinkCount: shareCounts.get(artifact.id) ?? 0,
    };
  });
}

export async function getArtifact(
  orgId: string,
  artifactId: string,
): Promise<ArtifactRecord | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('er_artifact')
    .select(ARTIFACT_COLUMNS)
    .eq('org_id', orgId)
    .eq('id', artifactId)
    .maybeSingle();

  if (error || !data) return null;
  return toArtifact(data as ArtifactRow);
}

export async function listVersions(
  orgId: string,
  artifactId: string,
): Promise<ArtifactVersionRecord[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('er_artifact_version')
    .select(VERSION_COLUMNS)
    .eq('org_id', orgId)
    .eq('artifact_id', artifactId)
    .order('version', { ascending: false });

  return ((data ?? []) as VersionRow[]).map(toVersion);
}

export async function listSections(
  orgId: string,
  versionId: string,
): Promise<ArtifactSectionRecord[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('er_artifact_section')
    .select(SECTION_COLUMNS)
    .eq('org_id', orgId)
    .eq('artifact_version_id', versionId)
    .order('position', { ascending: true });

  return ((data ?? []) as SectionRow[]).map(toSection);
}

export async function getVersionDetail(
  orgId: string,
  artifactId: string,
  versionId: string,
): Promise<ArtifactVersionDetail | null> {
  const artifact = await getArtifact(orgId, artifactId);
  if (!artifact) return null;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('er_artifact_version')
    .select(VERSION_COLUMNS)
    .eq('org_id', orgId)
    .eq('artifact_id', artifactId)
    .eq('id', versionId)
    .maybeSingle();

  if (error || !data) return null;

  const version = toVersion(data as VersionRow);
  const sections = await listSections(orgId, version.id);

  return { artifact, version, sections };
}

export async function getArtifactDetail(
  orgId: string,
  artifactId: string,
): Promise<ArtifactDetail | null> {
  const artifact = await getArtifact(orgId, artifactId);
  if (!artifact) return null;

  const versions = await listVersions(orgId, artifactId);
  const latest = versions[0] ?? null;

  const current: ArtifactVersionDetail | null = latest
    ? {
        artifact,
        version: latest,
        sections: await listSections(orgId, latest.id),
      }
    : null;

  return { artifact, versions, current };
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export interface CreateArtifactInput {
  orgId: string;
  userId: string;
  type: ArtifactType;
  title?: string;
  disclosureStage?: DisclosureStage;
  snapshotId?: string | null;
  /** SOP only: which process entity this documents. Stored in the title. */
  subjectName?: string | null;
  /** Only create these template sections. Defaults to all of them. */
  sectionKeys?: readonly string[];
}

export interface CreateArtifactResult {
  artifact: ArtifactRecord;
  version: ArtifactVersionRecord;
  sections: ArtifactSectionRecord[];
}

/**
 * Create an artifact plus its first, empty version. Sections are created up
 * front from the frozen template so the reader always sees the full outline
 * and which parts are still blank.
 */
export async function createArtifact(
  input: CreateArtifactInput,
): Promise<CreateArtifactResult> {
  const supabase = await createClient();
  const template = ARTIFACT_TEMPLATES[input.type];

  const title =
    input.title?.trim() ||
    (input.subjectName
      ? `${template.label}: ${input.subjectName}`
      : template.label);

  const { data: artifactData, error: artifactError } = await supabase
    .from('er_artifact')
    .insert({
      org_id: input.orgId,
      artifact_type: input.type,
      title,
      disclosure_stage:
        input.disclosureStage ?? template.defaultDisclosureStage,
      status: 'draft',
      created_by: input.userId,
    })
    .select(ARTIFACT_COLUMNS)
    .single();

  if (artifactError || !artifactData) {
    throw new Error(
      artifactError?.message ?? 'The document could not be created.',
    );
  }

  const artifact = toArtifact(artifactData as ArtifactRow);

  const { version, sections } = await insertVersion(supabase, {
    orgId: input.orgId,
    userId: input.userId,
    artifact,
    versionNumber: 1,
    snapshotId: input.snapshotId ?? null,
    changelog: 'First version.',
    sections: template.sections
      .filter(
        (section) =>
          !input.sectionKeys || input.sectionKeys.includes(section.key),
      )
      .map((section, position) => ({
        sectionKey: section.key,
        title: section.title,
        position,
        markdown: '',
        provenance: [],
        approvalState: 'draft' as SectionApprovalState,
      })),
  });

  return { artifact, version, sections };
}

interface InsertVersionInput {
  orgId: string;
  userId: string;
  artifact: ArtifactRecord;
  versionNumber: number;
  snapshotId: string | null;
  changelog: string;
  projectionVersions?: Record<string, number>;
  sections: Array<{
    sectionKey: string;
    title: string;
    position: number;
    markdown: string;
    provenance: ProvenanceCitation[];
    approvalState: SectionApprovalState;
  }>;
}

async function insertVersion(
  supabase: SupabaseServerClient,
  input: InsertVersionInput,
): Promise<{
  version: ArtifactVersionRecord;
  sections: ArtifactSectionRecord[];
}> {
  const { data: versionData, error: versionError } = await supabase
    .from('er_artifact_version')
    .insert({
      org_id: input.orgId,
      artifact_id: input.artifact.id,
      version: input.versionNumber,
      snapshot_id: input.snapshotId,
      projection_versions: input.projectionVersions ?? {},
      review_state: 'owner_draft',
      changelog: input.changelog,
      created_by: input.userId,
    })
    .select(VERSION_COLUMNS)
    .single();

  if (versionError || !versionData) {
    throw new Error(
      versionError?.message ?? 'The new version could not be created.',
    );
  }

  const version = toVersion(versionData as VersionRow);

  if (input.sections.length === 0) return { version, sections: [] };

  const { data: sectionData, error: sectionError } = await supabase
    .from('er_artifact_section')
    .insert(
      input.sections.map((section) => ({
        org_id: input.orgId,
        artifact_version_id: version.id,
        section_key: section.sectionKey,
        title: section.title,
        position: section.position,
        content_markdown: section.markdown,
        provenance: toJson(section.provenance),
        approval_state: section.approvalState,
      })),
    )
    .select(SECTION_COLUMNS);

  if (sectionError) throw new Error(sectionError.message);

  return {
    version,
    sections: ((sectionData ?? []) as SectionRow[])
      .map(toSection)
      .sort((a, b) => a.position - b.position),
  };
}

/**
 * Start a new version from an existing one. Everything is copied forward and
 * demoted to draft: a reviewed sentence stops being reviewed the moment the
 * document around it changes.
 */
export async function createVersionFrom(input: {
  orgId: string;
  userId: string;
  artifactId: string;
  fromVersionId: string;
  note?: string | null;
  snapshotId?: string | null;
  /** Blank the copied text rather than carrying it forward. */
  blank?: boolean;
}): Promise<ArtifactVersionDetail> {
  const supabase = await createClient();

  const source = await getVersionDetail(
    input.orgId,
    input.artifactId,
    input.fromVersionId,
  );

  if (!source) throw new Error('That version no longer exists.');

  const versions = await listVersions(input.orgId, input.artifactId);
  const nextNumber = (versions[0]?.version ?? 0) + 1;

  const carried = source.sections.map((section) => ({
    sectionKey: section.sectionKey,
    title: section.title,
    position: section.position,
    markdown: input.blank ? '' : section.markdown,
    provenance: input.blank ? [] : section.provenance,
    approvalState: 'draft' as SectionApprovalState,
  }));

  const changelog = buildChangelog({
    fromVersion: source.version,
    sectionDiffs: diffSections(
      source.sections,
      carried.map((section, index) => ({
        ...source.sections[index],
        markdown: section.markdown,
      })),
    ),
    note: input.note ?? null,
  });

  const created = await insertVersion(supabase, {
    orgId: input.orgId,
    userId: input.userId,
    artifact: source.artifact,
    versionNumber: nextNumber,
    snapshotId: input.snapshotId ?? source.version.snapshotId,
    changelog,
    projectionVersions: source.version.projectionVersions,
    sections: carried,
  });

  // The version this one replaces is retired, unless a buyer has already seen
  // it — a disclosed version stays disclosed for the record.
  if (source.version.reviewState !== 'disclosed') {
    await supabase
      .from('er_artifact_version')
      .update({ review_state: 'superseded' })
      .eq('org_id', input.orgId)
      .eq('id', source.version.id);
  }

  return {
    artifact: source.artifact,
    version: created.version,
    sections: created.sections,
  };
}

/** Overwrite one section's markdown. Used by generation and by the editor. */
export async function saveSection(input: {
  orgId: string;
  versionId: string;
  sectionKey: string;
  title?: string;
  markdown: string;
  provenance?: ProvenanceCitation[];
  /** Editing resets approval — reviewed text that changed is not reviewed. */
  resetApproval?: boolean;
}): Promise<ArtifactSectionRecord> {
  const supabase = await createClient();

  const update: SectionUpdate = {
    content_markdown: input.markdown,
    updated_at: new Date().toISOString(),
  };

  if (input.title) update.title = input.title;
  if (input.provenance) {
    update.provenance = toJson(input.provenance);
  }
  if (input.resetApproval !== false) update.approval_state = 'draft';

  const { data, error } = await supabase
    .from('er_artifact_section')
    .update(update)
    .eq('org_id', input.orgId)
    .eq('artifact_version_id', input.versionId)
    .eq('section_key', input.sectionKey)
    .select(SECTION_COLUMNS)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('That section is not part of this version.');

  return toSection(data as SectionRow);
}

export async function setSectionApproval(input: {
  orgId: string;
  versionId: string;
  sectionKey: string;
  state: SectionApprovalState;
}): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('er_artifact_section')
    .update({
      approval_state: input.state,
      updated_at: new Date().toISOString(),
    })
    .eq('org_id', input.orgId)
    .eq('artifact_version_id', input.versionId)
    .eq('section_key', input.sectionKey);

  if (error) throw new Error(error.message);
}

export async function setReviewState(input: {
  orgId: string;
  versionId: string;
  state: ArtifactReviewState;
}): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('er_artifact_version')
    .update({ review_state: input.state })
    .eq('org_id', input.orgId)
    .eq('id', input.versionId);

  if (error) throw new Error(error.message);
}

export async function setArtifactStatus(input: {
  orgId: string;
  artifactId: string;
  status: ArtifactStatus;
}): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('er_artifact')
    .update({ status: input.status, updated_at: new Date().toISOString() })
    .eq('org_id', input.orgId)
    .eq('id', input.artifactId);

  if (error) throw new Error(error.message);
}

export async function renameArtifact(input: {
  orgId: string;
  artifactId: string;
  title: string;
}): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('er_artifact')
    .update({ title: input.title, updated_at: new Date().toISOString() })
    .eq('org_id', input.orgId)
    .eq('id', input.artifactId);

  if (error) throw new Error(error.message);
}

/** Touch the parent so the library orders by real activity. */
export async function touchArtifact(
  orgId: string,
  artifactId: string,
): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from('er_artifact')
    .update({ updated_at: new Date().toISOString() })
    .eq('org_id', orgId)
    .eq('id', artifactId);
}
