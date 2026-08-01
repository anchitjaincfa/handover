export interface ShareActionState {
  ok: boolean;
  message: string | null;
  /** Present exactly once, immediately after creation. Never persisted. */
  token?: string | null;
}

export const EMPTY_SHARE_STATE: ShareActionState = {
  ok: false,
  message: null,
  token: null,
};
