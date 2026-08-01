/**
 * The artifact engine.
 *
 * One versioned engine, nine templates, one renderer. Import from this barrel
 * only — the internals assume a server context and a request-scoped Supabase
 * client, and several of them are `server-only`.
 */

// Frozen template manifests
export {
  ARTIFACT_TEMPLATES,
  ARTIFACT_TEMPLATE_LIST,
  type ArtifactSectionTemplate,
  type ArtifactTemplateManifest,
} from './templates';

// Types
export {
  AI_DISABLED_MESSAGE,
  EMPTY_PROVENANCE,
  type ArtifactDetail,
  type ArtifactRecord,
  type ArtifactSectionRecord,
  type ArtifactSummary,
  type ArtifactVersionDetail,
  type ArtifactVersionRecord,
  type GenerationPacket,
  type PacketDocument,
  type PacketEntity,
  type PacketFact,
  type PacketProjection,
  type ProvenanceCitation,
  type ProvenanceKind,
  type SectionGenerationRequest,
  type SectionGenerationResult,
} from './types';

// Review workflow
export {
  REVIEW_ORDER,
  REVIEW_STATE_DESCRIPTION,
  REVIEW_STATE_LABEL,
  REVIEW_STATE_TONE,
  SECTION_APPROVAL_LABEL,
  allowedReviewTransitions,
  checkReviewTransition,
  nextReviewStepHint,
  type ReviewGateInput,
  type ReviewGateResult,
} from './review';

// Provenance
export {
  parseStoredProvenance,
  reconcileProvenance,
  referencedClaimIds,
  sectionOutputSchema,
  summarizeProvenance,
  unplacedCitations,
  type ProvenanceSummary,
  type SectionModelOutput,
} from './provenance';

// Rendering
export {
  Markdown,
  markdownToPlainText,
  parseBlocks,
  wordCount,
  type MarkdownProps,
} from './markdown';

export {
  ArtifactDocument,
  DocumentCover,
  DocumentDisclaimer,
  DocumentEvidenceKey,
  toDocumentSections,
  type ArtifactDocumentProps,
  type DocumentCoverProps,
  type DocumentSection,
} from './document';

// Version comparison
export {
  buildChangelog,
  collapseUnchanged,
  diffLines,
  diffSections,
  diffStats,
  type DiffOp,
  type DiffRow,
  type DiffStats,
  type SectionDiff,
} from './diff';

// Buyer personas and objections
export {
  BUYER_PERSONAS,
  OBJECTION_SEVERITY,
  OBJECTION_SEVERITY_LABEL,
  OBJECTION_SEVERITY_ORDER,
  OBJECTION_SEVERITY_TONE,
  PERSONA_ID,
  PERSONA_LIST,
  personaById,
  personaForSectionKey,
  type BuyerPersona,
  type ObjectionSeverity,
  type PersonaId,
} from './personas';

export {
  askGrillQuestion,
  grillEvaluationSchema,
  grillQuestionSchema,
  parseObjectionTable,
  scoreGrillAnswer,
  summarizeObjectionPack,
  type GrillEvaluation,
  type GrillQuestion,
  type GrillTurn,
  type ObjectionPackSummary,
  type ParsedObjection,
} from './objections';

// Diligence, data room, registry, SOPs
export {
  DILIGENCE_QUESTIONS,
  DILIGENCE_SECTION_TITLE,
  buildDiligenceCoverage,
  diligenceAnswersBySection,
  type DiligenceAnswer,
  type DiligenceAnswerState,
  type DiligenceCoverage,
  type DiligenceQuestion,
  type DiligenceSectionKey,
} from './diligence';

export {
  DATA_ROOM_CATEGORY_LABEL,
  DATA_ROOM_CHECKLIST,
  DATA_ROOM_ITEM_BY_TYPE,
  DATA_ROOM_STATUS_LABEL,
  DATA_ROOM_STATUS_TONE,
  buildDataRoomRegister,
  dataRoomByCategory,
  type DataRoomCategory,
  type DataRoomItem,
  type DataRoomRegister,
  type DataRoomRow,
  type DataRoomStatus,
} from './data-room';

export {
  INTRODUCTION_STATUS_LABEL,
  INTRODUCTION_STATUS_TONE,
  TRANSFERABILITY_LABEL,
  TRANSFERABILITY_TONE,
  buildRelationshipRegistry,
  type RegistryRow,
  type RelationshipRegistry,
} from './registry';

export {
  SOP_REQUIRED_ELEMENTS,
  mineSopCandidates,
  type SopCandidate,
  type SopLibrary,
} from './sops';

// Teaser anonymity
export {
  REDACTION_TOKEN,
  buildIdentifierList,
  findDisclosureViolations,
  redactIdentifiers,
  requiresAnonymity,
  type DisclosureViolation,
  type RedactionResult,
  type ViolationKind,
} from './teaser-guard';

// Server-side data access
export {
  ACTIVE_ORG_COOKIE,
  getOrgContext,
  requireOrgContext,
  type OrgContext,
} from './org-context';

export {
  loadGenerationPacket,
  serializePacket,
  sliceForSection,
  type LoadPacketOptions,
} from './packet';

export {
  createArtifact,
  createVersionFrom,
  getArtifact,
  getArtifactDetail,
  getVersionDetail,
  listArtifacts,
  listSections,
  listVersions,
  renameArtifact,
  saveSection,
  setArtifactStatus,
  setReviewState,
  setSectionApproval,
  touchArtifact,
  type CreateArtifactInput,
  type CreateArtifactResult,
} from './repository';

export {
  generateSection,
  generationAvailability,
  type GenerateSectionInput,
} from './generate';

// Actions
export {
  archiveArtifactAction,
  createArtifactAction,
  createVersionAction,
  outstandingSectionKeys,
  renameArtifactAction,
  saveSectionAction,
  setReviewStateAction,
  setSectionApprovalAction,
} from './actions';

export {
  EMPTY_ARTIFACT_STATE,
  type ArtifactActionState,
} from './action-state';

// Client controls
export {
  SectionControls,
  type SectionControlsProps,
} from './section-editor';

export {
  GenerateRunner,
  type GenerateRunnerProps,
} from './generate-runner';

export {
  ReviewControls,
  ReviewStateBadge,
  type ReviewControlsProps,
} from './review-controls';

export {
  CreateArtifactForm,
  type CreateArtifactFormProps,
  type CreateArtifactOption,
} from './create-artifact-form';

export {
  GrillSession,
  type GrillPersonaOption,
  type GrillSessionProps,
} from './grill-session';
