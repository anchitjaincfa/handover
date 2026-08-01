-- 0003_er_taxonomy_reconciliation
--
-- Reconciles the live 0001/0002 schema with taxonomy.md (265 fact keys,
-- 88 coverage requirements) and fixture.md (Cascade Pest Control).
--
-- Every statement is safe to re-run. Nothing is dropped that holds data.
-- No RLS policy is weakened; new tables get the same org-scoped 4-policy
-- pattern as er_financial_period, with zero grants to anon.
--
-- Column-name mapping (taxonomy.md -> live schema, unchanged by this file):
--   fact_key        -> er_fact_definition.key
--   domain_key      -> er_fact_definition.domain / er_coverage_requirement.domain
--   value_kind      -> er_fact_definition.data_type
--   allowed_values  -> er_fact_definition.enum_values
--   requirement_key -> er_coverage_requirement.intent_key


-- ===========================================================================
-- 1. er_fact_definition: taxonomy columns
-- ===========================================================================

alter table public.er_fact_definition
  add column if not exists taxonomy_version text not null default 'v1.0.0',
  add column if not exists cardinality text not null default 'one',
  add column if not exists subject_entity_kind text,
  add column if not exists buyer_reason text,
  add column if not exists deprecated_at timestamptz,
  add column if not exists superseded_by text;

alter table public.er_fact_definition
  drop constraint if exists er_fact_definition_cardinality_check;
alter table public.er_fact_definition
  add constraint er_fact_definition_cardinality_check
  check (cardinality in ('one','many','time_series'));

alter table public.er_fact_definition
  drop constraint if exists er_fact_definition_superseded_by_check;
alter table public.er_fact_definition
  add constraint er_fact_definition_superseded_by_check
  check (
    superseded_by is null
    or (
      superseded_by ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'
      and superseded_by <> key
    )
  );

-- ---------------------------------------------------------------------------
-- 2. sensitivity: taxonomy vocabulary is public/confidential/restricted.
-- 0002 already widened the CHECK. The remaining hazard is the default:
-- 'normal' is demo-visible in er_demo_read, so a definition inserted without
-- an explicit sensitivity would leak into the public demo. Default to the
-- taxonomy's ordinary level instead. 'normal' stays legal for 0001-era rows.
-- ---------------------------------------------------------------------------

alter table public.er_fact_definition
  drop constraint if exists er_fact_definition_sensitivity_check;
alter table public.er_fact_definition
  add constraint er_fact_definition_sensitivity_check
  check (sensitivity in ('normal','public','confidential','restricted'));

alter table public.er_fact_definition
  alter column sensitivity set default 'confidential';

-- ---------------------------------------------------------------------------
-- 3. data_type: widen to the taxonomy's value_kind vocabulary.
-- Every 0001 value is retained so existing rows stay valid.
-- ---------------------------------------------------------------------------

alter table public.er_fact_definition
  drop constraint if exists er_fact_definition_data_type_check;
alter table public.er_fact_definition
  add constraint er_fact_definition_data_type_check
  check (data_type in (
    -- taxonomy.md value_kind vocabulary
    'text','number','money','percentage','boolean','date','enum',
    'json','entity_ref',
    -- retained from 0001 so pre-existing rows remain valid
    'string','integer','percent','object','array'
  ));

create index if not exists er_fact_definition_domain_idx
  on public.er_fact_definition (domain, key);
create index if not exists er_fact_definition_live_idx
  on public.er_fact_definition (key) where deprecated_at is null;

comment on column public.er_fact_definition.key is
  'Taxonomy fact_key. Lowercase dotted path. Append-only: never repurpose a key, never change data_type in place.';
comment on column public.er_fact_definition.cardinality is
  'one = single value per entity; many = one row per subject entity (roster); time_series = one value per period (see er_fact.period_key).';
comment on column public.er_fact_definition.subject_entity_kind is
  'Taxonomy subject_entity_kind; must be one of er_entity.entity_type.';
