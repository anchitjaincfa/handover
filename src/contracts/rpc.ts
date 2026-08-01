import type {
  ArtifactStatus,
  ArtifactType,
  DisclosureStage,
  EvidenceGrade,
  MemberRole,
  ObservationStatus,
  RequirementState,
  WorkItemStatus,
  WorkItemType,
} from '@/contracts/domain';
import type {
  FactValue,
  JsonObject,
  JsonValue,
} from '@/contracts/facts';

export interface ErCreateOrgArgs {
  p_name: string;
  p_slug: string;
  p_kind?: 'business' | 'advisor';
}
export type ErCreateOrgResult = string;

export interface ErCreateInviteArgs {
  p_org_id: string;
  p_email: string;
  p_role: MemberRole;
  p_expires_at?: string;
}
export interface ErCreateInviteResult {
  invite_id: string;
  token: string;
}

export interface ErAcceptInviteArgs {
  p_token: string;
}
export type ErAcceptInviteResult = string;

export interface ErCreateShareLinkArgs {
  p_org_id: string;
  p_artifact_id: string;
  p_artifact_version_id: string | null;
  p_stage: DisclosureStage;
  p_expires_at: string;
  p_passcode?: string | null;
  p_max_accesses?: number | null;
  p_watermark?: string | null;
}
export interface ErCreateShareLinkResult {
  share_link_id: string;
  token: string;
}

export interface ErShareLinkReadArgs {
  p_token: string;
  p_passcode?: string | null;
  p_request_path?: string | null;
}

export interface ErShareLinkReadResult {
  org: {
    name: string;
  };
  share: {
    stage: DisclosureStage;
    watermark: string | null;
    expiresAt: string;
  };
  artifact: {
    id: string;
    type: ArtifactType;
    title: string;
    versionId: string;
    version: number;
    sections: Array<{
      key: string;
      title: string;
      position: number;
      markdown: string;
      provenance: JsonValue;
    }>;
  };
}

export interface ErDemoReadArgs {
  p_slug: string;
}

export interface DemoEntity {
  id: string;
  type: string;
  name: string;
  attributes: JsonObject;
}

export interface DemoFact {
  id: string;
  entityId: string;
  key: string;
  value: FactValue;
  grade: EvidenceGrade;
  confidence: number;
  asOf: string | null;
}

export interface DemoProjection {
  key: string;
  version: number;
  value: JsonValue;
  missing: string[];
}

export interface DemoPillar {
  key: string;
  points: number | null;
  weight: number;
  coverage: number;
  rationale: string;
}

export interface DemoFinancialPeriod {
  id: string;
  period_start: string;
  period_end: string;
  period_type: 'month' | 'quarter' | 'year';
  basis: 'cash' | 'accrual';
  revenue: number;
  cogs: number;
  operating_expense: number;
  owner_comp: number;
  interest: number;
  taxes: number;
  depreciation_amortization: number;
  source_document_id: string | null;
  created_at: string;
}

