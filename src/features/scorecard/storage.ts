import type { ScorecardAnswers } from './scoring';

/**
 * Browser-local persistence for the free scorecard.
 *
 * Everything the scorecard knows lives in this browser and nowhere else. There
 * is no account, no request, and no server involved. If the owner clears their
 * browser data, it is gone — which the UI says out loud rather than implying a
 * saved copy exists somewhere.
 *
 * Every function is defensive: `localStorage` throws in private browsing on
 * some platforms, and a corrupt value must never break the page.
 */

const ANSWERS_KEY = 'handover.scorecard.answers.v1';
const EMAIL_KEY = 'handover.scorecard.email.v1';

export interface StoredEmail {
  email: string;
  /** ISO timestamp of when it was saved in this browser. */
  savedAt: string;
}

function safeRead(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing to do. The value simply does not persist.
  }
}

export function loadAnswers(): ScorecardAnswers {
  const raw = safeRead(ANSWERS_KEY);
  if (!raw) return {};

  try {
    const parsed: unknown = JSON.parse(raw);

    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }

    const answers: Record<string, string> = {};

    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string') answers[key] = value;
    }

    return answers;
  } catch {
    return {};
  }
}

export function saveAnswers(answers: ScorecardAnswers): void {
  safeWrite(ANSWERS_KEY, JSON.stringify(answers));
}

export function clearAnswers(): void {
  safeRemove(ANSWERS_KEY);
}

export function loadEmail(): StoredEmail | null {
  const raw = safeRead(EMAIL_KEY);
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);

    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'email' in parsed &&
      typeof (parsed as { email: unknown }).email === 'string'
    ) {
      const record = parsed as { email: string; savedAt?: unknown };

      return {
        email: record.email,
        savedAt:
          typeof record.savedAt === 'string'
            ? record.savedAt
            : new Date().toISOString(),
      };
    }

    return null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refused to store it (private browsing). */
export function saveEmail(email: string): boolean {
  const record: StoredEmail = {
    email: email.trim(),
    savedAt: new Date().toISOString(),
  };

  return safeWrite(EMAIL_KEY, JSON.stringify(record));
}

export function clearEmail(): void {
  safeRemove(EMAIL_KEY);
}

/** Deliberately permissive. This never leaves the browser, so it only has to catch typos. */
export function looksLikeEmail(value: string): boolean {
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}
