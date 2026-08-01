# Integration notes

Append-only. One short section per agent, agent letter first. Do not edit
anyone else's section. If you need a change to a frozen file, add a bullet
here and code around it.

---

## I — Integration (scaffold)

### What exists now

Frozen scaffold. `npm install`, `npm run typecheck` (0 errors) and
`npm run build` all pass on Node 22 / Next 16.2.12 / Turbopack.

**Config** — `package.json` (exact pins, `type: module`, `engines.node >=22`),
`tsconfig.json`, `next.config.ts` (no `webpack` key, `cacheComponents: false`),
`postcss.config.mjs`, `.env.example`.

**Contracts** — `src/contracts/{domain,facts,projections,rpc,routes}.ts`,
transcribed verbatim from `codex_round3_answer.md`. Plus `database.ts`
(see below).

**Supabase** — `src/lib/supabase/{browser,server,proxy}.ts` and root
`proxy.ts`, verbatim. There is no `middleware.ts` and there must never be one.

**Interview / AI / artifacts** — `src/features/interview/next-intent.ts`,
`src/lib/ai/{extraction,prompts}.ts`,
`src/features/artifacts/templates.ts`, verbatim (one cast, see deviations).

**Design system** — `src/app/globals.css` (Tailwind v4, no config file, tokens
in `@theme`), `src/app/layout.tsx`, `src/lib/format.ts`,
`src/components/ui/**` (barrel at `src/components/ui/index.ts`),
`src/components/app-shell/**`.

**Data** — `src/data/benchmarks.ts`.

**Docs** — `AGENTS.md` (the build rules, picked up automatically),
`docs/taxonomy.md`, `docs/fixture.md`, `README.md`.

### Deviations from `codex_round3_answer.md`

Everything else is character-for-character the spec.

1. **Dependency versions.** The spec's `package.json` block proposed
   `@supabase/ssr 0.12.0`, `@supabase/supabase-js 2.57.4`,
   `@types/react 19.2.8`, `engines.node ">=22 <23"`. The build order specified
   `0.12.4`, `2.111.0`, `19.2.17`, `">=22"`, and those are what is installed.
   `@supabase/ssr 0.12.4` was checked against the spec code: its `SetAllCookies`
   type takes `(cookies, headers)`, so both the one-argument `setAll` in
   `server.ts` and the two-argument `setAll` in `proxy.ts` typecheck as written.

2. **`src/contracts/database.ts` did not exist and had to be created.**
   `browser.ts`, `server.ts` and `proxy.ts` all import
   `type { Database } from '@/contracts/database'`, but the spec never defines
   it. It is now generated from the live schema (project `lhpwdandqrebncxablhe`,
   2026-08-01) and covers all 34 `er_*` tables plus the 11 functions. It is a
   generated file — **regenerate it after any migration**, do not hand-edit.
   Note that the shared Supabase project also contains unrelated tables from
   other projects; ignore them.

3. **One cast in `src/lib/ai/extraction.ts`.** The spec's
   `export const factValueSchema: z.ZodType<FactValue> = z.lazy(...)` does not
   compile: `FactValue`'s object branch is `{ readonly [k: string]: JsonValue }`
   and its array branch is `readonly JsonValue[]`, while Zod infers the mutable
   `Record<string, FactValue>` / `FactValue[]`, and the two are not mutually
   assignable across the recursive `z.lazy` self-reference. Resolved with a
   trailing `as z.ZodType<FactValue>` and a comment explaining why. Runtime
   validation is unchanged.

4. **`src/contracts/routes.ts` has additions after the frozen block.** The
   `ROUTES` manifest, `RouteId` and `NAV_ROUTES` are verbatim. Below them I
   added `NAV_GROUP_ORDER`, `ROUTE_GROUP_LABEL`, `routeById()`,
   `navRoutesByGroup()` and `isRouteActive()` so the app shell does not
   hard-code nav ordering or active-state logic. Pure helpers over the same
   manifest; nothing above them changed.

5. **`tsconfig.json` `jsx` is `react-jsx`, not `preserve`.** Next 16 rewrites
   it on first build. The committed file already carries Next's value plus the
   `.next/dev/types/**/*.ts` include it adds, so it will not be rewritten again.

### Things that will trip you up

- **`src/app/page.tsx` is a placeholder** written only so `next build` has a
  route. Whoever owns the public surface must replace it wholesale.

- **Money is CENTS.** `docs/taxonomy.md` → Conventions →
  `value_kind = money`: "Stored in cents, USD". `formatMoney(124_500_00)`
  renders `$124,500`. Percentages are **0–100 with one decimal, not 0–1**;
  `formatPct(22.5)` → `22.5%`. Ratios that genuinely are 0–1 (coverage,
  confidence) go through `formatRatioAsPct`.

- **Fact key mismatch between the taxonomy and the contract.** The frozen
  score contract is `customer.top1_revenue_pct` (singular). The taxonomy draft
  in `docs/taxonomy.md` uses the plural `customers.top1_revenue_pct` for
  roll-ups. **The contract wins.** The taxonomy seed migration must be written
  with the singular keys for the 36 direct score metrics. Do not add an alias.

- **`SCORE_ELIGIBLE_FACT_KEYS` is 55 keys, not the whole taxonomy.** The
  taxonomy marks far more facts `score_eligible = TRUE`. The contract
  deliberately freezes 36 banded metrics plus 19 derivation inputs. Anything
  outside those 55 is a free-form observation, never a canonical scored fact.

