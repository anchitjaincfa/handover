/**
 * Provenance: the rule that every generated claim can be traced, and the
 * enforcement that turns an untraceable claim into a visible assumption
 * instead of a confident sentence.
 *
 * The model returns markdown containing `[[c1]]` markers plus a parallel list
 * of claims. Everything here reconciles those two: a marker with no claim is
 * stripped, a claim citing a fact id that is not in the packet is demoted to an
 * assumption, and a claim with no citation at all is labelled as one.
 */

import { z } from 'zod';

import { EVIDENCE_GRADE } from '@/contracts/domain';
import type { EvidenceGrade } from '@/contracts/domain';
import { PROJECTION_KEYS } from '@/contracts/projections';
import type { ProjectionKey } from '@/contracts/projections';

import type {
  GenerationPacket,
  ProvenanceCitation,
  ProvenanceKind,
} from './types';

const EVIDENCE_GRADES = Object.values(EVIDENCE_GRADE) as EvidenceGrade[];

/** Matches `[[c1]]`, `[[c12]]`, tolerant of stray whitespace. */
const CLAIM_MARKER = /\[\[\s*(c\d{1,3})\s*\]\]/gi;

// ---------------------------------------------------------------------------
// What the model is asked to return
// ---------------------------------------------------------------------------

export const claimSchema = z.object({
  id: z
    .string()
    .regex(/^c\d{1,3}$/, 'Claim ids look like c1, c2, c3.'),
  claim: z.string().min(3).max(600),
  factIds: z.array(z.string()).max(24).default([]),
  projectionKeys: z.array(z.string()).max(12).default([]),
  quote: z.string().max(1200).nullable().default(null),
  assumptionBasis: z.string().max(400).nullable().default(null),
});

export const sectionOutputSchema = z.object({
  markdown: z.string().min(1).max(24_000),
  claims: z.array(claimSchema).max(80).default([]),
  /** The model's own note on what it could not answer from the packet. */
  unresolved: z.array(z.string().max(300)).max(20).default([]),
});

export type SectionModelOutput = z.infer<typeof sectionOutputSchema>;

// ---------------------------------------------------------------------------
// Reconciliation
// ---------------------------------------------------------------------------

export interface ReconciledSection {
  markdown: string;
  provenance: ProvenanceCitation[];
  warnings: string[];
}

interface FactLookup {
  key: string;
  grade: EvidenceGrade;
  quote: string | null;
  quoteSource: string | null;
  quoteDate: string | null;
}

function buildFactIndex(packet: GenerationPacket): Map<string, FactLookup> {
  const index = new Map<string, FactLookup>();

  for (const fact of packet.facts) {
    index.set(fact.id, {
      key: fact.key,
      grade: fact.evidenceGrade,
      quote: fact.quote,
      quoteSource: fact.quoteSource,
      quoteDate: fact.quoteDate,
    });
  }

  return index;
}

const PROJECTION_KEY_SET = new Set<string>(PROJECTION_KEYS);

function isProjectionKey(value: string): value is ProjectionKey {
  return PROJECTION_KEY_SET.has(value);
}

/**
 * Turn the model's raw claim list into citations we are willing to stand
 * behind, and strip any marker that no longer resolves.
 */
export function reconcileProvenance(
  output: SectionModelOutput,
  packet: GenerationPacket,
): ReconciledSection {
  const factIndex = buildFactIndex(packet);
  const availableProjections = new Set(
    packet.projections.map((projection) => projection.key as string),
  );

  const warnings: string[] = [];
  const provenance: ProvenanceCitation[] = [];
  const byId = new Map<string, ProvenanceCitation>();

  for (const claim of output.claims) {
    const id = claim.id.toLowerCase();

    if (byId.has(id)) {
      warnings.push(`Duplicate claim id ${id} was dropped.`);
      continue;
    }

    const factIds = claim.factIds.filter((factId) => factIndex.has(factId));
    const droppedFactIds = claim.factIds.length - factIds.length;

    if (droppedFactIds > 0) {
      warnings.push(
        `Claim ${id} cited ${droppedFactIds} fact id${droppedFactIds === 1 ? '' : 's'} that are not in this business's records.`,
      );
    }

    const projectionKeys = claim.projectionKeys
      .filter((key) => availableProjections.has(key))
      .filter(isProjectionKey);

    const factKeys = factIds
      .map((factId) => factIndex.get(factId)?.key)
      .filter((key): key is string => Boolean(key));

    const primary = factIds
      .map((factId) => factIndex.get(factId))
      .find((entry): entry is FactLookup => Boolean(entry?.quote));

    const kind: ProvenanceKind =
      factIds.length > 0
        ? 'fact'
        : projectionKeys.length > 0
          ? 'projection'
          : 'assumption';

    // The model may echo a quote. Only keep it when the fact store actually
    // carries that sentence — a fabricated quote is worse than none.
    const packetQuote = primary?.quote ?? null;
    const modelQuote = claim.quote?.trim() ?? null;
    const quote =
      packetQuote ??
      (modelQuote && quoteExistsInPacket(modelQuote, packet)
        ? modelQuote
        : null);

    if (modelQuote && !quote) {
      warnings.push(
        `Claim ${id} carried a quote that does not appear in the interview record. It was removed.`,
      );
    }

    const citation: ProvenanceCitation = {
      id,
      claim: claim.claim.trim(),
      kind,
      factIds,
      factKeys,
      projectionKeys,
      quote,
      quoteSource: quote ? (primary?.quoteSource ?? 'Exit interview') : null,
      quoteDate: quote ? (primary?.quoteDate ?? null) : null,
      evidenceGrade: primary?.grade ?? gradeFromFactIds(factIds, factIndex),
      assumptionBasis:
        kind === 'assumption'
          ? (claim.assumptionBasis?.trim() ||
            'Nothing in the fact store supports this yet.')
          : null,
    };

    provenance.push(citation);
    byId.set(id, citation);
  }

  const markdown = stripUnresolvedMarkers(output.markdown, byId, warnings);

  for (const note of output.unresolved) {
    warnings.push(`Model flagged as unresolved: ${note}`);
  }

  return { markdown, provenance, warnings };
}

