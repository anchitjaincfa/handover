-- The seeded Cascade fixture has to reconcile inside the database, not only
-- inside the generator. These are the checks a reviewer would run by hand.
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

create or replace function pg_temp.demo_org() returns uuid language sql stable as $$
  select id from public.er_org where slug = 'cascade-pest-control' and is_demo;
$$;

-- ---------------------------------------------------------------------------
-- The financials tie out
-- ---------------------------------------------------------------------------

do $$
declare v_org uuid := pg_temp.demo_org(); v numeric;
begin
  perform pg_temp.assert(v_org is not null, 'the demo org is seeded');

  select revenue into v from public.er_financial_period
  where org_id = v_org and period_start = '2025-07-01' and period_end = '2026-06-30';
  perform pg_temp.assert(v = 1420300, 'trailing twelve month revenue is 1,420,300, saw ' || v);

  select sum(revenue) into v from public.er_financial_period
  where org_id = v_org and period_type = 'month' and period_start >= '2025-07-01';
  perform pg_temp.assert(v = 1420300, 'the twelve trailing months sum to revenue, saw ' || v);

  select count(*) into v from public.er_financial_period
  where org_id = v_org and period_type = 'month';
  perform pg_temp.assert(v = 36, 'thirty-six monthly periods, saw ' || v);

  select sum(revenue) into v from public.er_financial_period
  where org_id = v_org and period_type = 'month'
    and period_start between '2025-01-01' and '2025-12-01';
  perform pg_temp.assert(v = 1381200, 'the 2025 months sum to FY2025, saw ' || v);

  select sum(amount) into v from public.er_financial_line l
  join public.er_financial_period p on p.id = l.period_id
  where l.org_id = v_org and l.category = 'opex' and p.period_end = '2026-06-30';
  perform pg_temp.assert(v = 687700, 'the 29 operating expense lines sum to 687,700, saw ' || v);

  select sum(amount) into v from public.er_financial_line l
  join public.er_financial_period p on p.id = l.period_id
  where l.org_id = v_org and l.category = 'revenue' and p.period_end = '2026-06-30';
  perform pg_temp.assert(v = 1420300, 'the service mix sums to revenue, saw ' || v);

  select sum(amount) into v from public.er_financial_line l
  join public.er_financial_period p on p.id = l.period_id
  where l.org_id = v_org and l.category = 'cogs' and p.period_end = '2026-06-30';
  perform pg_temp.assert(v = 674300, 'the cost of goods lines sum to 674,300, saw ' || v);
end;
$$;

-- ---------------------------------------------------------------------------
-- SDE bridge and debt
-- ---------------------------------------------------------------------------

do $$
declare v_org uuid := pg_temp.demo_org(); v numeric;
begin
  select 41500 + 18900 + 38600 + sum(amount) into v
  from public.er_addback where org_id = v_org;
  perform pg_temp.assert(v = 411300, 'seller-presented SDE is 411,300, saw ' || v);

  select 41500 + 18900 + 38600 + sum(coalesce(advisor_amount, amount)) - 14400 into v
  from public.er_addback where org_id = v_org;
  perform pg_temp.assert(v = 361700, 'defensible SDE is 361,700, saw ' || v);

  select sum(balance) into v from public.er_debt_item
  where org_id = v_org and payoff_at_close;
  perform pg_temp.assert(v = 282000, 'funded debt is 282,000, saw ' || v);
end;
$$;

-- ---------------------------------------------------------------------------
-- Provenance integrity
-- ---------------------------------------------------------------------------

