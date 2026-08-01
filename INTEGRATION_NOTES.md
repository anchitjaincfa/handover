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

---

## A — Public acquisition (landing, scorecard, pricing, legal, marketing shell)

### What I built

**Routes** (all Server Components except where noted):

| Path | File | Notes |
|---|---|---|
| `/` | `src/app/page.tsx` | Landing. Replaced the placeholder wholesale. |
| `/scorecard` | `src/app/(public)/scorecard/page.tsx` | Server page hosting one client island. |
| `/pricing` | `src/app/(public)/pricing/page.tsx` | |
| `/legal/disclaimer` | `src/app/(public)/legal/disclaimer/page.tsx` | **Not in `ROUTES`** — see contract mismatch 1. |
| `/legal/terms` | `src/app/(public)/legal/terms/page.tsx` | Matches `ROUTES.terms`. |
| `/legal/privacy` | `src/app/(public)/legal/privacy/page.tsx` | Matches `ROUTES.privacy`. |
| — | `src/app/(public)/layout.tsx` | Wraps the group in `MarketingShell`. |
| — | `public/robots.txt` | Marketing indexable, everything authenticated / tokenised disallowed. |

**`src/features/marketing/**`** — barrel at `index.ts`, import from there only:
`MarketingShell` / `MarketingHeader` / `MarketingFooter` / `MARKETING_NAV`;
section primitives `Section`, `SectionIntro`, `Eyebrow`, `Prose`, `CardGrid`;
`BenchmarkFigure` / `BenchmarkStatement` / `BenchmarkPair` / `benchmarkValue` /
`benchmarkPeriodLine`; `LiquidityGapChart`; and the copy/data modules
`content.ts` (deal-killers, four steps, audiences, FAQ), `pricing.ts` (plans,
comparison rows, billing disclosure, pricing FAQ) and `demo-peek.ts`.

**`src/features/scorecard/**`** — `ScorecardFlow` (the only `'use client'`
component on the public surface besides the theme toggle), `result-panel.tsx`,
`email-capture.tsx`, plus pure `questions.ts` / `scoring.ts` / `storage.ts`.

`npx tsc --noEmit` reports **zero errors in any file I own**. The 22 errors it
currently reports are all in `src/features/artifacts`, `src/features/interview`,
`src/features/org` and `src/projections`.

### Decisions worth knowing

- **Public pages do not use `AppShell`, and they do not use `PublicShell`
  either.** `PublicShell` has no nav and its footer carries only two links, so
  the marketing surface has its own `MarketingShell`. It reuses exactly two
  frozen shell primitives — `Wordmark` and `ThemeToggle` — and nothing else.
  Both shells can coexist; nothing was modified.
- **No statistic is hardcoded in JSX anywhere.** Every external figure on the
  landing page comes from `src/data/benchmarks.ts` through `BenchmarkFigure` /
  `BenchmarkStatement` / `LiquidityGapChart`, each of which takes the whole
  `BenchmarkRecord` and renders source + period + published date + sample size,
  plus the record's `caveat`. Demo figures live in `demo-peek.ts`, are labelled
  as the demo business's own, and are visually separated from market statistics.
- **The market chart honours the "never merge these two figures" rule** in
  `benchmarks.ts`. It draws 230 squares and 9.586 squares at the same scale in
  two stacked blocks, each with its own attribution and caveat, and computes no
  ratio and no difference. Hand-rolled SVG, no dependency.
- **The scorecard is honest by construction.** Each of the 12 questions maps to
  exactly one of the 36 `SCORE_METRIC_KEYS` and uses that metric's published
  bands from `docs/score-spec.md` §6, in order. Pillar weights come from
  `PILLAR_WEIGHT`. `pillar = Σ(points × weight) / Σ(answered weight)`, missing
  input is removed from the denominator rather than scored zero, and no overall
  score is emitted below 70 available pillar weight — all identical to the real
  scorer. **One disclosed relaxation:** the real scorer refuses a pillar below
  60% known metric weight; 12 questions cannot reach that, so the teaser reports
  from what it asked and publishes `inputCoverage` alongside every pillar. The
  result page and the method section both say so in plain language, and
  `MAX_METRIC_WEIGHT_COVERAGE` (computed, ≈43.9) is rendered rather than
  asserted.
- **No pillar scores from the fixture are rendered anywhere.** Per D3 those
  narrative numbers are not reproducible and several are impossible. The landing
  peek shows only the composite 58, which D3 confirms the real bands land on
  (57.7–58.5), plus one qualitative owner-dependency finding and one provenance
  quote. If the integrator's real projection lands outside 57.5–58.4, change
  `DEMO_PEEK.readinessScore` in `src/features/marketing/demo-peek.ts` — one line.
- **Email capture stores to `localStorage` and says so, twice.** There is no
  email backend, so the form does not pretend to be one: the copy before
  submitting and the confirmation after both state that nothing was sent, no
  message will arrive, and nobody will contact you. It also handles a browser
  that refuses storage (private browsing) without claiming success.
