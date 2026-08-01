/**
 * Minimal class-name joiner. Deliberately not `clsx` — no dependency budget.
 * Later strings win only in the sense that Tailwind's own cascade decides;
 * keep conflicting utilities out of component internals and let callers add
 * theirs last via `className`.
 */
export type ClassValue =
  | string
  | number
  | bigint
  | null
  | undefined
  | false
  | ClassValue[]
  | { [key: string]: boolean | null | undefined };

export function cx(...values: ClassValue[]): string {
  const out: string[] = [];

  for (const value of values) {
    if (!value && value !== 0) continue;

    if (typeof value === 'string' || typeof value === 'number') {
      out.push(String(value));
      continue;
    }

    if (Array.isArray(value)) {
      const nested = cx(...value);
      if (nested) out.push(nested);
      continue;
    }

    for (const [key, enabled] of Object.entries(value)) {
      if (enabled) out.push(key);
    }
  }

  return out.join(' ');
}
