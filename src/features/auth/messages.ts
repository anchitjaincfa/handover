/**
 * Supabase auth errors, translated into sentences a 63-year-old business owner
 * can act on. Never show a raw provider message: it is written for engineers
 * and it frequently says the opposite of what the person needs to do.
 *
 * Every branch names the actual cause and the next step. If we genuinely do
 * not know what happened, we say so rather than inventing a reason.
 */

export interface AuthFailure {
  /** Shown as the alert heading. */
  title: string;
  /** One or two short sentences. What happened, then what to do. */
  detail: string;
  /** True when trying the same thing again is likely to work. */
  retryable: boolean;
}

export const UNKNOWN_AUTH_FAILURE: AuthFailure = {
  title: 'We could not finish signing you in',
  detail:
    'Something went wrong on our side. Wait a moment and ask for a new code. If it keeps happening, email help@handover.app.',
  retryable: true,
};

interface RawAuthError {
  message?: string;
  code?: string;
  status?: number;
}

const BY_CODE: Record<string, AuthFailure> = {
  otp_expired: {
    title: 'That code has expired',
    detail:
      'Codes last one hour. Ask for a new one and enter it as soon as it arrives.',
    retryable: true,
  },
  otp_disabled: {
    title: 'Email sign-in is switched off',
    detail:
      'This Handover installation is not accepting email codes right now. Email help@handover.app and we will sort it out.',
    retryable: false,
  },
  over_email_send_rate_limit: {
    title: 'Too many codes requested',
    detail:
      'We have sent several codes to that address already. Wait about a minute, then ask for one more.',
    retryable: true,
  },
  over_request_rate_limit: {
    title: 'Too many attempts',
    detail: 'Wait about a minute and try again.',
    retryable: true,
  },
  email_address_invalid: {
    title: 'That email address was rejected',
    detail:
      'Check the spelling, including everything after the @ sign, and try again.',
    retryable: true,
  },
  email_address_not_authorized: {
    title: 'We cannot send mail to that address',
    detail:
      'This installation only sends to approved addresses. Email help@handover.app to be added.',
    retryable: false,
  },
  signup_disabled: {
    title: 'New accounts are closed',
    detail:
      'Handover is not accepting new sign-ups at the moment. If you were invited, open the invitation link you were sent.',
    retryable: false,
  },
  email_not_confirmed: {
    title: 'Confirm your email address first',
    detail:
      'Open the most recent message from Handover and enter the code in it. That confirms the address belongs to you.',
    retryable: true,
  },
  user_not_found: {
    title: 'We have no account for that address',
    detail:
      'Check the spelling. If this is your first time here, choose "Create an account" instead.',
    retryable: true,
  },
  validation_failed: {
    title: 'That code did not work',
    detail:
      'Enter the six numbers from the most recent Handover email. Older codes stop working once a new one is sent.',
    retryable: true,
  },
  bad_json: UNKNOWN_AUTH_FAILURE,
};

const BY_MESSAGE: Array<[RegExp, AuthFailure]> = [
  [
    /token has expired or is invalid|invalid.*(otp|token)|expired/i,
    {
      title: 'That code did not work',
      detail:
        'It may have expired, or a newer code may have replaced it. Ask for a new code and enter the numbers from the most recent email.',
      retryable: true,
    },
  ],
  [
    /rate limit|too many requests/i,
    {
      title: 'Too many attempts',
      detail: 'Wait about a minute and try again.',
      retryable: true,
    },
  ],
  [
    /signups? not allowed|signup is disabled/i,
    {
      title: 'New accounts are closed',
      detail:
        'Handover is not accepting new sign-ups at the moment. If you were invited, open the invitation link you were sent.',
      retryable: false,
    },
  ],
  [
    /user not found/i,
    {
      title: 'We have no account for that address',
      detail:
        'Check the spelling. If this is your first time here, choose "Create an account" instead.',
      retryable: true,
    },
  ],
  [
    /fetch failed|network|ECONNREFUSED|ENOTFOUND/i,
    {
      title: 'We could not reach the sign-in service',
      detail:
        'This is a connection problem, not your password. Check your internet and try again in a moment.',
      retryable: true,
    },
  ],
];

/** Translate anything Supabase (or the network) throws into plain English. */
export function describeAuthError(error: unknown): AuthFailure {
  if (!error) return UNKNOWN_AUTH_FAILURE;

  const raw = error as RawAuthError;
  const code = typeof raw.code === 'string' ? raw.code : undefined;

  if (code && BY_CODE[code]) return BY_CODE[code];

  const message = typeof raw.message === 'string' ? raw.message : '';

  for (const [pattern, failure] of BY_MESSAGE) {
    if (pattern.test(message)) return failure;
  }

  if (raw.status === 429) return BY_CODE.over_request_rate_limit;

  return UNKNOWN_AUTH_FAILURE;
}

/**
 * The reasons the callback route can fail. Kept as a small closed set so the
 * error screen never has to render a provider string.
 */
export const CALLBACK_ERROR = {
  MISSING: 'missing',
  EXPIRED: 'expired',
  DENIED: 'denied',
  EXCHANGE: 'exchange',
} as const;

export type CallbackError =
  (typeof CALLBACK_ERROR)[keyof typeof CALLBACK_ERROR];

export const CALLBACK_ERROR_COPY: Record<CallbackError, AuthFailure> = {
  missing: {
    title: 'That link was incomplete',
    detail:
      'The link you opened is missing the part that identifies you. Some email programs cut long links in half. Go back and enter the six-digit code instead.',
    retryable: true,
  },
  expired: {
    title: 'That link has expired',
    detail:
      'Sign-in links last one hour and can only be used once. Ask for a new code below.',
    retryable: true,
  },
  denied: {
    title: 'Sign-in was cancelled',
    detail: 'Nothing was changed. You can start again below.',
    retryable: true,
  },
  exchange: {
    title: 'We could not complete the sign-in',
    detail:
      'The link was valid but the session could not be created. This usually clears if you request a new code.',
    retryable: true,
  },
};

export function callbackErrorCopy(value: string | undefined): AuthFailure {
  if (value && value in CALLBACK_ERROR_COPY) {
    return CALLBACK_ERROR_COPY[value as CallbackError];
  }

  return CALLBACK_ERROR_COPY.exchange;
}