- **Billing is mock and the pricing page says it in three places** — an `Alert`
  at the top, a line under every plan button, and the first pricing FAQ. No card
  form exists. Every plan CTA goes to `/login`.

### Contract mismatches / things the integrator must wire

1. **`/legal/disclaimer` is not in `src/contracts/routes.ts`.** The brief
   required a real disclaimer page and it is the most load-bearing legal page in
   this product. It is linked from the marketing footer and cross-linked from
   terms and privacy. Please add to `ROUTES`:
   `{ id: 'disclaimer', path: '/legal/disclaimer', label: 'Disclaimer', group: 'public', icon: 'file', auth: 'public', nav: false }`.
   Nothing breaks without it — the manifest is not used for routing — but the
   route exists and the manifest should know.
2. **There is no `/signup` route in the contract**, so every conversion CTA
   (pricing plans, scorecard result, landing FAQ) points at `/login`. If Agent C
   adds a distinct signup path, the hrefs are all in
   `src/features/marketing/pricing.ts` (`ctaHref`) and two `Link`s in
   `src/features/scorecard/result-panel.tsx`.
3. **`/demo` is linked from six places on the public surface** (header nav,
   footer, hero, product peek, scorecard flow and result, pricing CTA). It must
   exist and must render for an anonymous visitor, or the landing page's main
   secondary CTA is a 404.
4. **`INTEGRATION_NOTES.md` "Money is CENTS" is superseded.** `docs/DECISIONS.md`
   D2 and `src/lib/format.ts` both say dollars. I built on dollars. The one place
   cents still matter is `BenchmarkRecord.unit === 'money_cents'`, which
   `benchmarkValue()` divides by 100 at the display boundary. No benchmark
   currently uses that unit.
5. **Business math outside `src/projections/**`.** `src/features/scorecard/scoring.ts`
   computes a score. This is a deliberate, contained exception to AGENTS.md rule
   8: it never reads a fact, never touches Supabase, is never persisted, cannot
   move a real score, and runs entirely in the browser. It is kept out of the
   React components regardless. If you would rather it lived in `src/projections`,
   the module is pure and moves with no changes.
6. **Two `localStorage` keys are now claimed by the public surface:**
   `handover.scorecard.answers.v1` and `handover.scorecard.email.v1`. (The theme
   toggle already owns `handover.theme`.)
7. **Nothing on the public surface reads `env`, Supabase or auth**, so all of it
   renders with `AI_ENABLED=false`, with an empty database, and with no session.
   The scorecard works with JavaScript enabled and degrades to a visible,
   readable first question without it.

### Not done / stubbed

- No `sitemap.ts` or `app/robots.ts` — I shipped a static `public/robots.txt`
  instead so it cannot collide with a generated route someone else adds. If you
  add `src/app/robots.ts`, delete `public/robots.txt`; the static file wins and
  you will chase it.
- No OG image. `metadata.openGraph` is set per page with title, description and
  url, but there is no `opengraph-image` — that needs a real asset.
- The header nav has no active-state highlighting on the pages under
  `(public)/layout.tsx`. `MarketingShell` accepts `activeHref` and the plumbing
  is there; a shared layout cannot know the pathname without a client hook, and
  the brief limits `'use client'` to the scorecard and the theme toggle. Wire it
  if you want it.
- Legal pages carry an effective date of 2026-08-01 and Delaware as the
  governing law. Both are placeholders a lawyer should set.

---

## B — Demo and dashboard

### What exists now

**Demo** (`src/app/demo/**`, `src/features/demo/**`)

- `/demo` — free exploration of Cascade Pest Control, rendered by the *same*
  `DashboardView` the authenticated home uses, so the demo cannot show a shape
  the product does not have.
- `/demo/tour?step=1..7` — the guided tour. Seven steps, one story (the largest
  customer held together by a Thursday golf game), following the whole loop:
  owner's answer → extracted fact → measurable risk → buyer objection →
  playbook section → corrective action → improved readiness. It is a Server
  Component driven by `?step=`, so every step is a shareable URL and it works
  with JavaScript off.
- `/demo/pillars/[pillar]` — a pillar opened up, through the shared
  `PillarDetail`.
- All three read **only** through `er_demo_read` (`readDemoOrg`). No table is
  ever queried directly, no model is ever called, and `AI_ENABLED` is not read
  anywhere in the feature.
- Every write control is rendered and disabled with a written explanation
  (`DisabledAction` / `DisabledActionRow`), never hidden.

**Dashboard** (`src/app/(app)/dashboard/**`, `src/features/dashboard/**`)

- Readiness dial + grade and evidence completeness are separate figures on the
  same card and are never combined. `provisional` is shown whenever available
  pillar weight is under 100%, alongside the available-weight bar and per-pillar
  input coverage.
- Eight pillar bars with published weights, each clicking through to
  `${links.pillarBase}/${pillarKey}`; "what's costing you the most" (top 3 gaps
  by value impact); interview progress by arc and domain with a resume CTA;
  next best actions; recent activity; staleness computed on read; and the price
  expectation gap stated as a fact.
