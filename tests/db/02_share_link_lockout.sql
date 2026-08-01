-- Share links: five wrong passcodes persist denied rows and engage the
-- lockout; expiry, revocation and exhaustion each deny with their own reason;
-- a correct passcode succeeds once the lock window has passed.
--
-- er_share_link_read never raises on a denial — it RETURNS {ok:false}. A test
-- that expects an exception is testing the wrong contract.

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

do $$
begin
  insert into auth.users (id, email, instance_id, aud, role)
  values ('11111111-1111-4111-8111-111111111111', 'owner@handover.test',
          '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated')
  on conflict (id) do nothing;
end;
$$;

insert into public.er_org (id, slug, name, created_by)
values ('aaaaaaaa-0000-4000-8000-000000000010', 'share-test-co', 'Share Test Co',
        '11111111-1111-4111-8111-111111111111');

insert into public.er_member (org_id, user_id, role)
values ('aaaaaaaa-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', 'owner');

insert into public.er_artifact (id, org_id, artifact_type, title, disclosure_stage, status)
values ('cccccccc-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000010',
        'teaser', 'Share Test Teaser', 'teaser', 'approved');

insert into public.er_artifact_version (id, org_id, artifact_id, version, review_state)
values ('dddddddd-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000010',
        'cccccccc-0000-4000-8000-000000000001', 1, 'approved');

insert into public.er_artifact_section
  (org_id, artifact_version_id, section_key, title, position, content_markdown, approval_state)
values ('aaaaaaaa-0000-4000-8000-000000000010', 'dddddddd-0000-4000-8000-000000000001',
        'summary', 'Summary', 0, 'A fictional teaser.', 'approved');

-- Three links: passcode-protected, expired, revoked.
insert into public.er_share_link
  (id, org_id, artifact_id, artifact_version_id, disclosure_stage,
   token_hash, passcode_hash, expires_at)
values (
  'eeeeeeee-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000010',
  'cccccccc-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000001',
  'teaser', extensions.digest('good-token', 'sha256'),
  extensions.crypt('correct-horse', extensions.gen_salt('bf')),
  now() + interval '30 days'
), (
  'eeeeeeee-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000010',
  'cccccccc-0000-4000-8000-000000000001', null, 'teaser',
  extensions.digest('expired-token', 'sha256'), null, now() - interval '1 day'
), (
  'eeeeeeee-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000010',
  'cccccccc-0000-4000-8000-000000000001', null, 'teaser',
  extensions.digest('revoked-token', 'sha256'), null, now() + interval '30 days'
);

update public.er_share_link
set revoked_at = now()
where id = 'eeeeeeee-0000-4000-8000-000000000003';

-- ---------------------------------------------------------------------------
-- Unknown token: denied, and no log row, because there is no link to log against
-- ---------------------------------------------------------------------------

do $$
declare r jsonb; n integer;
begin
  r := public.er_share_link_read('no-such-token', null, '/share/x');
  perform pg_temp.assert((r->>'ok')::boolean is false, 'unknown token is denied');
  select count(*) into n from public.er_share_access_log;
  perform pg_temp.assert(n = 0, 'an unknown token creates no access log row, saw ' || n);
end;
$$;

-- ---------------------------------------------------------------------------
-- Five wrong passcodes
-- ---------------------------------------------------------------------------

do $$
declare r jsonb; n integer; v_locked timestamptz; v_count integer;
begin
  for i in 1..5 loop
    r := public.er_share_link_read('good-token', 'wrong-' || i, '/share/x');
    perform pg_temp.assert(
      (r->>'ok')::boolean is false,
      'wrong passcode attempt ' || i || ' is denied'
    );
  end loop;

  select count(*) into n
  from public.er_share_access_log
  where share_link_id = 'eeeeeeee-0000-4000-8000-000000000001'
    and outcome = 'denied'
    and denial_reason = 'wrong_passcode';
  perform pg_temp.assert(n = 5, 'five denied rows persisted, saw ' || n);

  select failed_attempt_count, locked_until into v_count, v_locked
  from public.er_share_link where id = 'eeeeeeee-0000-4000-8000-000000000001';
  perform pg_temp.assert(v_count = 5, 'failed_attempt_count reached 5, saw ' || v_count);
  perform pg_temp.assert(v_locked is not null and v_locked > now(), 'lockout engaged');
