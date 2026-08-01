create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Core tenancy
-- ---------------------------------------------------------------------------

create table public.er_org (
  id uuid primary key default gen_random_uuid(),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 160),
  kind text not null default 'business'
    check (kind in ('business','advisor')),
  status text not null default 'active'
    check (status in ('active','archived')),
  is_demo boolean not null default false,
  settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(settings) = 'object'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index er_org_slug_uq on public.er_org (lower(slug));
create unique index er_org_one_demo_uq on public.er_org (is_demo) where is_demo;

create table public.er_member (
  org_id uuid not null references public.er_org(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null
    check (role in ('owner','collaborator','advisor','employee')),
  display_name text,
  created_at timestamptz not null default now(),
  primary key (org_id,user_id)
);
create index er_member_user_idx on public.er_member (user_id,org_id);

create table public.er_invite (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  email text not null check (email = lower(email)),
  role text not null
    check (role in ('owner','collaborator','advisor','employee')),
  token_hash bytea not null unique,
  status text not null default 'pending'
    check (status in ('pending','accepted','revoked','expired')),
  invited_by uuid not null references auth.users(id) on delete restrict,
  accepted_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (org_id,id)
);
create index er_invite_org_status_idx
  on public.er_invite (org_id,status,expires_at);
create index er_invite_email_idx on public.er_invite (lower(email));

create table public.er_advisor_link (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  advisor_org_id uuid not null references public.er_org(id) on delete cascade,
  access_level text not null default 'read'
    check (access_level in ('read','comment','edit')),
  status text not null default 'active'
    check (status in ('active','revoked')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (org_id <> advisor_org_id),
  unique (org_id,advisor_org_id),
  unique (org_id,id)
);
create index er_advisor_link_advisor_idx
  on public.er_advisor_link (advisor_org_id,status);

-- ---------------------------------------------------------------------------
-- Taxonomy
-- ---------------------------------------------------------------------------

create table public.er_fact_definition (
  id uuid primary key default gen_random_uuid(),
  key text not null check (key ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'),
  version integer not null default 1 check (version > 0),
  domain text not null,
  label text not null,
  description text,
  data_type text not null
    check (data_type in
      ('string','number','integer','boolean','date','enum',
       'money','percent','object','array')),
  unit text,
  enum_values jsonb
    check (enum_values is null or jsonb_typeof(enum_values) = 'array'),
  score_eligible boolean not null default false,
  sensitivity text not null default 'normal'
    check (sensitivity in ('normal','restricted')),
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (key,version)
);
create unique index er_fact_definition_active_key_uq
  on public.er_fact_definition (key) where active;

create table public.er_coverage_requirement (
  id uuid primary key default gen_random_uuid(),
  intent_key text not null unique,
  arc text not null
    check (arc in ('transferability','diligence','transaction')),
  domain text not null,
  fact_definition_id uuid not null
    references public.er_fact_definition(id) on delete restrict,
  entity_type text not null default 'business',
  importance smallint not null default 3 check (importance between 1 and 5),
  minimum_evidence_grade text not null default 'owner_stated'
    check (minimum_evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  question_prompt text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index er_coverage_definition_idx
  on public.er_coverage_requirement (fact_definition_id);

-- ---------------------------------------------------------------------------
-- Documents, entities, interview
-- ---------------------------------------------------------------------------

create table public.er_document (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  name text not null,
  document_type text not null,
  status text not null default 'listed'
    check (status in ('missing','requested','listed','reviewed','verified')),
  disclosure_stage text not null default 'buyer_only'
    check (disclosure_stage in ('teaser','nda','loi','buyer_only')),
  external_url text,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  checksum text,
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id)
);

create table public.er_entity (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  parent_id uuid,
  entity_type text not null
    check (entity_type in
      ('business','person','customer','vendor','referrer','advisor',
       'process','system','asset','location','contract','initiative')),
  name text not null,
  external_key text,
  attributes jsonb not null default '{}'::jsonb
    check (jsonb_typeof(attributes) = 'object'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  unique (org_id,external_key),
  foreign key (org_id,parent_id)
    references public.er_entity(org_id,id) on delete set null
);
create index er_entity_org_type_idx
  on public.er_entity (org_id,entity_type,active);

create table public.er_session (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  kind text not null default 'exit_interview'
    check (kind in ('intake','exit_interview','refresh','objection')),
  status text not null default 'active'
    check (status in ('active','paused','completed','abandoned')),
  arc text
    check (arc is null or arc in
      ('transferability','diligence','transaction')),
  title text,
  turn_count integer not null default 0 check (turn_count >= 0),
  started_by uuid references auth.users(id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  unique (org_id,id)
);
create index er_session_org_status_idx
  on public.er_session (org_id,status,updated_at desc);

create table public.er_message (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid not null,
  client_message_id text not null,
  role text not null check (role in ('system','user','assistant','tool')),
  content text not null,
  status text not null default 'complete'
    check (status in ('streaming','complete','failed')),
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (session_id,client_message_id),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete cascade
);
create index er_message_session_idx
  on public.er_message (session_id,created_at,id);

create table public.er_question_ledger (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid not null,
  intent_key text not null,
  question_message_id uuid,
  times_asked smallint not null default 1 check (times_asked between 1 and 2),
  last_asked_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (org_id,id),
  unique (session_id,intent_key),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete cascade,
  foreign key (org_id,question_message_id)
    references public.er_message(org_id,id) on delete set null
);
create index er_question_ledger_session_idx
  on public.er_question_ledger (session_id,last_asked_at);

create table public.er_turn (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid not null,
  ordinal integer not null check (ordinal between 1 and 60),
  idempotency_key text not null,
  answer_message_id uuid not null,
  question_message_id uuid,
  next_intent_key text,
  extraction_model text,
  extraction jsonb not null default '{}'::jsonb,
  committed_at timestamptz not null default now(),
  unique (org_id,id),
  unique (session_id,ordinal),
  unique (session_id,idempotency_key),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete cascade,
  foreign key (org_id,answer_message_id)
    references public.er_message(org_id,id) on delete restrict,
  foreign key (org_id,question_message_id)
    references public.er_message(org_id,id) on delete set null
);

-- ---------------------------------------------------------------------------
-- Knowledge pipeline
-- ---------------------------------------------------------------------------

create table public.er_observation (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid,
  entity_id uuid not null,
  fact_definition_id uuid
    references public.er_fact_definition(id) on delete restrict,
  freeform_key text,
  value jsonb not null,
  confidence numeric(4,3) not null default 0.700
    check (confidence between 0 and 1),
  evidence_grade text not null
    check (evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  status text not null default 'proposed'
    check (status in ('proposed','resolved','rejected','disputed')),
  source_message_id uuid,
  source_document_id uuid,
  quote text,
  observed_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (fact_definition_id is not null or freeform_key is not null),
  unique (org_id,id),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete set null,
  foreign key (org_id,entity_id)
    references public.er_entity(org_id,id) on delete cascade,
  foreign key (org_id,source_message_id)
    references public.er_message(org_id,id) on delete set null,
  foreign key (org_id,source_document_id)
    references public.er_document(org_id,id) on delete set null
);
create index er_observation_entity_idx
  on public.er_observation (org_id,entity_id,status);
create index er_observation_definition_idx
  on public.er_observation (org_id,fact_definition_id,status);

create table public.er_evidence (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  observation_id uuid not null,
  source_type text not null
    check (source_type in ('message','document','url','manual')),
  source_message_id uuid,
  source_document_id uuid,
  source_url text,
  excerpt text,
  grade text not null
    check (grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  captured_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  unique (org_id,id),
  foreign key (org_id,observation_id)
    references public.er_observation(org_id,id) on delete cascade,
  foreign key (org_id,source_message_id)
    references public.er_message(org_id,id) on delete set null,
  foreign key (org_id,source_document_id)
    references public.er_document(org_id,id) on delete set null
);
create index er_evidence_observation_idx
  on public.er_evidence (observation_id,grade);

create table public.er_fact (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  entity_id uuid not null,
  fact_definition_id uuid not null
    references public.er_fact_definition(id) on delete restrict,
  value jsonb not null,
  status text not null default 'current'
    check (status in ('current','superseded','disputed')),
  evidence_grade text not null
    check (evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  confidence numeric(4,3) not null default 0.700
    check (confidence between 0 and 1),
  derived_from_observation_id uuid,
  as_of_date date,
  effective_at timestamptz not null default now(),
  superseded_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,entity_id)
    references public.er_entity(org_id,id) on delete cascade,
  foreign key (org_id,derived_from_observation_id)
    references public.er_observation(org_id,id) on delete set null
);
create unique index er_fact_one_current_uq
  on public.er_fact (org_id,entity_id,fact_definition_id)
  where status = 'current';
create index er_fact_definition_idx
  on public.er_fact (org_id,fact_definition_id,status);
create index er_fact_asof_idx
  on public.er_fact (org_id,as_of_date desc);

create table public.er_requirement_state (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid not null,
  requirement_id uuid not null
    references public.er_coverage_requirement(id) on delete cascade,
  entity_id uuid not null,
  status text not null
    check (status in ('missing','partial','satisfied','disputed','not_applicable')),
  coverage numeric(4,3) not null default 0
    check (coverage between 0 and 1),
  best_evidence_grade text
    check (best_evidence_grade is null or best_evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  notes text,
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  unique (session_id,requirement_id,entity_id),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete cascade,
  foreign key (org_id,entity_id)
    references public.er_entity(org_id,id) on delete cascade
);
create index er_requirement_state_status_idx
  on public.er_requirement_state (org_id,status,requirement_id);

create table public.er_conflict (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  entity_id uuid not null,
  fact_definition_id uuid not null
    references public.er_fact_definition(id) on delete restrict,
  current_fact_id uuid,
  conflicting_observation_id uuid not null,
  current_value jsonb,
  proposed_value jsonb not null,
  status text not null default 'open'
    check (status in ('open','resolved_keep_current',
                      'resolved_accept_proposed','dismissed')),
  resolution_fact_id uuid,
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,entity_id)
    references public.er_entity(org_id,id) on delete cascade,
  foreign key (org_id,current_fact_id)
    references public.er_fact(org_id,id) on delete set null,
  foreign key (org_id,conflicting_observation_id)
    references public.er_observation(org_id,id) on delete cascade,
  foreign key (org_id,resolution_fact_id)
    references public.er_fact(org_id,id) on delete set null
);
create index er_conflict_open_idx
  on public.er_conflict (org_id,status,created_at desc);

-- ---------------------------------------------------------------------------
-- Snapshots, projections, scores
-- ---------------------------------------------------------------------------

create table public.er_snapshot (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  schema_version integer not null check (schema_version > 0),
  fact_cutoff timestamptz not null default now(),
  fact_manifest jsonb not null check (jsonb_typeof(fact_manifest) = 'array'),
  hash text not null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (org_id,hash)
);

create table public.er_projection_result (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  snapshot_id uuid not null,
  projection_key text not null,
  projection_version integer not null check (projection_version > 0),
  value jsonb not null,
  used_fact_ids uuid[] not null default '{}',
  missing_fact_keys text[] not null default '{}',
  computed_at timestamptz not null default now(),
  unique (org_id,id),
  unique (snapshot_id,projection_key,projection_version),
  foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id) on delete cascade
);
create index er_projection_org_key_idx
  on public.er_projection_result
  (org_id,projection_key,computed_at desc);

create table public.er_score_run (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  snapshot_id uuid not null,
  algorithm_version integer not null,
  readiness_score numeric(5,2) check (readiness_score between 0 and 100),
  evidence_completeness numeric(5,2) not null
    check (evidence_completeness between 0 and 100),
  available_weight numeric(5,2) not null
    check (available_weight between 0 and 100),
  is_provisional boolean not null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (snapshot_id,algorithm_version),
  foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id) on delete cascade
);

create table public.er_score_pillar (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  score_run_id uuid not null,
  pillar_key text not null
    check (pillar_key in
      ('owner_dependency','financial_hygiene','revenue_quality',
       'customer_concentration','team_succession','documentation',
       'growth_story','legal_cleanup')),
  weight numeric(5,2) not null check (weight > 0 and weight <= 100),
  points numeric(5,2) check (points between 0 and 100),
  input_coverage numeric(5,2) not null check (input_coverage between 0 and 100),
  rationale text not null,
  used_fact_ids uuid[] not null default '{}',
  missing_fact_keys text[] not null default '{}',
  unique (org_id,id),
  unique (score_run_id,pillar_key),
  foreign key (org_id,score_run_id)
    references public.er_score_run(org_id,id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Artifacts and work
-- ---------------------------------------------------------------------------

create table public.er_artifact (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  artifact_type text not null
    check (artifact_type in
      ('playbook','sop','objection_pack','diligence_qa','teaser','cim',
       'action_plan','refresh_changelog','net_proceeds')),
  title text not null,
  disclosure_stage text not null default 'buyer_only'
    check (disclosure_stage in ('teaser','nda','loi','buyer_only')),
  status text not null default 'draft'
    check (status in ('draft','in_review','approved','archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id)
);
create index er_artifact_type_idx
  on public.er_artifact (org_id,artifact_type,status);

create table public.er_artifact_version (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  artifact_id uuid not null,
  version integer not null check (version > 0),
  snapshot_id uuid,
  projection_versions jsonb not null default '{}'::jsonb,
  review_state text not null default 'owner_draft'
    check (review_state in
      ('owner_draft','cpa_review','broker_review',
       'approved','disclosed','superseded')),
  changelog text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (artifact_id,version),
  foreign key (org_id,artifact_id)
    references public.er_artifact(org_id,id) on delete cascade,
  foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id) on delete set null
);

create table public.er_artifact_section (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  artifact_version_id uuid not null,
  section_key text not null,
  title text not null,
  position integer not null check (position >= 0),
  content_markdown text not null,
  provenance jsonb not null default '[]'::jsonb
    check (jsonb_typeof(provenance) = 'array'),
  approval_state text not null default 'draft'
    check (approval_state in ('draft','reviewed','approved')),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  unique (artifact_version_id,section_key),
  unique (artifact_version_id,position),
  foreign key (org_id,artifact_version_id)
    references public.er_artifact_version(org_id,id) on delete cascade
);

create table public.er_work_item (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  work_type text not null
    check (work_type in
      ('gap','cleanup','data_room','conflict','refresh','objection_fix')),
  title text not null,
  description text,
  status text not null default 'open'
    check (status in ('open','in_progress','blocked','done','dismissed')),
  priority smallint not null default 3 check (priority between 1 and 5),
  effort text check (effort is null or effort in ('small','medium','large')),
  horizon text check (horizon is null or horizon in ('90d','6mo','12mo')),
  score_lift numeric(5,2) check (score_lift is null or score_lift between 0 and 100),
  impact_low numeric(16,2),
  impact_high numeric(16,2),
  assignee_user_id uuid references auth.users(id) on delete set null,
  due_date date,
  source_type text,
  source_id uuid,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  check (impact_low is null or impact_high is null or impact_low <= impact_high)
);
create index er_work_item_board_idx
  on public.er_work_item (org_id,status,priority,due_date);

-- ---------------------------------------------------------------------------
-- Money
-- ---------------------------------------------------------------------------

create table public.er_financial_period (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  period_type text not null check (period_type in ('month','quarter','year')),
  basis text not null default 'accrual' check (basis in ('cash','accrual')),
  revenue numeric(16,2) not null,
  cogs numeric(16,2) not null default 0,
  operating_expense numeric(16,2) not null default 0,
  owner_comp numeric(16,2) not null default 0,
  interest numeric(16,2) not null default 0,
  taxes numeric(16,2) not null default 0,
  depreciation_amortization numeric(16,2) not null default 0,
  source_document_id uuid,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (org_id,period_start,period_end,basis),
  check (period_start <= period_end),
  foreign key (org_id,source_document_id)
    references public.er_document(org_id,id) on delete set null
);

create table public.er_addback (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  financial_period_id uuid,
  category text not null,
  description text not null,
  amount numeric(16,2) not null check (amount >= 0),
  recurring boolean not null default false,
  evidence_grade text not null
    check (evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  buyer_defensibility text not null
    check (buyer_defensibility in ('low','medium','high')),
  advisor_status text not null default 'unreviewed'
    check (advisor_status in ('unreviewed','accepted','rejected','adjusted')),
  advisor_amount numeric(16,2),
  evidence_document_id uuid,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,financial_period_id)
    references public.er_financial_period(org_id,id) on delete set null,
  foreign key (org_id,evidence_document_id)
    references public.er_document(org_id,id) on delete set null
);

create table public.er_debt_item (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  lender text not null,
  debt_type text not null,
  balance numeric(16,2) not null check (balance >= 0),
  interest_rate numeric(7,4)
    check (interest_rate is null or interest_rate between 0 and 100),
  monthly_payment numeric(16,2) check (monthly_payment is null or monthly_payment >= 0),
  maturity_date date,
  lien_on text,
  payoff_at_close boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id)
);

create table public.er_valuation_run (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  snapshot_id uuid,
  method text not null
    check (method in ('sde_multiple','ebitda_multiple','revenue_multiple')),
  normalized_earnings numeric(16,2) not null,
  multiple_low numeric(8,3) not null check (multiple_low >= 0),
  multiple_high numeric(8,3) not null check (multiple_high >= multiple_low),
  enterprise_value_low numeric(16,2) not null,
  enterprise_value_high numeric(16,2) not null,
  debt numeric(16,2) not null default 0,
  excess_cash numeric(16,2) not null default 0,
  transaction_cost_pct numeric(7,4) not null default 0,
  tax_rate_pct numeric(7,4) not null default 0,
  net_proceeds_low numeric(16,2),
  net_proceeds_high numeric(16,2),
  asking_price numeric(16,2),
  assumptions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  check (enterprise_value_low <= enterprise_value_high),
  foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id) on delete set null
);

-- ---------------------------------------------------------------------------
-- Sharing, comments, operations
-- ---------------------------------------------------------------------------

create table public.er_share_link (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  artifact_id uuid not null,
  artifact_version_id uuid,
  label text,
  disclosure_stage text not null
    check (disclosure_stage in ('teaser','nda','loi','buyer_only')),
  token_hash bytea not null unique,
  passcode_hash text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  max_accesses integer check (max_accesses is null or max_accesses > 0),
  access_count integer not null default 0 check (access_count >= 0),
  watermark text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,artifact_id)
    references public.er_artifact(org_id,id) on delete cascade,
  foreign key (org_id,artifact_version_id)
    references public.er_artifact_version(org_id,id) on delete cascade
);
create index er_share_link_token_idx on public.er_share_link (token_hash);
create index er_share_link_org_active_idx
  on public.er_share_link (org_id,expires_at)
  where revoked_at is null;

create table public.er_share_access_log (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  share_link_id uuid not null,
  accessed_by uuid references auth.users(id) on delete set null,
  ip_address text,
  user_agent text,
  request_path text,
  outcome text not null check (outcome in ('granted','denied')),
  accessed_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,share_link_id)
    references public.er_share_link(org_id,id) on delete cascade
);
create index er_share_access_log_link_idx
  on public.er_share_access_log (share_link_id,accessed_at desc);

create table public.er_comment (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  target_type text not null
    check (target_type in
      ('artifact','artifact_section','work_item','conflict','document')),
  target_id uuid not null,
  parent_comment_id uuid,
  body text not null check (length(body) between 1 and 10000),
  author_user_id uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,parent_comment_id)
    references public.er_comment(org_id,id) on delete cascade
);
create index er_comment_target_idx
  on public.er_comment (org_id,target_type,target_id,created_at);

create table public.er_event (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  event_type text not null,
  actor_user_id uuid references auth.users(id) on delete set null,
  subject_type text,
  subject_id uuid,
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  unique (org_id,id)
);
create index er_event_feed_idx
  on public.er_event (org_id,occurred_at desc);

create table public.er_ai_call (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid,
  purpose text not null,
  provider text not null,
  model text not null,
  request_id text,
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  cost_usd numeric(12,6) check (cost_usd is null or cost_usd >= 0),
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  status text not null check (status in ('success','error','aborted')),
  error_code text,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete set null
);
create index er_ai_call_cost_idx
  on public.er_ai_call (org_id,created_at,model);

-- Every org-owned table gets a direct org_id index.
do $$
declare
  t text;
begin
  foreach t in array array[
    'er_invite','er_advisor_link','er_document','er_entity','er_session',
    'er_message','er_question_ledger','er_turn','er_observation','er_evidence',
    'er_fact','er_requirement_state','er_conflict','er_snapshot',
    'er_projection_result','er_score_run','er_score_pillar','er_artifact',
    'er_artifact_version','er_artifact_section','er_work_item',
    'er_financial_period','er_addback','er_debt_item','er_valuation_run',
    'er_share_link','er_share_access_log','er_comment','er_event','er_ai_call'
  ]
  loop
    execute format(
      'create index if not exists %I on public.%I (org_id)',
      t || '_org_idx', t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- RLS helpers: SECURITY DEFINER prevents recursive member/advisor policies.
-- ---------------------------------------------------------------------------

create or replace function public.er_can_read_org(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and (
    exists (
      select 1 from public.er_member m
      where m.org_id = p_org_id and m.user_id = auth.uid()
    )
    or exists (
      select 1
      from public.er_advisor_link a
      join public.er_member m on m.org_id = a.advisor_org_id
      where a.org_id = p_org_id
        and a.status = 'active'
        and m.user_id = auth.uid()
    )
  );
$$;

create or replace function public.er_can_write_org(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and (
    exists (
      select 1 from public.er_member m
      where m.org_id = p_org_id
        and m.user_id = auth.uid()
        and m.role in ('owner','collaborator')
    )
    or exists (
      select 1
      from public.er_advisor_link a
      join public.er_member m on m.org_id = a.advisor_org_id
      where a.org_id = p_org_id
        and a.status = 'active'
        and a.access_level = 'edit'
        and m.user_id = auth.uid()
    )
  );
$$;

create or replace function public.er_is_org_admin(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.er_member m
    where m.org_id = p_org_id
      and m.user_id = auth.uid()
      and m.role = 'owner'
  );
$$;

-- FIX: Supabase sets `alter default privileges in schema public grant execute
-- on functions to anon, authenticated, service_role`. `revoke ... from public`
-- does NOT strip those role-specific grants, so anon kept EXECUTE on every
-- function below. Revoke from the roles explicitly.
revoke all on function public.er_can_read_org(uuid) from public, anon, authenticated;
revoke all on function public.er_can_write_org(uuid) from public, anon, authenticated;
revoke all on function public.er_is_org_admin(uuid) from public, anon, authenticated;
grant execute on function public.er_can_read_org(uuid) to authenticated;
grant execute on function public.er_can_write_org(uuid) to authenticated;
grant execute on function public.er_is_org_admin(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS and grants
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'er_org','er_member','er_invite','er_advisor_link',
    'er_fact_definition','er_coverage_requirement',
    'er_document','er_entity','er_session','er_message','er_question_ledger',
    'er_turn','er_observation','er_evidence','er_fact','er_requirement_state',
    'er_conflict','er_snapshot','er_projection_result','er_score_run',
    'er_score_pillar','er_artifact','er_artifact_version',
    'er_artifact_section','er_work_item','er_financial_period','er_addback',
    'er_debt_item','er_valuation_run','er_share_link','er_share_access_log',
    'er_comment','er_event','er_ai_call'
  ]
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
  end loop;
end $$;

create policy er_org_select on public.er_org
for select to authenticated
using (public.er_can_read_org(id));

create policy er_org_insert on public.er_org
for insert to authenticated
with check (created_by = (select auth.uid()) and not is_demo);

create policy er_org_update on public.er_org
for update to authenticated
using (public.er_is_org_admin(id))
with check (public.er_is_org_admin(id) and not is_demo);

create policy er_org_delete on public.er_org
for delete to authenticated
using (public.er_is_org_admin(id) and not is_demo);

create policy er_member_select on public.er_member
for select to authenticated
using (public.er_can_read_org(org_id));

create policy er_member_write on public.er_member
for all to authenticated
using (public.er_is_org_admin(org_id))
with check (
  public.er_is_org_admin(org_id)
  or (
    user_id = (select auth.uid())
    and role = 'owner'
    and exists (
      select 1 from public.er_org o
      where o.id = org_id and o.created_by = (select auth.uid())
    )
  )
);

create policy er_invite_select on public.er_invite
for select to authenticated
using (public.er_is_org_admin(org_id));

create policy er_advisor_link_select on public.er_advisor_link
for select to authenticated
using (
  public.er_can_read_org(org_id)
  or public.er_can_read_org(advisor_org_id)
);

create policy er_advisor_link_write on public.er_advisor_link
for all to authenticated
using (public.er_is_org_admin(org_id))
with check (public.er_is_org_admin(org_id));

create policy er_taxonomy_read on public.er_fact_definition
for select to authenticated using (true);

create policy er_requirement_read on public.er_coverage_requirement
for select to authenticated using (true);

do $$
declare
  t text;
begin
  foreach t in array array[
    'er_document','er_entity','er_session','er_message','er_question_ledger',
    'er_turn','er_observation','er_evidence','er_fact','er_requirement_state',
    'er_conflict','er_snapshot','er_projection_result','er_score_run',
    'er_score_pillar','er_artifact','er_artifact_version',
    'er_artifact_section','er_work_item','er_financial_period','er_addback',
    'er_debt_item','er_valuation_run','er_share_access_log',
    'er_comment','er_event','er_ai_call'
  ]
  loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.er_can_read_org(org_id))',
      t || '_select', t
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (public.er_can_write_org(org_id))',
      t || '_insert', t
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (public.er_can_write_org(org_id)) with check (public.er_can_write_org(org_id))',
      t || '_update', t
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (public.er_can_write_org(org_id))',
      t || '_delete', t
    );
  end loop;
end $$;

create policy er_share_link_select on public.er_share_link
for select to authenticated
using (public.er_can_read_org(org_id));

create policy er_share_link_update on public.er_share_link
for update to authenticated
using (public.er_is_org_admin(org_id))
with check (public.er_is_org_admin(org_id));

do $$
declare
  t text;
begin
  foreach t in array array[
    'er_org','er_member','er_advisor_link','er_fact_definition',
    'er_coverage_requirement','er_document','er_entity','er_session',
    'er_message','er_question_ledger','er_turn','er_observation',
    'er_evidence','er_fact','er_requirement_state','er_conflict',
    'er_snapshot','er_projection_result','er_score_run','er_score_pillar',
    'er_artifact','er_artifact_version','er_artifact_section','er_work_item',
    'er_financial_period','er_addback','er_debt_item','er_valuation_run',
    'er_share_access_log','er_comment','er_event','er_ai_call'
  ]
  loop
    execute format('grant select on public.%I to authenticated',t);
  end loop;

  foreach t in array array[
    'er_org','er_member','er_advisor_link','er_document','er_entity',
    'er_session','er_message','er_question_ledger','er_turn',
    'er_observation','er_evidence','er_fact','er_requirement_state',
    'er_conflict','er_snapshot','er_projection_result','er_score_run',
    'er_score_pillar','er_artifact','er_artifact_version',
    'er_artifact_section','er_work_item','er_financial_period','er_addback',
    'er_debt_item','er_valuation_run','er_comment','er_event','er_ai_call'
  ]
  loop
    execute format(
      'grant insert, update, delete on public.%I to authenticated',t
    );
  end loop;
end $$;

-- Never expose stored token/passcode hashes.
grant select (
  id,org_id,email,role,status,invited_by,accepted_by,
  expires_at,accepted_at,created_at
) on public.er_invite to authenticated;

grant select (
  id,org_id,artifact_id,artifact_version_id,label,disclosure_stage,
  expires_at,revoked_at,max_accesses,access_count,watermark,
  created_by,created_at
) on public.er_share_link to authenticated;

grant update (label,expires_at,revoked_at,max_accesses,watermark)
on public.er_share_link to authenticated;

-- ---------------------------------------------------------------------------
-- Narrow privileged RPCs
-- ---------------------------------------------------------------------------

create or replace function public.er_create_org(
  p_name text,
  p_slug text,
  p_kind text default 'business'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;
  if p_kind not in ('business','advisor') then
    raise exception 'invalid org kind';
  end if;

  insert into public.er_org(name,slug,kind,created_by)
  values (trim(p_name),lower(trim(p_slug)),p_kind,auth.uid())
  returning id into v_org;

  insert into public.er_member(org_id,user_id,role)
  values (v_org,auth.uid(),'owner');

  return v_org;
end;
$$;

create or replace function public.er_create_invite(
  p_org_id uuid,
  p_email text,
  p_role text,
  p_expires_at timestamptz default now() + interval '7 days'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
  v_id uuid;
begin
  if not public.er_is_org_admin(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_role not in ('owner','collaborator','advisor','employee') then
    raise exception 'invalid role';
  end if;
  if p_expires_at <= now() then
    raise exception 'expiry must be in the future';
  end if;

  v_token := encode(extensions.gen_random_bytes(32),'hex');

  insert into public.er_invite(
    org_id,email,role,token_hash,invited_by,expires_at
  )
  values (
    p_org_id,lower(trim(p_email)),p_role,
    extensions.digest(v_token,'sha256'),auth.uid(),p_expires_at
  )
  returning id into v_id;

  return jsonb_build_object('invite_id',v_id,'token',v_token);
end;
$$;

create or replace function public.er_accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.er_invite%rowtype;
  v_email text;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select lower(email) into v_email
  from auth.users where id = auth.uid();

  select * into v_inv
  from public.er_invite
  where token_hash = extensions.digest(p_token,'sha256')
  for update;

  if not found or v_inv.status <> 'pending' then
    raise exception 'invalid invite';
  end if;
  if v_inv.expires_at <= now() then
    update public.er_invite
      set status = 'expired'
      where id = v_inv.id;
    raise exception 'invite expired';
  end if;
  if v_email is null or v_email <> lower(v_inv.email) then
    raise exception 'invite email does not match authenticated user'
      using errcode = '42501';
  end if;

  insert into public.er_member(org_id,user_id,role)
  values (v_inv.org_id,auth.uid(),v_inv.role)
  on conflict (org_id,user_id)
  do update set role = excluded.role;

  update public.er_invite
  set status = 'accepted',
      accepted_by = auth.uid(),
      accepted_at = now()
  where id = v_inv.id;

  return v_inv.org_id;
end;
$$;

create or replace function public.er_create_share_link(
  p_org_id uuid,
  p_artifact_id uuid,
  p_artifact_version_id uuid,
  p_stage text,
  p_expires_at timestamptz,
  p_passcode text default null,
  p_max_accesses integer default null,
  p_watermark text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
  v_id uuid;
begin
  if not public.er_is_org_admin(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_stage not in ('teaser','nda','loi','buyer_only') then
    raise exception 'invalid disclosure stage';
  end if;
  if p_expires_at <= now() then
    raise exception 'expiry must be in the future';
  end if;
  if not exists (
    select 1 from public.er_artifact a
    where a.org_id = p_org_id and a.id = p_artifact_id
  ) then
    raise exception 'artifact not found';
  end if;
  if p_artifact_version_id is not null and not exists (
    select 1 from public.er_artifact_version v
    where v.org_id = p_org_id
      and v.artifact_id = p_artifact_id
      and v.id = p_artifact_version_id
  ) then
    raise exception 'artifact version mismatch';
  end if;

  v_token := encode(extensions.gen_random_bytes(32),'hex');

  insert into public.er_share_link(
    org_id,artifact_id,artifact_version_id,disclosure_stage,
    token_hash,passcode_hash,expires_at,max_accesses,watermark,created_by
  )
  values (
    p_org_id,p_artifact_id,p_artifact_version_id,p_stage,
    extensions.digest(v_token,'sha256'),
    case when nullif(p_passcode,'') is null then null
         else extensions.crypt(p_passcode,extensions.gen_salt('bf')) end,
    p_expires_at,p_max_accesses,p_watermark,auth.uid()
  )
  returning id into v_id;

  return jsonb_build_object('share_link_id',v_id,'token',v_token);
end;
$$;

create or replace function public.er_share_link_read(
  p_token text,
  p_passcode text default null,
  p_request_path text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_link public.er_share_link%rowtype;
  v_version uuid;
  v_headers jsonb;
  v_result jsonb;
begin
  v_headers := coalesce(
    nullif(current_setting('request.headers',true),'')::jsonb,
    '{}'::jsonb
  );

  select * into v_link
  from public.er_share_link
  where token_hash = extensions.digest(p_token,'sha256')
  for update;

  if not found
     or v_link.revoked_at is not null
     or v_link.expires_at <= now()
     or (
       v_link.max_accesses is not null
       and v_link.access_count >= v_link.max_accesses
     )
     or (
       v_link.passcode_hash is not null
       and extensions.crypt(coalesce(p_passcode,''),v_link.passcode_hash)
           <> v_link.passcode_hash
     )
  then
    raise exception 'share link unavailable' using errcode = '42501';
  end if;

  if v_link.artifact_version_id is not null then
    select id into v_version
    from public.er_artifact_version
    where org_id = v_link.org_id
      and id = v_link.artifact_version_id
      and artifact_id = v_link.artifact_id
      and review_state in ('approved','disclosed');
  else
    select id into v_version
    from public.er_artifact_version
    where org_id = v_link.org_id
      and artifact_id = v_link.artifact_id
      and review_state in ('approved','disclosed')
    order by version desc
    limit 1;
  end if;

  if v_version is null then
    raise exception 'no approved artifact version';
  end if;

  update public.er_share_link
  set access_count = access_count + 1
  where id = v_link.id;

  insert into public.er_share_access_log(
    org_id,share_link_id,accessed_by,ip_address,
    user_agent,request_path,outcome
  )
  values (
    v_link.org_id,v_link.id,auth.uid(),
    split_part(coalesce(v_headers->>'x-forwarded-for',''),',',1),
    v_headers->>'user-agent',p_request_path,'granted'
  );

  select jsonb_build_object(
    'org',jsonb_build_object('name',o.name),
    'share',jsonb_build_object(
      'stage',v_link.disclosure_stage,
      'watermark',v_link.watermark,
      'expiresAt',v_link.expires_at
    ),
    'artifact',jsonb_build_object(
      'id',a.id,
      'type',a.artifact_type,
      'title',a.title,
      'versionId',av.id,
      'version',av.version,
      'sections',coalesce((
        select jsonb_agg(jsonb_build_object(
          'key',s.section_key,
          'title',s.title,
          'position',s.position,
          'markdown',s.content_markdown,
          'provenance',s.provenance
        ) order by s.position)
        from public.er_artifact_section s
        where s.org_id = v_link.org_id
          and s.artifact_version_id = av.id
          and s.approval_state = 'approved'
      ),'[]'::jsonb)
    )
  )
  into v_result
  from public.er_org o
  join public.er_artifact a
    on a.org_id = o.id and a.id = v_link.artifact_id
  join public.er_artifact_version av
    on av.org_id = o.id and av.id = v_version
  where o.id = v_link.org_id;

  return v_result;
end;
$$;

create or replace function public.er_demo_read(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_org uuid;
  v_result jsonb;
begin
  select id into v_org
  from public.er_org
  where slug = lower(p_slug)
    and is_demo
    and status = 'active';

  if v_org is null then
    raise exception 'demo not found';
  end if;

  select jsonb_build_object(
    'org',jsonb_build_object(
      'id',o.id,'slug',o.slug,'name',o.name,'settings',o.settings
    ),
    'entities',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',e.id,'type',e.entity_type,'name',e.name,'attributes',e.attributes
      ) order by e.entity_type,e.name)
      from public.er_entity e
      where e.org_id = v_org and e.active
    ),'[]'::jsonb),
    'facts',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',f.id,'entityId',f.entity_id,'key',d.key,'value',f.value,
        'grade',f.evidence_grade,'confidence',f.confidence,'asOf',f.as_of_date
      ))
      from public.er_fact f
      join public.er_fact_definition d on d.id = f.fact_definition_id
      where f.org_id = v_org
        and f.status = 'current'
        and d.sensitivity = 'normal'
    ),'[]'::jsonb),
    'projections',coalesce((
      select jsonb_agg(jsonb_build_object(
        'key',p.projection_key,'version',p.projection_version,
        'value',p.value,'missing',p.missing_fact_keys
      ))
      from public.er_projection_result p
      where p.org_id = v_org
        and p.snapshot_id = (
          select id from public.er_snapshot
          where org_id = v_org order by created_at desc limit 1
        )
    ),'[]'::jsonb),
    'score',(
      select jsonb_build_object(
        'readiness',r.readiness_score,
        'completeness',r.evidence_completeness,
        'provisional',r.is_provisional,
        'pillars',coalesce((
          select jsonb_agg(jsonb_build_object(
            'key',p.pillar_key,'points',p.points,
            'weight',p.weight,'coverage',p.input_coverage,
            'rationale',p.rationale
          ) order by p.weight desc)
          from public.er_score_pillar p
          where p.score_run_id = r.id
        ),'[]'::jsonb)
      )
      from public.er_score_run r
      where r.org_id = v_org
      order by r.created_at desc limit 1
    ),
    'financialPeriods',coalesce((
      select jsonb_agg(to_jsonb(fp) - 'org_id' order by fp.period_start)
      from public.er_financial_period fp where fp.org_id = v_org
    ),'[]'::jsonb),
    'addbacks',coalesce((
      select jsonb_agg(to_jsonb(a) - 'org_id')
      from public.er_addback a where a.org_id = v_org
    ),'[]'::jsonb),
    'debts',coalesce((
      select jsonb_agg(to_jsonb(d) - 'org_id')
      from public.er_debt_item d where d.org_id = v_org
    ),'[]'::jsonb),
    'valuations',coalesce((
      select jsonb_agg(to_jsonb(v) - 'org_id' order by v.created_at desc)
      from public.er_valuation_run v where v.org_id = v_org
    ),'[]'::jsonb),
    'workItems',coalesce((
      select jsonb_agg(to_jsonb(w) - 'org_id' order by w.priority,w.due_date)
      from public.er_work_item w where w.org_id = v_org
    ),'[]'::jsonb),
    'documents',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',d.id,'name',d.name,'type',d.document_type,
        'status',d.status,'stage',d.disclosure_stage
      ))
      from public.er_document d where d.org_id = v_org
    ),'[]'::jsonb),
    'artifacts',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',a.id,'type',a.artifact_type,'title',a.title,
        'stage',a.disclosure_stage,'status',a.status
      ))
      from public.er_artifact a
      where a.org_id = v_org and a.status = 'approved'
    ),'[]'::jsonb)
  )
  into v_result
  from public.er_org o where o.id = v_org;

  return v_result;
