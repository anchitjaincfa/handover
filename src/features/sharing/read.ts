import 'server-only';

/**
 * The anonymous read path.
 *
 * `anon` has no table grants. The only way a share link resolves to a document
 * is `er_share_link_read`, a SECURITY DEFINER function with `search_path = ''`
 * that checks revocation, expiry, the view cap, the lockout and the passcode,
 * writes an audit row either way, and returns JSON.
 *
 * A denial comes back as data. It is not an exception, and it must not be
 * turned into one — the audit insert and the denial share a transaction.
 */

import { cookies, headers } from 'next/headers';

import type { ArtifactType, DisclosureStage } from '@/contracts/domain';
import { createClient } from '@/lib/supabase/server';

import type {
  ShareReadOutcome,
  SharedArtifactView,
} from './types';

/**
 * Where the visitor's passcode lives between the gate form and the render.
 *
 * Not in the query string: a passcode in a URL ends up in browser history,
 * referrer headers and access logs. httpOnly so page scripts cannot read it,
 * path-scoped so it is only ever sent to the one link it belongs to, and short
 * lived because a share session is one sitting.
 */
export function passcodeCookieName(token: string): string {
  return `hv_share_${token.slice(0, 16)}`;
}

export const PASSCODE_COOKIE_MAX_AGE = 60 * 60 * 2;

interface ReadOptions {
  token: string;
  /** Pass `null` when the visitor has not supplied one. */
  passcode?: string | null;
  requestPath?: string | null;
}

function isGranted(value: unknown): value is {
  org: { name: string };
  share: { stage: string; watermark: string | null; expiresAt: string };
  artifact: {
    id: string;
    type: string;
    title: string;
    versionId: string;
    version: number;
    sections: Array<{
      key: string;
      title: string;
      position: number;
      markdown: string;
      provenance: unknown;
    }>;
  };
} {
  if (!value || typeof value !== 'object') return false;
  if ('ok' in value && (value as { ok: unknown }).ok === false) return false;

  return 'artifact' in value && 'share' in value && 'org' in value;
}

/**
 * Resolve a share token. Never throws for a denial, and never reveals which
 * check failed.
 */
export async function readSharedArtifact(
  options: ReadOptions,
): Promise<ShareReadOutcome> {
  const token = options.token?.trim() ?? '';

  // A token that cannot be one is rejected without touching the database, so
  // a crawler cannot use this route to generate audit noise.
  if (!/^[a-f0-9]{32,128}$/i.test(token)) {
    return { outcome: 'denied' };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc('er_share_link_read', {
    p_token: token,
    p_passcode: options.passcode ?? undefined,
    p_request_path: options.requestPath ?? undefined,
  });

  // A transport error is not a denial we can audit, but the visitor sees the
  // same thing either way.
  if (error) return { outcome: 'denied' };

  if (!isGranted(data)) return { outcome: 'denied' };

  const view: SharedArtifactView = {
    orgName: data.org.name,
    stage: data.share.stage as DisclosureStage,
    watermark: data.share.watermark,
    expiresAt: data.share.expiresAt,
    artifactId: data.artifact.id,
    artifactType: data.artifact.type as ArtifactType,
    title: data.artifact.title,
    versionId: data.artifact.versionId,
    version: data.artifact.version,
    sections: [...data.artifact.sections].sort(
      (a, b) => a.position - b.position,
    ),
  };

  return { outcome: 'granted', view };
}

export interface ShareGateInput {
  token: string;
  /** Set once the visitor has pressed the button on the gate. */
  opened: boolean;
  requestPath: string;
}

/**
 * The page-level flow.
 *
 * Nothing is read until the visitor deliberately opens the link. That matters:
 * five wrong passcodes lock a link for fifteen minutes, and a page that called
 * the RPC on every render would lock a legitimate reader out by refreshing.
 */
export async function resolveShareRequest(
  input: ShareGateInput,
): Promise<ShareReadOutcome> {
  const cookieStore = await cookies();
  const stored = cookieStore.get(passcodeCookieName(input.token))?.value ?? null;

  if (!input.opened && stored === null) {
    return { outcome: 'needs_passcode' };
  }

  return readSharedArtifact({
    token: input.token,
    passcode: stored,
    requestPath: input.requestPath,
  });
}

/** The visitor's own IP, for the "you are being watermarked" notice. */
export async function requestFingerprint(): Promise<string | null> {
  const headerList = await headers();
  const forwarded = headerList.get('x-forwarded-for');

  if (!forwarded) return null;

  return forwarded.split(',')[0]?.trim() || null;
}
