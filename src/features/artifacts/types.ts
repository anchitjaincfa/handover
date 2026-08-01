/**
 * Artifact engine types.
 *
 * One engine, nine templates. `er_artifact` / `er_artifact_version` /
 * `er_artifact_section` back every one of them; nothing in here is specific to
 * a single template beyond the frozen manifest in `./templates.ts`.
 */

import type {
  ArtifactReviewState,
  ArtifactStatus,
  ArtifactType,
  DisclosureStage,
  EvidenceGrade,
  SectionApprovalState,
} from '@/contracts/domain';
import type { JsonValue } from '@/contracts/facts';
import type { ProjectionKey } from '@/contracts/projections';

// ---------------------------------------------------------------------------
// Provenance
// ---------------------------------------------------------------------------

/**
 * What a single generated claim is standing on.
 *
 * `kind` is the honesty switch. A claim that can name at least one fact id is
 * `fact`; one that restates a deterministic projection output is `projection`;
 * anything else is an `assumption` and is rendered as an assumption, never
 * asserted as though the business told us.
 */
export type ProvenanceKind = 'fact' | 'projection' | 'assumption';

export interface ProvenanceCitation {
  /** Stable within the section. Referenced from the markdown as `[[c1]]`. */
  id: string;
  /** The assertion, in the words it appears in the section. */
  claim: string;
  kind: ProvenanceKind;
  /** `er_fact.id` values. Empty for `projection` and `assumption`. */
  factIds: string[];
  /** Canonical fact keys, for display when an id means nothing to a reader. */
  factKeys: string[];
  projectionKeys: string[];
  /** The owner's verbatim words. Never a paraphrase. */
  quote: string | null;
  /** "Exit interview, turn 14" or a document name. */
  quoteSource: string | null;
  quoteDate: string | null;
  evidenceGrade: EvidenceGrade | null;
  /** Set when the claim is an assumption: what would have to be true. */
  assumptionBasis: string | null;
}

export const EMPTY_PROVENANCE: readonly ProvenanceCitation[] = [];

// ---------------------------------------------------------------------------
// Stored records (camelCase views of the `er_artifact*` tables)
// ---------------------------------------------------------------------------

export interface ArtifactRecord {
  id: string;
  orgId: string;
  type: ArtifactType;
  title: string;
  disclosureStage: DisclosureStage;
  status: ArtifactStatus;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ArtifactVersionRecord {
  id: string;
  orgId: string;
  artifactId: string;
  version: number;
  snapshotId: string | null;
  projectionVersions: Record<string, number>;
  reviewState: ArtifactReviewState;
  changelog: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface ArtifactSectionRecord {
  id: string;
  orgId: string;
  artifactVersionId: string;
  sectionKey: string;
  title: string;
  position: number;
  markdown: string;
  provenance: ProvenanceCitation[];
  approvalState: SectionApprovalState;
  updatedAt: string;
}

export interface ArtifactVersionDetail {
  artifact: ArtifactRecord;
  version: ArtifactVersionRecord;
  sections: ArtifactSectionRecord[];
}

export interface ArtifactDetail {
  artifact: ArtifactRecord;
  versions: ArtifactVersionRecord[];
  current: ArtifactVersionDetail | null;
}

export interface ArtifactSummary {
  artifact: ArtifactRecord;
  versionCount: number;
  latestVersion: ArtifactVersionRecord | null;
  sectionCount: number;
  approvedSectionCount: number;
  generatedSectionCount: number;
  templateSectionCount: number;
  shareLinkCount: number;
}

// ---------------------------------------------------------------------------
// The generation packet — everything the writer is allowed to know
// ---------------------------------------------------------------------------

export interface PacketEntity {
  id: string;
  type: string;
  name: string;
  attributes: Record<string, JsonValue>;
}

export interface PacketFact {
  id: string;
  entityId: string;
  entityName: string;
  entityType: string;
  key: string;
  label: string;
  value: JsonValue;
  unit: string | null;
  dataType: string;
  sensitivity: 'normal' | 'restricted';
  evidenceGrade: EvidenceGrade;
  confidence: number;
  asOfDate: string | null;
  /** Verbatim owner words behind the fact, when an observation carried one. */
  quote: string | null;
  quoteSource: string | null;
  quoteDate: string | null;
}

export interface PacketProjection {
  key: ProjectionKey;
  version: number;
  value: JsonValue;
  usedFactIds: string[];
  missingFactKeys: string[];
}

export interface PacketFinancialPeriod {
  periodStart: string;
  periodEnd: string;
  periodType: 'month' | 'quarter' | 'year';
  basis: 'cash' | 'accrual';
  revenue: number;
  cogs: number;
  operatingExpense: number;
  ownerComp: number;
  interest: number;
  taxes: number;
  depreciationAmortization: number;
}

export interface PacketScore {
  readinessScore: number | null;
  evidenceCompleteness: number;
  availableWeight: number;
  provisional: boolean;
  pillars: Array<{
    key: string;
    points: number | null;
    weight: number;
    inputCoverage: number;
    rationale: string;
  }>;
}

export interface PacketWorkItem {
  id: string;
  workType: string;
  title: string;
  description: string | null;
  status: string;
  priority: number;
  effort: string | null;
  horizon: string | null;
  scoreLift: number | null;
  impactLow: number | null;
  impactHigh: number | null;
}

export interface PacketDocument {
  id: string;
  name: string;
  documentType: string;
  status: string;
  disclosureStage: DisclosureStage;
  externalUrl: string | null;
}

/**
 * Everything the model may see for one generation, and nothing else.
 *
 * `identifiers` is the list of strings a teaser must never contain. It is built
 * from the packet itself, so it stays correct as the fact store grows.
 */
export interface GenerationPacket {
  orgId: string;
  orgName: string;
  businessEntityId: string | null;
  snapshotId: string | null;
  generatedAt: string;
  disclosureStage: DisclosureStage;
  entities: PacketEntity[];
  facts: PacketFact[];
  projections: PacketProjection[];
  financialPeriods: PacketFinancialPeriod[];
  score: PacketScore | null;
  workItems: PacketWorkItem[];
  documents: PacketDocument[];
  openConflictCount: number;
  missingRequirementKeys: string[];
  identifiers: string[];
}

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

export interface SectionGenerationRequest {
  artifactId: string;
  versionId: string;
  sectionKey: string;
  /** Objection pack only: which buyer persona this section is written for. */
  personaId?: string | null;
  /** SOP only: the `er_entity` id of the process being documented. */
  subjectEntityId?: string | null;
  /** Free-text steer from the owner, appended as a constraint. */
  instruction?: string | null;
}

export interface SectionGenerationResult {
  ok: boolean;
  sectionKey: string;
  title: string;
  markdown: string;
  provenance: ProvenanceCitation[];
  /** Strings the model tried to emit that a teaser may not contain. */
  redactions: string[];
  warnings: string[];
  model: string | null;
  error: string | null;
}

export const AI_DISABLED_MESSAGE =
  'Writing is turned off for this deployment. Saved versions still open, ' +
  'print, and share exactly as they are.';