end;
$$;

create or replace function public.er_json_matches(
  p_value jsonb,
  p_type text
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_type
    when 'string' then jsonb_typeof(p_value) = 'string'
    when 'date' then jsonb_typeof(p_value) = 'string'
      and (p_value #>> '{}') ~ '^\d{4}-\d{2}-\d{2}$'
    when 'number' then jsonb_typeof(p_value) = 'number'
    when 'money' then jsonb_typeof(p_value) = 'number'
    when 'integer' then jsonb_typeof(p_value) = 'number'
      and mod((p_value #>> '{}')::numeric,1) = 0
    when 'percent' then jsonb_typeof(p_value) = 'number'
      and (p_value #>> '{}')::numeric between 0 and 100
    when 'boolean' then jsonb_typeof(p_value) = 'boolean'
    when 'enum' then jsonb_typeof(p_value) = 'string'
    when 'object' then jsonb_typeof(p_value) = 'object'
    when 'array' then jsonb_typeof(p_value) = 'array'
    else false
  end;
$$;

create or replace function public.er_commit_turn(
  p_org_id uuid,
  p_session_id uuid,
  p_idempotency_key text,
  p_answer_message jsonb,
  p_observations jsonb,
  p_facts jsonb,
  p_requirement_states jsonb,
  p_conflicts jsonb,
  p_turn jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.er_turn%rowtype;
  v_answer_id uuid;
  v_turn_id uuid;
  v_ordinal integer;
  v_item jsonb;
  v_observation_id uuid;
  v_definition public.er_fact_definition%rowtype;
  v_value jsonb;
  v_entity_id uuid;
begin
  if not public.er_can_write_org(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Row lock serializes turns within a session.
  perform 1
  from public.er_session
  where id = p_session_id and org_id = p_org_id and status = 'active'
  for update;

  if not found then
    raise exception 'active session not found';
  end if;

  select * into v_existing
  from public.er_turn
  where session_id = p_session_id
    and idempotency_key = p_idempotency_key;

  if found then
    return jsonb_build_object(
      'turnId',v_existing.id,
      'answerMessageId',v_existing.answer_message_id,
      'ordinal',v_existing.ordinal,
      'idempotentReplay',true
    );
  end if;

  if coalesce(p_answer_message->>'client_message_id','') = ''
     or coalesce(p_answer_message->>'content','') = ''
  then
    raise exception 'answer message requires client_message_id and content';
  end if;

  insert into public.er_message(
    id,org_id,session_id,client_message_id,role,content,status,metadata
  )
  values (
    coalesce((p_answer_message->>'id')::uuid,gen_random_uuid()),
    p_org_id,p_session_id,p_answer_message->>'client_message_id',
    'user',p_answer_message->>'content','complete',
    coalesce(p_answer_message->'metadata','{}'::jsonb)
  )
  on conflict (session_id,client_message_id) do nothing
  returning id into v_answer_id;

  if v_answer_id is null then
    select id into v_answer_id
    from public.er_message
    where session_id = p_session_id
      and client_message_id = p_answer_message->>'client_message_id'
      and content = p_answer_message->>'content';

    if v_answer_id is null then
      raise exception 'idempotency key reused with different message content';
    end if;
  end if;

  for v_item in
    select value from jsonb_array_elements(
      coalesce(p_observations,'[]'::jsonb)
    )
  loop
    v_observation_id :=
      coalesce((v_item->>'id')::uuid,gen_random_uuid());
    v_entity_id := (v_item->>'entity_id')::uuid;
    v_value := v_item->'value';

    if not exists (
      select 1 from public.er_entity
      where org_id = p_org_id and id = v_entity_id
    ) then
      raise exception 'observation entity is outside org';
    end if;

    if v_item->>'fact_definition_id' is not null then
      select * into strict v_definition
      from public.er_fact_definition
      where id = (v_item->>'fact_definition_id')::uuid and active;

      if not public.er_json_matches(v_value,v_definition.data_type) then
        raise exception 'invalid value for fact %',v_definition.key;
      end if;
      if v_definition.data_type = 'enum'
         and v_definition.enum_values is not null
         and not exists (
           select 1 from jsonb_array_elements_text(v_definition.enum_values) e
           where e = (v_value #>> '{}')
         )
      then
        raise exception 'invalid enum value for fact %',v_definition.key;
      end if;
    end if;

    insert into public.er_observation(
      id,org_id,session_id,entity_id,fact_definition_id,freeform_key,
      value,confidence,evidence_grade,status,source_message_id,
      source_document_id,quote,created_by
    )
    values (
      v_observation_id,p_org_id,p_session_id,v_entity_id,
      (v_item->>'fact_definition_id')::uuid,v_item->>'freeform_key',
      v_value,coalesce((v_item->>'confidence')::numeric,0.7),
      coalesce(v_item->>'evidence_grade','owner_stated'),
      coalesce(v_item->>'status','resolved'),v_answer_id,
      (v_item->>'source_document_id')::uuid,v_item->>'quote',auth.uid()
    );

    insert into public.er_evidence(
      org_id,observation_id,source_type,source_message_id,
      source_document_id,excerpt,grade
    )
    values (
      p_org_id,v_observation_id,
      case when v_item->>'source_document_id' is null
           then 'message' else 'document' end,
      v_answer_id,(v_item->>'source_document_id')::uuid,
      coalesce(v_item->>'quote',p_answer_message->>'content'),
      coalesce(v_item->>'evidence_grade','owner_stated')
    );
  end loop;

  for v_item in
    select value from jsonb_array_elements(coalesce(p_facts,'[]'::jsonb))
  loop
    v_entity_id := (v_item->>'entity_id')::uuid;
    v_value := v_item->'value';

    select * into strict v_definition
    from public.er_fact_definition
    where id = (v_item->>'fact_definition_id')::uuid and active;

    if not exists (
      select 1 from public.er_entity
      where org_id = p_org_id and id = v_entity_id
    ) then
      raise exception 'fact entity is outside org';
    end if;

    if not public.er_json_matches(v_value,v_definition.data_type) then
      raise exception 'invalid value for fact %',v_definition.key;
    end if;

    update public.er_fact
    set status = 'superseded',superseded_at = now()
    where org_id = p_org_id
      and entity_id = v_entity_id
      and fact_definition_id = v_definition.id
      and status = 'current';

    insert into public.er_fact(
      id,org_id,entity_id,fact_definition_id,value,status,
      evidence_grade,confidence,derived_from_observation_id,
      as_of_date,created_by
    )
    values (
      coalesce((v_item->>'id')::uuid,gen_random_uuid()),
      p_org_id,v_entity_id,v_definition.id,v_value,'current',
      coalesce(v_item->>'evidence_grade','owner_stated'),
      coalesce((v_item->>'confidence')::numeric,0.7),
      (v_item->>'observation_id')::uuid,
      (v_item->>'as_of_date')::date,auth.uid()
    );
  end loop;

  for v_item in
    select value from jsonb_array_elements(
      coalesce(p_requirement_states,'[]'::jsonb)
    )
  loop
    insert into public.er_requirement_state(
      org_id,session_id,requirement_id,entity_id,status,
      coverage,best_evidence_grade,notes
    )
    values (
      p_org_id,p_session_id,(v_item->>'requirement_id')::uuid,
      (v_item->>'entity_id')::uuid,v_item->>'status',
      coalesce((v_item->>'coverage')::numeric,0),
      v_item->>'best_evidence_grade',v_item->>'notes'
    )
    on conflict (session_id,requirement_id,entity_id)
    do update set
      status = excluded.status,
      coverage = excluded.coverage,
      best_evidence_grade = excluded.best_evidence_grade,
      notes = excluded.notes,
      updated_at = now();
  end loop;

  for v_item in
    select value from jsonb_array_elements(coalesce(p_conflicts,'[]'::jsonb))
  loop
    insert into public.er_conflict(
      id,org_id,entity_id,fact_definition_id,current_fact_id,
      conflicting_observation_id,current_value,proposed_value
    )
    values (
      coalesce((v_item->>'id')::uuid,gen_random_uuid()),
      p_org_id,(v_item->>'entity_id')::uuid,
      (v_item->>'fact_definition_id')::uuid,
      (v_item->>'current_fact_id')::uuid,
      (v_item->>'conflicting_observation_id')::uuid,
      v_item->'current_value',v_item->'proposed_value'
    );
  end loop;

  select coalesce(max(ordinal),0) + 1 into v_ordinal
  from public.er_turn where session_id = p_session_id;

  if v_ordinal > 60 then
    raise exception 'session turn cap reached';
  end if;

  insert into public.er_turn(
    org_id,session_id,ordinal,idempotency_key,answer_message_id,
    next_intent_key,extraction_model,extraction
  )
  values (
    p_org_id,p_session_id,v_ordinal,p_idempotency_key,v_answer_id,
    nullif(p_turn->>'next_intent_key',''),
    p_turn->>'extraction_model',
    coalesce(p_turn->'extraction','{}'::jsonb)
  )
  returning id into v_turn_id;

  update public.er_session
  set turn_count = v_ordinal,updated_at = now()
  where id = p_session_id;

  insert into public.er_event(
    org_id,event_type,actor_user_id,subject_type,subject_id,payload
  )
  values (
    p_org_id,'turn.committed',auth.uid(),'session',p_session_id,
    jsonb_build_object('turnId',v_turn_id,'ordinal',v_ordinal)
  );

  return jsonb_build_object(
    'turnId',v_turn_id,
    'answerMessageId',v_answer_id,
    'ordinal',v_ordinal,
    'nextIntentKey',p_turn->>'next_intent_key',
    'idempotentReplay',false
  );
end;
$$;

-- FIX: `from public` alone leaves Supabase's default-privilege grants to the
-- anon/authenticated roles in place. Revoke from those roles explicitly, then
-- re-grant below. Without this, anon could call er_create_org,
-- er_create_invite, er_accept_invite, er_create_share_link and er_commit_turn.
revoke all on function public.er_json_matches(jsonb,text) from public, anon, authenticated;
revoke all on function public.er_create_org(text,text,text) from public, anon, authenticated;
revoke all on function public.er_create_invite(uuid,text,text,timestamptz) from public, anon, authenticated;
revoke all on function public.er_accept_invite(text) from public, anon, authenticated;
revoke all on function public.er_create_share_link(
  uuid,uuid,uuid,text,timestamptz,text,integer,text
) from public, anon, authenticated;
revoke all on function public.er_share_link_read(text,text,text) from public, anon, authenticated;
revoke all on function public.er_demo_read(text) from public, anon, authenticated;
revoke all on function public.er_commit_turn(
  uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb
) from public, anon, authenticated;

grant execute on function public.er_create_org(text,text,text) to authenticated;
grant execute on function public.er_create_invite(uuid,text,text,timestamptz)
  to authenticated;
grant execute on function public.er_accept_invite(text) to authenticated;
grant execute on function public.er_create_share_link(
  uuid,uuid,uuid,text,timestamptz,text,integer,text
) to authenticated;
grant execute on function public.er_share_link_read(text,text,text)
  to anon,authenticated;
grant execute on function public.er_demo_read(text) to anon,authenticated;
grant execute on function public.er_commit_turn(
  uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb
) to authenticated;