function gradeFromFactIds(
  factIds: string[],
  index: Map<string, FactLookup>,
): EvidenceGrade | null {
  let best: EvidenceGrade | null = null;
  let bestRank = -1;

  for (const factId of factIds) {
    const entry = index.get(factId);
    if (!entry) continue;

    const rank = EVIDENCE_GRADES.indexOf(entry.grade);
    if (rank > bestRank) {
      bestRank = rank;
      best = entry.grade;
    }
  }

  return best;
}

/**
 * A quote is only real if the packet contains it. Compared on collapsed
 * whitespace so a re-wrapped line still matches.
 */
function quoteExistsInPacket(
  quote: string,
  packet: GenerationPacket,
): boolean {
  const needle = normalizeQuote(quote);

  if (needle.length < 12) return false;

  return packet.facts.some((fact) => {
    if (!fact.quote) return false;
    return normalizeQuote(fact.quote).includes(needle);
  });
}

function normalizeQuote(value: string): string {
  return value
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function stripUnresolvedMarkers(
  markdown: string,
  byId: Map<string, ProvenanceCitation>,
  warnings: string[],
): string {
  let stripped = 0;

  const cleaned = markdown.replace(CLAIM_MARKER, (match, raw: string) => {
    const id = raw.toLowerCase();

    if (byId.has(id)) return `[[${id}]]`;

    stripped += 1;
    return '';
  });

  if (stripped > 0) {
    warnings.push(
      `${stripped} provenance marker${stripped === 1 ? '' : 's'} pointed at nothing and ${stripped === 1 ? 'was' : 'were'} removed.`,
    );
  }

  return cleaned;
}

/** Claim ids actually referenced from the markdown body. */
export function referencedClaimIds(markdown: string): Set<string> {
  const ids = new Set<string>();

  for (const match of markdown.matchAll(CLAIM_MARKER)) {
    ids.add(match[1].toLowerCase());
  }

  return ids;
}

/** Citations the writer produced but never placed in the text. */
export function unplacedCitations(
  markdown: string,
  provenance: readonly ProvenanceCitation[],
): ProvenanceCitation[] {
  const referenced = referencedClaimIds(markdown);
  return provenance.filter((citation) => !referenced.has(citation.id));
}

export interface ProvenanceSummary {
  total: number;
  facts: number;
  projections: number;
  assumptions: number;
  quoted: number;
  /** 0–100. The share of claims that name at least one fact or projection. */
  citedPct: number;
}

export function summarizeProvenance(
  provenance: readonly ProvenanceCitation[],
): ProvenanceSummary {
  const total = provenance.length;
  const facts = provenance.filter((c) => c.kind === 'fact').length;
  const projections = provenance.filter((c) => c.kind === 'projection').length;
  const assumptions = provenance.filter((c) => c.kind === 'assumption').length;
  const quoted = provenance.filter((c) => Boolean(c.quote)).length;

  return {
    total,
    facts,
    projections,
    assumptions,
    quoted,
    citedPct: total === 0 ? 0 : ((facts + projections) / total) * 100,
  };
}

// ---------------------------------------------------------------------------
// Reading provenance back off a stored row
// ---------------------------------------------------------------------------

const storedCitationSchema = z.object({
  id: z.string(),
  claim: z.string(),
  kind: z.enum(['fact', 'projection', 'assumption']).catch('assumption'),
  factIds: z.array(z.string()).catch([]),
  factKeys: z.array(z.string()).catch([]),
  projectionKeys: z.array(z.string()).catch([]),
  quote: z.string().nullable().catch(null),
  quoteSource: z.string().nullable().catch(null),
  quoteDate: z.string().nullable().catch(null),
  evidenceGrade: z
    .enum([
      'owner_stated',
      'collaborator_stated',
      'document_supported',
      'third_party_verified',
    ])
    .nullable()
    .catch(null),
  assumptionBasis: z.string().nullable().catch(null),
});

/**
 * `er_artifact_section.provenance` is a bare jsonb array. Anything that does
 * not parse is discarded rather than rendered as a broken citation.
 */
export function parseStoredProvenance(value: unknown): ProvenanceCitation[] {
  if (!Array.isArray(value)) return [];

  const parsed: ProvenanceCitation[] = [];

  for (const entry of value) {
    const result = storedCitationSchema.safeParse(entry);
    if (result.success) parsed.push(result.data);
  }

  return parsed;
}