export interface DemoAddback {
  id: string;
  financial_period_id: string | null;
  category: string;
  description: string;
  amount: number;
  recurring: boolean;
  evidence_grade: EvidenceGrade;
  buyer_defensibility: 'low' | 'medium' | 'high';
  advisor_status: 'unreviewed' | 'accepted' | 'rejected' | 'adjusted';
  advisor_amount: number | null;
  evidence_document_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DemoDebt {
  id: string;
  lender: string;
  debt_type: string;
  balance: number;
  interest_rate: number | null;
  monthly_payment: number | null;
  maturity_date: string | null;
  lien_on: string | null;
  payoff_at_close: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DemoValuation {
  id: string;
  snapshot_id: string | null;
  method: 'sde_multiple' | 'ebitda_multiple' | 'revenue_multiple';
  normalized_earnings: number;
  multiple_low: number;
  multiple_high: number;
  enterprise_value_low: number;
  enterprise_value_high: number;
  debt: number;
  excess_cash: number;
  transaction_cost_pct: number;
  tax_rate_pct: number;
  net_proceeds_low: number | null;
  net_proceeds_high: number | null;
  asking_price: number | null;
  assumptions: JsonObject;
  created_at: string;
}

export interface DemoWorkItem {
  id: string;
  work_type: WorkItemType;
  title: string;
  description: string | null;
  status: WorkItemStatus;
  priority: number;
  effort: 'small' | 'medium' | 'large' | null;
  horizon: '90d' | '6mo' | '12mo' | null;
  score_lift: number | null;
  impact_low: number | null;
  impact_high: number | null;
  assignee_user_id: string | null;
  due_date: string | null;
  source_type: string | null;
  source_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ErDemoReadResult {
  org: {
    id: string;
    slug: string;
    name: string;
    settings: JsonObject;
  };
  entities: DemoEntity[];
  facts: DemoFact[];
  projections: DemoProjection[];
  score: {
    readiness: number | null;
    completeness: number;
    provisional: boolean;
    pillars: DemoPillar[];
  } | null;
  financialPeriods: DemoFinancialPeriod[];
  addbacks: DemoAddback[];
  debts: DemoDebt[];
  valuations: DemoValuation[];
  workItems: DemoWorkItem[];
  documents: Array<{
    id: string;
    name: string;
    type: string;
    status: string;
    stage: DisclosureStage;
  }>;
  artifacts: Array<{
    id: string;
    type: ArtifactType;
    title: string;
    stage: DisclosureStage;
    status: ArtifactStatus;
  }>;
}

export interface CommitAnswerMessage {
  id?: string;
  client_message_id: string;
  content: string;
  metadata?: JsonObject;
}

export type CommitObservation =
  | {
      id?: string;
      entity_id: string;
      fact_definition_id: string;
      freeform_key?: null;
      value: FactValue;
      confidence?: number;
      evidence_grade?: EvidenceGrade;
      status?: ObservationStatus;
      source_document_id?: string | null;
      quote?: string | null;
    }
  | {
      id?: string;
      entity_id: string;
      fact_definition_id?: null;
      freeform_key: string;
      value: FactValue;
      confidence?: number;
      evidence_grade?: EvidenceGrade;
      status?: ObservationStatus;
      source_document_id?: string | null;
      quote?: string | null;
    };

export interface CommitFact {
  id?: string;
  entity_id: string;
  fact_definition_id: string;
  value: FactValue;
  evidence_grade?: EvidenceGrade;
  confidence?: number;
  observation_id?: string | null;
  as_of_date?: string | null;
}

export interface CommitRequirementState {
  requirement_id: string;
  entity_id: string;
  status: RequirementState;
  coverage?: number;
  best_evidence_grade?: EvidenceGrade | null;
  notes?: string | null;
}

export interface CommitConflict {
  id?: string;
  entity_id: string;
  fact_definition_id: string;
  current_fact_id?: string | null;
  conflicting_observation_id: string;
  current_value?: FactValue;
  proposed_value: FactValue;
}

export interface CommitTurnMetadata {
  next_intent_key?: string | null;
  extraction_model?: string | null;
  extraction?: JsonObject;
}

export interface ErCommitTurnArgs {
  p_org_id: string;
  p_session_id: string;
  p_idempotency_key: string;
  p_answer_message: CommitAnswerMessage;
  p_observations: CommitObservation[];
  p_facts: CommitFact[];
  p_requirement_states: CommitRequirementState[];
  p_conflicts: CommitConflict[];
  p_turn: CommitTurnMetadata;
}

export interface ErCommitTurnResult {
  turnId: string;
  answerMessageId: string;
  ordinal: number;
  nextIntentKey?: string | null;
  idempotentReplay: boolean;
}

export interface RpcContractMap {
  er_create_org: {
    args: ErCreateOrgArgs;
    result: ErCreateOrgResult;
  };
  er_create_invite: {
    args: ErCreateInviteArgs;
    result: ErCreateInviteResult;
  };
  er_accept_invite: {
    args: ErAcceptInviteArgs;
    result: ErAcceptInviteResult;
  };
  er_create_share_link: {
    args: ErCreateShareLinkArgs;
    result: ErCreateShareLinkResult;
  };
  er_share_link_read: {
    args: ErShareLinkReadArgs;
    result: ErShareLinkReadResult;
  };
  er_demo_read: {
    args: ErDemoReadArgs;
    result: ErDemoReadResult;
  };
  er_commit_turn: {
    args: ErCommitTurnArgs;
    result: ErCommitTurnResult;
  };
}
