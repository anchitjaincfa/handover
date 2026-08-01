import { AUTH_INTENT, type AuthIntent } from './schemas';
import type { AuthFailure } from './messages';

/**
 * The shape passed between the sign-in form and its Server Actions.
 * Everything here has to survive being serialized, so no Dates and no Errors.
 *
 * Kept out of `actions.ts` because a `'use server'` module may only export
 * async functions.
 */
export interface AuthFormState {
  /** Which half of the form is showing. */
  stage: 'email' | 'code';
  email: string;
  intent: AuthIntent;
  /** Same-origin path to land on after sign-in. */
  redirectTo: string;
  /** Bumped on every successful send so the client can restart its cooldown. */
  sendCount: number;
  /** Below-the-field validation message. */
  fieldError: string | null;
  /** Whole-form failure, already written in plain language. */
  error: AuthFailure | null;
  /** Neutral confirmation, e.g. "A new code is on its way." */
  notice: string | null;
}

export function initialAuthState(
  intent: AuthIntent = AUTH_INTENT.SIGN_IN,
  redirectTo = '/dashboard',
): AuthFormState {
  return {
    stage: 'email',
    email: '',
    intent,
    redirectTo,
    sendCount: 0,
    fieldError: null,
    error: null,
    notice: null,
  };
}
