import 'server-only';

/**
 * Share-link management, for the owner side of the wall.
 *
 * Creating a link goes through `er_create_share_link`, which is the only path
 * that can write a token hash. Revoking and editing go through the narrow
 * column grants on `er_share_link` — `label`, `expires_at`, `revoked_at`,
 * `max_accesses`, `watermark` and nothing else. The token hash and the
 * passcode hash are not selectable by anyone.
 */

import type { DisclosureStage } from '@/contracts/domain';
import type { Database } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';

import {
  deriveShareStatus,
  type ShareAccessEntry,
  type ShareLinkRecord,
} from './types';

type CreateShareLinkArgs =
  Database['public']['Functions']['er_create_share_link']['Args'];

type ShareLinkUpdate =
  Database['public']['Tables']['er_share_link']['Update'];

const SHARE_COLUMNS =
  'id, org_id, artifact_id, artifact_version_id, label, disclosure_stage, expires_at, revoked_at, max_accesses, access_count, watermark, created_by, created_at';

interface ShareRow {
  id: string;
  org_id: string;
  artifact_id: string;
  artifact_version_id: string | null;
  label: string | null;
  disclosure_stage: string;
  expires_at: string;
  revoked_at: string | null;
  max_accesses: number | null;
  access_count: number;
  watermark: string | null;
  created_by: string | null;
  created_at: string;
}

function toRecord(row: ShareRow): ShareLinkRecord {
  return {
    id: row.id,
    orgId: row.org_id,
    artifactId: row.artifact_id,
    artifactVersionId: row.artifact_version_id,
    label: row.label,
    stage: row.disclosure_stage as DisclosureStage,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    maxAccesses: row.max_accesses,
    accessCount: row.access_count,
    watermark: row.watermark,
    createdBy: row.created_by,
    createdAt: row.created_at,
    status: deriveShareStatus({
      revokedAt: row.revoked_at,
      expiresAt: row.expires_at,
      maxAccesses: row.max_accesses,
      accessCount: row.access_count,
    }),
  };
}

export async function listShareLinks(
  orgId: string,
  options: { artifactId?: string } = {},
): Promise<ShareLinkRecord[]> {
  const supabase = await createClient();

  let query = supabase
    .from('er_share_link')
    .select(SHARE_COLUMNS)
    .eq('org_id', orgId)
    .order('created_at', { ascending: false });

  if (options.artifactId) query = query.eq('artifact_id', options.artifactId);

  const { data, error } = await query;
  if (error || !data) return [];

  return (data as ShareRow[]).map(toRecord);
}

export interface CreateShareLinkInput {
  orgId: string;
  artifactId: string;
  /** `null` follows the latest approved version as it changes. */
  artifactVersionId: string | null;
  stage: DisclosureStage;
  expiresAt: string;
  passcode?: string | null;
  maxAccesses?: number | null;
  watermark?: string | null;
  label?: string | null;
}

export interface CreateShareLinkOutput {
  shareLinkId: string;
  /** Shown exactly once. Only the SHA-256 of it is stored. */
  token: string;
}

export async function createShareLink(
  input: CreateShareLinkInput,
): Promise<CreateShareLinkOutput> {
  const supabase = await createClient();

  // The generated function signature types `p_artifact_version_id` as a plain
  // string, but the SQL declares it nullable and null is the documented way to
  // say "always serve the newest approved version". One narrow cast, no `any`.
  const args = {
    p_org_id: input.orgId,
    p_artifact_id: input.artifactId,
    p_artifact_version_id: input.artifactVersionId,
    p_stage: input.stage,
    p_expires_at: input.expiresAt,
    p_passcode: input.passcode?.trim() ? input.passcode.trim() : undefined,
    p_max_accesses: input.maxAccesses ?? undefined,
    p_watermark: input.watermark?.trim() ? input.watermark.trim() : undefined,
  } as unknown as CreateShareLinkArgs;

  const { data, error } = await supabase.rpc('er_create_share_link', args);

  if (error) throw new Error(error.message);

  const payload = data as { share_link_id?: string; token?: string } | null;

  if (!payload?.share_link_id || !payload.token) {
    throw new Error('The link could not be created.');
  }

  if (input.label?.trim()) {
    await supabase
      .from('er_share_link')
      .update({ label: input.label.trim() })
      .eq('org_id', input.orgId)
      .eq('id', payload.share_link_id);
  }

  return { shareLinkId: payload.share_link_id, token: payload.token };
}

export async function revokeShareLink(input: {
  orgId: string;
  shareLinkId: string;
}): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('er_share_link')
    .update({ revoked_at: new Date().toISOString() })
    .eq('org_id', input.orgId)
    .eq('id', input.shareLinkId);

  if (error) throw new Error(error.message);
}

export async function updateShareLink(input: {
  orgId: string;
  shareLinkId: string;
  label?: string | null;
  expiresAt?: string;
  maxAccesses?: number | null;
  watermark?: string | null;
}): Promise<void> {
  const supabase = await createClient();

  const update: ShareLinkUpdate = {};

  if (input.label !== undefined) update.label = input.label;
  if (input.expiresAt !== undefined) update.expires_at = input.expiresAt;
  if (input.maxAccesses !== undefined) update.max_accesses = input.maxAccesses;
  if (input.watermark !== undefined) update.watermark = input.watermark;

  if (Object.keys(update).length === 0) return;

  const { error } = await supabase
    .from('er_share_link')
    .update(update)
    .eq('org_id', input.orgId)
    .eq('id', input.shareLinkId);

  if (error) throw new Error(error.message);
}

export async function listAccessLog(
  orgId: string,
  options: { shareLinkId?: string; limit?: number } = {},
): Promise<ShareAccessEntry[]> {
  const supabase = await createClient();

  let query = supabase
    .from('er_share_access_log')
    .select(
      'id, share_link_id, outcome, denial_reason, ip_address, user_agent, request_path, accessed_at',
    )
    .eq('org_id', orgId)
    .order('accessed_at', { ascending: false })
    .limit(options.limit ?? 100);

  if (options.shareLinkId) {
    query = query.eq('share_link_id', options.shareLinkId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  // `denial_reason` was added by migration 0002 and is not in the checked-in
  // generated types yet, so the row shape is asserted through `unknown`.
  // See INTEGRATION_NOTES — `src/contracts/database.ts` needs regenerating.
  return (
    data as unknown as Array<{
      id: string;
      share_link_id: string;
      outcome: string;
      denial_reason: string | null;
      ip_address: string | null;
      user_agent: string | null;
      request_path: string | null;
      accessed_at: string;
    }>
  ).map((row) => ({
    id: row.id,
    shareLinkId: row.share_link_id,
    outcome: row.outcome === 'granted' ? 'granted' : 'denied',
    denialReason: row.denial_reason,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    requestPath: row.request_path,
    accessedAt: row.accessed_at,
  }));
}

/** Sensible defaults for the create form. Thirty days, no cap. */
export function defaultExpiry(days = 30): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

/** The value the `datetime-local` input wants. */
export function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}