comment on column public.er_fact_definition.superseded_by is
  'Fact key that replaces this one after deprecated_at. Text, not an FK: er_fact_definition has no non-partial unique index on key alone.';
comment on column public.er_fact_definition.sensitivity is
  'public = safe in a blind teaser; confidential = post-NDA data room; restricted = owner + advisors only. "normal" is a legacy 0001 value and is demo-visible - do not use it for new rows.';


-- ===========================================================================
-- 4. er_entity: entity kinds the taxonomy needs
-- ===========================================================================
-- taxonomy.md subject_entity_kind uses: asset, business, contract, customer,
-- location, person, process, supplier, system. Only 'supplier' was missing.
-- license / insurance_policy / debt are added so those rosters can be modelled
-- as first-class entities instead of being flattened onto 'contract'.

alter table public.er_entity
  drop constraint if exists er_entity_entity_type_check;
alter table public.er_entity
  add constraint er_entity_entity_type_check
  check (entity_type in (
    -- 0001 vocabulary, all retained
    'business','person','customer','vendor','referrer','advisor',
    'process','system','asset','location','contract','initiative',
    -- added for taxonomy.md
    'supplier','employee','revenue_stream',
    'license','insurance_policy','debt'
  ));

alter table public.er_fact_definition
  drop constraint if exists er_fact_definition_subject_entity_kind_check;
alter table public.er_fact_definition
  add constraint er_fact_definition_subject_entity_kind_check
  check (subject_entity_kind is null or subject_entity_kind in (
    'business','person','customer','vendor','referrer','advisor',
    'process','system','asset','location','contract','initiative',
    'supplier','employee','revenue_stream',
    'license','insurance_policy','debt'
  ));


-- ===========================================================================
-- 5. er_coverage_requirement: plural fact keys + taxonomy columns
-- ===========================================================================

alter table public.er_coverage_requirement
  add column if not exists required_fact_keys text[] not null default '{}',
  add column if not exists taxonomy_version text not null default 'v1.0.0',
  add column if not exists label text,
  add column if not exists applicability_rule jsonb not null
    default '{"kind":"always"}'::jsonb,
  add column if not exists buyer_reason text,
  add column if not exists deprecated_at timestamptz,
  add column if not exists superseded_by text;

update public.er_coverage_requirement
set label = intent_key
where label is null;

alter table public.er_coverage_requirement
  alter column label set not null;

alter table public.er_coverage_requirement
  drop constraint if exists er_coverage_requirement_required_fact_keys_check;
alter table public.er_coverage_requirement
  add constraint er_coverage_requirement_required_fact_keys_check
  check (array_position(required_fact_keys, null) is null);

alter table public.er_coverage_requirement
  drop constraint if exists er_coverage_requirement_applicability_rule_check;
alter table public.er_coverage_requirement
  add constraint er_coverage_requirement_applicability_rule_check
  check (jsonb_typeof(applicability_rule) = 'object');

alter table public.er_coverage_requirement
  drop constraint if exists er_coverage_requirement_superseded_by_check;
alter table public.er_coverage_requirement
  add constraint er_coverage_requirement_superseded_by_check
  check (superseded_by is null or superseded_by <> intent_key);

create index if not exists er_coverage_requirement_fact_keys_gin
  on public.er_coverage_requirement using gin (required_fact_keys);
create index if not exists er_coverage_requirement_domain_idx
  on public.er_coverage_requirement (domain, intent_key);

-- Referential integrity for required_fact_keys. A CHECK cannot run a
-- subquery, so this is a deferred constraint trigger: a seed transaction may
-- insert requirements and definitions in any order, but the transaction
-- cannot commit with a dangling key.
create or replace function public.er_coverage_requirement_check_fact_keys()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_missing text[];
begin
  select array_agg(k order by k)
  into v_missing
  from unnest(new.required_fact_keys) k
  where not exists (
    select 1 from public.er_fact_definition d where d.key = k
  );

  if v_missing is not null then
    raise exception
      'coverage requirement % references unknown fact keys: %',
      new.intent_key, v_missing
      using errcode = '23514';
  end if;

  return null;