do $$
declare v_org uuid := pg_temp.demo_org(); n integer;
begin
  select count(*) into n
  from public.er_fact f
  where f.org_id = v_org
    and f.status = 'current'
    and f.is_unknown = false
    and f.derived_from_observation_id is null;
  perform pg_temp.assert(n = 0, 'every known current fact came from an observation, saw ' || n);

  select count(*) into n
  from public.er_observation o
  where o.org_id = v_org
    and not exists (select 1 from public.er_evidence e where e.observation_id = o.id);
  perform pg_temp.assert(
    n <= 3,
    'only the three conflict observations lack an evidence row, saw ' || n
  );

  select count(*) into n
  from public.er_fact f
  where f.org_id = v_org and f.is_unknown and f.value is not null;
  perform pg_temp.assert(n = 0, 'an unknown fact never carries a value');

  select count(*) into n
  from public.er_fact f
  where f.org_id = v_org and f.is_unknown and coalesce(btrim(f.unknown_reason), '') = '';
  perform pg_temp.assert(n = 0, 'every unknown fact carries a reason');

  select count(*) into n from (
    select entity_id, fact_definition_id, period_key
    from public.er_fact
    where org_id = v_org and status = 'current'
    group by 1, 2, 3 having count(*) > 1
  ) dupes;
  perform pg_temp.assert(n = 0, 'one current fact per entity, key and period, saw ' || n);

  select count(*) into n from public.er_fact where org_id = v_org and status = 'superseded';
  perform pg_temp.assert(n >= 8, 'the superseded history is seeded, saw ' || n);

  select count(*) into n from public.er_conflict where org_id = v_org and status = 'open';
  perform pg_temp.assert(n = 3, 'three conflicts are open, saw ' || n);

  -- No fact key outside the taxonomy, which is what er_commit_turn enforces.
  select count(*) into n
  from public.er_fact f
  left join public.er_fact_definition d on d.id = f.fact_definition_id
  where f.org_id = v_org and d.id is null;
  perform pg_temp.assert(n = 0, 'every fact points at a live taxonomy definition');
end;
$$;

-- ---------------------------------------------------------------------------
-- The score is reproducible from its own pillar rows
-- ---------------------------------------------------------------------------

do $$
declare
  v_org uuid := pg_temp.demo_org();
  v_run uuid;
  v_stored numeric;
  v_recomputed numeric;
  n integer;
begin
  select id, readiness_score into v_run, v_stored
  from public.er_score_run where org_id = v_org
  order by created_at desc limit 1;

  select round(
    sum(points * weight) filter (where points is not null)
    / sum(weight) filter (where points is not null), 2)
  into v_recomputed
  from public.er_score_pillar where score_run_id = v_run;

  perform pg_temp.assert(
    abs(v_stored - v_recomputed) < 0.02,
    'the headline score equals the weighted pillar average: stored '
      || v_stored || ' vs recomputed ' || v_recomputed
  );

  select count(*) into n from public.er_score_pillar where score_run_id = v_run;
  perform pg_temp.assert(n = 8, 'eight pillars per run, saw ' || n);

  select sum(weight) into v_recomputed
  from public.er_score_pillar where score_run_id = v_run;
  perform pg_temp.assert(v_recomputed = 100, 'the published weights total 100, saw ' || v_recomputed);

  -- No pillar was scored zero for a missing input.
  select count(*) into n
  from public.er_score_pillar
  where score_run_id = v_run and points = 0 and input_coverage < 100;
  perform pg_temp.assert(n = 0, 'a partially known pillar is never floored to zero');
end;
$$;

-- ---------------------------------------------------------------------------
-- Volumes
-- ---------------------------------------------------------------------------

do $$
declare v_org uuid := pg_temp.demo_org(); n integer;
begin
  select count(*) into n from public.er_entity where org_id = v_org;
  perform pg_temp.assert(n between 55 and 90, 'entity count is in range, saw ' || n);

  select count(*) into n from public.er_message where org_id = v_org;
  perform pg_temp.assert(n >= 32, 'the interview transcript is seeded, saw ' || n);

  select count(*) into n from public.er_artifact_section
  where org_id = v_org;
  perform pg_temp.assert(n between 45 and 70, 'artifact sections are in range, saw ' || n);

  select count(*) into n from public.er_work_item where org_id = v_org;
  perform pg_temp.assert(n between 16 and 20, 'work item count is in range, saw ' || n);

  select count(*) into n from public.er_requirement_state where org_id = v_org;
  perform pg_temp.assert(n >= 50, 'coverage requirement states are seeded, saw ' || n);

  select count(*) into n from public.er_event where org_id = v_org;
  perform pg_temp.assert(n between 25 and 40, 'the activity feed is seeded, saw ' || n);

  -- No credential ever reaches a fact value. This is a hard product rule.
  select count(*) into n
  from public.er_fact f
  join public.er_fact_definition d on d.id = f.fact_definition_id
  where f.org_id = v_org
    and d.key ~ '(password|passcode|pin|api_key|credential|recovery)';
  perform pg_temp.assert(n = 0, 'no fact key looks like a credential');
end;
$$;

rollback;
