import type { MemberRole } from '@/contracts/domain';

/**
 * The state Server Actions hand back to `useActionState`. Kept in its own
 * module because `'use server'` files may only export async functions.
 */

export interface ActionState {
  status: 'idle' | 'success' | 'error';
  /** One sentence, already written for the owner. Never a database message. */
  message: string | null;
  /** Keyed by form field name. */
  fieldErrors: Record<string, string>;
}

export const IDLE_ACTION: ActionState = {
  status: 'idle',
  message: null,
  fieldErrors: {},
};

export function actionError(
  message: string,
  fieldErrors: Record<string, string> = {},
): ActionState {
  return { status: 'error', message, fieldErrors };
}

export function actionSuccess(message: string): ActionState {
  return { status: 'success', message, fieldErrors: {} };
}

/** An invitation that has just been created and needs to be handed over. */
export interface CreatedInvite {
  id: string;
  email: string;
  role: MemberRole;
  /** The full link. This is the only time we can show it. */
  url: string;
  expiresAt: string;
}

export interface InviteActionState extends ActionState {
  invite: CreatedInvite | null;
}

export const IDLE_INVITE: InviteActionState = {
  ...IDLE_ACTION,
  invite: null,
};