end;
$$;

revoke all on function public.er_coverage_requirement_check_fact_keys()
  from public, anon, authenticated;

drop trigger if exists er_coverage_requirement_fact_keys_trg
  on public.er_coverage_requirement;
create constraint trigger er_coverage_requirement_fact_keys_trg
  after insert or update of required_fact_keys
  on public.er_coverage_requirement
  deferrable initially deferred
  for each row
  execute function public.er_coverage_requirement_check_fact_keys();

comment on column public.er_coverage_requirement.required_fact_keys is
  'All er_fact_definition.key values this requirement needs. Enforced by er_coverage_requirement_fact_keys_trg. This is the authoritative list.';
comment on column public.er_coverage_requirement.fact_definition_id is
  'Legacy single-fact pointer from 0001, kept NOT NULL and still working. It holds the PRIMARY (first) key of required_fact_keys; read required_fact_keys for the full set.';
comment on column public.er_coverage_requirement.applicability_rule is
  'jsonb: {"kind":"always"} or {"kind":"expression","expression":"<taxonomy.md rule text>"}. The expression is evaluated by the app, not by Postgres.';


-- ===========================================================================
-- 6. er_fact: period_key for time series, and first-class unknowns
-- ===========================================================================

alter table public.er_fact
  add column if not exists period_key text not null default 'current',
  add column if not exists is_unknown boolean not null default false,
  add column if not exists unknown_reason text;

alter table public.er_fact
  drop constraint if exists er_fact_period_key_check;
alter table public.er_fact
  add constraint er_fact_period_key_check
  check (period_key ~ '^[a-z0-9][a-z0-9_-]*$');

-- business.revenue.monthly / business.revenue.annual and every other
-- time_series fact need the period in the uniqueness key.
drop index if exists public.er_fact_one_current_uq;
create unique index if not exists er_fact_one_current_uq
  on public.er_fact (org_id, entity_id, fact_definition_id, period_key)
  where status = 'current';

-- "Owner doesn't know" is an answer, not a gap: an unknown fact carries a
-- reason and no value; a known fact carries a value and no reason.
alter table public.er_fact
  alter column value drop not null;

alter table public.er_fact
  drop constraint if exists er_fact_value_presence_check;
alter table public.er_fact
  add constraint er_fact_value_presence_check
  check (
    (is_unknown
      and value is null
      and unknown_reason is not null
      and length(btrim(unknown_reason)) > 0)
    or (not is_unknown
      and value is not null
      and unknown_reason is null)
  );

create index if not exists er_fact_period_idx
  on public.er_fact (org_id, fact_definition_id, period_key)
  where status = 'current';
create index if not exists er_fact_unknown_idx
  on public.er_fact (org_id, fact_definition_id)
  where is_unknown and status = 'current';

comment on column public.er_fact.period_key is
  'Period this value belongs to. "current" for point-in-time facts; "2025-03" / "fy2025" for cardinality = time_series. Part of er_fact_one_current_uq.';
comment on column public.er_fact.is_unknown is
  'True when the owner explicitly does not know. An unknown on a high-importance requirement is a finding, not a gap.';
comment on column public.er_fact.unknown_reason is
  'Required when is_unknown. Free text reason code; no controlled vocabulary is enforced at the database layer.';


-- ===========================================================================
-- 7. er_fact_dependency: plural provenance for derived facts
-- ===========================================================================
-- SDE, concentration percentages and seasonality indices are stored as their
-- own facts. This table records every component fact they were computed from,
-- so the arithmetic can be replayed and shown to the owner.

