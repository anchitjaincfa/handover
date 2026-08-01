/**
 * Disclosure-staged sharing.
 *
 * Import from this barrel only. The internals assume they are called from a
 * server context with a request-scoped Supabase client.
 */

export {
  DENIAL_REASON_LABEL,
  DISCLOSURE_STAGE_DESCRIPTION,
  DISCLOSURE_STAGE_LABEL,
  DISCLOSURE_STAGE_ORDER,
  DISCLOSURE_STAGE_SHORT,
  DISCLOSURE_STAGE_TONE,
  SHARE_DENIED_MESSAGE,
  SHARE_STATUS_LABEL,
  SHARE_STATUS_TONE,
  deriveShareStatus,
  stageAllows,
  type RawShareReadResult,
  type ShareAccessEntry,
  type ShareLinkRecord,
  type ShareLinkStatus,
  type ShareReadOutcome,
  type SharedArtifactView,
} from './types';

export {
  PASSCODE_COOKIE_MAX_AGE,
  passcodeCookieName,
  readSharedArtifact,
  requestFingerprint,
  resolveShareRequest,
} from './read';

export {
  createShareLink,
  defaultExpiry,
  listAccessLog,
  listShareLinks,
  revokeShareLink,
  toDateTimeLocal,
  updateShareLink,
  type CreateShareLinkInput,
  type CreateShareLinkOutput,
} from './links';

export {
  clearSharePasscodeAction,
  createShareLinkAction,
  revokeShareLinkAction,
  submitSharePasscodeAction,
  updateShareLinkAction,
} from './actions';

export {
  EMPTY_SHARE_STATE,
  type ShareActionState,
} from './action-state';

export {
  DisclosureFooter,
  WatermarkOverlay,
  Watermarked,
  buildWatermarkText,
  type WatermarkProps,
} from './watermark';

export { ShareDenied, ShareGate, type ShareGateProps } from './share-gate';

export {
  ShareManager,
  type ShareManagerProps,
  type ShareTarget,
  type ShareTargetVersion,
} from './share-manager';
