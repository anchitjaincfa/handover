I’m reading the six frozen inputs first, then I’ll reconcile constraint names, taxonomy keys, scoring math, and schema gaps against the actual DDL before producing the migration.

The live DDL confirms the failures are structural, not theoretical. I’m now checking the exact 55-key set against the taxonomy row-by-row and recomputing Cascade’s four highest-weight pillars from the frozen bands; this is where the largest contract drift is likely to surface.

## A. `supabase/migrations/0002_er_hardening.sql`

```sql
begin;

-- ---------------------------------------------------------------------------
-- 1. Composite foreign keys: null only the nullable child column.
-- PostgreSQL 15+ column-list ON DELETE SET NULL syntax.
-- ---------------------------------------------------------------------------

alter table public.er_entity
  drop constraint if exists er_entity_org_id_parent_id_fkey,
  add constraint er_entity_org_id_parent_id_fkey
    foreign key (org_id,parent_id)
    references public.er_entity(org_id,id)
    on delete set null (parent_id);

alter table public.er_observation
  drop constraint if exists er_observation_org_id_session_id_fkey,
  add constraint er_observation_org_id_session_id_fkey
    foreign key (org_id,session_id)
    references public.er_session(org_id,id)
    on delete set null (session_id);

alter table public.er_observation
  drop constraint if exists er_observation_org_id_source_message_id_fkey,
  add constraint er_observation_org_id_source_message_id_fkey
    foreign key (org_id,source_message_id)
    references public.er_message(org_id,id)
    on delete set null (source_message_id);

alter table public.er_observation
  drop constraint if exists er_observation_org_id_source_document_id_fkey,
  add constraint er_observation_org_id_source_document_id_fkey
    foreign key (org_id,source_document_id)
    references public.er_document(org_id,id)
    on delete set null (source_document_id);

alter table public.er_evidence
  drop constraint if exists er_evidence_org_id_source_message_id_fkey,
  add constraint er_evidence_org_id_source_message_id_fkey
    foreign key (org_id,source_message_id)
    references public.er_message(org_id,id)
    on delete set null (source_message_id);

alter table public.er_evidence
  drop constraint if exists er_evidence_org_id_source_document_id_fkey,
  add constraint er_evidence_org_id_source_document_id_fkey
    foreign key (org_id,source_document_id)
    references public.er_document(org_id,id)
    on delete set null (source_document_id);

alter table public.er_question_ledger
  drop constraint if exists er_question_ledger_org_id_question_message_id_fkey,
  add constraint er_question_ledger_org_id_question_message_id_fkey
    foreign key (org_id,question_message_id)
    references public.er_message(org_id,id)
    on delete set null (question_message_id);

alter table public.er_turn
  drop constraint if exists er_turn_org_id_question_message_id_fkey,
  add constraint er_turn_org_id_question_message_id_fkey
    foreign key (org_id,question_message_id)
    references public.er_message(org_id,id)
    on delete set null (question_message_id);

alter table public.er_fact
  drop constraint if exists er_fact_org_id_derived_from_observation_id_fkey,
  add constraint er_fact_org_id_derived_from_observation_id_fkey
    foreign key (org_id,derived_from_observation_id)
    references public.er_observation(org_id,id)
    on delete set null (derived_from_observation_id);

alter table public.er_conflict
  drop constraint if exists er_conflict_org_id_current_fact_id_fkey,
  add constraint er_conflict_org_id_current_fact_id_fkey
    foreign key (org_id,current_fact_id)
    references public.er_fact(org_id,id)
    on delete set null (current_fact_id);

alter table public.er_conflict
  drop constraint if exists er_conflict_org_id_resolution_fact_id_fkey,
  add constraint er_conflict_org_id_resolution_fact_id_fkey
    foreign key (org_id,resolution_fact_id)
    references public.er_fact(org_id,id)
    on delete set null (resolution_fact_id);

alter table public.er_artifact_version
  drop constraint if exists er_artifact_version_org_id_snapshot_id_fkey,
  add constraint er_artifact_version_org_id_snapshot_id_fkey
    foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id)
    on delete set null (snapshot_id);

alter table public.er_financial_period
  drop constraint if exists er_financial_period_org_id_source_document_id_fkey,
  add constraint er_financial_period_org_id_source_document_id_fkey
    foreign key (org_id,source_document_id)
    references public.er_document(org_id,id)
    on delete set null (source_document_id);

alter table public.er_addback
  drop constraint if exists er_addback_org_id_financial_period_id_fkey,
  add constraint er_addback_org_id_financial_period_id_fkey
    foreign key (org_id,financial_period_id)
    references public.er_financial_period(org_id,id)
    on delete set null (financial_period_id);

alter table public.er_addback
  drop constraint if exists er_addback_org_id_evidence_document_id_fkey,
  add constraint er_addback_org_id_evidence_document_id_fkey
    foreign key (org_id,evidence_document_id)
    references public.er_document(org_id,id)
    on delete set null (evidence_document_id);

alter table public.er_valuation_run
  drop constraint if exists er_valuation_run_org_id_snapshot_id_fkey,
  add constraint er_valuation_run_org_id_snapshot_id_fkey
    foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id)
    on delete set null (snapshot_id);

alter table public.er_ai_call
  drop constraint if exists er_ai_call_org_id_session_id_fkey,
  add constraint er_ai_call_org_id_session_id_fkey
    foreign key (org_id,session_id)
    references public.er_session(org_id,id)
    on delete set null (session_id);

-- ---------------------------------------------------------------------------
-- 2. Share-link denial audit and basic passcode lockout.
-- ---------------------------------------------------------------------------

alter table public.er_share_link
  add column if not exists failed_attempt_count integer not null default 0,
  add column if not exists last_failed_at timestamptz,
  add column if not exists locked_until timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.er_share_link'::regclass
      and conname = 'er_share_link_failed_attempt_count_check'
  ) then
    alter table public.er_share_link
      add constraint er_share_link_failed_attempt_count_check
      check (failed_attempt_count >= 0);
  end if;
end
$$;

alter table public.er_share_access_log
  add column if not exists denial_reason text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.er_share_access_log'::regclass
      and conname = 'er_share_access_log_denial_reason_check'
  ) then
    alter table public.er_share_access_log
      add constraint er_share_access_log_denial_reason_check
      check (
        denial_reason is null
        or denial_reason in (
          'revoked','expired','exhausted','locked',
          'wrong_passcode','no_approved_version'
        )
      );
  end if;
end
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
  v_denial_reason text;
  v_failed_attempts integer;
begin
  v_headers := coalesce(
    nullif(current_setting('request.headers',true),'')::jsonb,
    '{}'::jsonb
  );

  select *
  into v_link
  from public.er_share_link
  where token_hash = extensions.digest(coalesce(p_token,''),'sha256')
  for update;

  -- An unknown high-entropy token cannot be associated with an org/link row.
  if not found then
    return jsonb_build_object(
      'ok',false,
      'error','share_link_unavailable'
    );
  end if;

  if v_link.locked_until is not null and v_link.locked_until > now() then
    v_denial_reason := 'locked';
  elsif v_link.revoked_at is not null then
    v_denial_reason := 'revoked';
  elsif v_link.expires_at <= now() then
    v_denial_reason := 'expired';
  elsif v_link.max_accesses is not null
        and v_link.access_count >= v_link.max_accesses then
    v_denial_reason := 'exhausted';
  elsif v_link.passcode_hash is not null
        and extensions.crypt(
          coalesce(p_passcode,''),
          v_link.passcode_hash
        ) <> v_link.passcode_hash then
    v_denial_reason := 'wrong_passcode';
  end if;

  if v_denial_reason = 'wrong_passcode' then
    v_failed_attempts :=
      case
        when v_link.last_failed_at is null
          or v_link.last_failed_at < now() - interval '15 minutes'
        then 1
        else v_link.failed_attempt_count + 1
      end;

    update public.er_share_link
    set failed_attempt_count = v_failed_attempts,
        last_failed_at = now(),
        locked_until = case
          when v_failed_attempts >= 5
          then now() + interval '15 minutes'
          else null
        end
    where id = v_link.id;
  end if;

  if v_denial_reason is not null then
    insert into public.er_share_access_log(
      org_id,share_link_id,accessed_by,ip_address,user_agent,
      request_path,outcome,denial_reason
    )
    values (
      v_link.org_id,
      v_link.id,
      auth.uid(),
      nullif(trim(split_part(
        coalesce(v_headers->>'x-forwarded-for',''),',',1
      )),''),
      v_headers->>'user-agent',
      p_request_path,
      'denied',
      v_denial_reason
    );

    return jsonb_build_object(
      'ok',false,
      'error','share_link_unavailable'
    );
  end if;

  if v_link.artifact_version_id is not null then
    select id
    into v_version
    from public.er_artifact_version
    where org_id = v_link.org_id
      and id = v_link.artifact_version_id
      and artifact_id = v_link.artifact_id
      and review_state in ('approved','disclosed');
  else
    select id
    into v_version
    from public.er_artifact_version
    where org_id = v_link.org_id
      and artifact_id = v_link.artifact_id
      and review_state in ('approved','disclosed')
    order by version desc
    limit 1;
  end if;

  if v_version is null then
    insert into public.er_share_access_log(
      org_id,share_link_id,accessed_by,ip_address,user_agent,
      request_path,outcome,denial_reason
    )
    values (
      v_link.org_id,
      v_link.id,
      auth.uid(),
      nullif(trim(split_part(
        coalesce(v_headers->>'x-forwarded-for',''),',',1
      )),''),
      v_headers->>'user-agent',
      p_request_path,
      'denied',
      'no_approved_version'
    );

    return jsonb_build_object(
      'ok',false,
      'error','share_link_unavailable'
    );
  end if;

  update public.er_share_link
  set access_count = access_count + 1,
      failed_attempt_count = 0,
      last_failed_at = null,
      locked_until = null
  where id = v_link.id;

  insert into public.er_share_access_log(
    org_id,share_link_id,accessed_by,ip_address,user_agent,
    request_path,outcome,denial_reason
  )
  values (
    v_link.org_id,
    v_link.id,
    auth.uid(),
    nullif(trim(split_part(
      coalesce(v_headers->>'x-forwarded-for',''),',',1
    )),''),
    v_headers->>'user-agent',
    p_request_path,
    'granted',
    null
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
        select jsonb_agg(
          jsonb_build_object(
            'key',s.section_key,
            'title',s.title,
            'position',s.position,
            'markdown',s.content_markdown,
            'provenance',s.provenance
          )
          order by s.position
        )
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
    on a.org_id = o.id
   and a.id = v_link.artifact_id
  join public.er_artifact_version av
    on av.org_id = o.id
   and av.id = v_version
  where o.id = v_link.org_id;

  return v_result;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Confirmed email required for invite acceptance.
-- ---------------------------------------------------------------------------

create or replace function public.er_accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.er_invite%rowtype;
  v_email text;
  v_email_confirmed_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select lower(email),email_confirmed_at
  into v_email,v_email_confirmed_at
  from auth.users
  where id = auth.uid();

  if v_email_confirmed_at is null then
    raise exception 'confirmed email required' using errcode = '42501';
  end if;

  select *
  into v_inv
  from public.er_invite
  where token_hash = extensions.digest(coalesce(p_token,''),'sha256')
  for update;

  if not found or v_inv.status <> 'pending' then
    raise exception 'invalid invite';
  end if;

  if v_inv.expires_at <= now() then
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

-- ---------------------------------------------------------------------------
-- Taxonomy sensitivity vocabulary used by taxonomy.md.
-- Keep "normal" only for compatibility with rows already inserted by 0001.
-- ---------------------------------------------------------------------------

alter table public.er_fact_definition
  drop constraint if exists er_fact_definition_sensitivity_check;

alter table public.er_fact_definition
  add constraint er_fact_definition_sensitivity_check
  check (
    sensitivity in ('normal','public','confidential','restricted')
  );

-- ---------------------------------------------------------------------------
-- 4. Explicit public-demo projections. No whole-row JSON conversion.
-- ---------------------------------------------------------------------------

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
  select id
  into v_org
  from public.er_org
  where slug = lower(p_slug)
    and is_demo
    and status = 'active';

  if v_org is null then
    raise exception 'demo not found';
  end if;

  select jsonb_build_object(
    'org',jsonb_build_object(
      'id',o.id,
      'slug',o.slug,
      'name',o.name,
      'settings',o.settings
    ),
    'entities',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id',e.id,
          'type',e.entity_type,
          'name',e.name,
          'attributes',e.attributes
        )
        order by e.entity_type,e.name
      )
      from public.er_entity e
      where e.org_id = v_org
        and e.active
    ),'[]'::jsonb),
    'facts',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',f.id,
        'entityId',f.entity_id,
        'key',d.key,
        'value',f.value,
        'grade',f.evidence_grade,
        'confidence',f.confidence,
        'asOf',f.as_of_date
      ))
      from public.er_fact f
      join public.er_fact_definition d
        on d.id = f.fact_definition_id
      where f.org_id = v_org
        and f.status = 'current'
        and d.sensitivity in ('public','normal')
    ),'[]'::jsonb),
    'projections',coalesce((
      select jsonb_agg(jsonb_build_object(
        'key',p.projection_key,
        'version',p.projection_version,
        'value',p.value,
        'missing',p.missing_fact_keys
      ))
      from public.er_projection_result p
      where p.org_id = v_org
        and p.snapshot_id = (
          select s.id
          from public.er_snapshot s
          where s.org_id = v_org
          order by s.created_at desc
          limit 1
        )
    ),'[]'::jsonb),
    'score',(
      select jsonb_build_object(
        'readiness',r.readiness_score,
        'completeness',r.evidence_completeness,
        'provisional',r.is_provisional,
        'pillars',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'key',sp.pillar_key,
              'points',sp.points,
              'weight',sp.weight,
              'coverage',sp.input_coverage,
              'rationale',sp.rationale
            )
            order by sp.weight desc
          )
          from public.er_score_pillar sp
          where sp.score_run_id = r.id
        ),'[]'::jsonb)
      )
      from public.er_score_run r
      where r.org_id = v_org
      order by r.created_at desc
      limit 1
    ),
    'financialPeriods',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id',fp.id,
          'period_start',fp.period_start,
          'period_end',fp.period_end,
          'period_type',fp.period_type,
          'basis',fp.basis,
          'revenue',fp.revenue,
          'cogs',fp.cogs,
          'operating_expense',fp.operating_expense,
          'owner_comp',fp.owner_comp,
          'interest',fp.interest,
          'taxes',fp.taxes,
          'depreciation_amortization',fp.depreciation_amortization
        )
        order by fp.period_start
      )
      from public.er_financial_period fp
      where fp.org_id = v_org
    ),'[]'::jsonb),
    'addbacks',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',a.id,
        'financial_period_id',a.financial_period_id,
        'category',a.category,
        'description',a.description,
        'amount',a.amount,
        'recurring',a.recurring,
        'evidence_grade',a.evidence_grade,
        'buyer_defensibility',a.buyer_defensibility,
        'advisor_status',a.advisor_status,
        'advisor_amount',a.advisor_amount
      ))
      from public.er_addback a
      where a.org_id = v_org
    ),'[]'::jsonb),
    'debts',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',d.id,
        'debt_type',d.debt_type,
        'balance',d.balance,
        'interest_rate',d.interest_rate,
        'monthly_payment',d.monthly_payment,
        'maturity_date',d.maturity_date,
        'lien_on',d.lien_on,
        'payoff_at_close',d.payoff_at_close
      ))
      from public.er_debt_item d
      where d.org_id = v_org
    ),'[]'::jsonb),
    'valuations',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id',v.id,
          'method',v.method,
          'normalized_earnings',v.normalized_earnings,
          'multiple_low',v.multiple_low,
          'multiple_high',v.multiple_high,
          'enterprise_value_low',v.enterprise_value_low,
          'enterprise_value_high',v.enterprise_value_high,
          'debt',v.debt,
          'excess_cash',v.excess_cash,
          'transaction_cost_pct',v.transaction_cost_pct,
          'tax_rate_pct',v.tax_rate_pct,
          'net_proceeds_low',v.net_proceeds_low,
          'net_proceeds_high',v.net_proceeds_high
        )
        order by v.created_at desc
      )
      from public.er_valuation_run v
      where v.org_id = v_org
    ),'[]'::jsonb),
    'workItems',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id',w.id,
          'work_type',w.work_type,
          'title',w.title,
          'description',w.description,
          'status',w.status,
          'priority',w.priority,
          'effort',w.effort,
          'horizon',w.horizon,
          'score_lift',w.score_lift,
          'impact_low',w.impact_low,
          'impact_high',w.impact_high,
          'due_date',w.due_date,
          'completed_at',w.completed_at
        )
        order by w.priority,w.due_date
      )
      from public.er_work_item w
      where w.org_id = v_org
    ),'[]'::jsonb),
    'documents',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',d.id,
        'name',d.name,
        'type',d.document_type,
        'status',d.status,
        'stage',d.disclosure_stage
      ))
      from public.er_document d
      where d.org_id = v_org
    ),'[]'::jsonb),
    'artifacts',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',a.id,
        'type',a.artifact_type,
        'title',a.title,
        'stage',a.disclosure_stage,
        'status',a.status
      ))
      from public.er_artifact a
      where a.org_id = v_org
        and a.status = 'approved'
    ),'[]'::jsonb)
  )
  into v_result
  from public.er_org o
  where o.id = v_org;

  return v_result;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Append-only provenance/audit tables.
-- SELECT policies stay unchanged. Direct write policies and grants are removed.
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'er_message',
    'er_question_ledger',
    'er_turn',
    'er_observation',
    'er_evidence',
    'er_fact',
    'er_conflict',
    'er_snapshot',
    'er_projection_result',
    'er_score_run',
    'er_score_pillar',
    'er_share_access_log',
    'er_event',
    'er_ai_call'
  ]
  loop
    execute format(
      'drop policy if exists %I on public.%I',
      t || '_insert',t
    );
    execute format(
      'drop policy if exists %I on public.%I',
      t || '_update',t
    );
    execute format(
      'drop policy if exists %I on public.%I',
      t || '_delete',t
    );
    execute format(
      'revoke insert, update, delete on public.%I from authenticated',
      t
    );
  end loop;
end
$$;

-- Assistant/question writes: creates the assistant message and ledger row together.
create or replace function public.er_append_assistant_question(
  p_org_id uuid,
  p_session_id uuid,
  p_client_message_id text,
  p_intent_key text,
  p_content text,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_message_id uuid;
  v_ledger_id uuid;
begin
  if not public.er_can_write_org(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  perform 1
  from public.er_session
  where org_id = p_org_id
    and id = p_session_id
    and status = 'active'
  for update;

  if not found then
    raise exception 'active session not found';
  end if;

  if nullif(trim(p_client_message_id),'') is null
     or nullif(trim(p_intent_key),'') is null
     or nullif(trim(p_content),'') is null
     or jsonb_typeof(coalesce(p_metadata,'{}'::jsonb)) <> 'object'
  then
    raise exception 'invalid assistant question';
  end if;

  if exists (
    select 1
    from public.er_turn t
    where t.session_id = p_session_id
  ) and not exists (
    select 1
    from public.er_turn t
    where t.session_id = p_session_id
      and t.next_intent_key = p_intent_key
    order by t.ordinal desc
    limit 1
  ) then
    raise exception 'intent does not match committed next intent';
  end if;

  insert into public.er_message(
    org_id,session_id,client_message_id,role,content,status,metadata
  )
  values (
    p_org_id,p_session_id,p_client_message_id,
    'assistant',p_content,'complete',coalesce(p_metadata,'{}'::jsonb)
  )
  on conflict (session_id,client_message_id) do nothing
  returning id into v_message_id;

  if v_message_id is null then
    select id
    into v_message_id
    from public.er_message
    where session_id = p_session_id
      and client_message_id = p_client_message_id
      and role = 'assistant'
      and content = p_content;

    if v_message_id is null then
      raise exception 'client_message_id reused with different content';
    end if;
  end if;

  insert into public.er_question_ledger(
    org_id,session_id,intent_key,question_message_id
  )
  values (
    p_org_id,p_session_id,p_intent_key,v_message_id
  )
  on conflict (session_id,intent_key)
  do update set
    question_message_id = excluded.question_message_id,
    times_asked = public.er_question_ledger.times_asked + 1,
    last_asked_at = now()
  where public.er_question_ledger.times_asked < 2
  returning id into v_ledger_id;

  if v_ledger_id is null then
    raise exception 'intent probe cap reached';
  end if;

  insert into public.er_event(
    org_id,event_type,actor_user_id,subject_type,subject_id,payload
  )
  values (
    p_org_id,
    'question.appended',
    auth.uid(),
    'session',
    p_session_id,
    jsonb_build_object(
      'messageId',v_message_id,
      'intentKey',p_intent_key
    )
  );

  return jsonb_build_object(
    'messageId',v_message_id,
    'ledgerId',v_ledger_id
  );
end;
$$;

-- Controlled resolution is the only non-er_commit_turn mutation of
-- observations, facts and conflicts.
create or replace function public.er_resolve_conflict(
  p_org_id uuid,
  p_conflict_id uuid,
  p_resolution text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conflict public.er_conflict%rowtype;
  v_observation public.er_observation%rowtype;
  v_fact_id uuid;
begin
  if not public.er_can_write_org(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_resolution not in ('keep_current','accept_proposed','dismiss') then
    raise exception 'invalid conflict resolution';
  end if;

  select *
  into v_conflict
  from public.er_conflict
  where org_id = p_org_id
    and id = p_conflict_id
    and status = 'open'
  for update;

  if not found then
    raise exception 'open conflict not found';
  end if;

  select *
  into strict v_observation
  from public.er_observation
  where org_id = p_org_id
    and id = v_conflict.conflicting_observation_id
  for update;

  if p_resolution = 'accept_proposed' then
    update public.er_fact
    set status = 'superseded',
        superseded_at = now()
    where org_id = p_org_id
      and entity_id = v_conflict.entity_id
      and fact_definition_id = v_conflict.fact_definition_id
      and status = 'current';

    insert into public.er_fact(
      org_id,entity_id,fact_definition_id,value,status,
      evidence_grade,confidence,derived_from_observation_id,
      created_by
    )
    values (
      p_org_id,
      v_conflict.entity_id,
      v_conflict.fact_definition_id,
      v_conflict.proposed_value,
      'current',
      v_observation.evidence_grade,
      v_observation.confidence,
      v_observation.id,
      auth.uid()
    )
    returning id into v_fact_id;

    update public.er_observation
    set status = 'resolved'
    where id = v_observation.id;

    update public.er_conflict
    set status = 'resolved_accept_proposed',
        resolution_fact_id = v_fact_id,
        resolved_by = auth.uid(),
        resolved_at = now()
    where id = v_conflict.id;
  elsif p_resolution = 'keep_current' then
    update public.er_observation
    set status = 'rejected'
    where id = v_observation.id;

    update public.er_conflict
    set status = 'resolved_keep_current',
        resolved_by = auth.uid(),
        resolved_at = now()
    where id = v_conflict.id;
  else
    update public.er_conflict
    set status = 'dismissed',
        resolved_by = auth.uid(),
        resolved_at = now()
    where id = v_conflict.id;
  end if;

  insert into public.er_event(
    org_id,event_type,actor_user_id,subject_type,subject_id,payload
  )
  values (
    p_org_id,
    'conflict.resolved',
    auth.uid(),
    'conflict',
    p_conflict_id,
    jsonb_build_object(
      'resolution',p_resolution,
      'factId',v_fact_id
    )
  );

  return jsonb_build_object(
    'conflictId',p_conflict_id,
    'resolution',p_resolution,
    'factId',v_fact_id
  );
end;
$$;

-- Atomic append-only storage for a deterministic snapshot/projection/score run.
create or replace function public.er_store_analysis_bundle(
  p_org_id uuid,
  p_snapshot jsonb,
  p_projections jsonb,
  p_score jsonb,
  p_pillars jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_snapshot_id uuid;
  v_score_id uuid;
  v_item jsonb;
begin
  if not public.er_can_write_org(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if jsonb_typeof(p_snapshot) <> 'object'
     or jsonb_typeof(coalesce(p_projections,'[]'::jsonb)) <> 'array'
     or jsonb_typeof(p_score) <> 'object'
     or jsonb_typeof(coalesce(p_pillars,'[]'::jsonb)) <> 'array'
     or jsonb_typeof(p_snapshot->'fact_manifest') <> 'array'
  then
    raise exception 'invalid analysis bundle';
  end if;

  insert into public.er_snapshot(
    id,org_id,schema_version,fact_cutoff,fact_manifest,hash
  )
  values (
    coalesce(
      nullif(p_snapshot->>'id','')::uuid,
      extensions.gen_random_uuid()
    ),
    p_org_id,
    (p_snapshot->>'schema_version')::integer,
    coalesce(
      nullif(p_snapshot->>'fact_cutoff','')::timestamptz,
      now()
    ),
    p_snapshot->'fact_manifest',
    p_snapshot->>'hash'
  )
  on conflict (org_id,hash) do nothing
  returning id into v_snapshot_id;

  if v_snapshot_id is null then
    select id
    into strict v_snapshot_id
    from public.er_snapshot
    where org_id = p_org_id
      and hash = p_snapshot->>'hash';
  end if;

  for v_item in
    select value
    from jsonb_array_elements(coalesce(p_projections,'[]'::jsonb))
  loop
    insert into public.er_projection_result(
      org_id,snapshot_id,projection_key,projection_version,
      value,used_fact_ids,missing_fact_keys
    )
    values (
      p_org_id,
      v_snapshot_id,
      v_item->>'projection_key',
      (v_item->>'projection_version')::integer,
      v_item->'value',
      array(
        select x::uuid
        from jsonb_array_elements_text(
          coalesce(v_item->'used_fact_ids','[]'::jsonb)
        ) x
      ),
      array(
        select x
        from jsonb_array_elements_text(
          coalesce(v_item->'missing_fact_keys','[]'::jsonb)
        ) x
      )
    )
    on conflict (
      snapshot_id,projection_key,projection_version
    ) do nothing;
  end loop;

  insert into public.er_score_run(
    org_id,snapshot_id,algorithm_version,readiness_score,
    evidence_completeness,available_weight,is_provisional
  )
  values (
    p_org_id,
    v_snapshot_id,
    (p_score->>'algorithm_version')::integer,
    nullif(p_score->>'readiness_score','')::numeric,
    (p_score->>'evidence_completeness')::numeric,
    (p_score->>'available_weight')::numeric,
    (p_score->>'is_provisional')::boolean
  )
  on conflict (snapshot_id,algorithm_version) do nothing
  returning id into v_score_id;

  if v_score_id is null then
    select id
    into strict v_score_id
    from public.er_score_run
    where snapshot_id = v_snapshot_id
      and algorithm_version =
        (p_score->>'algorithm_version')::integer;
  end if;

  for v_item in
    select value
    from jsonb_array_elements(coalesce(p_pillars,'[]'::jsonb))
  loop
    insert into public.er_score_pillar(
      org_id,score_run_id,pillar_key,weight,points,input_coverage,
      rationale,used_fact_ids,missing_fact_keys
    )
    values (
      p_org_id,
      v_score_id,
      v_item->>'pillar_key',
      (v_item->>'weight')::numeric,
      nullif(v_item->>'points','')::numeric,
      (v_item->>'input_coverage')::numeric,
      coalesce(v_item->>'rationale',''),
      array(
        select x::uuid
        from jsonb_array_elements_text(
          coalesce(v_item->'used_fact_ids','[]'::jsonb)
        ) x
      ),
      array(
        select x
        from jsonb_array_elements_text(
          coalesce(v_item->'missing_fact_keys','[]'::jsonb)
        ) x
      )
    )
    on conflict (score_run_id,pillar_key) do nothing;
  end loop;

  insert into public.er_event(
    org_id,event_type,actor_user_id,subject_type,subject_id,payload
  )
  values (
    p_org_id,
    'analysis.stored',
    auth.uid(),
    'snapshot',
    v_snapshot_id,
    jsonb_build_object('scoreRunId',v_score_id)
  );

  return jsonb_build_object(
    'snapshotId',v_snapshot_id,
    'scoreRunId',v_score_id
  );
end;
$$;

create or replace function public.er_record_ai_call(
  p_org_id uuid,
  p_session_id uuid,
  p_purpose text,
  p_provider text,
  p_model text,
  p_request_id text,
  p_input_tokens integer,
  p_output_tokens integer,
  p_cost_usd numeric,
  p_latency_ms integer,
  p_status text,
  p_error_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.er_can_write_org(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_status not in ('success','error','aborted') then
    raise exception 'invalid AI-call status';
  end if;

  if p_session_id is not null and not exists (
    select 1
    from public.er_session
    where org_id = p_org_id
      and id = p_session_id
  ) then
    raise exception 'session outside org';
  end if;

  insert into public.er_ai_call(
    org_id,session_id,purpose,provider,model,request_id,
    input_tokens,output_tokens,cost_usd,latency_ms,status,error_code
  )
  values (
    p_org_id,p_session_id,p_purpose,p_provider,p_model,p_request_id,
    p_input_tokens,p_output_tokens,p_cost_usd,p_latency_ms,
    p_status,p_error_code
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Other feature packages may append events, but cannot impersonate reserved
-- turn/share/analysis/AI event families or choose actor/timestamp.
create or replace function public.er_append_event(
  p_org_id uuid,
  p_event_type text,
  p_subject_type text default null,
  p_subject_id uuid default null,
  p_payload jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.er_can_write_org(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_event_type !~ '^(org|member|invite|advisor|document|entity|session|artifact|work_item|comment|financial|addback|debt|valuation|share_link)\.[a-z0-9_.-]+$'
     or jsonb_typeof(coalesce(p_payload,'{}'::jsonb)) <> 'object'
  then
    raise exception 'invalid event';
  end if;

  insert into public.er_event(
    org_id,event_type,actor_user_id,subject_type,subject_id,payload
  )
  values (
    p_org_id,p_event_type,auth.uid(),p_subject_type,p_subject_id,
    coalesce(p_payload,'{}'::jsonb)
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. er_commit_turn must follow the table's proposed default.
-- Preserve the deployed function and make the one exact behavior change.
-- The guard deliberately fails if the deployed body is neither the known old
-- body nor the already-hardened body.
-- ---------------------------------------------------------------------------

do $$
declare
  v_definition text;
  v_old text :=
    'coalesce(v_item->>''status'',''resolved''),v_answer_id,';
  v_new text :=
    'coalesce(v_item->>''status'',''proposed''),v_answer_id,';
begin
  select pg_get_functiondef(p.oid)
  into strict v_definition
  from pg_proc p
  where p.oid =
    'public.er_commit_turn(uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb)'::regprocedure;

  if strpos(v_definition,v_old) > 0 then
    execute replace(v_definition,v_old,v_new);
  elsif strpos(v_definition,v_new) = 0 then
    raise exception
      'er_commit_turn body does not match the audited or hardened definition';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Missing foreign-key indexes. Creates an index only when no valid,
-- non-partial index already begins with the FK child-column sequence.
-- Covers auth.users FKs and composite org_id/x_id FKs.
-- ---------------------------------------------------------------------------

do $$
declare
  r record;
  v_index_name text;
begin
  for r in
    select
      c.oid,
      c.conname,
      n.nspname,
      rel.relname,
      (
        select string_agg(format('%I',a.attname),',' order by u.ord)
        from unnest(c.conkey) with ordinality u(attnum,ord)
        join pg_attribute a
          on a.attrelid = c.conrelid
         and a.attnum = u.attnum
      ) as columns_sql
    from pg_constraint c
    join pg_class rel
      on rel.oid = c.conrelid
    join pg_namespace n
      on n.oid = rel.relnamespace
    where c.contype = 'f'
      and n.nspname = 'public'
      and rel.relname like 'er\_%' escape '\'
      and not exists (
        select 1
        from pg_index i
        where i.indrelid = c.conrelid
          and i.indisvalid
          and i.indisready
          and i.indpred is null
          and i.indnkeyatts >= cardinality(c.conkey)
          and not exists (
            select 1
            from generate_subscripts(c.conkey,1) g
            where i.indkey[g - 1] is distinct from c.conkey[g]
          )
      )
  loop
    v_index_name :=
      left(r.conname,54) || '_' || substr(md5(r.conname),1,8);

    execute format(
      'create index if not exists %I on %I.%I (%s)',
      v_index_name,
      r.nspname,
      r.relname,
      r.columns_sql
    );
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- Function privileges.
-- ---------------------------------------------------------------------------

revoke all on function public.er_accept_invite(text)
  from public,anon,authenticated;
revoke all on function public.er_share_link_read(text,text,text)
  from public,anon,authenticated;
revoke all on function public.er_demo_read(text)
  from public,anon,authenticated;
revoke all on function public.er_append_assistant_question(
  uuid,uuid,text,text,text,jsonb
) from public,anon,authenticated;
revoke all on function public.er_resolve_conflict(uuid,uuid,text)
  from public,anon,authenticated;
revoke all on function public.er_store_analysis_bundle(
  uuid,jsonb,jsonb,jsonb,jsonb
) from public,anon,authenticated;
revoke all on function public.er_record_ai_call(
  uuid,uuid,text,text,text,text,integer,integer,numeric,integer,text,text
) from public,anon,authenticated;
revoke all on function public.er_append_event(
  uuid,text,text,uuid,jsonb
) from public,anon,authenticated;

grant execute on function public.er_accept_invite(text)
  to authenticated;
grant execute on function public.er_share_link_read(text,text,text)
  to anon,authenticated;
grant execute on function public.er_demo_read(text)
  to anon,authenticated;
grant execute on function public.er_append_assistant_question(
  uuid,uuid,text,text,text,jsonb
) to authenticated;
grant execute on function public.er_resolve_conflict(uuid,uuid,text)
  to authenticated;
grant execute on function public.er_store_analysis_bundle(
  uuid,jsonb,jsonb,jsonb,jsonb
) to authenticated;
grant execute on function public.er_record_ai_call(
  uuid,uuid,text,text,text,text,integer,integer,numeric,integer,text,text
) to authenticated;
grant execute on function public.er_append_event(
  uuid,text,text,uuid,jsonb
) to authenticated;

commit;
```