- `readDashboard(userId)` in `src/features/dashboard/read.ts` reads
  `er_score_run` + `er_score_pillar` + `er_projection_result` and casts the
  stored `Json` to the frozen `ProjectionOutputByKey` types. **No business
  metric is computed anywhere in my directories.**

**Score traceability** — the reusable piece other agents should import:

```ts
import { buildTrace, TracedFigure, TraceDisclosure, TracePanel, TraceStrength }
  from '@/features/dashboard';
```

`buildTrace({ label, display, method, projection, factIds, index, missing })`
resolves a projection's `usedFactIds` against a `TraceIndex` and returns a
`TraceRecord`. `TraceDisclosure` renders it as a `<details>` — a Server
Component, no JavaScript, prints open. Ids it cannot resolve are reported as
"N further inputs not shown", never dropped. Drop one next to any number.

### Things the integrator must wire up

- **`src/app/(app)/layout.tsx` is not mine.** My dashboard page renders only
  its own content inside `PageContainer` and assumes that layout supplies
  `AppShell`. It landed while I was building; I have not touched it.
- **Org resolution is temporary.** `readDashboard` picks the first row of
  `er_member` for the signed-in user. Swap it for Agent C's org resolver via
  `@/features/org` once that barrel exports one.
- **Two entry points, on purpose.** `@/features/dashboard` is client-safe;
  `@/features/dashboard/server` carries `readDashboard` and imports
  `server-only`. Do not re-export the latter from the former.
- Work items are matched to a pillar by **title** against `gap.ranking`
  output. If Agent D or G can put the pillar key on `er_work_item.source_type`
  / `source_id`, delete `buildWorkItems`'s title match.
- The dashboard links to `/analysis/pillars/[pillar]`, `/analysis/readiness`,
  `/interview`, `/interview/[sessionId]`, `/work/action-plan`, `/activity`,
  `/financials/price-gap`, `/financials/valuation` and `/artifacts`
  (`APP_LINKS` in `read.ts`). All are in the frozen route manifest; they must
  exist before the dashboard stops 404-ing on click.

### Contract gaps found

- **`er_demo_read` returns no observation quotes, no sessions and no
  requirement states.** Provenance in the demo therefore falls back to
  `src/features/demo/quotes.ts`, which carries Ray Whitfield's twenty-four
  answers transcribed verbatim from `docs/fixture.md` §11 and matched to live
  facts by fact key. Demo interview progress is derived from the fact keys the
  payload *has* against the fact keys its projections report as *missing* —
  both real, nothing estimated. If `er_demo_read` gains `observations`,
  `sessions` and `requirementStates`, the fallback can be deleted.
- **`ValuationRangeOutput` has no dollar expectation gap**, only
  `expectationGapLowPct` / `expectationGapHighPct`. The price-gap card
  therefore states the gap as a percentage and shows the two figures side by
  side rather than subtracting them, because subtracting them here would be
  business math outside `src/projections/**`.
- `DemoPillar` (the flat pillar row in the RPC) has no `metrics`, so the pillar
  detail page needs the pillar-shaped projections
  (`owner.dependency`, `customer.concentration`, …) to be present in
  `payload.projections`. Without them the page renders the real
  "no metric has an input yet" empty state.
- `docs/fixture.md` §12.1 uses pillar weights documentation 10 / legal 8; the
  frozen `PILLAR_WEIGHT` is 12 / 6. I render whatever the projection publishes
  (per `docs/DECISIONS.md` D3) and never the fixture's narrative numbers.
- INTEGRATION_NOTES section I says "Money is CENTS". `docs/DECISIONS.md` D2 and
  `src/lib/format.ts` say **dollars**, and everything I built passes dollars to
  `formatMoney`.

### Verified

- `npx tsc --noEmit`: **0 errors** in `src/features/{demo,dashboard}/**`,
  `src/app/demo/**` and `src/app/(app)/dashboard/**`.
- Every screen handles EMPTY, PARTIAL and FULL: an unseeded demo org renders
  `DemoUnavailable`; a payload with facts but no projections renders each
  card's own empty state (score "not scored yet", pillars "no pillars scored
  yet", gaps "no priced gaps yet", valuation "no range calculated yet"); the
  tour renders its scripted narrative with "not in this dataset" in place of
  every unbound figure; a brand-new authenticated org gets `DashboardEmpty`,
  which lists the six things that will appear and how long each takes.
- No `TODO` in any user-visible string.

---

## C — Auth · Orgs · Intake · Settings

### What I built

**Auth** (`src/features/auth`, `src/app/(auth)/**`, `src/app/auth/**`) — Supabase email
OTP. `/login` and `/signup` share one two-step form (email → six digits) with a
paste-tolerant code box (strips spaces and dashes, auto-submits on six digits) and a
45-second resend cooldown. `/auth/callback` also accepts the magic link Supabase puts in
the same email (`token_hash` and PKCE `code`). Every provider error is translated in
`messages.ts` — a raw Supabase string never reaches a screen. Sign-out is a form POST, so
no prefetcher can end a session.

