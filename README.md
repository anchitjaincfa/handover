# Handover

An exit-readiness assessment for owners of established US small businesses.

Handover interviews the owner about how the business actually runs, extracts
canonical facts with an evidence grade attached to each one, scores how
sellable the business is against eight weighted pillars, and generates the
operating documents a buyer will ask for.

The product exists because of a gap in two numbers:

| | |
|---|---|
| Boomer-owned businesses that need to change hands each year | ~230,000 — Project Equity via Forbes, January 2026 |
| Small businesses sold on BizBuySell in all of 2025 | 9,586 — BizBuySell Insight Report |

Different sources and different methodologies, so the two are not subtracted
from one another — but the order of magnitude is the thesis. More than 70% of
small businesses that list never sell (Forbes, April 2025), 52% of owners say
they have an exit plan, and 14% have ever had a valuation (BizBuySell Insight
Report Q2 2026).

Every figure in this repository lives in `src/data/benchmarks.ts` with its
source, date, and sample size, and cannot be rendered without them.

---

## Running it

Requires Node 22.

```bash
npm install
cp .env.example .env.local     # then fill in NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm run dev                    # http://localhost:3000
```

Other scripts:

```bash
npm run typecheck              # tsc --noEmit — must be clean before any commit
npm run build                  # production build
npm run start                  # serve the production build
```

`AI_ENABLED` defaults to `false`. Every screen must work in that state; the
public demo must never depend on a live model call. When AI is enabled, model
traffic goes through Vercel AI Gateway authenticated by OIDC — there is no API
key in the environment. Locally that means `vercel dev`, or
`vercel env pull .env.local` for a token that lasts about twelve hours.

---

## Architecture

```
                        ┌────────────────────────────────┐
   Browser ────────────▶│  proxy.ts  (Next 16 root proxy)│
                        │  refreshes the Supabase session│
                        │  cookies; NO authorization here│
                        └───────────────┬────────────────┘
                                        │
              ┌─────────────────────────┴───────────────────────┐
              │                  src/app                        │
              │  (public)   (demo)   (share)  (print) (app)      │
              │   marketing  anon     token    paper   authed    │
              └───┬───────────┬─────────┬────────┬───────┬───────┘
                  │           │         │        │       │
                  │           │         │        │       │
   ┌──────────────▼───┐  ┌────▼─────────▼──┐  ┌──▼───────▼──────────┐
   │ src/components   │  │  RPC-only reads │  │ src/lib/supabase    │
   │  ui/  app-shell/ │  │  er_demo_read   │  │  browser · server   │
   │  (frozen kit)    │  │  er_share_link_ │  │  proxy              │
   └──────────────────┘  │  read           │  └──────────┬──────────┘
                         └─────────────────┘             │
                                                         ▼
   ┌──────────────────────────────────────────────────────────────┐
   │                       Supabase Postgres                       │
   │  34 er_* tables · RLS on all of them · 121 policies          │
   │  anon has ZERO table grants and exactly two EXECUTE grants   │
   └──────────────────────────────────────────────────────────────┘
```

### The knowledge pipeline

This is the part that matters. The model never writes a canonical fact.

```
  1. NEXT INTENT        src/features/interview/next-intent.ts
     Deterministic. A max-heap over open coverage requirements and open
     conflicts, with stable lexical tie-breaks. Conflicts outrank coverage;
     disputed outranks missing outranks partial; nothing is probed more than
     twice; 60 turns is the hard cap. No model involved.
                                   │
                                   ▼
  2. PHRASE THE QUESTION  src/lib/ai/prompts.ts → INTERVIEWER_INSTRUCTIONS
     The model is handed one already-chosen intent and may only put it into
     plain language. It cannot change topic, judge an answer, or compute
     anything. With AI_ENABLED=false the canned intent prompt is streamed
     verbatim and the interview still advances.
                                   │
                                   ▼  owner answers
  3. EXTRACT            src/lib/ai/extraction.ts
     A strict Zod schema (AI SDK 7 `output:`). The model proposes
     observations, canonical-fact candidates, requirement state updates, and
     credential redactions — each with an exact quote from the latest answer
     and an evidence grade. It may not invent, estimate, or normalize.
                                   │
                                   ▼
  4. RESOLVE            controller code (feature agents)
     The application, not the model, resolves entity externalKeys to entity
     ids, fact keys to fact_definition ids, and intent keys to requirement
     ids, then decides promote / conflict / drop.
                                   │
                                   ▼
  5. COMMIT             er_commit_turn RPC — the ONLY write path
     One idempotent transaction: the answer message, observations, canonical
     facts, requirement states, conflicts, the turn record, and the audit
     event. Nothing else may write a fact.
                                   │
                                   ▼
  6. PROJECT            src/projections/**
     Pure deterministic functions over an immutable FactSnapshot. Every
     projection returns { value, usedFactIds, missingFactKeys }, so any
     number on screen can name the facts behind it. Concentration, SDE,
     valuation, net proceeds, and the readiness score are all computed here
     and NOWHERE else — never in a component, never in a route handler.
                                   │
                                   ▼
  7. NARRATE            src/features/artifacts/templates.ts
     Nine artifact manifests, each naming the projections it may read. The
     model writes prose over already-computed numbers and may not change one.
```