Protected write routing:

- User answer, observations, evidence, facts, conflicts, turn, `turn.committed` event → existing `er_commit_turn`.
- Assistant question and question ledger → new `er_append_assistant_question`.
- Conflict/observation/fact resolution → new `er_resolve_conflict`.
- Snapshots, projections and score records → new `er_store_analysis_bundle`.
- AI cost/provenance rows → new `er_record_ai_call`.
- Non-reserved feature events → new `er_append_event`.
- Share-access audit → `er_share_link_read`.
- `ErShareLinkReadResult` must become a success/denial union because denied reads now return `{ok:false,error:'share_link_unavailable'}` without rolling back.
- Demo RPC types must remove fields no longer projected: add-back notes/document IDs/timestamps; debt lender/notes/timestamps; valuation asking price/assumptions/snapshot/timestamp; work-item assignee/source/timestamps.

## B. Reconciliation

### Mismatched contract keys

All 19 frozen source keys exist with compatible kinds/cardinality/subjects. Of the 36 “direct fact” keys, only these exist exactly:

- `owner.hours_per_week`
- `revenue.recurring_pct`
- `revenue.contracted_pct`

The other 33 mismatches are:

```text
owner.exclusive_critical_process_count -> owner.task.criticality + owner.task.delegable_today
owner.owner_only_decision_pct -> owner.task.hours_per_week + owner.task.delegable_today
owner.relationship_owned_revenue_pct -> owner.customer_relationships_pct_revenue

financial.monthly_close_days -> NO COMPATIBLE KEY; add financials.monthly_close_days
financial.statement_completeness_pct -> financials.tax_returns_available_years + financials.interim_current_through
financial.clean_reconciled_years -> financials.tax_returns_available_years + financials.pl_ties_to_tax_return
financial.addback_documented_pct -> NO COMPATIBLE FACT KEY; derive from er_addback evidence/advisor fields
financial.book_tax_variance_pct -> financials.pl_ties_to_tax_return (enum, not a percentage)

revenue.gross_retention_pct -> customers.revenue_retention_pct
revenue.monthly_cv -> business.revenue.monthly
revenue.gross_margin_cv -> NO COMPATIBLE TIME-SERIES KEY; revenue.stream.gross_margin_pct is cross-sectional

customer.top1_revenue_pct -> customers.top1_revenue_pct
customer.top3_revenue_pct -> customers.top3_revenue_pct
customer.revenue_hhi -> customer.revenue.ttm
customer.transferable_contract_revenue_pct -> customer.revenue.ttm + customer.contract_in_place + customer.contract_assignable

team.key_roles_with_backup_pct -> NO COMPATIBLE KEY; taxonomy has no role-backup relationship
team.manager_unattended_days -> owner.longest_consecutive_days_away_12m
team.high_retention_risk_count -> employee.is_key_person + employee.expected_to_stay_post_close
team.voluntary_turnover_pct -> people.turnover_rate_annual
team.median_tenure_years -> employee.tenure_years

documentation.critical_sop_coverage_pct -> ops.sop_coverage_pct
documentation.tested_sop_pct -> NO COMPATIBLE KEY; taxonomy does not record SOP testing
documentation.system_transfer_plan_pct -> system.is_business_critical + system.access_transfer_procedure_documented
documentation.current_within_12m_pct -> ops.core_process.documented

growth.revenue_cagr_3y_pct -> business.revenue.annual
growth.qualified_pipeline_to_revenue_pct -> sales.pipeline_value + business.revenue.ttm
growth.lead_source_hhi -> sales.lead_source_mix
growth.validated_initiative_pct -> NO COMPATIBLE KEY; taxonomy has no initiative fact family

legal.assignability_known_pct -> customer.contract_assignable + supplier.contract_assignable + lease.assignability + license.transferability
legal.permits_insurance_current_pct -> license.expiration_date + insurance.policy_type
legal.open_material_matter_count -> legal.litigation_open_count
legal.unresolved_lien_count -> legal.liens_or_judgments_outstanding (boolean, not count)
legal.ip_employee_assignment_pct -> NO COMPATIBLE KEY; employee.has_written_agreement is not an IP-assignment fact
```

