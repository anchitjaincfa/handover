# Handover — binding decisions (post round 4). These override anything earlier.

## D1. Score keys: metrics ≠ facts
The 36 things the score spec bands on are **projection outputs**, not taxonomy facts. Do not
declare them as fact keys.

- `SCORE_METRIC_KEYS` — the 36 banded metrics (e.g. `owner.exclusive_critical_process_count`,
  `customer.revenue_hhi`, `revenue.monthly_cv`). **Produced only by projections.** Nothing writes
  them to `er_fact`.
- `SCORE_INPUT_FACT_KEYS` — the 55 real taxonomy keys the projections read (listed in
  `codex_round4.md` section B). **These are the only keys extraction may emit for scoring.**

Six taxonomy additions cover metrics that previously had no input:
`financials.monthly_close_days`, `financials.gross_margin.monthly` (time_series),
`ops.sop.tested_within_12m`, `initiative.validation_state`, `employee.ip_assignment_signed`,
`legal.liens_or_judgments_count`.

## D2. Money is DOLLARS, `numeric(14,2)`
The taxonomy said cents; the schema and fixture use dollars. **Dollars wins everywhere** —
database, projections, fixture, UI. `formatMoney` takes dollars. Recorded as a table comment in
migration 0003 so it is not re-litigated.

## D3. Never tune calculations to a headline number
The fixture's narrative pillar scores are not reproducible from the frozen bands, and several are
mathematically impossible (financial hygiene has five equal-weight metrics banding in 25s, so it
can only land on a multiple of 5 — 62 cannot happen; customer concentration must be 72.5–82.5, so
65 cannot happen).

**The fix is to freeze an explicit fixture value for every score metric input, run the real bands,
and regenerate the headline and pillar rows from actual projection output.** The composite lands
near 58 on its own (≈57.7–58.5). If the generated number differs from the narrative, the
narrative is wrong — change the prose, never the math.

Also correct the fixture's pillar weights to the frozen set: documentation 12 and legal 6
(the fixture used 10/8).

## D4. Verification bar (this is what "done" means)
1. Migrations 0001–0004 apply twice cleanly to a clean PG15+ database.
2. RLS tested as: anon, owner, collaborator, advisor, unconfirmed invitee.
3. Share links: five wrong passcodes → denied rows persisted, lockout engages, expiry works,
   successful read after reset.
4. Cascade seeded entirely through canonical records — no demo-only data shapes.
5. `npm run typecheck` and a production `next build` both clean.
6. Every route rendered with EMPTY, PARTIAL and FULL data.
7. Whole app exercised with `AI_ENABLED=false`.
8. Then one real streamed interview turn, a conflict resolution, score traceability
   (click a number → see the facts and quotes behind it), a share view, and a print route.

## D5. Worker corrections (fold into every brief)
1. Use `SCORE_METRIC_KEYS` / `SCORE_INPUT_FACT_KEYS` split; extraction emits only the latter.
2. Don't guess fixture values to hit 58 — freeze inputs, run the bands, regenerate.
3. Cross-feature imports only via the owning feature's `index.ts`; missing exports go in
   `INTEGRATION_NOTES.md`.
4. Next 16: await `cookies()`/`headers()`/`params`/`searchParams`; root `proxy.ts`, never
   `middleware.ts`; route modules export only HTTP verbs + segment config.
5. Tailwind v4.3: no `tailwind.config.*`, no `@tailwind base/components/utilities`, no CSS-in-JS,
   no new dependencies.
6. React 19 Server Components are the default. `'use client'` only at the smallest interactive
   boundary. Never read auth or a server Supabase client inside a client component.
7. AI SDK 7 only: `instructions`, `output`, `result.stream`, `onEnd`, UI-message `parts`,
   locally-controlled `useChat` input. AI routes: `runtime = 'nodejs'`, `maxDuration = 60`.
8. Never construct a Supabase client yourself and never assume a service role. Anonymous reads go
   through `er_demo_read` / `er_share_link_read`; provenance writes through the hardening RPCs;
   a denied share read is returned data, not an exception.
9. Integrator merges in dependency order — contracts/migrations, fixture/projections, feature
   barrels, routes/navigation — and greps for deep imports, duplicate routes, duplicate exports,
   TODOs and alternate Supabase clients before building.
10. Verification does not stop at `next build`. See D4.
