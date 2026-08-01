# Handover — final plan (v2, post 4 Codex rounds)

> **Handover** — the AI exit interview that turns a business into a playbook.
> From Ideabrowser Idea of the Day, 2026-07-31: "Exit readiness app for retiring biz owners."

## Context

~230,000 boomer-owned US businesses need to change hands every year this decade. In all of 2025,
9,586 small businesses actually closed a sale on BizBuySell. 70%+ of listed small businesses never
sell, for three named reasons: **the business depends on the owner**, **the financials are messy**,
and **the revenue is unpredictable**. Only 14% of owners have had a professional valuation; 29%
will offer seller financing against 90% of buyers who expect it.

Handover interviews the owner the way a buyer would, extracts what's in their head into canonical
facts, scores how sellable the business actually is, pre-empts the objections that kill deals, and
compiles an operating playbook a stranger could run the business from.

Business model from the source: **$499 per interview, $99/mo to keep it current**, advisor seats,
and a broker channel.

## The one architectural idea

Everything is a **projection over one resolved fact snapshot**:

```
messages / intake forms / CSV uploads
        ↓  (LLM proposes, never decides)
   observations + evidence
        ↓  (validation + conflict resolution, in one Postgres transaction)
   canonical facts  ──►  snapshot
        ↓  (deterministic TypeScript, versioned)
   projections
        ↓
score · concentration · seasonality · SDE · valuation · net proceeds · gaps ·
playbook · SOPs · objections · diligence pack · teaser · CIM · action plan
```

The LLM proposes observations and writes prose. **It never computes a business metric and never
mutates canonical truth.** That is what keeps 25 features from disagreeing with each other, and
it's what makes a large surface achievable instead of a pile of inconsistent screens.

Two numbers are always shown side by side and never merged:
- **Readiness Score** — how sellable the business is.
- **Evidence Completeness** — how much we actually know, and how well supported it is.
Merging them would reward owners for inventing answers and punish an honest "I don't know."

Every fact carries an **evidence grade**: `owner_stated` (0.40) · `collaborator_stated` (0.60) ·
`document_supported` (0.85) · `third_party_verified` (1.00), plus `disputed`.

## Stack (frozen)

`next@16.2.12` · `react@19.2.8` · `ai@7.0.47` + `@ai-sdk/react@4.0.50` ·
`@supabase/ssr@0.12.4` + `@supabase/supabase-js@2.111.0` · `zod@4.4.3` · `tailwindcss@4.3.3` ·
`typescript@5.9.3` · Node 22+.

- **Models via Vercel AI Gateway** — `gateway('anthropic/claude-sonnet-5')` for interview turns,
  `anthropic/claude-opus-5` for artifact synthesis. Authenticates by OIDC on Vercel; **no API key
  anywhere**. `AI_GATEWAY_API_KEY` is deliberately never set (it would take precedence over OIDC).
- **`AI_ENABLED=false` fallback** runs a deterministic scripted interview, so the public demo can
  never break on a model outage or a missing token.
- **Supabase**, shared project, `public` schema, `er_` prefix, RLS on all 34 tables, Supabase Auth
  email OTP. **No service-role key exists** — privileged paths (invite acceptance, share-link
  reads, demo reads, turn commits) go through narrow `SECURITY DEFINER` RPCs with
  `search_path = ''`. Cron is replaced by derive-on-read staleness.
- Streaming is a **Route Handler**, never a Server Action. Facts commit transactionally *before*
  the next question streams; nothing critical depends on `onEnd`.

## Knowledge layer

- **265 canonical fact keys** across 14 domains, versioned, with a hard prohibition: no fact key
  may ever hold a password, PIN, alarm code, API key, bank credential or recovery phrase. The
  interviewer captures *who owns the system and how access transfers* instead, and is instructed
  to refuse credentials if offered.
- **88 coverage requirements** (importance 1–5, applicability rules) drive the interview agenda,
  the gap register and evidence completeness.