The correction is to stop calling the 36 derived outputs “fact keys.” Keep them as `SCORE_METRIC_KEYS`, produced by projections. Freeze these 55 actual taxonomy inputs as `SCORE_INPUT_FACT_KEYS`:

```text
owner.hours_per_week
owner.longest_consecutive_days_away_12m
owner.task.hours_per_week
owner.task.criticality
owner.task.delegable_today
owner.task.documented
owner.performs_sales_pct
owner.customer_relationships_pct_revenue
owner.is_sole_licensed_professional
owner.decision_authority_delegated

financials.tax_returns_available_years
financials.pl_ties_to_tax_return
financials.interim_current_through
financials.statement_basis
financials.prepared_by
addback.total
business.revenue.ttm
business.revenue.annual
business.gross_margin_pct
business.net_income.ttm

revenue.recurring_pct
revenue.contracted_pct
customers.revenue_retention_pct
business.revenue.monthly
revenue.stream.gross_margin_pct
customer.revenue.ttm
customer.contract_in_place
customer.contract_assignable
customer.relationship_owner_person
customers.top1_revenue_pct
customers.top3_revenue_pct

employee.is_key_person
employee.expected_to_stay_post_close
employee.tenure_years
people.turnover_rate_annual
employee.role
employee.holds_required_license
employee.has_written_agreement

ops.core_process.documented
ops.sop_coverage_pct
system.is_business_critical
system.access_transfer_procedure_documented
system.transferable_at_close
system.data_export_available

sales.pipeline_value
sales.lead_source_mix
business.revenue.trend_direction

legal.contracts_change_of_control_pct
supplier.contract_assignable
lease.assignability
license.transferability
license.expiration_date
insurance.policy_type
legal.litigation_open_count
legal.liens_or_judgments_outstanding
```

