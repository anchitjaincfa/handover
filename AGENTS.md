# Handover — worker agent contract (read this first, obey it exactly)

You are one of ~8 agents building **Handover** concurrently in the SAME working tree:
`/private/tmp/claude-501/-Users-anchitjain/0eec86bf-ce4b-4a72-85a7-047a1b6fe440/scratchpad/handover`

Handover is an AI exit-readiness app for retiring US small-business owners. It interviews the
owner, extracts canonical facts, scores how sellable the business is, and generates a buyer-ready
operating playbook. Full product spec: `docs/PLAN_v2.md`. Domain content: `docs/taxonomy.md`,
`docs/fixture.md`. Score spec + fixture volumes: `docs/score-spec.md` (sections 5 and 6).

## Hard rules

1. **Write only inside your assigned directories.** Never edit a file owned by another agent or a
   frozen file. If you need a change there, put a line in `INTEGRATION_NOTES.md` (append only,
   one bullet, your agent letter first) and code around it.
2. **Frozen files — read, import, never modify:**
   `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `proxy.ts`,
   `src/app/layout.tsx`, `src/app/globals.css`, `src/config/env.ts`, `src/contracts/**`,
   `src/lib/supabase/**`, `src/components/ui/**`, `supabase/migrations/**`.
3. **Do not add dependencies.** The dependency set is fixed. If you think you need one, you don't
   — write it yourself in your own directory.
4. **Do not run `npm install`, `npm run build`, or `next dev`.** Integration owns the build loop.
   Do not create `node_modules`. Write source only.
5. **No service-role Supabase credentials.** Ever. Server code uses the request-scoped client from
   `src/lib/supabase/server.ts`; browser code uses `src/lib/supabase/browser.ts`. Never construct
   a Supabase client any other way. Never create `middleware.ts` (Next 16 uses root `proxy.ts`,
   already written).
6. **Anonymous/demo access goes through RPCs only** (`er_demo_read`, `er_share_link_read`).
   `anon` has no table grants. Never query an `er_*` table without an authenticated user.
7. **The LLM never writes canonical facts directly.** The only path is the `er_commit_turn` RPC.
   The LLM proposes observations and writes prose. It never computes a business metric.
8. **Business math lives in `src/projections/**` only.** Never compute concentration, SDE,
   scores, HHI, or valuation inside a React component or a route handler. Import a projection.
9. **Next 16 rules:** `await cookies()`, `await headers()`, `await params`, `await searchParams`.
   Route handlers export only `GET`/`POST`/etc. plus segment config. AI routes need
   `export const runtime = 'nodejs'` and `export const maxDuration = 60`. No `webpack` key in
   `next.config.ts`. No `'use cache'` on authenticated reads.
10. **AI SDK 7 rules** (it is v7, not v5 — most training data is stale):
    `instructions:` not `system:`; `result.stream` not `fullStream`; `onEnd` not `onFinish`;
    `output:` not `experimental_output:`; UI messages use `parts`, not `content`; `useChat` does
    not own input state.
11. **Cross-feature imports only via the feature's `index.ts`.** Never deep-import another
    feature's internals.
12. **Every screen must work with `AI_ENABLED=false`.** The public demo must never depend on a
    live model call.
13. **TypeScript strict.** No `any` unless you write a `// why:` comment. No `@ts-ignore`.
14. **Every number displayed to a user must be traceable** — either a canonical fact with an
    evidence grade, or a projection output that names the fact ids it used. If you can't source
    it, don't render it.

## Style

- Tailwind v4 utility classes, no CSS-in-JS, no component libraries. Use the shared kit in
  `src/components/ui`.
- Server Components by default; `'use client'` only where interaction demands it.
- Copy is written for a 63-year-old business owner, not for engineers. Plain language, short
  sentences, no jargon, no exclamation marks, no emoji in product UI.
- Money is formatted with `formatMoney` from `src/lib/format.ts`. Percentages with `formatPct`.
- Empty states matter: every list has a real empty state explaining what will appear there.
- Never invent a statistic. Benchmarks come from `src/data/benchmarks.ts` and always render with
  source + date + sample size.

## Definition of done for your package

- Every route in your ownership renders without throwing when the org has NO data, PARTIAL data,
  and the full Cascade fixture.
- No `TODO` left in a user-visible string.
- You appended a short section to `INTEGRATION_NOTES.md`: what you built, what you stubbed, any
  contract mismatch you found, and anything the integrator must wire up.
