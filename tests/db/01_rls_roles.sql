-- RLS behaviour for every role that can reach the database.
--
--   anon                 sees nothing, not even the demo org
--   owner                reads and writes their own org
--   collaborator         reads and writes
--   advisor (read)       reads, cannot write
--   unconfirmed invitee  sees nothing until er_accept_invite runs
--
-- Run with: psql -v ON_ERROR_STOP=1 -f tests/db/01_rls_roles.sql
-- Everything happens inside one transaction and is rolled back.

\set ON_ERROR_STOP on

begin;

-- ---------------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------------

create or replace function pg_temp.assert(p_condition boolean, p_label text)
returns void language plpgsql as $$
begin
  if not p_condition then
    raise exception 'ASSERTION FAILED: %', p_label;
  end if;
  raise notice 'ok  %', p_label;
end;
$$;

create or replace function pg_temp.become(p_user uuid)
returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text,
    true
  );
end;
$$;

create or replace function pg_temp.become_anon()
returns void language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

create or replace function pg_temp.become_owner_role()
returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
end;
$$;

do $$
declare
  v_owner   uuid := '11111111-1111-4111-8111-111111111111';
  v_collab  uuid := '22222222-2222-4222-8222-222222222222';
  v_advisor uuid := '33333333-3333-4333-8333-333333333333';
  v_invitee uuid := '44444444-4444-4444-8444-444444444444';
  v_outside uuid := '55555555-5555-4555-8555-555555555555';
