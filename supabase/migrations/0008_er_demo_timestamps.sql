-- ===========================================================================
-- 0008_er_demo_timestamps
-- ===========================================================================
-- The public demo adapter renders activity and freshness from the safe rows
-- returned by er_demo_read. Migration 0002 intentionally allow-listed every
-- field, but omitted the non-sensitive created_at / updated_at timestamps.
-- The TypeScript contract included them, so the dashboard attempted to sort
-- undefined values and /demo failed at runtime.
--
-- Preserve the audited 0002 projection as a private core function and expose
-- a narrow wrapper that adds only timestamps by joining its already-approved
-- ids back to the same organization. No user id, token, document URL, source
-- id, interview quote or other sensitive field is added.
-- ===========================================================================

alter function public.er_demo_read(text) rename to er_demo_read_core;

revoke all on function public.er_demo_read_core(text)
  from public,anon,authenticated;

create function public.er_demo_read(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_org uuid;
begin
  v_result := public.er_demo_read_core(p_slug);

  if v_result is null then
    return null;
  end if;

  v_org := nullif(v_result #>> '{org,id}','')::uuid;

  v_result := jsonb_set(
    v_result,
    '{financialPeriods}',
    coalesce((
      select jsonb_agg(
        item || jsonb_build_object('created_at',fp.created_at)
        order by fp.period_start
      )
      from jsonb_array_elements(
        coalesce(v_result->'financialPeriods','[]'::jsonb)
      ) item
      join public.er_financial_period fp
        on fp.id = (item->>'id')::uuid
       and fp.org_id = v_org
    ),'[]'::jsonb)
  );

  v_result := jsonb_set(
    v_result,
    '{addbacks}',
    coalesce((
      select jsonb_agg(
        item || jsonb_build_object(
          'created_at',a.created_at,
          'updated_at',a.updated_at
        )
        order by a.created_at,a.id
      )
      from jsonb_array_elements(
        coalesce(v_result->'addbacks','[]'::jsonb)
      ) item
      join public.er_addback a
        on a.id = (item->>'id')::uuid
       and a.org_id = v_org
    ),'[]'::jsonb)
  );

  v_result := jsonb_set(
    v_result,
    '{debts}',
    coalesce((
      select jsonb_agg(
        item || jsonb_build_object(
          'created_at',d.created_at,
          'updated_at',d.updated_at
        )
        order by d.created_at,d.id
      )
      from jsonb_array_elements(
        coalesce(v_result->'debts','[]'::jsonb)
      ) item
      join public.er_debt_item d
        on d.id = (item->>'id')::uuid
       and d.org_id = v_org
    ),'[]'::jsonb)
  );

  v_result := jsonb_set(
    v_result,
    '{valuations}',
    coalesce((
      select jsonb_agg(
        item || jsonb_build_object('created_at',v.created_at)
        order by v.created_at desc
      )
      from jsonb_array_elements(
        coalesce(v_result->'valuations','[]'::jsonb)
      ) item
      join public.er_valuation_run v
        on v.id = (item->>'id')::uuid
       and v.org_id = v_org
    ),'[]'::jsonb)
  );

  v_result := jsonb_set(
    v_result,
    '{workItems}',
    coalesce((
      select jsonb_agg(
        item || jsonb_build_object(
          'created_at',w.created_at,
          'updated_at',w.updated_at
        )
        order by w.priority,w.due_date,w.id
      )
      from jsonb_array_elements(
        coalesce(v_result->'workItems','[]'::jsonb)
      ) item
      join public.er_work_item w
        on w.id = (item->>'id')::uuid
       and w.org_id = v_org
    ),'[]'::jsonb)
  );

  return v_result;
end;
$$;

comment on function public.er_demo_read(text) is
  'Public fictional-demo projection. Returns the audited er_demo_read_core allow-list enriched only with same-organization created/updated timestamps for activity and freshness.';

revoke all on function public.er_demo_read(text)
  from public,anon,authenticated;
grant execute on function public.er_demo_read(text) to anon,authenticated;