create table if not exists public.er_fact_dependency (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  fact_id uuid not null,
  source_fact_id uuid not null,
  relation text not null default 'input',
  note text,
  created_at timestamptz not null default now(),
  constraint er_fact_dependency_org_id_id_key unique (org_id, id),
  constraint er_fact_dependency_edge_key unique (org_id, fact_id, source_fact_id),
  constraint er_fact_dependency_not_self check (fact_id <> source_fact_id),
  constraint er_fact_dependency_relation_check
    check (relation in ('input','component','corroborates','overrides')),
  constraint er_fact_dependency_org_id_fact_id_fkey
    foreign key (org_id, fact_id)
    references public.er_fact(org_id, id) on delete cascade,
  constraint er_fact_dependency_org_id_source_fact_id_fkey
    foreign key (org_id, source_fact_id)
    references public.er_fact(org_id, id) on delete cascade
);

create index if not exists er_fact_dependency_org_idx
  on public.er_fact_dependency (org_id);
create index if not exists er_fact_dependency_fact_idx
  on public.er_fact_dependency (org_id, fact_id);
create index if not exists er_fact_dependency_source_idx
  on public.er_fact_dependency (org_id, source_fact_id);

alter table public.er_fact_dependency enable row level security;

drop policy if exists er_fact_dependency_select on public.er_fact_dependency;
create policy er_fact_dependency_select on public.er_fact_dependency
  for select to authenticated
  using (public.er_can_read_org(org_id));

drop policy if exists er_fact_dependency_insert on public.er_fact_dependency;
create policy er_fact_dependency_insert on public.er_fact_dependency
  for insert to authenticated
  with check (public.er_can_write_org(org_id));

drop policy if exists er_fact_dependency_update on public.er_fact_dependency;
create policy er_fact_dependency_update on public.er_fact_dependency
  for update to authenticated
  using (public.er_can_write_org(org_id))
  with check (public.er_can_write_org(org_id));

drop policy if exists er_fact_dependency_delete on public.er_fact_dependency;
create policy er_fact_dependency_delete on public.er_fact_dependency
  for delete to authenticated
  using (public.er_can_write_org(org_id));

revoke all on public.er_fact_dependency from anon;
grant select, insert, update, delete
  on public.er_fact_dependency to authenticated;

comment on table public.er_fact_dependency is
  'Provenance edges: fact_id was derived from source_fact_id. Plural by design - a derived fact usually has several components.';


-- ===========================================================================
-- 8. er_financial_line: line-level P&L
-- ===========================================================================
-- er_financial_period stores only aggregates. fixture.md carries a 29-line
-- TTM operating-expense detail plus COGS lines; add-back defensibility is
-- argued line by line, so the lines have to survive into the database.

create table if not exists public.er_financial_line (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  period_id uuid not null,
  line_key text not null,
  label text not null,
  category text not null,
  amount numeric(14,2) not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint er_financial_line_org_id_id_key unique (org_id, id),
  constraint er_financial_line_period_line_key
    unique (org_id, period_id, line_key),
  constraint er_financial_line_line_key_check
    check (line_key ~ '^[a-z][a-z0-9_]*(\.[a-z0-9][a-z0-9_]*)*$'),
  constraint er_financial_line_label_check
    check (length(btrim(label)) > 0),
  constraint er_financial_line_category_check
    check (category in (
      'revenue','cogs','opex','other_income','other_expense',
      'interest','taxes','depreciation_amortization','subtotal'
    )),
  constraint er_financial_line_org_id_period_id_fkey
    foreign key (org_id, period_id)
    references public.er_financial_period(org_id, id) on delete cascade
);

create index if not exists er_financial_line_org_idx
  on public.er_financial_line (org_id);
create index if not exists er_financial_line_period_idx
  on public.er_financial_line (org_id, period_id, sort_order);
create index if not exists er_financial_line_category_idx
  on public.er_financial_line (org_id, category);

alter table public.er_financial_line enable row level security;

drop policy if exists er_financial_line_select on public.er_financial_line;
create policy er_financial_line_select on public.er_financial_line
  for select to authenticated
  using (public.er_can_read_org(org_id));

drop policy if exists er_financial_line_insert on public.er_financial_line;
create policy er_financial_line_insert on public.er_financial_line
  for insert to authenticated
  with check (public.er_can_write_org(org_id));