Five score metrics remain unavailable until taxonomy adds exact inputs:

```text
financials.monthly_close_days
financials.gross_margin.monthly
ops.sop.tested_within_12m
initiative.validation_state
employee.ip_assignment_signed
```

`legal.liens_or_judgments_outstanding` should also be changed or supplemented with a count key if the count-based band remains frozen.

### Cascade score check

The fixture’s composite remains plausibly near 58, but its stated pillar scores are not reproducible from the frozen bands.

- Owner dependency, weight 20: `owner.hours_per_week = 55` scores 0. Assuming four exclusive critical processes scores 25, owner-only decisions around 50% scores 50, and relationship-owned revenue at 40.5% scores 50. Pillar result is `30.0`, not 31. The fixture does not explicitly freeze `owner_only_decision_pct`, so even 30 depends on an assumption.

- Financial hygiene, weight 15: all five metrics have equal weight and band points in increments of 25, so the pillar can only be a multiple of 5. A score of 62 is mathematically impossible. The fixture also does not state monthly-close days, statement completeness, documented-add-back percentage, or book/tax variance in the score’s required forms. Freeze explicit values and use 60 or 65.

- Revenue quality, weight 15: 82.1% recurring scores 100. The fixture does not freeze contracted percentage, gross retention, trend-adjusted 24-month monthly CV, or gross-margin CV. The raw monthly CV is 0.31 and scores 50. The narrative score of 88 is therefore not reproducible; a defensible result is likely 80–90 after the four missing values are frozen.

