export type ValueOf<T> = T[keyof T];

export const ORG_KIND = {
  BUSINESS: 'business',
  ADVISOR: 'advisor',
} as const;
export type OrgKind = ValueOf<typeof ORG_KIND>;

export const ORG_STATUS = {
  ACTIVE: 'active',
  ARCHIVED: 'archived',
} as const;
export type OrgStatus = ValueOf<typeof ORG_STATUS>;

export const MEMBER_ROLE = {
  OWNER: 'owner',
  COLLABORATOR: 'collaborator',
  ADVISOR: 'advisor',
  EMPLOYEE: 'employee',
} as const;
export type MemberRole = ValueOf<typeof MEMBER_ROLE>;

export const INVITE_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REVOKED: 'revoked',
  EXPIRED: 'expired',
} as const;
export type InviteStatus = ValueOf<typeof INVITE_STATUS>;

export const ADVISOR_ACCESS_LEVEL = {
  READ: 'read',
  COMMENT: 'comment',
  EDIT: 'edit',
} as const;
export type AdvisorAccessLevel = ValueOf<typeof ADVISOR_ACCESS_LEVEL>;

export const DISCLOSURE_STAGE = {
  TEASER: 'teaser',
  NDA: 'nda',
  LOI: 'loi',
  BUYER_ONLY: 'buyer_only',
} as const;
export type DisclosureStage = ValueOf<typeof DISCLOSURE_STAGE>;

export const EVIDENCE_GRADE = {
  OWNER_STATED: 'owner_stated',
  COLLABORATOR_STATED: 'collaborator_stated',
  DOCUMENT_SUPPORTED: 'document_supported',
  THIRD_PARTY_VERIFIED: 'third_party_verified',
} as const;
export type EvidenceGrade = ValueOf<typeof EVIDENCE_GRADE>;

export const REQUIREMENT_STATE = {
  MISSING: 'missing',
  PARTIAL: 'partial',
  SATISFIED: 'satisfied',
  DISPUTED: 'disputed',
  NOT_APPLICABLE: 'not_applicable',
} as const;
export type RequirementState = ValueOf<typeof REQUIREMENT_STATE>;

export const FACT_STATUS = {
  CURRENT: 'current',
  SUPERSEDED: 'superseded',
  DISPUTED: 'disputed',
} as const;
export type FactStatus = ValueOf<typeof FACT_STATUS>;

export const OBSERVATION_STATUS = {
  PROPOSED: 'proposed',
  RESOLVED: 'resolved',
  REJECTED: 'rejected',
  DISPUTED: 'disputed',
} as const;
export type ObservationStatus = ValueOf<typeof OBSERVATION_STATUS>;

export const CONFLICT_STATUS = {
  OPEN: 'open',
  RESOLVED_KEEP_CURRENT: 'resolved_keep_current',
  RESOLVED_ACCEPT_PROPOSED: 'resolved_accept_proposed',
  DISMISSED: 'dismissed',
} as const;
export type ConflictStatus = ValueOf<typeof CONFLICT_STATUS>;

export const INTERVIEW_ARC = {
  TRANSFERABILITY: 'transferability',
  DILIGENCE: 'diligence',
  TRANSACTION: 'transaction',
} as const;
export type InterviewArc = ValueOf<typeof INTERVIEW_ARC>;

export const SESSION_KIND = {
  INTAKE: 'intake',
  EXIT_INTERVIEW: 'exit_interview',
  REFRESH: 'refresh',
  OBJECTION: 'objection',
} as const;
export type SessionKind = ValueOf<typeof SESSION_KIND>;

export const SESSION_STATUS = {
  ACTIVE: 'active',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  ABANDONED: 'abandoned',
} as const;
export type SessionStatus = ValueOf<typeof SESSION_STATUS>;

