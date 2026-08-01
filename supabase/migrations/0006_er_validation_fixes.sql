-- ===========================================================================
-- 0006_er_validation_fixes
-- ===========================================================================
-- Three defects found while wiring the intake wizard against 0001-0005:
--
--   1. er_json_matches predates the 0003 data_type widening. 0003 grew
--      er_fact_definition_data_type_check to the taxonomy vocabulary
--      (text, number, money, percentage, boolean, date, enum, json,
--      entity_ref) while keeping the legacy names (string, integer, percent,
--      object, array) accepted. er_json_matches still only understood the
--      legacy set, so text / percentage / json / entity_ref fell through to
--      `else false` and every value for those types was rejected. That is
--      7 of the 27 intake fact keys, including every customer-concentration
--      and recurring-revenue percentage. Rewritten below to cover the full
--      14-name vocabulary.
--
--   2. er_invite had a SELECT policy and column-level SELECT grants (minus
--      token_hash) but no UPDATE grant and no UPDATE policy, so invite
--      revocation updated zero rows and reported success. Fixed with a
--      narrow SECURITY DEFINER RPC rather than a policy - see the rationale
--      block above er_revoke_invite.
--
--   3. er_commit_turn's p_observations loop validated data_type AND
--      enum_values; the p_facts loop validated only data_type. An
--      out-of-vocabulary enum could therefore be written straight into
--      er_fact. The facts path now runs the same enum check.
--
-- Security posture is preserved verbatim: every function keeps
-- security definer (except er_json_matches, which stays a plain immutable
-- SQL function) and set search_path = '', every relation stays fully
-- qualified, anon gains nothing, and no policy is widened. Re-runnable.
-- ===========================================================================


-- ---------------------------------------------------------------------------
-- 1. er_json_matches: validate the full 0003 data_type vocabulary.
-- ---------------------------------------------------------------------------
--
-- Mapping (canonical name -> legacy alias kept for the names the 0003 check
-- constraint still accepts):
--
--   text        (string)   JSON string
--   number                 JSON number, finite
--   money                  JSON number, finite; dollars, not cents
--   percentage  (percent)  JSON number, finite, 0-100 scale
--   integer                JSON number, finite, no fractional part (legacy)
--   boolean                JSON boolean
--   date                   JSON string, a real calendar YYYY-MM-DD date
--   enum                   JSON string; enum_values membership is a separate
--                          check, made by the caller (er_commit_turn), because
--                          this function does not see the definition row
--   entity_ref             JSON string in canonical hyphenated uuid form
--   json        (object)   JSON object
--   array                  JSON array
--
-- Implementation notes:
--   * Nested CASE, not `jsonb_typeof(...) = 'x' and <cast>`. AND is not a
--     guaranteed short-circuit in SQL, so the 0001 shape could in principle
--     evaluate a cast against the wrong jsonb type. CASE arms are evaluated
--     in order and unreached arms are not evaluated, so the casts below are
--     only ever reached once the jsonb type is known to be right.
--   * The date arm validates the calendar, not just the shape:
--     '2025-02-30' and '2025-13-01' are rejected. It does this with integer
--     arithmetic rather than ::date, because ::date is STABLE (DateStyle
--     dependent) and raises on a bad date instead of returning false -
--     neither is acceptable inside an IMMUTABLE predicate.
--   * The NaN / Infinity guards are defensive. PostgreSQL currently refuses
--     to build a jsonb number from a non-finite float or numeric, so the
--     arms should be unreachable; they cost nothing and mean the predicate
--     stays correct if that ever changes.
--   * entity_ref accepts the canonical 8-4-4-4-12 hyphenated form only.
--     Deliberately stricter than ::uuid, which also accepts brace-wrapped
--     and unhyphenated spellings that no client of this schema emits, and
--     which raises rather than returning false on bad input.