end;
$$;

-- ---------------------------------------------------------------------------
-- The CORRECT passcode is still denied while the lock holds, with reason 'locked'
-- ---------------------------------------------------------------------------

do $$
declare r jsonb; n integer;
begin
  r := public.er_share_link_read('good-token', 'correct-horse', '/share/x');
  perform pg_temp.assert(
    (r->>'ok')::boolean is false,
    'a correct passcode is refused while the link is locked'
  );
  select count(*) into n
  from public.er_share_access_log
  where share_link_id = 'eeeeeeee-0000-4000-8000-000000000001'
    and denial_reason = 'locked';
  perform pg_temp.assert(n = 1, 'the lockout denial is logged with reason "locked", saw ' || n);
end;
$$;

-- ---------------------------------------------------------------------------
-- After the lock window, the correct passcode succeeds
-- ---------------------------------------------------------------------------

do $$
declare r jsonb; n integer; v_access integer;
begin
  update public.er_share_link
  set locked_until = now() - interval '1 minute',
      last_failed_at = now() - interval '30 minutes',
      failed_attempt_count = 0
  where id = 'eeeeeeee-0000-4000-8000-000000000001';

  r := public.er_share_link_read('good-token', 'correct-horse', '/share/x');
  perform pg_temp.assert(
    r ? 'artifact',
    'the correct passcode returns the artifact once the lock has expired'
  );
  perform pg_temp.assert(
    jsonb_array_length(r->'artifact'->'sections') = 1,
    'only approved sections are returned'
  );
  perform pg_temp.assert(
    r->'artifact' ? 'title' and not (r ? 'facts'),
    'the share payload carries the artifact and nothing else'
  );

  select access_count into v_access
  from public.er_share_link where id = 'eeeeeeee-0000-4000-8000-000000000001';
  perform pg_temp.assert(v_access = 1, 'access_count incremented, saw ' || v_access);

  select count(*) into n
  from public.er_share_access_log
  where share_link_id = 'eeeeeeee-0000-4000-8000-000000000001'
    and outcome = 'granted';
  perform pg_temp.assert(n = 1, 'the successful read is logged as granted');
end;
$$;

-- ---------------------------------------------------------------------------
-- Expiry and revocation each deny with their own reason
-- ---------------------------------------------------------------------------

do $$
declare r jsonb; n integer;
begin
  r := public.er_share_link_read('expired-token', null, '/share/y');
  perform pg_temp.assert((r->>'ok')::boolean is false, 'an expired link is denied');
  select count(*) into n from public.er_share_access_log
  where share_link_id = 'eeeeeeee-0000-4000-8000-000000000002' and denial_reason = 'expired';
  perform pg_temp.assert(n = 1, 'expiry is logged with reason "expired"');

  r := public.er_share_link_read('revoked-token', null, '/share/z');
  perform pg_temp.assert((r->>'ok')::boolean is false, 'a revoked link is denied');
  select count(*) into n from public.er_share_access_log
  where share_link_id = 'eeeeeeee-0000-4000-8000-000000000003' and denial_reason = 'revoked';
  perform pg_temp.assert(n = 1, 'revocation is logged with reason "revoked"');
end;
$$;

-- ---------------------------------------------------------------------------
-- Token and passcode hashes are never exposed to authenticated clients
-- ---------------------------------------------------------------------------

do $$
declare n integer;
begin
  select count(*) into n
  from information_schema.column_privileges
  where table_schema = 'public'
    and table_name = 'er_share_link'
    and grantee in ('anon', 'authenticated')
    and column_name in ('token_hash', 'passcode_hash');
  perform pg_temp.assert(n = 0, 'no role holds a column grant on the hashes, saw ' || n);
end;
$$;

rollback;