- Customer concentration, weight 12: top one at 14.0% scores 75; top three at 28.3% scores 75; the stated commercial HHI of 0.041 equals 410 on the score’s 0–10,000 scale and scores 100. Those three metrics alone contribute 72.5 points before the transferable-contract metric. Therefore 65 is impossible; the final pillar must be 72.5–82.5 depending on transferable contracted revenue.

Using owner 30, financial 60–65, revenue approximately 85, customer 72.5, and the fixture’s other four scores under the frozen 20/15/15/12/12/12/8/6 weights gives approximately 57.7–58.5. Keep the banding; correct the fixture’s individual pillar values and freeze every direct metric input. Also change the fixture weights from documentation/legal `10/8` to the frozen `12/6`.

### Columns/schema structures missing from 0001

- `er_fact_definition`: `taxonomy_version`, `cardinality`, `subject_entity_kind`, `buyer_reason`, `deprecated_at`, and `superseded_by`.
- `er_fact_definition.sensitivity`: taxonomy uses `public/confidential/restricted`; 0001 only accepted `normal/restricted`. The SQL above fixes the check.
- `er_fact_definition.data_type`: taxonomy uses `text`, `json`, and `entity_ref`; 0001 expects `string`, `object/array`, and has no entity-reference type. The seed needs an explicit mapping or the check must expand.
- Coverage requirements need multiple required fact keys. A single `fact_definition_id` cannot represent most of the 88 rows. Add `required_fact_keys text[]` or a normalized `er_coverage_requirement_fact` join table.
- `er_coverage_requirement`: missing `taxonomy_version`, `label`, `applicability_rule`, `buyer_reason`, deprecation fields.
- Time-series facts cannot work with `er_fact_one_current_uq(org_id,entity_id,fact_definition_id)`. `business.revenue.monthly` and `business.revenue.annual` require a period key in the uniqueness constraint.
- Derived facts need plural provenance. `derived_from_observation_id` supports one observation, not multiple component facts. Add `er_fact_dependency(fact_id,source_fact_id)`.
- Taxonomy’s first-class unknown value and reason are not representable by typed, non-null `er_fact.value`. Add `is_unknown` and `unknown_reason`, or a dedicated value envelope.
- Taxonomy subjects require entity kinds absent from `er_entity`: at least `license`, `insurance_policy`, and `debt`.
- Fixture line-level P&L data has no structured table. `er_financial_period` stores only aggregates; line items otherwise become unvalidated JSON/facts.
- Taxonomy says money facts are cents, while fixture and SQL numeric money tables use dollars. Freeze one convention before seeding.