**Authenticated layout** (`src/app/(app)/layout.tsx`) — the only place access control
lives. No session → `/login?next=`; no membership → `/onboarding`. Both destinations sit
in `(auth)`, outside this layout, so neither redirect can loop. Loads org + membership
once via `requireOrgContext()` and fills the shell slots: org switcher, role badge,
account link, sign-out, and a "finish your profile" banner.

**Orgs** (`src/features/org`) — create (business or advisor), rename, switch, members
table with the four roles, invite by email with role and expiry, invitation list, accept
landing page at `/invite/[token]`, data-export request, and a real delete flow.

**Intake** (`src/features/intake`, `/intake/[step]`) — six steps: the business, how big it
is, you and the business, the money, who pays the bills, what you want out of it. 33
questions, 27 of them mapped to taxonomy fact keys. Resumes where you left off, saves per
step, and "I don't know" is a checkbox on every question that records `is_unknown` with a
reason instead of blocking.

**Settings** (`/settings/{organization,members,billing,profile,data}`) — plus a
`/settings` → `/settings/organization` redirect and a shared tab layout.

### Things you need to know

- **Org context is a cookie**, `handover.org` (httpOnly, lax). It is a *preference only* —
  `requireOrgContext()` re-checks membership against `er_member` on every request and RLS
  is the real gate. Import `requireOrgContext` from `@/features/org` rather than
  re-querying membership; it is already loaded once per request.
- **Intake creates two entities** and every other feature should reuse them rather than
  making its own: `er_entity` with `external_key = 'business'` (`entity_type` `business`)
  and `external_key = 'owner'` (`entity_type` `person`, `parent_id` = the business). Look
  them up by `external_key`, not by name.
- **Intake writes only through `er_commit_turn`**, inside an `er_session` with
  `kind = 'intake'`. Migration 0005 landed while I was building and is what makes this
  possible — `period_key` carries the three-year revenue series
  (`business.revenue.annual` at `fy2025` / `fy2024` / `fy2023`) and
  `is_unknown` + `unknown_reason` carry a declared unknown.
- **Draft answers live on `er_session.metadata.intake`** (`{ draft, progress, updatedAt }`).
  Written *before* the commit so a failed commit never loses typing, and rewritten after
  with what actually committed. Never treat it as canonical — it is a scratchpad.
- **`hasBusinessProfile`** = the org has at least one `er_fact` with `status = 'current'`.
  Advisor orgs are exempt. A read failure returns `true`, so a transient error cannot
  shove someone into a wizard they do not need.
- **The intake redirect is a client gate, not a server redirect** (`ProfileGate`). A Next
  16 layout cannot see the pathname, and `/intake` is a child of `(app)/layout.tsx`, so a
  server redirect to it would loop forever. `useSelectedLayoutSegment()` gives the one
  piece of information needed. Segments allowed through with no profile: `intake`,
  `settings`, `advisor`. **Add yours to `ALWAYS_ALLOWED` if a screen must work on an empty
  org.** Auth is still enforced server-side, before this renders.
- **`/settings/sharing` is linked from my settings tab bar but the page is not mine.**
  It is in the frozen manifest and belongs to the sharing feature. Until it exists that
  tab 404s.
- **Routes I added that are not in the frozen manifest:** `/signup`, `/onboarding`,
  `/auth/error`, `/intake/[step]`, `/intake/done`, `/settings`, `/settings/profile`,
  `/settings/data`. All `nav: false` in spirit — none of them need a manifest entry to
  work, but add them if you want them in the sidebar. `/invite/[token]` matches the
  manifest path; the file lives in `src/app/(auth)/invite/[token]` so it gets the public
  shell and can handle its own auth redirect.

### Two blocking database defects (both one-liners, neither mine to fix)

1. **`er_json_matches` predates the 0003 `data_type` widening.** It handles
   `string | date | number | money | integer | percent | boolean | enum | object | array`
   and falls through to `false` for everything else. Migration 0003 widened
   `er_fact_definition.data_type` to the taxonomy vocabulary and 0004 seeds
   **`text`, `percentage`, `json`, `entity_ref`** — none of which `er_json_matches`
   recognises. `er_commit_turn` therefore raises `invalid value for fact <key>` for every
   one of them.

   This blocks **7 of the 27 intake fact keys**: `legal.state_of_formation` and
   `employee.role` (`text`), and `ownership.holder_pct`, `business.gross_margin_pct`,
   `customers.top1_revenue_pct`, `revenue.recurring_pct`, `revenue.contracted_pct`
   (`percentage`). Concentration and recurring-revenue percentages are not optional
   colour — they are score inputs.

   I have coded to the contract and surfaced the failure honestly (the step reports that
   nothing was saved and suggests marking the answer unknown). The fix:

   ```sql
   -- add to the CASE in public.er_json_matches, alongside the 0001 vocabulary
   when 'text'       then jsonb_typeof(p_value) = 'string'
   when 'percentage' then jsonb_typeof(p_value) = 'number'
     and (p_value #>> '{}')::numeric between 0 and 100
   when 'json'       then jsonb_typeof(p_value) in ('object','array')
   when 'entity_ref' then jsonb_typeof(p_value) = 'string'
   ```

