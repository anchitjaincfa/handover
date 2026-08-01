import { z } from 'zod';

/**
 * Everything the sign-in screens accept. Validated on the server before it
 * ever reaches Supabase, and re-used by the client form so the two agree.
 */

export const AUTH_INTENT = {
  SIGN_IN: 'sign_in',
  SIGN_UP: 'sign_up',
} as const;

export type AuthIntent = (typeof AUTH_INTENT)[keyof typeof AUTH_INTENT];

/** Where to send the person once they are signed in. Same-origin paths only. */
export const redirectPathSchema = z
  .string()
  .trim()
  .max(512)
  .refine(
    (value) => value.startsWith('/') && !value.startsWith('//'),
    'That destination is not part of Handover.',
  );

export const safeRedirectSchema = redirectPathSchema
  .optional()
  .catch(undefined);

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter the email address you want to sign in with.')
  .max(254, 'That email address is too long.')
  .toLowerCase()
  .pipe(z.email('That does not look like an email address.'));

/**
 * Six digits. Paste-friendly: spaces, dashes and non-breaking spaces that come
 * along for the ride when someone copies the code out of an email are removed
 * before validation.
 */
export const otpCodeSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s -]/g, ''))
  .pipe(
    z
      .string()
      .regex(/^\d{6}$/, 'The code is six numbers. Check it and try again.'),
  );

export const requestCodeSchema = z.object({
  email: emailSchema,
  intent: z.enum([AUTH_INTENT.SIGN_IN, AUTH_INTENT.SIGN_UP]).default(
    AUTH_INTENT.SIGN_IN,
  ),
  redirectTo: safeRedirectSchema,
});

export type RequestCodeInput = z.infer<typeof requestCodeSchema>;

export const verifyCodeSchema = z.object({
  email: emailSchema,
  code: otpCodeSchema,
  redirectTo: safeRedirectSchema,
});

export type VerifyCodeInput = z.infer<typeof verifyCodeSchema>;

/** Read a same-origin path out of an untrusted query string. */
export function safeRedirect(
  value: string | string[] | undefined,
  fallback = '/dashboard',
): string {
  const candidate = Array.isArray(value) ? value[0] : value;
  const parsed = redirectPathSchema.safeParse(candidate ?? '');

  return parsed.success ? parsed.data : fallback;
}