create or replace function public.er_json_matches(
  p_value jsonb,
  p_type text
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_value is null then false

    -- Free text, and enum whose membership er_commit_turn checks separately.
    when p_type in ('text','string','enum') then
      jsonb_typeof(p_value) = 'string'

    when p_type = 'boolean' then
      jsonb_typeof(p_value) = 'boolean'

    when p_type in ('json','object') then
      jsonb_typeof(p_value) = 'object'

    when p_type = 'array' then
      jsonb_typeof(p_value) = 'array'

    when p_type = 'entity_ref' then
      case
        when jsonb_typeof(p_value) <> 'string' then false
        else (p_value #>> '{}') ~
          '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
      end

    when p_type = 'date' then
      case
        when jsonb_typeof(p_value) <> 'string' then false
        when (p_value #>> '{}') !~ '^\d{4}-\d{2}-\d{2}$' then false
        else (
          select q.y between 1 and 9999
             and q.m between 1 and 12
             and q.d between 1 and case q.m
                   when 2 then
                     case when (q.y % 4 = 0 and q.y % 100 <> 0)
                            or q.y % 400 = 0
                          then 29 else 28 end
                   when 4 then 30
                   when 6 then 30
                   when 9 then 30
                   when 11 then 30
                   else 31
                 end
          from (
            select substr(p_value #>> '{}',1,4)::int as y,
                   substr(p_value #>> '{}',6,2)::int as m,
                   substr(p_value #>> '{}',9,2)::int as d
          ) q
        )
      end

    when p_type in ('number','money','percentage','percent','integer') then
      case
        when jsonb_typeof(p_value) <> 'number' then false
        else (
          select case
            when q.n = 'NaN'::numeric then false
            when q.n = 'Infinity'::numeric then false
            when q.n = '-Infinity'::numeric then false
            when p_type in ('percentage','percent') then q.n between 0 and 100
            when p_type = 'integer' then mod(q.n,1) = 0
            else true
          end
          from (select (p_value #>> '{}')::numeric as n) q
        )
      end

    else false
  end;
$$;

comment on function public.er_json_matches(jsonb,text) is
  'Shape predicate for a fact/observation value against er_fact_definition.data_type. Covers the full 0003 vocabulary: text/string, number, money (dollars), percentage/percent (0-100), integer, boolean, date (real calendar YYYY-MM-DD), enum (string; enum_values membership is checked by the caller), entity_ref (canonical hyphenated uuid string), json/object, array. Unknown type names return false. IMMUTABLE and total - never raises.';

-- Unchanged posture: callable only from the security-definer RPCs, which run
-- as the owner. Re-asserted so this migration is self-contained.
revoke all on function public.er_json_matches(jsonb,text)
  from public, anon, authenticated;


-- ---------------------------------------------------------------------------
-- 2. er_commit_turn: enum_values check on the p_facts path.
-- ---------------------------------------------------------------------------
-- Identical body to 0005 except for the enum_values block added after the
-- er_json_matches call in the facts loop, mirroring the observations loop.
-- Signature is unchanged, so the 0001 grant survives CREATE OR REPLACE; it is
-- re-asserted at the end regardless.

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
  v_fact_id uuid;
  v_period_key text;
  v_is_unknown boolean;
  v_unknown_reason text;
  v_derived_from jsonb;
  v_dep jsonb;
  v_source_fact_id uuid;
  v_relation text;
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
      coalesce(v_item->>'status','proposed'),v_answer_id,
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
    v_fact_id := coalesce((v_item->>'id')::uuid,gen_random_uuid());
    v_entity_id := (v_item->>'entity_id')::uuid;
    v_value := v_item->'value';

    -- 0003: the period is part of er_fact_one_current_uq. Default 'current'
    -- keeps every point-in-time fact behaving exactly as before.
    v_period_key := coalesce(nullif(btrim(v_item->>'period_key'),''),'current');

    -- 0003: an unknown carries a reason and no value; a known fact carries a
    -- value and no reason. er_fact_value_presence_check enforces the pair.
    v_is_unknown := coalesce((v_item->>'is_unknown')::boolean,false);

    select * into strict v_definition
    from public.er_fact_definition
    where id = (v_item->>'fact_definition_id')::uuid and active;

    if not exists (
      select 1 from public.er_entity
      where org_id = p_org_id and id = v_entity_id
    ) then
      raise exception 'fact entity is outside org';
    end if;

    if v_is_unknown then
      v_unknown_reason := nullif(btrim(v_item->>'unknown_reason'),'');
      if v_unknown_reason is null then
        raise exception 'unknown fact % requires unknown_reason',
          v_definition.key;
      end if;
      if v_value is not null and jsonb_typeof(v_value) <> 'null' then
        raise exception 'unknown fact % must not carry a value',
          v_definition.key;
      end if;
      v_value := null;
    else
      v_unknown_reason := null;
      if v_value is null or jsonb_typeof(v_value) = 'null' then
        raise exception
          'fact % requires a value, or is_unknown with unknown_reason',
          v_definition.key;
      end if;
      if not public.er_json_matches(v_value,v_definition.data_type) then
        raise exception 'invalid value for fact %',v_definition.key;
      end if;

      -- 0006: the observations loop above has always checked enum_values;
      -- this loop checked only data_type, so an out-of-vocabulary enum could
      -- be written straight into er_fact. Same check, same wording.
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

    update public.er_fact
    set status = 'superseded',superseded_at = now()
    where org_id = p_org_id
      and entity_id = v_entity_id
      and fact_definition_id = v_definition.id
      and period_key = v_period_key
      and status = 'current';

    insert into public.er_fact(
      id,org_id,entity_id,fact_definition_id,value,status,
      evidence_grade,confidence,derived_from_observation_id,
      as_of_date,created_by,period_key,is_unknown,unknown_reason
    )
    values (
      v_fact_id,
      p_org_id,v_entity_id,v_definition.id,v_value,'current',
      coalesce(v_item->>'evidence_grade','owner_stated'),
      coalesce((v_item->>'confidence')::numeric,0.7),
      (v_item->>'observation_id')::uuid,
      (v_item->>'as_of_date')::date,auth.uid(),
      v_period_key,v_is_unknown,v_unknown_reason
    );

    -- Provenance edges for derived facts (SDE, concentration, seasonality).
    -- er_fact_dependency is append-only like its peers, so this RPC is its
    -- only writer.
    v_derived_from := v_item->'derived_from';

    if v_derived_from is not null
       and jsonb_typeof(v_derived_from) <> 'null'
       and jsonb_typeof(v_derived_from) <> 'array'
    then
      raise exception 'derived_from must be an array for fact %',
        v_definition.key;
    end if;

    for v_dep in
      select value from jsonb_array_elements(
        case when jsonb_typeof(v_derived_from) = 'array'
             then v_derived_from else '[]'::jsonb end
      )
    loop
      if jsonb_typeof(v_dep) = 'string' then
        v_source_fact_id := (v_dep #>> '{}')::uuid;
        v_relation := 'input';
      elsif jsonb_typeof(v_dep) = 'object' then
        v_source_fact_id := (v_dep->>'source_fact_id')::uuid;
        v_relation := coalesce(nullif(btrim(v_dep->>'relation'),''),'input');
      else
        raise exception
          'derived_from entries must be a fact id string or an object';
      end if;

      if v_source_fact_id is null then
        raise exception 'derived_from entry is missing source_fact_id';
      end if;

      if v_source_fact_id = v_fact_id then
        raise exception 'a fact cannot be derived from itself';
      end if;

      if v_relation not in ('input','component','corroborates','overrides')
      then
        raise exception 'invalid dependency relation %',v_relation;
      end if;

      if not exists (
        select 1 from public.er_fact f
        where f.org_id = p_org_id and f.id = v_source_fact_id
      ) then
        raise exception 'derived_from source fact is outside org';
      end if;

      insert into public.er_fact_dependency(
        org_id,fact_id,source_fact_id,relation,note
      )
      values (
        p_org_id,v_fact_id,v_source_fact_id,v_relation,
        case when jsonb_typeof(v_dep) = 'object'
             then v_dep->>'note' else null end
      )
      on conflict (org_id,fact_id,source_fact_id) do nothing;
    end loop;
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

comment on function public.er_commit_turn(
  uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb
) is
  'Sole writer for er_message(user), er_observation, er_evidence, er_fact, er_fact_dependency, er_conflict and er_turn. Both the observation and the fact path validate value shape against er_fact_definition.data_type via er_json_matches AND, for enum definitions, membership in enum_values. Fact payload keys: entity_id (uuid, required), fact_definition_id (uuid, required), value (jsonb, required unless is_unknown), period_key (text, default "current", part of the current-fact uniqueness key), is_unknown (boolean, default false), unknown_reason (text, required when is_unknown), derived_from (array of source fact id strings or {source_fact_id, relation, note} objects), id, observation_id, evidence_grade, confidence, as_of_date.';

revoke all on function public.er_commit_turn(
  uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb
) from public,anon,authenticated;
grant execute on function public.er_commit_turn(
  uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb
) to authenticated;


-- ---------------------------------------------------------------------------
-- 3. er_revoke_invite: the missing writer for invite revocation.
-- ---------------------------------------------------------------------------
-- Why an RPC and not an UPDATE policy.
--
-- er_invite is already RPC-only on the write side: it has no INSERT policy
-- and no INSERT grant, because er_create_invite (security definer) is its
-- only writer, and er_accept_invite is the only thing that moves an invite to
-- 'accepted'. Adding a table policy would make revocation the one invite
-- mutation reachable by direct PostgREST DML, which is a wider hole than the
-- feature needs and diverges from the pattern the rest of the table follows:
--
--   * A policy needs a matching `grant update (status)` to authenticated.
--     Column grants are the only thing keeping token_hash out of
--     authenticated's reach today; adding a second, differently-shaped column
--     grant to the same table is exactly where that invariant gets lost on a
--     future edit.
--   * A policy cannot express "pending -> revoked and nothing else" as
--     cleanly as it appears to. USING/WITH CHECK can pin the old and new
--     status, but they cannot record who revoked what: er_event is
--     append-only and unwritable by authenticated, so a policy-based
--     revocation is silently unaudited.
--   * A policy leaves the update reachable with an arbitrary WHERE clause,
--     turning er_invite into a probe surface bounded only by RLS, whereas
--     the RPC takes an explicit (org_id, invite_id) pair.
--
-- So: no new grant on er_invite, no new policy on er_invite, and the RPC
-- below is the only path. token_hash stays unreadable and unwritable by
-- authenticated - it is not in the SELECT column grant, it is not touched by
-- this function, and it is not returned.
--
-- Signature: public.er_revoke_invite(p_org_id uuid, p_invite_id uuid)
--            returns jsonb  -- {invite_id, status, revoked}
-- `revoked` is true when this call performed the transition, false when the
-- invite was already revoked, which makes the RPC idempotent and safe for
-- retries.

create or replace function public.er_revoke_invite(
  p_org_id uuid,
  p_invite_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_email text;
  v_updated integer;
begin
  if not public.er_is_org_admin(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Membership-gated AND org-scoped: an invite id from another org is
  -- indistinguishable from one that does not exist.
  select i.status, i.email
  into v_status, v_email
  from public.er_invite i
  where i.id = p_invite_id
    and i.org_id = p_org_id
  for update;

  if not found then
    raise exception 'invite not found' using errcode = 'P0002';
  end if;

  if v_status = 'accepted' then
    raise exception 'accepted invite cannot be revoked';
  end if;

  if v_status = 'revoked' then
    return jsonb_build_object(
      'invite_id',p_invite_id,
      'status','revoked',
      'revoked',false
    );
  end if;

  update public.er_invite
  set status = 'revoked'
  where id = p_invite_id
    and org_id = p_org_id
    and status in ('pending','expired');

  get diagnostics v_updated = row_count;

  if v_updated <> 1 then
    raise exception 'invite revocation affected % rows',v_updated;
  end if;

  insert into public.er_event(
    org_id,event_type,actor_user_id,subject_type,subject_id,payload
  )
  values (
    p_org_id,'invite.revoked',auth.uid(),'invite',p_invite_id,
    jsonb_build_object('email',v_email,'previousStatus',v_status)
  );

  return jsonb_build_object(
    'invite_id',p_invite_id,
    'status','revoked',
    'revoked',true
  );
end;
$$;

comment on function public.er_revoke_invite(uuid,uuid) is
  'Sole writer for er_invite.status = revoked. Org-owner gated via er_is_org_admin, scoped to (org_id, invite_id). Moves pending or expired to revoked; accepted invites raise; an already-revoked invite returns revoked=false so the call is idempotent. Emits an invite.revoked er_event. Never reads, writes or returns token_hash. er_invite gains no UPDATE grant and no UPDATE policy - this function is the only path.';

revoke all on function public.er_revoke_invite(uuid,uuid)
  from public,anon,authenticated;
grant execute on function public.er_revoke_invite(uuid,uuid) to authenticated;

-- Belt and braces: assert that direct invite mutation stays closed. These are
-- no-ops against the current state and exist so a future `grant update` has
-- to be a deliberate, visible change rather than a drift.
revoke insert, update, delete, truncate on public.er_invite
  from authenticated, anon;
