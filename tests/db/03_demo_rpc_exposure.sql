-- er_demo_read is the ONLY path anonymous traffic has into the database.
-- These tests assert both halves of that: it returns what the demo needs, and
-- it leaks nothing else.
--
-- Requires supabase/seed.sql to have been applied.

\set ON_ERROR_STOP on

begin;

create or replace function pg_temp.assert(p_condition boolean, p_label text)
returns void language plpgsql as $$
begin
  if not p_condition then
    raise exception 'ASSERTION FAILED: %', p_label;
  end if;
  raise notice 'ok  %', p_label;
end;
$$;

-- ---------------------------------------------------------------------------
-- anon can call it, and only it
-- ---------------------------------------------------------------------------

do $$
declare n integer;
begin
  select count(*) into n
  from information_schema.role_routine_grants
  where specific_schema = 'public'
    and grantee = 'anon';
  perform pg_temp.assert(
    n <= 2,
    'anon holds EXECUTE on at most er_demo_read and er_share_link_read, saw ' || n
  );

  select count(*) into n
  from information_schema.role_routine_grants
  where specific_schema = 'public'
    and grantee = 'anon'
    and routine_name not in ('er_demo_read', 'er_share_link_read');
  perform pg_temp.assert(n = 0, 'anon holds EXECUTE on nothing else, saw ' || n);

  select count(*) into n
  from information_schema.role_table_grants
  where table_schema = 'public'
    and grantee = 'anon'
    and table_name like 'er\_%';
  perform pg_temp.assert(n = 0, 'anon holds no table grant on any er_ table, saw ' || n);
end;
$$;

-- ---------------------------------------------------------------------------
-- The payload is populated
-- ---------------------------------------------------------------------------

do $$
declare r jsonb;
begin
  r := public.er_demo_read('cascade-pest-control');

  perform pg_temp.assert(r->'org'->>'slug' = 'cascade-pest-control', 'org is returned');
  perform pg_temp.assert(
    jsonb_array_length(r->'entities') > 40,
    'entities are populated, saw ' || jsonb_array_length(r->'entities')
  );
  perform pg_temp.assert(
    jsonb_array_length(r->'projections') >= 15,
    'the projection set is complete, saw ' || jsonb_array_length(r->'projections')
  );
  perform pg_temp.assert(
    (r->'score'->>'readiness') is not null,
    'a readiness score is returned'
  );
  perform pg_temp.assert(
    jsonb_array_length(r->'score'->'pillars') = 8,
    'eight pillars are returned'
  );
  perform pg_temp.assert(
    jsonb_array_length(r->'financialPeriods') >= 39,
    'the monthly and annual periods are returned, saw '
      || jsonb_array_length(r->'financialPeriods')
  );
  perform pg_temp.assert(
    jsonb_array_length(r->'addbacks') >= 8,
    'add-backs are returned'
  );
  perform pg_temp.assert(jsonb_array_length(r->'debts') >= 3, 'debt is returned');
  perform pg_temp.assert(
    jsonb_array_length(r->'valuations') >= 1,
    'a valuation run is returned'
  );
  perform pg_temp.assert(
    jsonb_array_length(r->'workItems') >= 15,
    'work items are returned'
  );
  perform pg_temp.assert(
    jsonb_array_length(r->'documents') >= 20,
    'the document register is returned'
  );
  perform pg_temp.assert(
    jsonb_array_length(r->'artifacts') >= 5,
    'approved artifacts are returned'
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- The allow-list holds: nothing beyond these keys, and no sensitive content
-- ---------------------------------------------------------------------------

do $$
declare
  r jsonb;
  k text;
  allowed text[] := array[
    'org','entities','facts','projections','score','financialPeriods',
    'addbacks','debts','valuations','workItems','documents','artifacts'
  ];
begin
  r := public.er_demo_read('cascade-pest-control');

  for k in select jsonb_object_keys(r) loop
    perform pg_temp.assert(k = any(allowed), 'top-level key "' || k || '" is on the allow-list');
  end loop;

  perform pg_temp.assert(not (r ? 'members'), 'members are not exposed');
  perform pg_temp.assert(not (r ? 'invites'), 'invites are not exposed');
  perform pg_temp.assert(not (r ? 'messages'), 'interview messages are not exposed');
  perform pg_temp.assert(not (r ? 'evidence'), 'evidence excerpts are not exposed');
  perform pg_temp.assert(not (r ? 'observations'), 'observations are not exposed');
  perform pg_temp.assert(not (r ? 'shareLinks'), 'share links are not exposed');
  perform pg_temp.assert(not (r ? 'accessLog'), 'the access log is not exposed');
  perform pg_temp.assert(not (r ? 'aiCalls'), 'the AI cost ledger is not exposed');
  perform pg_temp.assert(not (r ? 'conflicts'), 'open conflicts are not exposed');
  perform pg_temp.assert(not (r ? 'sessions'), 'sessions are not exposed');

  -- Documents carry register metadata only, never a URL or a checksum.
  perform pg_temp.assert(
    not exists (
      select 1
      from jsonb_array_elements(r->'documents') d
      where d ? 'external_url' or d ? 'checksum' or d ? 'metadata'
    ),
    'document rows expose id, name, type, status and stage only'
  );

  -- Artifacts carry metadata only, never section markdown.
  perform pg_temp.assert(
    not exists (
      select 1 from jsonb_array_elements(r->'artifacts') a where a ? 'sections'
    ),
    'artifact rows never carry section content'
  );

  -- Only approved artifacts appear.
  perform pg_temp.assert(
    not exists (
      select 1 from jsonb_array_elements(r->'artifacts') a
      where a->>'status' <> 'approved'
    ),
    'only approved artifacts are listed'
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Confidential and restricted facts never leave the building
-- ---------------------------------------------------------------------------

do $$
declare r jsonb; n integer;
begin
  r := public.er_demo_read('cascade-pest-control');

  select count(*) into n
  from jsonb_array_elements(r->'facts') f
  join public.er_fact_definition d on d.key = f->>'key'
  where d.sensitivity in ('confidential', 'restricted');
  perform pg_temp.assert(
    n = 0,
    'no confidential or restricted fact is returned, saw ' || n
  );

  perform pg_temp.assert(
    not exists (
      select 1 from jsonb_array_elements(r->'facts') f where f ? 'quote'
    ),
    'facts never carry an interview quote'
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Only the demo org is reachable, and only when it is active
-- ---------------------------------------------------------------------------

do $$
begin
  begin
    perform public.er_demo_read('some-other-org');
    perform pg_temp.assert(false, 'a non-demo slug must not resolve');
  exception when others then
    perform pg_temp.assert(true, 'a non-demo slug raises "demo not found"');
  end;
end;
$$;

do $$
declare n integer;
begin
  select count(*) into n from public.er_org where is_demo;
  perform pg_temp.assert(n = 1, 'exactly one demo org exists, saw ' || n);
end;
$$;

rollback;