## C. Ten worker-brief instructions

1. Agent will import the current 55 keys as canonical. Tell it: “Replace `DIRECT_SCORE_FACT_KEYS` with separate projection-only `SCORE_METRIC_KEYS`; extraction and snapshots may emit only the corrected taxonomy-backed `SCORE_INPUT_FACT_KEYS`.”

2. Agent will guess missing Cascade score inputs to reproduce 58. Tell it: “Do not tune calculations to the headline. Add explicit fixture values for every metric, run the real bands, and regenerate the headline and pillar rows from projection output.”

3. Agent will deep-import feature internals during parallel work. Tell it: “Cross-feature imports must use the owning feature’s `index.ts`; report missing exports in `INTEGRATION_NOTES.md` and let the integrator change shared barrels.”

4. Agent will use Next 15-era synchronous APIs or create middleware. Tell it: “This is Next 16: await `cookies()`, `headers()`, `params`, and `searchParams`; use root `proxy.ts`; do not create `middleware.ts`; route modules export only HTTP methods and segment configuration.”

5. Agent will apply Tailwind v3 patterns. Tell it: “Use Tailwind 4.3 utilities and the existing PostCSS setup; do not create `tailwind.config.*`, do not use `@tailwind base/components/utilities`, and do not add CSS-in-JS or dependencies.”