2. **`er_invite` cannot be updated by anyone.** 0001 grants only column-level `SELECT` to
   `authenticated` and creates only `er_invite_select`; there is no UPDATE grant and no
   UPDATE policy, and 0002–0005 do not add one. `revokeInviteAction` therefore always
   fails. The button is still there and the failure message is truthful (the link is
   single-use, email-bound and expiring), but withdrawing an invitation does not work.

   ```sql
   grant update (status) on public.er_invite to authenticated;
   create policy er_invite_update on public.er_invite
   for update to authenticated
   using (public.er_is_org_admin(org_id))
   with check (public.er_is_org_admin(org_id) and status in ('revoked','expired'));
   ```

### Smaller contract mismatches

- **`src/contracts/database.ts` is generated from the pre-0003 schema.** It is missing
  `er_fact.period_key` / `is_unknown` / `unknown_reason`,
  `er_coverage_requirement.required_fact_keys`, and
  `er_fact_definition.cardinality` / `subject_entity_kind`. Two reads in
  `src/features/intake/queries.ts` widen their rows explicitly with a `why:` comment.
  **Please regenerate after 0003–0005 land** and delete those two casts.
- **Three intake answers have no taxonomy key**, so they are recorded as `er_entity`
  attributes and are explicitly *not* facts: `legalName` and `industry` on the business
  entity, `yearsOwned` on the owner entity. If the taxonomy ever gains
  `business.legal_name` / `business.industry` / `owner.years_owned`, move them.
- **`legal.years_in_operation` is derived from a typed founding year** (calendar
  subtraction in `factValueFor`, not a business metric — nothing in `src/projections`
  reads the raw year). The year itself is kept as an entity attribute.
- **Data export has no pipeline.** `requestDataExportAction` writes an `er_event` with
  `event_type = 'data_export.requested'` and the screen says a person will send it within
  five working days. Wire it to something real before launch, or change the copy.
- **Delete-my-org-data deletes the `er_org` row.** Every `er_*` table hangs off it with
  `on delete cascade`, and 0002 fixed the composite `ON DELETE SET NULL` actions that
  would otherwise have hard-failed. Demo orgs are refused by policy *and* by the action.
  Confirmation is the exact business name, typed.
- **`er_requirement_state` is written outside `er_commit_turn`** (plain upsert in
  `writeRequirementStates`). It is a derived read-back of `er_fact`, not canonical truth,
  and the RPC only accepts it bundled with a turn. Ordinary writer policies cover it.

### For whoever owns the dashboard and the analysis screens

`ProfileGate` will bounce an empty org to `/intake` before your page renders, so you do
not need an "add your business first" empty state — but your page must still render
without throwing once *one* fact exists, because that is enough to clear the gate.

---

## E — Interview engine + AI

### What exists

**Feature** `src/features/interview/**` (barrel: `index.ts`; `next-intent.ts`
untouched). `constants.ts` holds the 3 arcs, 14 domains, their opening
questions, and a hand-written owner-voice question for **all 88 seeded
intent keys**. `scripted.ts` phrases all four `NextIntent` kinds.
`taxonomy.ts` loads `er_fact_definition` + `er_coverage_requirement`.
`intent-context.ts` adapts DB state to the frozen selector.
`session-repository.ts` owns lifecycle, metadata and the aggregate read.
`turn-service.ts` runs the turn. `entities.ts`, `conflicts.ts`, `refresh.ts`,
`rpc.ts`, `progress.ts`, `types.ts` support it.

**AI** `src/lib/ai/{runtime,extract-turn,phrase-question,credential-safety}.ts`
(the two frozen files untouched). Models only ever via
`gateway(env.AI_INTERVIEW_MODEL)`; no API key is read or referenced anywhere.

**Routes** `POST /api/interview/turn` (streaming), `POST|PATCH
/api/interview/session`, `POST /api/interview/conflict`. All
`runtime='nodejs'`, `maxDuration=60`, zod-validated, never Server Actions.

**UI** `src/app/(app)/interview/{page,[sessionId],coverage,conflicts}` plus
`components/`. Streaming chat, per-domain progress rings, "why buyers ask
this" (real `buyer_reason`, never generated), Web Speech dictation with a
text fallback and an explicit unsupported state, sitting timer, time-remaining
estimate, running capture list, resolution cards, session summary.

### The turn, in order

