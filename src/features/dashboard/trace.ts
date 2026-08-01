/**
 * Score traceability — the data side.
 *
 * The product promise is "no number without provenance": anywhere a figure
 * appears, the reader can open it and see the canonical facts behind it, the
 * evidence grade on each one, and the owner's own words where we have them.
 *
 * A `TraceRecord` is the smallest thing that satisfies that promise. Build one
 * next to the figure you are rendering and hand it to `TracedFigure`,
 * `TraceDisclosure` or `TracePanel` from `./components/trace`.
 *
 * Nothing in this file computes anything. It carries what a projection or a
 * fact row already said.
 */

import type { EvidenceState } from '@/components/ui';
import type { EvidenceGrade } from '@/contracts/domain';
import { humanizeKey } from '@/lib/format';

/** One canonical fact standing behind a figure. */
export interface TraceFact {
  /** `er_fact.id`. Stable, and what a projection lists in `usedFactIds`. */
  id: string;
  /** Taxonomy fact key, e.g. `customer.revenue.ttm`. */
  factKey: string;
  /** Human label. Falls back to a humanised key. */
  label?: string;
  /** Pre-formatted value. Use `formatMoney` / `formatPct` before you get here. */
  display: string;
  grade: EvidenceState;
  /** 0–1. Rendered as a percentage when present. */
  confidence?: number | null;
  /** ISO date the fact describes. */
  asOf?: string | null;
  /** The entity the fact is about: "Cascade Ridge Property Management". */
  subject?: string | null;
  /** The owner's words, verbatim. Never paraphrase into this field. */
  quote?: string | null;
  /** Where the quote came from: "Exit interview, session 2". */
  quoteSource?: string | null;
  quoteDate?: string | null;
}

/** Everything needed to explain one figure. */
export interface TraceRecord {
  /** What the figure is called on screen. */
  label: string;
  /** The figure, pre-formatted. */
  display: string;
  /**
   * One plain sentence describing how the figure was arrived at. Written for
   * the owner: "Your top customer's billings divided by total revenue."
   */
  method?: string | null;
  /** The projection that produced it, when it is not a bare fact. */
  projection?: { key: string; version: number } | null;
  /** When the figure was last computed. */
  computedAt?: string | null;
  facts: readonly TraceFact[];
  /**
   * Inputs we do not have. Named, never scored as zero — a missing answer is
   * a gap in the file, not a bad answer.
   */
  missing?: readonly string[];
  /** Fact ids a projection used for which no detail row was loaded. */
  unresolvedFactIds?: readonly string[];
  /** Where the reader can go to improve the figure. */
  href?: string | null;
  hrefLabel?: string | null;
  /**
   * Set when the figure is scored on partial evidence, so the panel can say so
   * in the same place the number is explained.
   */
  provisional?: boolean;
}

/** Fast lookup from `er_fact.id` to a renderable fact. */
export type TraceIndex = ReadonlyMap<string, TraceFact>;

export function emptyTraceIndex(): TraceIndex {
  return new Map<string, TraceFact>();
}

/** The label a trace panel shows for a fact, with a sane fallback. */
export function traceFactLabel(fact: TraceFact): string {
  return fact.label ?? humanizeKey(fact.factKey);
}

/**
 * Resolve a projection's `usedFactIds` against an index and package the result.
 * Ids with no entry in the index are reported as `unresolvedFactIds` rather
 * than dropped — a figure that cannot fully explain itself must say so.
 */
export function buildTrace(input: {
  label: string;
  display: string;
  method?: string | null;
  projection?: { key: string; version: number } | null;
  computedAt?: string | null;
  factIds?: readonly string[];
  index?: TraceIndex;
  /** Facts already resolved by the caller, appended after indexed lookups. */
  facts?: readonly TraceFact[];
  missing?: readonly string[];
  href?: string | null;
  hrefLabel?: string | null;
  provisional?: boolean;
  /** Cap the panel. Long lists are unreadable; 12 is plenty to be convincing. */
  limit?: number;
}): TraceRecord {
  const index = input.index ?? emptyTraceIndex();
  const limit = input.limit ?? 12;

  const resolved: TraceFact[] = [];
  const unresolved: string[] = [];

  for (const id of input.factIds ?? []) {
    const fact = index.get(id);
    if (fact) resolved.push(fact);
    else unresolved.push(id);
  }

  const seen = new Set(resolved.map((fact) => fact.id));
  for (const fact of input.facts ?? []) {
    if (seen.has(fact.id)) continue;
    seen.add(fact.id);
    resolved.push(fact);
  }

  return {
    label: input.label,
    display: input.display,
    method: input.method ?? null,
    projection: input.projection ?? null,
    computedAt: input.computedAt ?? null,
    facts: resolved.slice(0, limit),
    missing: input.missing ?? [],
    unresolvedFactIds:
      unresolved.length + Math.max(0, resolved.length - limit) > 0
        ? unresolved
        : [],
    href: input.href ?? null,
    hrefLabel: input.hrefLabel ?? null,
    provisional: input.provisional ?? false,
  };
}

/**
 * The strongest grade in a set of facts — what a reader should assume about a
 * derived figure is actually the WEAKEST link, so this returns that instead.
 * A figure is only as good as its worst input.
 */
export function weakestGrade(
  facts: readonly TraceFact[],
): EvidenceState | null {
  if (facts.length === 0) return null;

  const rank: Record<EvidenceState, number> = {
    disputed: 0,
    owner_stated: 1,
    collaborator_stated: 2,
    document_supported: 3,
    third_party_verified: 4,
  };

  return facts.reduce<EvidenceState>((worst, fact) => {
    return rank[fact.grade] < rank[worst] ? fact.grade : worst;
  }, facts[0].grade);
}

/** Coerce an untrusted grade string from the database into a render state. */
export function toEvidenceState(value: string | null | undefined): EvidenceState {
  const grades: readonly EvidenceGrade[] = [
    'owner_stated',
    'collaborator_stated',
    'document_supported',
    'third_party_verified',
  ];

  if (value === 'disputed') return 'disputed';
  if (value && (grades as readonly string[]).includes(value)) {
    return value as EvidenceGrade;
  }

  return 'owner_stated';
}