- **55 frozen score-eligible keys** feed the deterministic scorer. Nothing else can move a score.

## Scoring

8 pillars — owner dependency 20, financial hygiene 15, revenue quality 15, customer concentration
12, team & succession 12, documentation 12, growth story 8, legal & clean-up 6. Each metric bands
to {0,25,50,75,100}; a pillar is unavailable below 60% known metric weight; no overall score is
emitted below 70% available pillar weight, and it is labelled *provisional* under 100%.
**Missing input is never scored as zero.** Dollar impact is a scenario calculation
(normalized SDE × multiple delta), never an LLM guess.

## Feature surface

**Public** — landing with sourced statistics, free 12-question readiness scorecard, pricing, FAQ,
legal/disclaimer, and a fully-seeded public demo.
**Interview** — 3 arcs / 14 domains, adaptive-feeling but deterministically ordered, streaming,
voice input, resumable across sittings, "why buyers ask this" panel, live coverage rings, gaps
from "I don't know", contradiction cards, ≤2 probes per topic, hard turn caps.
**Analysis** — readiness score + 8 pillars, evidence completeness, owner-dependency map, customer
concentration (top1/top3/HHI/transferability), seasonality calendar, financial hygiene, monthly
P&L via CSV, SDE normalization with per-add-back defensibility and evidence, indicative valuation
range, **net-proceeds-to-owner waterfall**, **price expectation gap**, benchmarks with provenance.
**Artifacts** — one versioned engine, nine templates: playbook, SOP library, objection pack,
diligence Q&A, teaser, CIM, action plan, refresh changelog, net-proceeds memo. Provenance on every
claim, section-level regenerate, review workflow (owner draft → CPA → broker → approved for
disclosure), markdown editing, version history, print routes.
**Objections** — three buyer personas (search fund / strategic competitor / SBA individual buyer),
grill sessions, and a 25–40 item objection pack with severity, trigger evidence, prepared answer
and the fix that removes it.
**Work** — unified work items (gap, cleanup, data-room request, conflict, refresh, objection fix)
with severity, owner, due date, estimated score lift and dollar scenario; score trajectory.
**Keep-current** — refresh sessions, staleness computed on read, changelog diffs.
**Collaboration** — invites and roles, employee single-domain contribution links, comments,
activity feed.
**Advisor** — portfolio of client businesses with readiness, completion and biggest gap; branded
export.
**Sharing** — disclosure-staged links (teaser / NDA / LOI / buyer-only), passcode, expiry,
watermark, access log, revoke.
**Platform** — mock billing entitlements, admin metrics, AI cost ledger, delete-my-data.

## Demo fixture

**Cascade Pest Control**, Bend OR — $1,420,300 TTM, 11 employees, scores 58/100. Financials
reconcile line by line across FY23–FY25 + TTM. February revenue troughs at $63,900 against a July
peak of $165,400. Seller-presented SDE $411,300 vs defensible $361,700. Top customer is 14.0% of
revenue on a pure handshake with a man who golfs with the owner every Thursday and is himself 66.
Ray asks $4.2M; the defensible range is $940K–$1.19M, and his after-tax net today is $331,640
against the $1.6M he told his CPA he needs. Exposed to `anon` only through `er_demo_read`, which
allow-lists columns. The demo never calls a model.

## Build

Integration freezes the scaffold and contracts, then ~8 workers build in parallel with strict
file ownership, then integration merges, builds, and verifies in a browser.

Order: runtime spike → contracts → fixture → read models + demo → auth/orgs/intake →
deterministic analysis → interview engine → artifact engine → work items → sharing →
collaboration/advisor → billing/admin/legal → deploy.

## Deliverable

Private repo `anchitjaincfa/handover`, deployed on Vercel. Nothing persisted on the user's disk:
source lives in the session scratchpad, `node_modules` is ephemeral, real builds run on Vercel.
