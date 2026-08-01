-- ===========================================================================
-- 0007_er_employee_fail_closed
-- ===========================================================================
-- Employee contributors were originally intended to see one assigned domain.
-- That contract is not enforceable yet: the current table policies delegate
-- SELECT access to er_can_read_org, which previously treated every er_member
-- role as a full-workspace reader. Application route guards are not a security
-- boundary, so employee access must fail closed at RLS until a normalized
-- employee-scope model and narrow, domain-specific read/write RPCs exist.
--
-- This temporary guard deliberately does two things:
--   1. employees no longer satisfy the broad organization read predicate;
--   2. no new employee invite can be created through the sole invite writer;
--
-- Owners, collaborators and advisors retain the same direct and linked-org
-- access they had before this migration. Existing employee membership rows
-- are retained for audit/history, but cannot read organization data through
-- policies backed by er_can_read_org.
-- ===========================================================================


-- ---------------------------------------------------------------------------
-- 1. Broad organization reads exclude employees in both membership paths.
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
      select 1
      from public.er_member m
      where m.org_id = p_org_id
        and m.user_id = auth.uid()
        and m.role in ('owner','collaborator','advisor')
    )
    or exists (
      select 1
      from public.er_advisor_link a
      join public.er_member m on m.org_id = a.advisor_org_id
      where a.org_id = p_org_id
        and a.status = 'active'
        and m.user_id = auth.uid()
        and m.role in ('owner','collaborator','advisor')
    )
  );
$$;

comment on function public.er_can_read_org(uuid) is
  'Broad org reader for owners, collaborators and advisors, including active advisor links. Employee contributors intentionally fail closed until normalized scopes and domain-specific RPCs enforce single-domain access.';

revoke all on function public.er_can_read_org(uuid)
  from public,anon,authenticated;
grant execute on function public.er_can_read_org(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 2. The sole invite writer refuses new employee contributor invitations.
-- ---------------------------------------------------------------------------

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

  if p_role = 'employee' then
    raise exception 'employee contributor invitations are temporarily unavailable'
      using errcode = '0A000';
  end if;

  if p_role not in ('owner','collaborator','advisor') then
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

comment on function public.er_create_invite(uuid,text,text,timestamptz) is
  'Owner-only invitation writer. Employee invitations fail closed until normalized contributor scopes and domain-specific RPCs exist; owner, collaborator and advisor invitations remain supported.';

revoke all on function public.er_create_invite(uuid,text,text,timestamptz)
  from public,anon,authenticated;
grant execute on function public.er_create_invite(uuid,text,text,timestamptz)
  to authenticated;


-- ---------------------------------------------------------------------------
-- 3. Links created before this migration cannot create employee memberships.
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

  if v_inv.role = 'employee' then
    raise exception 'employee contributor invitations are temporarily unavailable'
      using errcode = '0A000';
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

comment on function public.er_accept_invite(text) is
  'Accepts a confirmed-email invitation. Pre-existing employee invitations fail closed until contributor scopes are enforced by database RPCs.';

revoke all on function public.er_accept_invite(text)
  from public,anon,authenticated;
grant execute on function public.er_accept_invite(text) to authenticated;
