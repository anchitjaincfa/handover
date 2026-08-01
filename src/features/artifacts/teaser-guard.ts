/**
 * Teaser anonymity, enforced rather than intended.
 *
 * A blind teaser that names the company, the town, the biggest customer or the
 * owner is not a teaser — it is a disclosure the seller did not consent to, and
 * in a small market one sentence is enough. Instructing the model not to leak
 * is necessary and insufficient. Everything generated at teaser stage is
 * checked against the identifiers in the fact store and against the patterns
 * that identify a business regardless of what the fact store knows, and any
 * hit is redacted before the section is persisted.
 *
 * The same check runs again at approval, because a human can paste a name into
 * the editor after generation.
 */

import type { GenerationPacket } from './types';

export type ViolationKind =
  | 'entity_name'
  | 'organization'
  | 'email'
  | 'phone'
  | 'url'
  | 'street_address'
  | 'postal_code';

export interface DisclosureViolation {
  kind: ViolationKind;
  /** The exact text found. Shown to the owner so they can see what leaked. */
  match: string;
  /** Character offset in the checked text. */
  index: number;
  label: string;
}

/** Words that are entity names but also ordinary English. */
const SAFE_TOKENS = new Set([
  'the', 'and', 'inc', 'llc', 'ltd', 'co', 'corp', 'company', 'group',
  'service', 'services', 'solutions', 'holdings', 'partners', 'associates',
  'management', 'properties', 'systems', 'supply', 'north', 'south', 'east',
  'west', 'first', 'best', 'new', 'old', 'main', 'general', 'national',
  'american', 'united', 'pest', 'control', 'residential', 'commercial',
  'owner', 'manager', 'customer', 'vendor', 'business', 'account',
]);

const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.-]{2,}\b/g;
const PHONE = /(?:\+1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g;
const URL = /\b(?:https?:\/\/|www\.)[^\s)<>"']+|\b[\w-]+\.(?:com|net|org|biz|co|us|io)\b/gi;
const STREET =
  /\b\d{1,6}\s+(?:[A-Z][\w'-]+\s+){0,3}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way|Highway|Hwy|Parkway|Pkwy|Terrace|Place|Pl)\b\.?/g;
const POSTAL = /\b\d{5}(?:-\d{4})?\b/g;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The strings this specific business must not put in a teaser. Built from the
 * packet, so it grows as the fact store does.
 */
export function buildIdentifierList(packet: GenerationPacket): string[] {
  const identifiers = new Set<string>();

  const add = (value: string | null | undefined) => {
    if (!value) return;
    const trimmed = value.trim();
    if (trimmed.length < 4) return;
    if (SAFE_TOKENS.has(trimmed.toLowerCase())) return;
    identifiers.add(trimmed);
  };

  add(packet.orgName);

  // Distinctive words inside the organization name — "Cascade" identifies the
  // business in its own market even without "Pest Control" attached.
  for (const token of packet.orgName.split(/[\s,./-]+/)) {
    if (token.length >= 5 && !SAFE_TOKENS.has(token.toLowerCase())) {
      identifiers.add(token);
    }
  }

  const NAMED_TYPES = new Set([
    'person',
    'customer',
    'vendor',
    'referrer',
    'advisor',
    'location',
    'business',
    'contract',
  ]);

  for (const entity of packet.entities) {
    if (!NAMED_TYPES.has(entity.type)) continue;
    add(entity.name);

    for (const token of entity.name.split(/[\s,./-]+/)) {
      if (token.length >= 5 && !SAFE_TOKENS.has(token.toLowerCase())) {
        identifiers.add(token);
      }
    }
  }

  // Place names and person names recorded as fact values.
  const IDENTIFYING_KEYS = [
    'customer.name',
    'employee.name',
    'supplier.name',
    'ownership.holder_name',
    'debt.lender_name',
    'legal.registered_agent_name',
    'system.admin_contact_name',
    'owner.second_in_command_person',
    'customer.relationship_owner_person',
    'license.held_by',
    'system.account_owner_person',
  ];

  for (const fact of packet.facts) {
    if (!IDENTIFYING_KEYS.includes(fact.key)) continue;
    if (typeof fact.value === 'string') add(fact.value);
  }

  return [...identifiers].sort((a, b) => b.length - a.length);
}

/** Find everything in `text` that a teaser must not contain. */
export function findDisclosureViolations(
  text: string,
  identifiers: readonly string[],
): DisclosureViolation[] {
  const violations: DisclosureViolation[] = [];
  const seen = new Set<string>();

  const record = (
    kind: ViolationKind,
    match: string,
    index: number,
    label: string,
  ) => {
    const fingerprint = `${kind}:${match.toLowerCase()}:${index}`;
    if (seen.has(fingerprint)) return;
    seen.add(fingerprint);
    violations.push({ kind, match, index, label });
  };

  for (const identifier of identifiers) {
    const pattern = new RegExp(`\\b${escapeRegExp(identifier)}\\b`, 'gi');

    for (const match of text.matchAll(pattern)) {
      record(
        'entity_name',
        match[0],
        match.index ?? 0,
        `Names a person, place or account recorded in this business's file.`,
      );
    }
  }

  for (const match of text.matchAll(EMAIL)) {
    record('email', match[0], match.index ?? 0, 'An email address.');
  }
  for (const match of text.matchAll(PHONE)) {
    record('phone', match[0], match.index ?? 0, 'A telephone number.');
  }
  for (const match of text.matchAll(URL)) {
    record('url', match[0], match.index ?? 0, 'A website or domain.');
  }
  for (const match of text.matchAll(STREET)) {
    record('street_address', match[0], match.index ?? 0, 'A street address.');
  }
  for (const match of text.matchAll(POSTAL)) {
    record('postal_code', match[0], match.index ?? 0, 'A postal code.');
  }

  return violations.sort((a, b) => a.index - b.index);
}

export const REDACTION_TOKEN: Record<ViolationKind, string> = {
  entity_name: '[withheld]',
  organization: '[the Company]',
  email: '[contact withheld]',
  phone: '[contact withheld]',
  url: '[website withheld]',
  street_address: '[location withheld]',
  postal_code: '[location withheld]',
};

export interface RedactionResult {
  text: string;
  redactions: string[];
  violations: DisclosureViolation[];
}

/**
 * Replace every violation with a neutral placeholder. Runs right-to-left so
 * earlier offsets stay valid while later ones are being rewritten.
 */
export function redactIdentifiers(
  text: string,
  identifiers: readonly string[],
): RedactionResult {
  const violations = findDisclosureViolations(text, identifiers);

  let output = text;
  const redactions: string[] = [];

  for (let index = violations.length - 1; index >= 0; index -= 1) {
    const violation = violations[index];
    const end = violation.index + violation.match.length;

    // A later, longer match may already have covered this span.
    if (output.slice(violation.index, end) !== violation.match) continue;

    output =
      output.slice(0, violation.index) +
      REDACTION_TOKEN[violation.kind] +
      output.slice(end);

    redactions.push(violation.match);
  }

  return {
    text: output,
    redactions: [...new Set(redactions)].reverse(),
    violations,
  };
}

/**
 * Whether a disclosure stage is subject to the anonymity rule at all. Only the
 * teaser is: once an NDA is signed the buyer is entitled to the names.
 */
export function requiresAnonymity(stage: string): boolean {
  return stage === 'teaser';
}