begin
  insert into auth.users (id, email, instance_id, aud, role)
  values
    (v_owner,   'owner@handover.test',   '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
    (v_collab,  'collab@handover.test',  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
    (v_advisor, 'advisor@handover.test', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
    (v_invitee, 'invitee@handover.test', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
    (v_outside, 'outside@handover.test', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated')
  on conflict (id) do nothing;
end;
$$;

-- A non-demo org owned by the test owner, plus an advisor firm.
insert into public.er_org (id, slug, name, kind, created_by)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'test-client-co', 'Test Client Co', 'business', '11111111-1111-4111-8111-111111111111'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'test-advisor-firm', 'Test Advisor Firm', 'advisor', '33333333-3333-4333-8333-333333333333');

insert into public.er_member (org_id, user_id, role)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'owner'),
  ('aaaaaaaa-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'collaborator'),
  ('aaaaaaaa-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'owner');

insert into public.er_advisor_link (org_id, advisor_org_id, access_level, status, created_by)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002', 'read', 'active', '11111111-1111-4111-8111-111111111111');

insert into public.er_entity (id, org_id, entity_type, name, external_key)
values ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'business', 'Test Client Co', 'biz.test');

-- A pending invite that has NOT been accepted.
insert into public.er_invite (org_id, email, role, token_hash, invited_by, expires_at)
values (
  'aaaaaaaa-0000-4000-8000-000000000001', 'invitee@handover.test', 'collaborator',
  extensions.digest('never-accepted-token', 'sha256'),
  '11111111-1111-4111-8111-111111111111', now() + interval '7 days'
);

-- ---------------------------------------------------------------------------
-- anon sees nothing
-- ---------------------------------------------------------------------------

do $$
declare n integer;
begin
  perform pg_temp.become_anon();

  begin
    select count(*) into n from public.er_org;
    perform pg_temp.assert(false, 'anon must not be able to select er_org');
  exception when insufficient_privilege then
    perform pg_temp.assert(true, 'anon has no SELECT grant on er_org');
  end;

  begin
    select count(*) into n from public.er_fact;
    perform pg_temp.assert(false, 'anon must not be able to select er_fact');
  exception when insufficient_privilege then
    perform pg_temp.assert(true, 'anon has no SELECT grant on er_fact');
  end;

  begin
    select count(*) into n from public.er_message;
    perform pg_temp.assert(false, 'anon must not be able to select er_message');
  exception when insufficient_privilege then
    perform pg_temp.assert(true, 'anon has no SELECT grant on er_message');
  end;

  begin
    perform public.er_can_read_org('aaaaaaaa-0000-4000-8000-000000000001');
    perform pg_temp.assert(false, 'anon must not be able to call er_can_read_org');
  exception when insufficient_privilege then
    perform pg_temp.assert(true, 'anon cannot execute the RLS helper functions');
  end;

  reset role;
end;
$$;

-- ---------------------------------------------------------------------------
-- owner reads and writes
-- ---------------------------------------------------------------------------

do $$
declare n integer;
begin
  perform pg_temp.become('11111111-1111-4111-8111-111111111111');

  select count(*) into n from public.er_org;
  perform pg_temp.assert(n = 1, 'owner sees exactly their own org, saw ' || n);

  select count(*) into n from public.er_entity;
  perform pg_temp.assert(n = 1, 'owner sees their own entities');

  insert into public.er_document (org_id, name, document_type)
  values ('aaaaaaaa-0000-4000-8000-000000000001', 'Owner upload', 'financial_statement');
  perform pg_temp.assert(true, 'owner can insert a document');

  reset role;
end;
$$;

-- ---------------------------------------------------------------------------
-- collaborator reads and writes but is not an admin
-- ---------------------------------------------------------------------------

do $$
declare n integer;
begin
  perform pg_temp.become('22222222-2222-4222-8222-222222222222');

  select count(*) into n from public.er_org;
  perform pg_temp.assert(n = 1, 'collaborator sees the org');

  insert into public.er_document (org_id, name, document_type)
  values ('aaaaaaaa-0000-4000-8000-000000000001', 'Collaborator upload', 'financial_statement');
  perform pg_temp.assert(true, 'collaborator can insert a document');

  select count(*) into n from public.er_invite;
  perform pg_temp.assert(n = 0, 'collaborator cannot see invites (admin only), saw ' || n);

  reset role;
end;
$$;

-- ---------------------------------------------------------------------------
-- advisor with read access reads but cannot write
-- ---------------------------------------------------------------------------

do $$
declare n integer;
begin
  perform pg_temp.become('33333333-3333-4333-8333-333333333333');

  select count(*) into n from public.er_org;
  perform pg_temp.assert(n = 2, 'advisor sees the client org and their own firm, saw ' || n);

  select count(*) into n from public.er_entity
  where org_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  perform pg_temp.assert(n = 1, 'advisor can read client entities');

  begin
    insert into public.er_document (org_id, name, document_type)
    values ('aaaaaaaa-0000-4000-8000-000000000001', 'Advisor upload', 'financial_statement');
    perform pg_temp.assert(false, 'a read-only advisor must not be able to insert');
  exception when insufficient_privilege then
    perform pg_temp.assert(true, 'read-only advisor is blocked from writing');
  end;

  reset role;
end;
$$;

-- ---------------------------------------------------------------------------
-- unconfirmed invitee sees nothing
-- ---------------------------------------------------------------------------

do $$
declare n integer;
begin
  perform pg_temp.become('44444444-4444-4444-8444-444444444444');

  select count(*) into n from public.er_org;
  perform pg_temp.assert(n = 0, 'a pending invite grants no access, saw ' || n);

  select count(*) into n from public.er_entity;
  perform pg_temp.assert(n = 0, 'a pending invite grants no entity access');

  begin
    perform public.er_accept_invite('wrong-token');
    perform pg_temp.assert(false, 'accepting a bad token must fail');
  exception when others then
    perform pg_temp.assert(true, 'a bad invite token is rejected');
  end;

  reset role;
end;
$$;

-- ---------------------------------------------------------------------------
-- an authenticated user with no relationship sees nothing
-- ---------------------------------------------------------------------------

do $$
declare n integer;
begin
  perform pg_temp.become('55555555-5555-4555-8555-555555555555');
  select count(*) into n from public.er_org;
  perform pg_temp.assert(n = 0, 'an unrelated authenticated user sees no orgs, saw ' || n);
  reset role;
end;
$$;

-- ---------------------------------------------------------------------------
-- the demo org is invisible to authenticated users too, and is protected
-- ---------------------------------------------------------------------------

do $$
declare n integer;
begin
  perform pg_temp.become('11111111-1111-4111-8111-111111111111');
  select count(*) into n from public.er_org where is_demo;
  perform pg_temp.assert(
    n = 0,
    'the demo org is reachable only through er_demo_read, saw ' || n
  );
  reset role;

  select count(*) into n from public.er_org where is_demo;
  perform pg_temp.assert(n <= 1, 'at most one demo org exists');
end;
$$;

rollback;