drop policy if exists er_financial_line_update on public.er_financial_line;
create policy er_financial_line_update on public.er_financial_line
  for update to authenticated
  using (public.er_can_write_org(org_id))
  with check (public.er_can_write_org(org_id));

drop policy if exists er_financial_line_delete on public.er_financial_line;
create policy er_financial_line_delete on public.er_financial_line
  for delete to authenticated
  using (public.er_can_write_org(org_id));

revoke all on public.er_financial_line from anon;
grant select, insert, update, delete
  on public.er_financial_line to authenticated;


-- ===========================================================================
-- 9. Money convention - DECIDED, do not re-litigate
-- ===========================================================================
-- All monetary amounts in er_* are US DOLLARS stored as numeric(14,2).
-- taxonomy.md's Conventions table says "value_kind = money -> stored in cents".
-- That sentence is WRONG relative to this schema and to fixture.md, both of
-- which are in dollars. Dollars win. Do not add a cents column, do not
-- multiply by 100 at any layer.
--
-- Sole deliberate exception: er_ai_call.cost_usd stays numeric(12,6), because
-- a single model call can cost a fraction of a cent and rounding it to two
-- decimals would zero out the spend ledger. It is infrastructure cost, not a
-- business financial figure.

alter table public.er_financial_period
  alter column revenue type numeric(14,2),
  alter column cogs type numeric(14,2),
  alter column operating_expense type numeric(14,2),
  alter column owner_comp type numeric(14,2),
  alter column interest type numeric(14,2),
  alter column taxes type numeric(14,2),
  alter column depreciation_amortization type numeric(14,2);

alter table public.er_addback
  alter column amount type numeric(14,2),
  alter column advisor_amount type numeric(14,2);

alter table public.er_debt_item
  alter column balance type numeric(14,2),
  alter column monthly_payment type numeric(14,2);

alter table public.er_valuation_run
  alter column normalized_earnings type numeric(14,2),
  alter column enterprise_value_low type numeric(14,2),
  alter column enterprise_value_high type numeric(14,2),
  alter column debt type numeric(14,2),
  alter column excess_cash type numeric(14,2),
  alter column net_proceeds_low type numeric(14,2),
  alter column net_proceeds_high type numeric(14,2),
  alter column asking_price type numeric(14,2);

alter table public.er_work_item
  alter column impact_low type numeric(14,2),
  alter column impact_high type numeric(14,2);

comment on table public.er_financial_period is
  'Aggregate P&L per period. MONEY CONVENTION (decided, do not re-litigate): every monetary column in er_* is US dollars, numeric(14,2). taxonomy.md says money is stored in cents - that line is superseded by this schema and by fixture.md. Line-level detail lives in er_financial_line. Note: there is no other_income/other_expense aggregate column here; use er_financial_line categories other_income / other_expense.';

comment on table public.er_financial_line is
  'Line-level P&L detail for a period. MONEY CONVENTION: amount is US dollars, numeric(14,2) - never cents. line_key is stable per org so a line can be tracked across periods; label is the display string from the source statement.';

comment on column public.er_financial_line.amount is
  'US dollars, numeric(14,2). Expenses are stored POSITIVE; category determines the sign applied by the reader.';
comment on column public.er_addback.amount is
  'US dollars, numeric(14,2). See er_financial_period comment for the money convention.';
comment on column public.er_debt_item.balance is
  'US dollars, numeric(14,2). See er_financial_period comment for the money convention.';
comment on column public.er_valuation_run.normalized_earnings is
  'US dollars, numeric(14,2). See er_financial_period comment for the money convention.';
comment on column public.er_work_item.impact_low is
  'US dollars, numeric(14,2). See er_financial_period comment for the money convention.';
comment on column public.er_ai_call.cost_usd is
  'US dollars, numeric(12,6). Deliberate exception to the numeric(14,2) money convention: sub-cent model-call costs must not round to zero.';