Validate → scrub credentials → extract (skipped entirely when `AI_ENABLED` is
false — the branch is before any model construction) → resolve entities →
**select the next intent** → one `er_commit_turn` → update session metadata →
**only then** stream. `er_append_assistant_question` and the `er_ai_call`
ledger writes happen after the text is final; both are non-critical and the
loader recovers from either failing.

`er_commit_turn` v2 is honoured: `period_key: 'current'` on every fact,
`is_unknown` + `unknown_reason` for a genuine "I don't know" (value omitted,
never null-valued), `derived_from` typed and available but unused here (the
interview writes no derived facts). `nextIntentKey` is never read off the
result — the server already knows it.

### Things you need to know

- **`(app)/layout.tsx` does not exist.** My pages render `PageContainer`
  directly, like `dashboard/page.tsx`. Whoever adds the authenticated layout
  should not need to change my pages.
- **`src/contracts/database.ts` predates migrations 0003 and 0005.** Selecting
  `er_fact.period_key|is_unknown|unknown_reason`,
  `er_fact_definition.subject_entity_kind|buyer_reason` or
  `er_coverage_requirement.label|required_fact_keys|applicability_rule`
  resolves to `SelectQueryError`. `rpc.ts` exports `looseFrom`/`looseRows`, a
  read-only escape hatch used only for those columns, and an `UntypedRpc` cast
  for the four RPCs added by 0002/0005 (`er_append_assistant_question`,
  `er_resolve_conflict`, `er_record_ai_call`, `er_append_event`), which are
  also missing from the generated `Functions` map. **Delete both once
  `database.ts` is regenerated against 0005.** Same root cause as the
  `artifacts` and `sharing` typecheck errors currently in the tree.
- **Session lifecycle is `phase` in `er_session.metadata`**, mapped onto the
  four SQL statuses: draft/active/review → `active`, paused → `paused`,
  complete → `completed`. Read `phase`, not `status`.
- **`er_session.turn_count` is the optimistic version.** Clients send
  `expectedVersion`; a mismatch is a 409, so two tabs cannot both advance.
- **Requirement states are keyed to the primary `business` entity** — 88 rows
  per org, not 88 per entity. `ensureBusinessEntity` creates it on demand with
  `external_key = 'business:primary'`.
- **Coverage here is agenda progress, not the score.** No business metric is
  computed in this feature. With `AI_ENABLED=false` a substantive answer marks
  its requirement `partial` at 0.75, so scripted coverage tops out at 75% —
  that is honest, not a bug.
- **`getInterviewOrg()`** is my non-redirecting equivalent of
  `requireOrgContext`; it reads the same `ACTIVE_ORG_COOKIE` (imported from the
  `@/features/org` barrel) so both agree on the active org. Swap it if the org
  feature ever exports a non-redirecting resolver.
- **Two selector guards live outside the frozen file:** answering a
  domain-switch offer resets `turnsInCurrentDomain`, and a third offer is
  suppressed by re-running the selector with the clock zeroed. Without these
  the two-ask ledger cap would start rejecting questions mid-sitting.
- **Credential safety is enforced twice** — `scrubCredentials` on the raw
  answer before it reaches SQL, and `sanitizeExtraction` over every proposed
  observation, fact and note. Redacted substrings are never persisted or
  logged, and the interviewer deflects with a fixed sentence.

---

## G — Work items, collaboration, advisor, admin

### What I built

**Work** (`src/features/work/**`, `/work`, `/work/[workItemId]`, `/work/action-plan`,
`/work/data-room`, `/work/contributors`) — one `er_work_item` abstraction for all six
types. List and board views, filters for type/severity/owner/timeframe/status, five sort
orders, bulk status/owner/timeframe/due-date, and a printable action plan grouped by
horizon. Item detail renders the five required panels: what a buyer sees, why it costs
money, the fix, the evidence, and the dollar scenario with every assumption stated.

**Gap register** — unsatisfied `er_coverage_requirement` rows, ranked by stored
importance, with the `gap.ranking` projection's dollar-ranked view above it when it has
run. "Add to plan" promotes a requirement into an `er_work_item` with
`source_type='coverage_requirement'`.

**Data room** — a 39-item standard SMB diligence catalog in
`src/features/work/data-room-catalog.ts`, backed by `er_document` (status, link,
`metadata.checklist_key`) plus an optional `data_room` work item (owner, due date). The
page says plainly that Handover stores no files.

**Collaboration** (`src/features/collaboration/**`, `/activity`) — `resolveWorkspace()`,
the shared `CommentPanel`, in-app `@handle` mentions, an `er_event` activity feed with
category/window/actor filters, and employee contribution links.

**Advisor** (`/advisor`, `/advisor/[orgId]`, `/advisor/connect/[advisorOrgId]`) —
portfolio cards, book-level analytics, branding fields, and a copyable client link.

**Admin** (`/admin/metrics`, `/admin/ai`) — funnel by arc, `er_ai_call` ledger by
purpose/model with p50 and p95 latency and error grouping, behind an email allowlist.

### Contract mismatches and things you must know