export const ENTITY_TYPE = {
  BUSINESS: 'business',
  PERSON: 'person',
  CUSTOMER: 'customer',
  VENDOR: 'vendor',
  REFERRER: 'referrer',
  ADVISOR: 'advisor',
  PROCESS: 'process',
  SYSTEM: 'system',
  ASSET: 'asset',
  LOCATION: 'location',
  CONTRACT: 'contract',
  INITIATIVE: 'initiative',
} as const;
export type EntityType = ValueOf<typeof ENTITY_TYPE>;

export const ARTIFACT_TYPE = {
  PLAYBOOK: 'playbook',
  SOP: 'sop',
  OBJECTION_PACK: 'objection_pack',
  DILIGENCE_QA: 'diligence_qa',
  TEASER: 'teaser',
  CIM: 'cim',
  ACTION_PLAN: 'action_plan',
  REFRESH_CHANGELOG: 'refresh_changelog',
  NET_PROCEEDS: 'net_proceeds',
} as const;
export type ArtifactType = ValueOf<typeof ARTIFACT_TYPE>;

export const ARTIFACT_STATUS = {
  DRAFT: 'draft',
  IN_REVIEW: 'in_review',
  APPROVED: 'approved',
  ARCHIVED: 'archived',
} as const;
export type ArtifactStatus = ValueOf<typeof ARTIFACT_STATUS>;

export const ARTIFACT_REVIEW_STATE = {
  OWNER_DRAFT: 'owner_draft',
  CPA_REVIEW: 'cpa_review',
  BROKER_REVIEW: 'broker_review',
  APPROVED: 'approved',
  DISCLOSED: 'disclosed',
  SUPERSEDED: 'superseded',
} as const;
export type ArtifactReviewState = ValueOf<typeof ARTIFACT_REVIEW_STATE>;

export const SECTION_APPROVAL_STATE = {
  DRAFT: 'draft',
  REVIEWED: 'reviewed',
  APPROVED: 'approved',
} as const;
export type SectionApprovalState =
  ValueOf<typeof SECTION_APPROVAL_STATE>;

export const WORK_ITEM_TYPE = {
  GAP: 'gap',
  CLEANUP: 'cleanup',
  DATA_ROOM: 'data_room',
  CONFLICT: 'conflict',
  REFRESH: 'refresh',
  OBJECTION_FIX: 'objection_fix',
} as const;
export type WorkItemType = ValueOf<typeof WORK_ITEM_TYPE>;

export const WORK_ITEM_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  BLOCKED: 'blocked',
  DONE: 'done',
  DISMISSED: 'dismissed',
} as const;
export type WorkItemStatus = ValueOf<typeof WORK_ITEM_STATUS>;

export const WORK_ITEM_EFFORT = {
  SMALL: 'small',
  MEDIUM: 'medium',
  LARGE: 'large',
} as const;
export type WorkItemEffort = ValueOf<typeof WORK_ITEM_EFFORT>;

export const WORK_ITEM_HORIZON = {
  DAYS_90: '90d',
  MONTHS_6: '6mo',
  MONTHS_12: '12mo',
} as const;
export type WorkItemHorizon = ValueOf<typeof WORK_ITEM_HORIZON>;

export interface Organization {
  id: string;
  slug: string;
  name: string;
  kind: OrgKind;
  status: OrgStatus;
  isDemo: boolean;
  settings: Record<string, unknown>;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Membership {
  orgId: string;
  userId: string;
  role: MemberRole;
  displayName: string | null;
  createdAt: string;
}

export interface Invite {
  id: string;
  orgId: string;
  email: string;
  role: MemberRole;
  status: InviteStatus;
  invitedBy: string;
  acceptedBy: string | null;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}

export interface AdvisorLink {
  id: string;
  orgId: string;
  advisorOrgId: string;
  accessLevel: AdvisorAccessLevel;
  status: 'active' | 'revoked';
  createdBy: string | null;
  createdAt: string;
  revokedAt: string | null;
}