- **`AGENTS.md` references `../PLAN_v2.md`, which does not exist.** Only
  `PLAN_v0.md` and `PLAN_v1.md` are in the parent scratchpad. Use
  `codex_round2.md` sections 5 and 6 for the score spec and fixture volumes.

- **Six live schema defects are documented in `../AUDIT_FINDINGS.md` and are
  NOT fixed.** A `supabase/migrations/0002_er_hardening.sql` appeared in the
  tree from another agent; I did not write it, did not review it, and did not
  apply it. Before you rely on any of these, check whether 0002 landed:
  1. `ON DELETE SET NULL` on ~15 composite FKs hard-fails — deleting a session,
     message, document, snapshot or parent entity raises a NOT NULL violation
     on `org_id`. **Do not build a delete flow for those objects yet.**
  2. Failed `er_share_link_read` attempts are never audited, and there is no
     rate limit on a function granted to `anon`.
  3. `er_accept_invite` does not check `email_confirmed_at`.
  4. `er_demo_read` exports full rows (`to_jsonb(row) - 'org_id'`) for
     financial periods, add-backs, debts, valuations and work items — including
     `asking_price` and lender names — to `anon`. It honours `sensitivity` only
     for `er_fact`. **Treat everything in the demo org as public.**
  5. `er_event` and `er_message` are directly writable by ordinary org writers,
     so audit rows and `role='assistant'` messages can be forged outside
     `er_commit_turn`.
  6. `er_commit_turn` defaults observation status to `'resolved'` while the
     table default is `'proposed'`. Pass `status` explicitly if you care.

- **`er_commit_turn` may omit `nextIntentKey`.** `ErCommitTurnResult.nextIntentKey`
  is optional on purpose — the SQL idempotent-replay branch does not return it.
  Read `idempotentReplay` before trusting the field.

- **`AI_ENABLED=false` is the default and the CI state.** Branch before
  constructing a model, not after. The public demo must never call a model.

- **AI SDK 7, not 5.** `instructions:` not `system:`; `result.stream` not
  `fullStream`; `toUIMessageStream({ stream, originalMessages })` +
  `createUIMessageStreamResponse({ stream })`, never the deprecated instance
  method; `onEnd` not `onFinish`; `onStepEnd` not `onStepFinish`; `output:` not
  `experimental_output:`; `telemetry:` not `experimental_telemetry:`; UI
  messages carry `parts`, not `content`.

- **A `.env.local` with a placeholder Supabase key sits in the tree** so the
  build loop runs. It is gitignored. It will not authenticate against anything
  — put the real publishable key in before running `next dev` against live data.

### Using the component kit

`import { ... } from '@/components/ui'` — one barrel, everything typed, every
component takes `className` and forwards the rest.

- Server Components by default. Only `Tabs`, `Dialog`, `ConfirmDialog`,
  `Drawer` (and `SidebarNav`, `MobileNav`, `ThemeToggle` in the shell) are
  `'use client'`. `Accordion`, `Tooltip` and `ProvenanceQuote` are deliberately
  CSS/`<details>`-only so they work on the server and on paper.
- Colour vocabulary is five tones: `neutral | positive | caution | critical |
  info`. Do not introduce a sixth, and do not use a raw Tailwind colour.
- Charts (`Sparkline`, `BarChart`, `DonutChart`, `HeatGrid`) take
  **pre-formatted** display strings. A chart never formats money. Each one
  emits a visually hidden data table for screen readers.
- `EvidenceBadge` renders the four grades plus `disputed` as filled pips, so it
  survives greyscale printing. Put an `EvidenceLegend` once on any page that
  uses it.
- `ProvenanceQuote` is the "where did this number come from" affordance —
  verbatim owner quote plus source and date. Use it, or `TracedValue`, on any
  figure derived from a single fact.
- `PrintOnly` / `ScreenOnly` and the `data-print="hide|only|keep|block"`
  attributes are wired into `globals.css`. The whole app shell is print-hidden
  already, so a print route only needs to render its content.

### Using the app shell

`AppShell` (authenticated) and `PublicShell` (public / demo / share / print)
live in `@/components/app-shell`. The root layout deliberately does **not**
render either — it owns only `<html>`, the font, the theme script and
metadata. Each route-group layout wraps its own children, because only it
knows the organization and the disclosure context.

The sidebar is generated from `ROUTES` in `src/contracts/routes.ts`. Add a
route there with `nav: true` and it appears; nothing in the shell changes.

Slots you are expected to fill: `orgSwitcherAction` (the actual switching
menu — `OrgSwitcher` is intentionally a read-only identity block on its own),
`topbarStart`, `topbarEnd`, `banner`, and `navBadges` (keyed by `RouteId`).
Set `demo` to show the demo banner.

### Benchmarks

`src/data/benchmarks.ts` holds seven seeded figures, each with `value`, `unit`,
`source`, `sourceUrl`, `asOf`, `publishedAt`, `sampleSize`, `population` and a
`caveat`. `formatBenchmarkSource(record)` produces the attribution line.
Rendering a benchmark without its source is a build-rule violation, and the
type makes it hard to do by accident. `LIQUIDITY_GAP_PAIR`,
`PREPARATION_GAP_PAIR` and `FINANCING_GAP_PAIR` are the three pre-paired
comparisons worth showing an owner.
