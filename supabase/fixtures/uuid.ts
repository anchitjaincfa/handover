/**
 * Deterministic UUIDs for the fixture.
 *
 * The generator must be reproducible: running it twice has to produce a
 * byte-identical `seed.sql`. Every identifier is therefore a UUID v5 derived
 * from a stable, human-readable string (`entity:person:ray_whitfield`), not
 * from randomness or a counter.
 */

import { createHash } from 'node:crypto';

/** Fixed namespace for `cascade-pest-bend-v1`. Never change this value. */
const NAMESPACE = 'b3f1a7c2-5d84-4e0b-9c31-6a2f8d740e15';

function namespaceBytes(): Uint8Array {
  const hex = NAMESPACE.replace(/-/g, '');
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

const NS = namespaceBytes();

/** RFC 4122 v5 (SHA-1, name-based). */
export function uuid(name: string): string {
  const hash = createHash('sha1');
  hash.update(Buffer.from(NS));
  hash.update(Buffer.from(name, 'utf8'));
  const digest = hash.digest();

  const bytes = Uint8Array.prototype.slice.call(digest, 0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50; // version 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant

  const hex = Array.from(bytes, (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

/** Convenience: namespaced id builder, e.g. `id('fact', 'business', key)`. */
export function id(...parts: readonly (string | number)[]): string {
  return uuid(parts.join(':'));
}
