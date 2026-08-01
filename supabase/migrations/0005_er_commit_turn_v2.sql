-- ===========================================================================
-- 0005_er_commit_turn_v2
-- ===========================================================================
-- Four defects found in the post-0004 audit:
--
--   1. er_commit_turn superseded facts on (org_id, entity_id,
--      fact_definition_id) only, while 0003 rebuilt er_fact_one_current_uq to
--      include period_key. Committing business.revenue.monthly for 2025-03
--      wrongly superseded 2025-02.
--   2. er_commit_turn could not record an unknown. 0003 made
--      is_unknown / unknown_reason first-class, but the RPC still demanded a
--      value that satisfied er_json_matches, so "I don't know" - a real answer
--      in this product - could not be persisted at all.
--   3. er_fact_dependency had no writer. Its peers are append-only through
--      er_commit_turn; dependency rows were left to ordinary authenticated
--      DML. er_commit_turn now emits them, and direct DML is revoked.
--   4. er_append_assistant_question's "matches the committed next intent"
--      guard put ORDER BY / LIMIT inside EXISTS, where both are inert. It
--      accepted an intent nominated by ANY prior turn instead of the most
--      recent one.
--
-- The er_commit_turn signature is UNCHANGED
-- (uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb) - every new capability
-- rides on new optional keys inside the p_facts array elements, so no
-- unaudited overload can exist and the existing grant carries over.
--
-- Security posture is preserved verbatim: security definer, set search_path =
-- '', fully-qualified relations, er_can_write_org gating, no anon grants.
-- ===========================================================================


-- ---------------------------------------------------------------------------
-- 1. er_commit_turn: period_key, unknowns, derived_from provenance.
-- ---------------------------------------------------------------------------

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
  'Sole writer for er_message(user), er_observation, er_evidence, er_fact, er_fact_dependency, er_conflict and er_turn. Fact payload keys: entity_id (uuid, required), fact_definition_id (uuid, required), value (jsonb, required unless is_unknown), period_key (text, default "current", part of the current-fact uniqueness key), is_unknown (boolean, default false), unknown_reason (text, required when is_unknown), derived_from (array of source fact id strings or {source_fact_id, relation, note} objects), id, observation_id, evidence_grade, confidence, as_of_date.';

-- Signature is unchanged, so the 0001 grant survives CREATE OR REPLACE.
-- Re-asserted here so this migration is self-contained and auditable.
revoke all on function public.er_commit_turn(
  uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb
) from public,anon,authenticated;
grant execute on function public.er_commit_turn(
  uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb
) to authenticated;


-- ---------------------------------------------------------------------------
-- 2. er_fact_dependency joins the append-only set.
-- SELECT policy and grant stay; direct writes are removed now that
-- er_commit_turn emits the rows.
-- ---------------------------------------------------------------------------

drop policy if exists er_fact_dependency_insert on public.er_fact_dependency;
drop policy if exists er_fact_dependency_update on public.er_fact_dependency;
drop policy if exists er_fact_dependency_delete on public.er_fact_dependency;

-- Exact parity with er_fact / er_observation / er_evidence / er_turn, which
-- hold SELECT and nothing else. A plain "revoke insert, update, delete" would
-- leave the TRUNCATE grant that Supabase's default privileges attached at
-- create time, and TRUNCATE bypasses row level security.
revoke all on public.er_fact_dependency from authenticated;
grant select on public.er_fact_dependency to authenticated;
revoke all on public.er_fact_dependency from anon;

comment on table public.er_fact_dependency is
  'Provenance edges: fact_id was derived from source_fact_id. Plural by design - a derived fact usually has several components. APPEND-ONLY: written exclusively by er_commit_turn via the derived_from key on a fact payload. authenticated holds SELECT only.';


-- ---------------------------------------------------------------------------
-- 3. er_append_assistant_question: compare against the LATEST turn.
-- ORDER BY / LIMIT are inert inside EXISTS, so the 0002 guard accepted an
-- intent nominated by any prior turn. Read the latest turn's next_intent_key
-- into a variable and compare it directly.
-- ---------------------------------------------------------------------------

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
  v_last_intent_key text;
  v_has_turn boolean;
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

  -- The most recent turn - and only that turn - nominates the next intent.
  select t.next_intent_key
  into v_last_intent_key
  from public.er_turn t
  where t.session_id = p_session_id
  order by t.ordinal desc
  limit 1;

  v_has_turn := found;

  if v_has_turn and v_last_intent_key is distinct from p_intent_key then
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

revoke all on function public.er_append_assistant_question(
  uuid,uuid,text,text,text,jsonb
) from public,anon,authenticated;
grant execute on function public.er_append_assistant_question(
  uuid,uuid,text,text,text,jsonb
) to authenticated;