### Contracts

`src/contracts/` is the serialization boundary and is frozen. Workers import
from it and never add aliases, alternate enums, or new projection keys.

| File | What it fixes |
|---|---|
| `domain.ts` | Every enum in the system, as `const` objects plus derived union types |
| `facts.ts` | Exactly 55 score-eligible fact keys (36 banded metrics + 19 derivation inputs), evidence weights, and the `FactSnapshot` reader interface |
| `projections.ts` | The 16 projection keys, the 8 pillars and their weights, and the output shape of every projection |
| `rpc.ts` | Argument and result types for all seven callable RPCs |
| `routes.ts` | The route manifest. The sidebar is generated from it |
| `database.ts` | Generated from the live schema. Regenerate after any migration |

### Directory map

```
proxy.ts                    Next 16 root proxy (NOT middleware.ts)
src/app/                    Routes. Server Components by default
src/config/env.ts           Zod-validated environment, server-only
src/contracts/              Frozen types
src/components/ui/          Frozen component kit, no external UI library
src/components/app-shell/   Frozen chrome, generated from routes.ts
src/lib/supabase/           The only three ways to make a Supabase client
src/lib/ai/                 Extraction schema and prompts
src/lib/format.ts           formatMoney (CENTS), formatPct (0–100), dates
src/data/benchmarks.ts      External figures, each with source and date
src/features/               Feature modules; cross-import only via index.ts
src/projections/            All business math. Pure functions
supabase/migrations/        Applied SQL
docs/                       taxonomy.md (fact definitions), fixture.md
AGENTS.md                   The worker contract. Read it first
```

---

## Rules that are not negotiable

Full text in `AGENTS.md`. The ones that bite hardest:

1. **Money is stored and passed in integer CENTS.** Percentages are 0–100, not
   0–1. `src/lib/format.ts` is the only thing that turns either into text.
2. **The LLM never writes a canonical fact.** `er_commit_turn` is the only
   write path, and the model never computes a business metric.
3. **Business math lives in `src/projections/` only.** Not in a component, not
   in a route handler.
4. **Every number shown to a user must be traceable** — a canonical fact with
   an evidence grade, or a projection output naming the fact ids it used. If
   you cannot source it, do not render it.
5. **No service-role credentials, ever.** Anonymous access is the two RPCs.
6. **Every screen works with `AI_ENABLED=false`.**
7. **No new dependencies.** The set in `package.json` is fixed.
8. **Next 16:** `await cookies()`, `await headers()`, `await params`,
   `await searchParams`. AI routes need `runtime = 'nodejs'` and
   `maxDuration = 60`. No `webpack` key in `next.config.ts`.
9. **AI SDK 7, not 5:** `instructions:` not `system:`, `result.stream` not
   `fullStream`, `onEnd` not `onFinish`, `output:` not `experimental_output:`,
   UI messages carry `parts` not `content`.

## Copy

Written for a 63-year-old business owner, not for engineers. Plain language,
short sentences, no jargon, no exclamation marks, no emoji in product UI. The
tool frequently has to tell someone that their life's work is worth less than
they hoped; the interface should read like a private-bank statement, not a
growth dashboard.
