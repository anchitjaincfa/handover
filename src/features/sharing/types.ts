import type {
  ArtifactType,
  DisclosureStage,
} from '@/contracts/domain';
import type { ErShareLinkReadResult } from '@/contracts/rpc';

// ---------------------------------------------------------------------------
// Disclosure staging
// ---------------------------------------------------------------------------

export const DISCLOSURE_STAGE_ORDER: readonly DisclosureStage[] = [
  'teaser',
  'nda',
  'loi',
  'buyer_only',
];

export const DISCLOSURE_STAGE_LABEL: Record<DisclosureStage, string> = {
  teaser: 'Teaser — no agreement signed',
  nda: 'After an NDA',
  loi: 'After a letter of intent',
  buyer_only: 'Named buyer only',
};

export const DISCLOSURE_STAGE_SHORT: Record<DisclosureStage, string> = {
  teaser: 'Teaser',
  nda: 'NDA',
  loi: 'LOI',
  buyer_only: 'Buyer only',
};

export const DISCLOSURE_STAGE_DESCRIPTION: Record<DisclosureStage, string> = {
  teaser:
    'Anyone with the link can read it. Nothing that identifies the business, ' +
    'the owner, an employee or a customer may appear.',
  nda:
    'For a buyer who has signed a confidentiality agreement. The business can ' +
    'be named and described in full.',
  loi:
    'For a buyer in diligence under a letter of intent. Named customers, named ' +
    'staff and detailed figures are appropriate.',
  buyer_only:
    'For one named buyer under an executed agreement, or for your own ' +
    'advisors. The most sensitive material sits here.',
};

export const DISCLOSURE_STAGE_TONE: Record<
  DisclosureStage,
  'neutral' | 'info' | 'caution' | 'critical'
> = {
  teaser: 'neutral',
  nda: 'info',
  loi: 'caution',
  buyer_only: 'critical',
};

/** True when `link` is allowed to carry an artifact staged at `artifact`. */
export function stageAllows(
  linkStage: DisclosureStage,
  artifactStage: DisclosureStage,
): boolean {
  return (
    DISCLOSURE_STAGE_ORDER.indexOf(linkStage) >=
    DISCLOSURE_STAGE_ORDER.indexOf(artifactStage)
  );
}

// ---------------------------------------------------------------------------
// Records
// ---------------------------------------------------------------------------

export interface ShareLinkRecord {
  id: string;
  orgId: string;
  artifactId: string;
  artifactVersionId: string | null;
  label: string | null;
  stage: DisclosureStage;
  expiresAt: string;
  revokedAt: string | null;
  maxAccesses: number | null;
  accessCount: number;
  watermark: string | null;
  createdBy: string | null;
  createdAt: string;
  /** Derived on read — there is no cron to expire anything. */
  status: ShareLinkStatus;
  /** Filled in only on the response to creating one. Never stored. */
  token?: string;
}

export type ShareLinkStatus =
  | 'active'
  | 'expired'
  | 'revoked'
  | 'exhausted';

export const SHARE_STATUS_LABEL: Record<ShareLinkStatus, string> = {
  active: 'Live',
  expired: 'Expired',
  revoked: 'Revoked',
  exhausted: 'View limit reached',
};

export const SHARE_STATUS_TONE: Record<
  ShareLinkStatus,
  'positive' | 'neutral' | 'critical' | 'caution'
> = {
  active: 'positive',
  expired: 'neutral',
  revoked: 'critical',
  exhausted: 'caution',
};

export function deriveShareStatus(input: {
  revokedAt: string | null;
  expiresAt: string;
  maxAccesses: number | null;
  accessCount: number;
  now?: Date;
}): ShareLinkStatus {
  const now = input.now ?? new Date();

  if (input.revokedAt) return 'revoked';
  if (new Date(input.expiresAt).getTime() <= now.getTime()) return 'expired';
  if (input.maxAccesses !== null && input.accessCount >= input.maxAccesses) {
    return 'exhausted';
  }

  return 'active';
}

export interface ShareAccessEntry {
  id: string;
  shareLinkId: string;
  outcome: 'granted' | 'denied';
  denialReason: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  requestPath: string | null;
  accessedAt: string;
}

/**
 * Denial reasons are shown to the OWNER in the access log. They are never
 * shown to the visitor, who always sees the same message whatever went wrong.
 */
export const DENIAL_REASON_LABEL: Record<string, string> = {
  revoked: 'Link had been revoked',
  expired: 'Link had expired',
  exhausted: 'View limit already reached',
  locked: 'Locked after repeated wrong passcodes',
  wrong_passcode: 'Wrong passcode',
  no_approved_version: 'No approved version to show',
};

// ---------------------------------------------------------------------------
// The anonymous read
// ---------------------------------------------------------------------------

export interface SharedArtifactView {
  orgName: string;
  stage: DisclosureStage;
  watermark: string | null;
  expiresAt: string;
  artifactId: string;
  artifactType: ArtifactType;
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
}

/**
 * `er_share_link_read` returns DATA on a denial — `{ ok: false }` — rather
 * than raising. That is deliberate: the denial is audited inside the same
 * transaction, and an exception would roll the audit row back. Callers must
 * treat `denied` as a normal outcome and render a proper page for it.
 *
 * The result never says whether the link was unknown, revoked, expired,
 * exhausted, locked out, or given the wrong passcode. Distinguishing those
 * would turn the endpoint into an oracle.
 */
export type ShareReadOutcome =
  | { outcome: 'granted'; view: SharedArtifactView }
  | { outcome: 'denied' }
  | { outcome: 'needs_passcode' };

export type RawShareReadResult =
  | ErShareLinkReadResult
  | { ok: false; error: string };

/** The single message a visitor ever sees. Do not add detail to it. */
export const SHARE_DENIED_MESSAGE =
  'This link is not available. It may have expired, been withdrawn, reached ' +
  'its view limit, or the passcode may not match.';