1. **`er_append_event` is missing from `src/contracts/database.ts`.** Migration 0002
   defines it, but the generated `Database['public']['Functions']` map does not list it,
   so `supabase.rpc('er_append_event', ...)` does not typecheck. `appendEvent()` in
   `src/features/collaboration/events.ts` casts to a minimal RPC surface with a `// why:`
   comment. **Regenerate `database.ts` and delete that cast.** The same is true of
   `er_append_assistant_question` and the AI-call logger, if anyone needs them.

2. **RLS does NOT scope an `employee` to one domain.** `er_can_read_org` grants SELECT on
   every `er_*` table to *any* member, including `employee`. The single-domain scope is
   enforced entirely in my query layer — `loadWorkBoard`, `loadWorkItem`,
   `loadGapRegister` and `loadDataRoom` drop the money columns from the select list and
   filter out every row outside the assigned domain, and `loadWorkItem` returns `null` for
   a URL an employee should not reach. **This is app-layer defence only.** A future
   migration should add a role check to the SELECT policies; until then, any new feature
   reading `er_*` must go through `resolveWorkspace()` and honour
   `context.canSeeMoney` / `context.employeeDomain`.

3. **Employee domain scope is stored in `er_org.settings`,** because `er_member` has no
   scope column: `settings.employeeScopes[userId] = { domain, assignedAt, assignedBy }`,
   plus `settings.employeeInviteScopes[email] = domain` for invitations that have not been
   accepted yet (an employee cannot write `er_org`, so nothing can promote the pending
   value on their behalf). If you add a scope column, `readEmployeeDomain()` is the only
   reader.

4. **`er_comment.target_type` allows only** `artifact | artifact_section | work_item |
   conflict | document`. The brief asked for comments on analysis views; that is not
   possible without a migration. `CommentPanel` is mounted on work items today and is
   ready for the other four.

5. **An `employee` cannot comment at all** — `er_comment_insert` requires
   `er_can_write_org`, which excludes the role. The panel says so rather than showing a
   Postgres error. If contributors are meant to leave notes, the policy needs widening.

6. **An advisor cannot connect themselves to a client.** `er_advisor_link_write` requires
   `er_is_org_admin` on the *business* org, so the invite is a copyable link the client
   opens at `/advisor/connect/[advisorOrgId]` and confirms. Related: a business owner
   **cannot read the linked advisor org's name** — `er_org_select` needs membership or a
   link in the other direction — so the connect page shows the name from the URL and
   labels it as unverified. Worth a narrow RPC later.

7. **`er_score_run` is append-only to `authenticated`** (0002 revoked INSERT), so
   completing a work item cannot re-score. `loadScoreTrajectory` shows the recorded score
   from `er_score_run` and a clearly-labelled *projected* figure built from the stored
   `score_lift` values. Whoever owns the scoring path should re-run it after a completion
   so the projection collapses into a real number.

8. **`HANDOVER_ADMIN_EMAILS` is read directly from `process.env`** in
   `src/features/admin/allowlist.ts`, because `src/config/env.ts` is frozen and has no
   admin key. Comma-separated, **deny-by-default** (an empty value locks everyone out).
   Please fold it into `env.ts` and `.env.example`. The admin pages state on-screen that
   they are a local operator view over the orgs the account can already read — there is no
   service-role key, so there is no cross-tenant console.

9. **Routes not in the frozen `ROUTES` manifest.** I added `/work/[workItemId]`,
   `/work/contributors` and `/advisor/connect/[advisorOrgId]`. All three are required by
   the brief (item detail, employee links, client invite) and none of them collide.
   `/work/action-plan` and `/work/data-room` are static segments and resolve ahead of
   `/work/[workItemId]`.

10. **Org selection is delegated to `requireOrgContext()`** from `@/features/org`, so my
    pages and the `(app)` shell can never disagree about which business is on screen.
    `resolveWorkspace()` adds only the employee scope and the money gate on top. It does
    duplicate the `er_org` read to get `settings`; if `OrgContext` ever carries `settings`,
    delete that query.

### Exported for other agents

`@/features/collaboration` — `resolveWorkspace`, `WorkspaceGate`, `CommentPanel`,
`ContributorPanel` (mount it on `/settings/members` if you want it there too),
`EmployeeScopeBanner`, `appendEvent`, `freshnessFrom`/`freshnessTone` (derive-on-read
staleness), `countOpenComments`, `listOrgPeople`.
`@/features/work` — `loadWorkBoard`, `loadGapRegister`, `loadScoreTrajectory`,
`WORK_TYPE_LABEL`, `severityLabel`, `DATA_ROOM_CATALOG`.
`@/features/advisor` — `loadAdvisorPortfolio`, `readAdvisorBranding`. **The print routes
should call `readAdvisorBranding(advisorOrg.settings)` for the `{ name, logoUrl }` header
block.**

### Verification