6. Agent will turn whole routes into client components to make React state easier. Tell it: “React 19 Server Components are the default. Put `'use client'` only at the smallest interactive boundary; pass serializable props; never read request auth or Supabase server clients in a client component.”

7. Agent will use stale AI SDK examples. Tell it: “Use AI SDK 7 only: `instructions`, `output`, `result.stream`, `onEnd`, UI-message `parts`, and locally controlled `useChat` input state. AI routes are Node runtime with `maxDuration = 60`.”

8. Agent will bypass RPCs or construct privileged Supabase clients. Tell it: “Use only the supplied request-scoped server/browser clients. No service role. Anonymous reads use `er_demo_read`/`er_share_link_read`; provenance writes use the named hardening RPCs; handle denied share reads as returned data.”

9. Agents will finish independently and someone will copy files together manually. Tell the integrator: “Wait for every package’s `INTEGRATION_NOTES.md`; merge once in dependency order—contracts/migrations, fixture/projections, feature barrels, routes/navigation—then repair only centrally owned files. Search for deep imports, duplicate routes, duplicate exports, TODOs, and alternate Supabase clients before building.”

10. The final check will stop at `next build`. Tell the verifier: “Apply 0001+0002 twice to a clean PG15+ database; run RLS tests for anon, owner, collaborator, advisor, and unconfirmed invitee; test five wrong share passcodes, persisted denied logs, lock expiry, and successful reset; seed Cascade through canonical records; run typecheck and production build; exercise every route with empty, partial, and full data; run with `AI_ENABLED=false`; then test one real streamed interview turn, conflict resolution, score traceability, share view, and print route end-to-end.”

The workspace was mounted read-only, so I could not create the migration file; the SQL above is the complete file content.