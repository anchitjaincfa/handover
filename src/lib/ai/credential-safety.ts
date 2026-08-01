/**
 * Credential safety — layer 2 of the three layers named in `docs/taxonomy.md`.
 *
 * Layer 1 is the taxonomy: no fact key exists that could hold a secret.
 * Layer 2 is this module: the answer text is scrubbed BEFORE it is persisted,
 *          and every extracted observation is filtered through `isSafeToStore`.
 * Layer 3 is `sensitivity`: no value is permissive enough to justify one.
 *
 * This file is deliberately dependency-free and synchronous so it can run on
 * the request path in front of `er_commit_turn`, with or without a model.
 */

export const REDACTION_PLACEHOLDER = '[REDACTED CREDENTIAL]';

export type CredentialCategory =
  | 'password'
  | 'api_key'
  | 'access_token'
  | 'private_key'
  | 'security_code'
  | 'recovery_phrase'
  | 'bank_credential'
  | 'other_secret';

interface CredentialRule {
  category: CredentialCategory;
  pattern: RegExp;
}

/**
 * Each rule matches a *labelled* secret — "the password is hunter2", "alarm
 * code 4417" — rather than any number that happens to appear in an answer.
 * Owners talk about dollar amounts and dates constantly; false positives here
 * would silently destroy real facts, so the label is required.
 */
const LABELLED_SECRET_RULES: readonly CredentialRule[] = [
  {
    category: 'password',
    pattern:
      /\b(?:pass(?:word|phrase|code)|pwd|login)\b[^\S\r\n]*(?:is|=|:|are)?[^\S\r\n]*["'`]?([^\s"'`,.;]{3,80})/gi,
  },
  {
    category: 'security_code',
    pattern:
      /\b(?:pin|alarm code|gate code|lockbox code|door code|keypad code|safe combination|access code|security code|mfa code|otp)\b[^\S\r\n]*(?:is|=|:)?[^\S\r\n]*["'`]?([A-Za-z0-9-]{3,40})/gi,
  },
  {
    category: 'api_key',
    pattern:
      /\b(?:api[ _-]?key|client[ _-]?secret|secret[ _-]?key|webhook[ _-]?secret)\b[^\S\r\n]*(?:is|=|:)?[^\S\r\n]*["'`]?([A-Za-z0-9_\-.]{8,200})/gi,
  },
  {
    category: 'access_token',
    pattern:
      /\b(?:access[ _-]?token|bearer[ _-]?token|session[ _-]?cookie|auth[ _-]?token)\b[^\S\r\n]*(?:is|=|:)?[^\S\r\n]*["'`]?([A-Za-z0-9_\-.]{8,400})/gi,
  },
  {
    category: 'bank_credential',
    pattern:
      /\b(?:routing(?:[ _-]?number)?|account[ _-]?number|card[ _-]?number|cvv|cvc)\b[^\S\r\n]*(?:is|=|:)?[^\S\r\n]*["'`]?(\d[\d\s-]{6,25})/gi,
  },
];

/** Secrets that are recognisable on their own, with no label needed. */
const UNLABELLED_SECRET_RULES: readonly CredentialRule[] = [
  {
    category: 'private_key',
    pattern:
      /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  },
  {
    category: 'api_key',
    pattern: /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  },
  {
    category: 'access_token',
    pattern: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
  },
  {
    category: 'access_token',
    // A JWT. Three base64url segments separated by dots.
    pattern: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  },
  {
    category: 'private_key',
    pattern: /\bssh-(?:rsa|ed25519|dss)\s+[A-Za-z0-9+/=]{40,}/g,
  },
];

/** BIP-39 style recovery phrases: twelve or more lowercase words in a row. */
const RECOVERY_PHRASE_PATTERN =
  /\b(?:seed phrase|recovery phrase|mnemonic)\b[^.\n]{0,40}((?:\b[a-z]{3,10}\b[ ,]+){11,23}\b[a-z]{3,10}\b)/gi;

export interface CredentialFinding {
  category: CredentialCategory;
  /** The exact substring removed. Never persisted, never logged. */
  text: string;
}

export interface ScrubResult {
  /** The text with every finding replaced by `REDACTION_PLACEHOLDER`. */
  text: string;
  findings: CredentialFinding[];
  get redacted(): boolean;
}

/**
 * Remove credentials from free text. Returns the safe text plus what was
 * found, so the interviewer can acknowledge the deflection without echoing it.
 */
export function scrubCredentials(input: string): ScrubResult {
  const findings: CredentialFinding[] = [];
  let text = input;

  const applyCapture = (rule: CredentialRule): void => {
    text = text.replace(rule.pattern, (match, captured: string) => {
      if (typeof captured !== 'string' || captured.trim().length === 0) {
        return match;
      }

      findings.push({ category: rule.category, text: captured });
      return match.replace(captured, REDACTION_PLACEHOLDER);
    });
  };

  for (const rule of LABELLED_SECRET_RULES) applyCapture(rule);

  text = text.replace(RECOVERY_PHRASE_PATTERN, (match, captured: string) => {
    findings.push({ category: 'recovery_phrase', text: captured });
    return match.replace(captured, REDACTION_PLACEHOLDER);
  });

  for (const rule of UNLABELLED_SECRET_RULES) {
    text = text.replace(rule.pattern, (match: string) => {
      findings.push({ category: rule.category, text: match });
      return REDACTION_PLACEHOLDER;
    });
  }

  return {
    text,
    findings,
    get redacted() {
      return findings.length > 0;
    },
  };
}

/**
 * True when a key, quote or value still looks like it carries a secret. Used
 * to drop extracted observations before they reach `er_commit_turn`.
 *
 * `system.access_transfer_procedure_documented` and
 * `system.access_transfer_procedure_summary` are the two allow-listed keys
 * named in `docs/taxonomy.md`; they describe the handoff, not the secret.
 */
const KEY_DENY_PATTERN =
  /(password|passcode|passphrase|\bpin\b|secret|token|api[_-]?key|credential|login|recovery|mfa|otp|combination)/i;

const KEY_ALLOW_LIST = new Set([
  'system.access_transfer_procedure_documented',
  'system.access_transfer_procedure_summary',
]);

export function isCredentialKey(key: string): boolean {
  if (KEY_ALLOW_LIST.has(key)) return false;
  return KEY_DENY_PATTERN.test(key);
}

export function containsCredential(value: unknown): boolean {
  if (typeof value === 'string') {
    return scrubCredentials(value).redacted;
  }

  if (Array.isArray(value)) {
    return value.some(containsCredential);
  }

  if (value !== null && typeof value === 'object') {
    return Object.entries(value).some(
      ([key, nested]) => isCredentialKey(key) || containsCredential(nested),
    );
  }

  return false;
}

/**
 * The one sentence the interviewer says when an owner volunteers a secret. It
 * never repeats what was offered, and it redirects to what we actually record.
 */
export const CREDENTIAL_DEFLECTION =
  'I have removed that from the record — Handover never stores passwords, codes or keys. What is useful here is whose name the account is in and how administrative control gets handed to a new owner.';

export const CREDENTIAL_NOTICE_TITLE = 'A credential was removed';
