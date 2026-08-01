/**
 * Sign-in, sign-up and sign-out.
 *
 * Supabase Auth **email one-time code**. No passwords exist anywhere in
 * Handover, so there is nothing for an owner to forget and nothing for us to
 * leak. The callback route also accepts the magic link Supabase puts in the
 * same email, because plenty of people click before they read.
 *
 * Import from `@/features/auth`. Never construct a Supabase client yourself —
 * use `src/lib/supabase/{browser,server}.ts`, and on the server read the user
 * through `getAuthenticatedUser()` (`getUser()`), never `getSession()`.
 */

export {
  sendCodeAction,
  signOutAction,
  verifyCodeAction,
} from './actions';

export {
  CALLBACK_ERROR,
  CALLBACK_ERROR_COPY,
  callbackErrorCopy,
  describeAuthError,
  UNKNOWN_AUTH_FAILURE,
  type AuthFailure,
  type CallbackError,
} from './messages';

export {
  AUTH_INTENT,
  emailSchema,
  otpCodeSchema,
  requestCodeSchema,
  safeRedirect,
  verifyCodeSchema,
  type AuthIntent,
} from './schemas';

export {
  getAuthenticatedUser,
  getUserId,
  requireAuthenticatedUser,
  type AuthenticatedUser,
} from './session';

export { initialAuthState, type AuthFormState } from './state';

export { OtpForm, type OtpFormProps } from './components/otp-form';
export { SignOutButton, SignOutLink } from './components/sign-out-button';