`npx tsc --noEmit` reports **zero errors in my files**. The five files that still error
(`features/artifacts/repository.ts`, `features/sharing/links.ts`, and three
`supabase/fixtures/*.ts` with `.ts` import extensions) belong to other agents. No deep
cross-feature imports, no `TODO` strings, every list has a real empty state, and every
route renders with EMPTY, PARTIAL and FULL data.

---

## F — Artifacts, sharing, print

### What I built

**One artifact engine, nine templates.** `er_artifact` / `er_artifact_version` /
`er_artifact_section` back all nine. `src/features/artifacts/templates.ts` was
not touched. Engine: `repository.ts` (CRUD, version cloning, section save),
`packet.ts` (the evidence packet), `generate.ts` (single generator, all nine
templates), `provenance.ts`, `diff.ts`, `review.ts`, `markdown.tsx`,
`document.tsx`. Deterministic sub-features that need no model:
`diligence.ts` (56-question buyer list), `data-room.ts` (60-item register),
`registry.ts`, `sops.ts`, `teaser-guard.ts`, `personas.ts`.

**Routes.** `/artifacts`, `/artifacts/[artifactId]`,
`/artifacts/[artifactId]/versions/[versionId]` (side-by-side LCS diff via
`?compare=`), `/artifacts/{sops,objections,diligence,data-room,registry,refresh}`,
`/share/[token]`, `/print/artifacts/[artifactId]`, `/print/share/[token]`,
`POST /api/artifacts/{generate,grill}`.

### Things you need to know

- **`src/contracts/database.ts` is stale.** `er_share_access_log.denial_reason`
  (migration 0002) is missing from it, so `listAccessLog` asserts its row shape
  through `unknown` with a comment. Regenerate the types and delete the cast.
- **`er_create_share_link`'s generated `p_artifact_version_id` is `string`, but
  the SQL is nullable** and null is the documented "always serve the newest
  approved version". One cast in `links.ts`, marked. Fix on regeneration.
- **`getOrgContext()` in `src/features/artifacts/org-context.ts` is a
  placeholder** for whatever the auth/orgs package ends up owning. One file, one
  function, reads a `handover_org` cookie then falls back to the user's first
  active membership. Swap it and re-export from the barrel; every caller
  imports it from `@/features/artifacts`.
- **Two routes are not in the `ROUTES` manifest** (frozen, so I could not add
  them): `/artifacts/data-room` and `/artifacts/registry`. They work and are
  linked from `/artifacts`, but they get no sidebar entry until someone adds
  them. Note `/work/data-room` in the manifest is a different, work-owned page.
- **`/settings/sharing` is not mine.** Mount `ShareManager` from
  `@/features/sharing` there — it takes `targets`, `links`, `accessLog`,
  `canAdminister`, `origin`, `defaultExpiresLocal`. `listShareLinks` and
  `listAccessLog` give you the last two arguments.
- **I did not create `src/app/(app)/layout.tsx`.** Whoever owns the authenticated
  group must add it; my pages render inside whatever it provides.
- **Projections are read from `er_projection_result`, not imported.** No
  dependency on `src/projections/**` existing. Missing rows degrade to "the
  analysis has not run yet" banners, not exceptions.

### Decisions worth challenging

- **Generation is one section per POST**, with the client looping. That is what
  keeps it inside `maxDuration = 60`, makes each section durable on its own, and
  keeps it honestly user-request-bound. There is no job and no cron.
- **A denied `er_share_link_read` is data, not an exception.** `read.ts` maps
  `{ ok: false }` to `{ outcome: 'denied' }`. The visitor sees one sentence for
  every failure mode — unknown link, revoked, expired, exhausted, locked out,
  wrong passcode — because distinguishing them turns the endpoint into an
  oracle. The owner sees the real reason in the access log.
- **The passcode never goes in the URL.** A gate form posts it into an httpOnly,
  path-scoped cookie and redirects. The RPC is only called when the visitor
  deliberately opens the link, so refreshing a page cannot burn through the
  five-attempt lockout.
- **Print, not PDF.** `/print/**` renders real `@page` rules, repeating
  running headers and footers via fixed positioning, page-break control, and a
  watermark that survives a printer dropping backgrounds. The button says
  "Print / Save as PDF" everywhere. Nothing claims to generate a file.
- **Teaser anonymity is enforced twice** — generated text is redacted before it
  is persisted, and stored text is re-checked on every page load and again at
  the approval gate, because a person can paste a name into the editor.
- **The grill session is ephemeral.** A rehearsal transcript is not canonical
  truth about the business, and persisting it anywhere near `er_message` would
  put non-facts next to the only path allowed to create facts.

### Stubbed / not done

- Comments on sections (`er_comment` exists; the collaboration agent owns it).
- No seeded artifact content — the Cascade fixture's artifact rows come from
  whoever owns `supabase/fixtures/**`. My pages render correctly with zero
  artifacts, one empty version, and a full document.
- `npx tsc --noEmit` is clean for every file I own. The 19 remaining errors are
  all `supabase/fixtures/*.ts` (TS5097, `.ts` import extensions) and belong to
  another agent.
