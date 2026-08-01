I’ll inspect the two plan files first, then verify the current package versions against primary sources. I’ll treat the migration as executable product code: schema, RLS, RPCs, and fixture/score contracts must line up rather than being independent suggestions.

The plan’s core tables are internally consistent, but the SQL needs two extra structural choices to be buildable: typed JSON facts with one current row per `(org, entity, definition)`, and a transaction RPC that accepts prevalidated JSON payloads but re-validates taxonomy/type/membership inside Postgres. I’m now pinning versions and designing policies around direct `org_id` checks so no policy refers back to a policy-protected membership table recursively.

## 1. Pinned versions

Verified against npm and official framework documentation on 2026-07-31. These release lines are mutually compatible and require Node 22 or newer. Next 16 itself requires Node ≥20.9, while current AI SDK 7 requires Node 22+, and current Supabase JS has dropped Node 20. [Next 16 upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16), [AI SDK package](https://www.npmjs.com/package/ai), [Supabase JS package](https://www.npmjs.com/package/%40supabase/supabase-js?activeTab=versions).

```json
{
  "engines": {
    "node": "22.x"
  },
  "dependencies": {
    "@ai-sdk/anthropic": "4.0.19",
    "@ai-sdk/react": "4.0.43",
    "@supabase/ssr": "0.12.3",
    "@supabase/supabase-js": "2.110.8",
    "ai": "7.0.38",
    "next": "16.2.12",
    "react": "19.2.8",
    "react-dom": "19.2.8",
    "zod": "4.4.3"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "4.3.3",
    "@types/node": "26.1.2",
    "@types/react": "19.2.17",
    "@types/react-dom": "19.2.3",
    "tailwindcss": "4.3.3",
    "typescript": "7.0.2"
  }
}
```

Version evidence: [Next 16.2.12](https://registry.npmjs.org/next/latest), [React 19.2.8](https://www.npmjs.com/package/react?activeTab=versions), [Supabase SSR 0.12.3](https://www.npmjs.com/package/%40supabase/ssr), [Supabase JS 2.110.8](https://www.npmjs.com/package/%40supabase/supabase-js?activeTab=versions), [AI 7.0.38](https://www.npmjs.com/package/ai?activeTab=versions), [AI React 4.0.43](https://www.npmjs.com/package/%40ai-sdk/react), [Anthropic provider 4.x](https://www.npmjs.com/package/%40ai-sdk/anthropic?activeTab=versions), [Zod 4.4.3](https://www.npmjs.com/package/zod?activeTab=versions), [Tailwind 4.3.3](https://www.npmjs.com/package/tailwindcss?activeTab=versions), [Tailwind PostCSS 4.3.3](https://www.npmjs.com/package/%40tailwindcss/postcss?activeTab=versions), [TypeScript latest](https://registry.npmjs.org/typescript/latest).

Use:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "typecheck": "tsc --noEmit"
  }
}
```

Do not add `--turbopack`; Next 16 uses Turbopack for both development and production builds by default.

### Next 16 agent contract

| Area | Required implementation |
|---|---|
| `cookies()`, `headers()`, `draftMode()` | Always `await` them. Synchronous access is removed. |
| Page `params` | Type as `Promise<...>` or use generated `PageProps<'/...'>`; always `await props.params`. |
| Page `searchParams` | It is a promise; always await it. |
| Route Handler `params` | Use `RouteContext<'/path/[id]'>` and await `context.params`. |
| Supabase session refresh | Root file is `proxy.ts`, exporting `async function proxy`. Do not create `middleware.ts`. Supabase’s current guide uses this pattern. [Supabase SSR guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&queryGroups=framework) |
| Proxy runtime | Proxy is always Node.js; `export const runtime` is invalid there. |
| Route Handlers | Export only named uppercase HTTP methods—`GET`, `POST`, etc.—and supported segment config. Put schemas/helpers in sibling modules, never in `route.ts`. |
| AI routes | Add `export const runtime = 'nodejs'` and `export const maxDuration = 60`. The platform, not Next itself, enforces the duration. [Route segment config](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config) |
| Turbopack | Do not add a `webpack` key to `next.config.ts`; production build will fail unless explicitly switched to `--webpack`. |
| Cache Components | Keep `cacheComponents: false` for this session. Do not place authenticated Supabase reads under `'use cache'`. |
| `'use cache'` | If enabled later, request APIs such as cookies/headers cannot be read inside the cached function; read them outside and pass serializable values in. [Next cache directive](https://nextjs.org/docs/app/api-reference/directives/use-cache) |
| Auth checks | On the server, use `getClaims()` or `getUser()`, not the user object from `getSession()`. |
| AI SDK | Use transport-based `useChat`; it no longer owns input state. `streamText(...).toUIMessageStreamResponse()` remains correct. [useChat](https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat), [streamText](https://ai-sdk.dev/docs/reference/ai-sdk-core/stream-text) |

Canonical AI route header:

```ts
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: Request) {
  // authenticate → extract → commit RPC → select intent → stream phrasing
}
```

---

## 2. Parallel decomposition

### Phase 0: freeze before fan-out

One integration agent authors these files. No worker may modify them afterward:

```text
package.json
package-lock.json
tsconfig.json
next.config.ts
postcss.config.mjs
proxy.ts
src/app/layout.tsx
src/app/globals.css
src/contracts/database.ts
src/contracts/domain.ts
src/contracts/facts.ts
src/contracts/projections.ts
src/contracts/routes.ts
src/contracts/rpc.ts
src/config/env.ts
src/lib/supabase/browser.ts
src/lib/supabase/server.ts
src/lib/supabase/proxy.ts
src/components/ui/index.ts
supabase/migrations/0001_er_core.sql
supabase/migrations/0002_er_taxonomy.sql
```

The frozen contracts must define:

- Database row/insert/update types.
- All fact keys and evidence grades.
- Projection input/output types.
- Route names and parameter shapes.
- Exact RPC payload/result types.
- UI component export names, even if some are initially placeholders.
- Feature flags: `AI_ENABLED`, `BILLING_MODE`, `DEMO_ORG_SLUG`.

### Eight independent packages

| Agent | Exclusive write ownership | Deliverable |
|---|---|---|
| A: Public acquisition | `src/app/(public)/**`, `src/features/marketing/**`, `src/features/scorecard/**` | Landing, pricing, scorecard, legal pages |
| B: Demo/dashboard | `src/app/demo/**`, `src/app/(app)/dashboard/**`, `src/features/demo/**`, `src/features/dashboard/**` | Public Cascade experience and authenticated dashboard |
| C: Auth/org/intake | `src/app/(auth)/**`, `src/app/auth/**`, `src/app/(app)/settings/**`, `src/app/(app)/intake/**`, `src/features/auth/**`, `src/features/org/**`, `src/features/intake/**` | OTP callback, org creation, members, invites, intake |
| D: Analysis/money | `src/app/(app)/analysis/**`, `src/app/(app)/financials/**`, `src/features/analysis/**`, `src/features/financials/**`, `src/projections/**` | Eight pillars, concentration, seasonality, SDE, valuation, proceeds |
| E: Interview/AI | `src/app/(app)/interview/**`, `src/app/api/interview/**`, `src/features/interview/**`, `src/lib/ai/**` | Sessions, agenda, extraction, commit, streaming next question |
| F: Artifacts/share/print | `src/app/(app)/artifacts/**`, `src/app/share/**`, `src/app/print/**`, `src/app/api/artifacts/**`, `src/features/artifacts/**`, `src/features/sharing/**` | Playbook family, versions, disclosure links, print |
| G: Work/collaboration/advisor | `src/app/(app)/work/**`, `src/app/(app)/activity/**`, `src/app/(app)/advisor/**`, `src/features/work/**`, `src/features/collaboration/**`, `src/features/advisor/**` | Work items, comments, activity, advisor portfolio |
| H: Fixture/tests/verification | `supabase/fixtures/**`, `supabase/seed.sql`, `tests/**`, `e2e/**`, `scripts/verify/**` | Cascade generator, frozen seed, database tests, smoke/E2E tests |

Workers may import frozen files and one another’s completed public exports. They may not edit outside their ownership.

### Written contract given to every agent

```text
1. Do not add dependencies.
2. Do not edit frozen/shared files.
3. Do not create a second Supabase client implementation.
4. Do not create middleware.ts.
5. Do not use service-role credentials.
6. Do not query demo tables anonymously; call er_demo_read.
7. Do not implement canonical calculations in React components.
8. Do not write er_fact from the LLM path except through er_commit_turn.
9. Every dynamic Next 16 param/searchParams/cookies access must be awaited.
10. Every feature-local component stays inside that feature directory.
11. Imports across feature packages may target only the package’s index.ts.
12. No worker may change a database/RPC shape; report the mismatch to integration.
```

### True serialization points

1. **Migration → generated database types.**
2. **Taxonomy keys → projection functions and interview extraction schemas.**
3. **Projection outputs → analysis UI, artifact source packets, fixture outputs.**
4. **Turn RPC payload → interview route.**
5. **Artifact/read RPC shape → demo, share, and print routes.**
6. **All packages merged → root navigation and final build repair.**
7. **Final build → browser E2E → deployment.**

Root navigation should remain a manifest-driven component owned by integration, so workers register routes through frozen `routes.ts` rather than editing layouts.

---

## 3. Authoritative core migration

Place this in `supabase/migrations/0001_er_core.sql`. It intentionally exposes no table reads to `anon`; anonymous demo/share access occurs only through narrow RPCs.

```sql
begin;

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Core tenancy
-- ---------------------------------------------------------------------------

create table public.er_org (
  id uuid primary key default gen_random_uuid(),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 160),
  kind text not null default 'business'
    check (kind in ('business','advisor')),
  status text not null default 'active'
    check (status in ('active','archived')),
  is_demo boolean not null default false,
  settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(settings) = 'object'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index er_org_slug_uq on public.er_org (lower(slug));
create unique index er_org_one_demo_uq on public.er_org (is_demo) where is_demo;

create table public.er_member (
  org_id uuid not null references public.er_org(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null
    check (role in ('owner','collaborator','advisor','employee')),
  display_name text,
  created_at timestamptz not null default now(),
  primary key (org_id,user_id)
);
create index er_member_user_idx on public.er_member (user_id,org_id);

create table public.er_invite (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  email text not null check (email = lower(email)),
  role text not null
    check (role in ('owner','collaborator','advisor','employee')),
  token_hash bytea not null unique,
  status text not null default 'pending'
    check (status in ('pending','accepted','revoked','expired')),
  invited_by uuid not null references auth.users(id) on delete restrict,
  accepted_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (org_id,id)
);
create index er_invite_org_status_idx
  on public.er_invite (org_id,status,expires_at);
create index er_invite_email_idx on public.er_invite (lower(email));

create table public.er_advisor_link (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  advisor_org_id uuid not null references public.er_org(id) on delete cascade,
  access_level text not null default 'read'
    check (access_level in ('read','comment','edit')),
  status text not null default 'active'
    check (status in ('active','revoked')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (org_id <> advisor_org_id),
  unique (org_id,advisor_org_id),
  unique (org_id,id)
);
create index er_advisor_link_advisor_idx
  on public.er_advisor_link (advisor_org_id,status);

-- ---------------------------------------------------------------------------
-- Taxonomy
-- ---------------------------------------------------------------------------

create table public.er_fact_definition (
  id uuid primary key default gen_random_uuid(),
  key text not null check (key ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'),
  version integer not null default 1 check (version > 0),
  domain text not null,
  label text not null,
  description text,
  data_type text not null
    check (data_type in
      ('string','number','integer','boolean','date','enum',
       'money','percent','object','array')),
  unit text,
  enum_values jsonb
    check (enum_values is null or jsonb_typeof(enum_values) = 'array'),
  score_eligible boolean not null default false,
  sensitivity text not null default 'normal'
    check (sensitivity in ('normal','restricted')),
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (key,version)
);
create unique index er_fact_definition_active_key_uq
  on public.er_fact_definition (key) where active;

create table public.er_coverage_requirement (
  id uuid primary key default gen_random_uuid(),
  intent_key text not null unique,
  arc text not null
    check (arc in ('transferability','diligence','transaction')),
  domain text not null,
  fact_definition_id uuid not null
    references public.er_fact_definition(id) on delete restrict,
  entity_type text not null default 'business',
  importance smallint not null default 3 check (importance between 1 and 5),
  minimum_evidence_grade text not null default 'owner_stated'
    check (minimum_evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  question_prompt text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index er_coverage_definition_idx
  on public.er_coverage_requirement (fact_definition_id);

-- ---------------------------------------------------------------------------
-- Documents, entities, interview
-- ---------------------------------------------------------------------------

create table public.er_document (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  name text not null,
  document_type text not null,
  status text not null default 'listed'
    check (status in ('missing','requested','listed','reviewed','verified')),
  disclosure_stage text not null default 'buyer_only'
    check (disclosure_stage in ('teaser','nda','loi','buyer_only')),
  external_url text,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  checksum text,
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id)
);

create table public.er_entity (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  parent_id uuid,
  entity_type text not null
    check (entity_type in
      ('business','person','customer','vendor','referrer','advisor',
       'process','system','asset','location','contract','initiative')),
  name text not null,
  external_key text,
  attributes jsonb not null default '{}'::jsonb
    check (jsonb_typeof(attributes) = 'object'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  unique (org_id,external_key),
  foreign key (org_id,parent_id)
    references public.er_entity(org_id,id) on delete set null
);
create index er_entity_org_type_idx
  on public.er_entity (org_id,entity_type,active);

create table public.er_session (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  kind text not null default 'exit_interview'
    check (kind in ('intake','exit_interview','refresh','objection')),
  status text not null default 'active'
    check (status in ('active','paused','completed','abandoned')),
  arc text
    check (arc is null or arc in
      ('transferability','diligence','transaction')),
  title text,
  turn_count integer not null default 0 check (turn_count >= 0),
  started_by uuid references auth.users(id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  unique (org_id,id)
);
create index er_session_org_status_idx
  on public.er_session (org_id,status,updated_at desc);

create table public.er_message (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid not null,
  client_message_id text not null,
  role text not null check (role in ('system','user','assistant','tool')),
  content text not null,
  status text not null default 'complete'
    check (status in ('streaming','complete','failed')),
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (session_id,client_message_id),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete cascade
);
create index er_message_session_idx
  on public.er_message (session_id,created_at,id);

create table public.er_question_ledger (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid not null,
  intent_key text not null,
  question_message_id uuid,
  times_asked smallint not null default 1 check (times_asked between 1 and 2),
  last_asked_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (org_id,id),
  unique (session_id,intent_key),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete cascade,
  foreign key (org_id,question_message_id)
    references public.er_message(org_id,id) on delete set null
);
create index er_question_ledger_session_idx
  on public.er_question_ledger (session_id,last_asked_at);

create table public.er_turn (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid not null,
  ordinal integer not null check (ordinal between 1 and 60),
  idempotency_key text not null,
  answer_message_id uuid not null,
  question_message_id uuid,
  next_intent_key text,
  extraction_model text,
  extraction jsonb not null default '{}'::jsonb,
  committed_at timestamptz not null default now(),
  unique (org_id,id),
  unique (session_id,ordinal),
  unique (session_id,idempotency_key),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete cascade,
  foreign key (org_id,answer_message_id)
    references public.er_message(org_id,id) on delete restrict,
  foreign key (org_id,question_message_id)
    references public.er_message(org_id,id) on delete set null
);

-- ---------------------------------------------------------------------------
-- Knowledge pipeline
-- ---------------------------------------------------------------------------

create table public.er_observation (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid,
  entity_id uuid not null,
  fact_definition_id uuid
    references public.er_fact_definition(id) on delete restrict,
  freeform_key text,
  value jsonb not null,
  confidence numeric(4,3) not null default 0.700
    check (confidence between 0 and 1),
  evidence_grade text not null
    check (evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  status text not null default 'proposed'
    check (status in ('proposed','resolved','rejected','disputed')),
  source_message_id uuid,
  source_document_id uuid,
  quote text,
  observed_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (fact_definition_id is not null or freeform_key is not null),
  unique (org_id,id),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete set null,
  foreign key (org_id,entity_id)
    references public.er_entity(org_id,id) on delete cascade,
  foreign key (org_id,source_message_id)
    references public.er_message(org_id,id) on delete set null,
  foreign key (org_id,source_document_id)
    references public.er_document(org_id,id) on delete set null
);
create index er_observation_entity_idx
  on public.er_observation (org_id,entity_id,status);
create index er_observation_definition_idx
  on public.er_observation (org_id,fact_definition_id,status);

create table public.er_evidence (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  observation_id uuid not null,
  source_type text not null
    check (source_type in ('message','document','url','manual')),
  source_message_id uuid,
  source_document_id uuid,
  source_url text,
  excerpt text,
  grade text not null
    check (grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  captured_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  unique (org_id,id),
  foreign key (org_id,observation_id)
    references public.er_observation(org_id,id) on delete cascade,
  foreign key (org_id,source_message_id)
    references public.er_message(org_id,id) on delete set null,
  foreign key (org_id,source_document_id)
    references public.er_document(org_id,id) on delete set null
);
create index er_evidence_observation_idx
  on public.er_evidence (observation_id,grade);

create table public.er_fact (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  entity_id uuid not null,
  fact_definition_id uuid not null
    references public.er_fact_definition(id) on delete restrict,
  value jsonb not null,
  status text not null default 'current'
    check (status in ('current','superseded','disputed')),
  evidence_grade text not null
    check (evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  confidence numeric(4,3) not null default 0.700
    check (confidence between 0 and 1),
  derived_from_observation_id uuid,
  as_of_date date,
  effective_at timestamptz not null default now(),
  superseded_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,entity_id)
    references public.er_entity(org_id,id) on delete cascade,
  foreign key (org_id,derived_from_observation_id)
    references public.er_observation(org_id,id) on delete set null
);
create unique index er_fact_one_current_uq
  on public.er_fact (org_id,entity_id,fact_definition_id)
  where status = 'current';
create index er_fact_definition_idx
  on public.er_fact (org_id,fact_definition_id,status);
create index er_fact_asof_idx
  on public.er_fact (org_id,as_of_date desc);

create table public.er_requirement_state (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid not null,
  requirement_id uuid not null
    references public.er_coverage_requirement(id) on delete cascade,
  entity_id uuid not null,
  status text not null
    check (status in ('missing','partial','satisfied','disputed','not_applicable')),
  coverage numeric(4,3) not null default 0
    check (coverage between 0 and 1),
  best_evidence_grade text
    check (best_evidence_grade is null or best_evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  notes text,
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  unique (session_id,requirement_id,entity_id),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete cascade,
  foreign key (org_id,entity_id)
    references public.er_entity(org_id,id) on delete cascade
);
create index er_requirement_state_status_idx
  on public.er_requirement_state (org_id,status,requirement_id);

create table public.er_conflict (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  entity_id uuid not null,
  fact_definition_id uuid not null
    references public.er_fact_definition(id) on delete restrict,
  current_fact_id uuid,
  conflicting_observation_id uuid not null,
  current_value jsonb,
  proposed_value jsonb not null,
  status text not null default 'open'
    check (status in ('open','resolved_keep_current',
                      'resolved_accept_proposed','dismissed')),
  resolution_fact_id uuid,
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,entity_id)
    references public.er_entity(org_id,id) on delete cascade,
  foreign key (org_id,current_fact_id)
    references public.er_fact(org_id,id) on delete set null,
  foreign key (org_id,conflicting_observation_id)
    references public.er_observation(org_id,id) on delete cascade,
  foreign key (org_id,resolution_fact_id)
    references public.er_fact(org_id,id) on delete set null
);
create index er_conflict_open_idx
  on public.er_conflict (org_id,status,created_at desc);

-- ---------------------------------------------------------------------------
-- Snapshots, projections, scores
-- ---------------------------------------------------------------------------

create table public.er_snapshot (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  schema_version integer not null check (schema_version > 0),
  fact_cutoff timestamptz not null default now(),
  fact_manifest jsonb not null check (jsonb_typeof(fact_manifest) = 'array'),
  hash text not null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (org_id,hash)
);

create table public.er_projection_result (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  snapshot_id uuid not null,
  projection_key text not null,
  projection_version integer not null check (projection_version > 0),
  value jsonb not null,
  used_fact_ids uuid[] not null default '{}',
  missing_fact_keys text[] not null default '{}',
  computed_at timestamptz not null default now(),
  unique (org_id,id),
  unique (snapshot_id,projection_key,projection_version),
  foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id) on delete cascade
);
create index er_projection_org_key_idx
  on public.er_projection_result
  (org_id,projection_key,computed_at desc);

create table public.er_score_run (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  snapshot_id uuid not null,
  algorithm_version integer not null,
  readiness_score numeric(5,2) check (readiness_score between 0 and 100),
  evidence_completeness numeric(5,2) not null
    check (evidence_completeness between 0 and 100),
  available_weight numeric(5,2) not null
    check (available_weight between 0 and 100),
  is_provisional boolean not null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (snapshot_id,algorithm_version),
  foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id) on delete cascade
);

create table public.er_score_pillar (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  score_run_id uuid not null,
  pillar_key text not null
    check (pillar_key in
      ('owner_dependency','financial_hygiene','revenue_quality',
       'customer_concentration','team_succession','documentation',
       'growth_story','legal_cleanup')),
  weight numeric(5,2) not null check (weight > 0 and weight <= 100),
  points numeric(5,2) check (points between 0 and 100),
  input_coverage numeric(5,2) not null check (input_coverage between 0 and 100),
  rationale text not null,
  used_fact_ids uuid[] not null default '{}',
  missing_fact_keys text[] not null default '{}',
  unique (org_id,id),
  unique (score_run_id,pillar_key),
  foreign key (org_id,score_run_id)
    references public.er_score_run(org_id,id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Artifacts and work
-- ---------------------------------------------------------------------------

create table public.er_artifact (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  artifact_type text not null
    check (artifact_type in
      ('playbook','sop','objection_pack','diligence_qa','teaser','cim',
       'action_plan','refresh_changelog','net_proceeds')),
  title text not null,
  disclosure_stage text not null default 'buyer_only'
    check (disclosure_stage in ('teaser','nda','loi','buyer_only')),
  status text not null default 'draft'
    check (status in ('draft','in_review','approved','archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id)
);
create index er_artifact_type_idx
  on public.er_artifact (org_id,artifact_type,status);

create table public.er_artifact_version (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  artifact_id uuid not null,
  version integer not null check (version > 0),
  snapshot_id uuid,
  projection_versions jsonb not null default '{}'::jsonb,
  review_state text not null default 'owner_draft'
    check (review_state in
      ('owner_draft','cpa_review','broker_review',
       'approved','disclosed','superseded')),
  changelog text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (artifact_id,version),
  foreign key (org_id,artifact_id)
    references public.er_artifact(org_id,id) on delete cascade,
  foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id) on delete set null
);

create table public.er_artifact_section (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  artifact_version_id uuid not null,
  section_key text not null,
  title text not null,
  position integer not null check (position >= 0),
  content_markdown text not null,
  provenance jsonb not null default '[]'::jsonb
    check (jsonb_typeof(provenance) = 'array'),
  approval_state text not null default 'draft'
    check (approval_state in ('draft','reviewed','approved')),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  unique (artifact_version_id,section_key),
  unique (artifact_version_id,position),
  foreign key (org_id,artifact_version_id)
    references public.er_artifact_version(org_id,id) on delete cascade
);

create table public.er_work_item (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  work_type text not null
    check (work_type in
      ('gap','cleanup','data_room','conflict','refresh','objection_fix')),
  title text not null,
  description text,
  status text not null default 'open'
    check (status in ('open','in_progress','blocked','done','dismissed')),
  priority smallint not null default 3 check (priority between 1 and 5),
  effort text check (effort is null or effort in ('small','medium','large')),
  horizon text check (horizon is null or horizon in ('90d','6mo','12mo')),
  score_lift numeric(5,2) check (score_lift is null or score_lift between 0 and 100),
  impact_low numeric(16,2),
  impact_high numeric(16,2),
  assignee_user_id uuid references auth.users(id) on delete set null,
  due_date date,
  source_type text,
  source_id uuid,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  check (impact_low is null or impact_high is null or impact_low <= impact_high)
);
create index er_work_item_board_idx
  on public.er_work_item (org_id,status,priority,due_date);

-- ---------------------------------------------------------------------------
-- Money
-- ---------------------------------------------------------------------------

create table public.er_financial_period (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  period_type text not null check (period_type in ('month','quarter','year')),
  basis text not null default 'accrual' check (basis in ('cash','accrual')),
  revenue numeric(16,2) not null,
  cogs numeric(16,2) not null default 0,
  operating_expense numeric(16,2) not null default 0,
  owner_comp numeric(16,2) not null default 0,
  interest numeric(16,2) not null default 0,
  taxes numeric(16,2) not null default 0,
  depreciation_amortization numeric(16,2) not null default 0,
  source_document_id uuid,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  unique (org_id,period_start,period_end,basis),
  check (period_start <= period_end),
  foreign key (org_id,source_document_id)
    references public.er_document(org_id,id) on delete set null
);

create table public.er_addback (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  financial_period_id uuid,
  category text not null,
  description text not null,
  amount numeric(16,2) not null check (amount >= 0),
  recurring boolean not null default false,
  evidence_grade text not null
    check (evidence_grade in
      ('owner_stated','collaborator_stated',
       'document_supported','third_party_verified')),
  buyer_defensibility text not null
    check (buyer_defensibility in ('low','medium','high')),
  advisor_status text not null default 'unreviewed'
    check (advisor_status in ('unreviewed','accepted','rejected','adjusted')),
  advisor_amount numeric(16,2),
  evidence_document_id uuid,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,financial_period_id)
    references public.er_financial_period(org_id,id) on delete set null,
  foreign key (org_id,evidence_document_id)
    references public.er_document(org_id,id) on delete set null
);

create table public.er_debt_item (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  lender text not null,
  debt_type text not null,
  balance numeric(16,2) not null check (balance >= 0),
  interest_rate numeric(7,4)
    check (interest_rate is null or interest_rate between 0 and 100),
  monthly_payment numeric(16,2) check (monthly_payment is null or monthly_payment >= 0),
  maturity_date date,
  lien_on text,
  payoff_at_close boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id)
);

create table public.er_valuation_run (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  snapshot_id uuid,
  method text not null
    check (method in ('sde_multiple','ebitda_multiple','revenue_multiple')),
  normalized_earnings numeric(16,2) not null,
  multiple_low numeric(8,3) not null check (multiple_low >= 0),
  multiple_high numeric(8,3) not null check (multiple_high >= multiple_low),
  enterprise_value_low numeric(16,2) not null,
  enterprise_value_high numeric(16,2) not null,
  debt numeric(16,2) not null default 0,
  excess_cash numeric(16,2) not null default 0,
  transaction_cost_pct numeric(7,4) not null default 0,
  tax_rate_pct numeric(7,4) not null default 0,
  net_proceeds_low numeric(16,2),
  net_proceeds_high numeric(16,2),
  asking_price numeric(16,2),
  assumptions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  check (enterprise_value_low <= enterprise_value_high),
  foreign key (org_id,snapshot_id)
    references public.er_snapshot(org_id,id) on delete set null
);

-- ---------------------------------------------------------------------------
-- Sharing, comments, operations
-- ---------------------------------------------------------------------------

create table public.er_share_link (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  artifact_id uuid not null,
  artifact_version_id uuid,
  label text,
  disclosure_stage text not null
    check (disclosure_stage in ('teaser','nda','loi','buyer_only')),
  token_hash bytea not null unique,
  passcode_hash text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  max_accesses integer check (max_accesses is null or max_accesses > 0),
  access_count integer not null default 0 check (access_count >= 0),
  watermark text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,artifact_id)
    references public.er_artifact(org_id,id) on delete cascade,
  foreign key (org_id,artifact_version_id)
    references public.er_artifact_version(org_id,id) on delete cascade
);
create index er_share_link_token_idx on public.er_share_link (token_hash);
create index er_share_link_org_active_idx
  on public.er_share_link (org_id,expires_at)
  where revoked_at is null;

create table public.er_share_access_log (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  share_link_id uuid not null,
  accessed_by uuid references auth.users(id) on delete set null,
  ip_address text,
  user_agent text,
  request_path text,
  outcome text not null check (outcome in ('granted','denied')),
  accessed_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,share_link_id)
    references public.er_share_link(org_id,id) on delete cascade
);
create index er_share_access_log_link_idx
  on public.er_share_access_log (share_link_id,accessed_at desc);

create table public.er_comment (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  target_type text not null
    check (target_type in
      ('artifact','artifact_section','work_item','conflict','document')),
  target_id uuid not null,
  parent_comment_id uuid,
  body text not null check (length(body) between 1 and 10000),
  author_user_id uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,parent_comment_id)
    references public.er_comment(org_id,id) on delete cascade
);
create index er_comment_target_idx
  on public.er_comment (org_id,target_type,target_id,created_at);

create table public.er_event (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  event_type text not null,
  actor_user_id uuid references auth.users(id) on delete set null,
  subject_type text,
  subject_id uuid,
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  unique (org_id,id)
);
create index er_event_feed_idx
  on public.er_event (org_id,occurred_at desc);

create table public.er_ai_call (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.er_org(id) on delete cascade,
  session_id uuid,
  purpose text not null,
  provider text not null,
  model text not null,
  request_id text,
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  cost_usd numeric(12,6) check (cost_usd is null or cost_usd >= 0),
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  status text not null check (status in ('success','error','aborted')),
  error_code text,
  created_at timestamptz not null default now(),
  unique (org_id,id),
  foreign key (org_id,session_id)
    references public.er_session(org_id,id) on delete set null
);
create index er_ai_call_cost_idx
  on public.er_ai_call (org_id,created_at,model);

-- Every org-owned table gets a direct org_id index.
do $$
declare
  t text;
begin
  foreach t in array array[
    'er_invite','er_advisor_link','er_document','er_entity','er_session',
    'er_message','er_question_ledger','er_turn','er_observation','er_evidence',
    'er_fact','er_requirement_state','er_conflict','er_snapshot',
    'er_projection_result','er_score_run','er_score_pillar','er_artifact',
    'er_artifact_version','er_artifact_section','er_work_item',
    'er_financial_period','er_addback','er_debt_item','er_valuation_run',
    'er_share_link','er_share_access_log','er_comment','er_event','er_ai_call'
  ]
  loop
    execute format(
      'create index if not exists %I on public.%I (org_id)',
      t || '_org_idx', t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- RLS helpers: SECURITY DEFINER prevents recursive member/advisor policies.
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
      select 1 from public.er_member m
      where m.org_id = p_org_id and m.user_id = auth.uid()
    )
    or exists (
      select 1
      from public.er_advisor_link a
      join public.er_member m on m.org_id = a.advisor_org_id
      where a.org_id = p_org_id
        and a.status = 'active'
        and m.user_id = auth.uid()
    )
  );
$$;

create or replace function public.er_can_write_org(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and (
    exists (
      select 1 from public.er_member m
      where m.org_id = p_org_id
        and m.user_id = auth.uid()
        and m.role in ('owner','collaborator')
    )
    or exists (
      select 1
      from public.er_advisor_link a
      join public.er_member m on m.org_id = a.advisor_org_id
      where a.org_id = p_org_id
        and a.status = 'active'
        and a.access_level = 'edit'
        and m.user_id = auth.uid()
    )
  );
$$;

create or replace function public.er_is_org_admin(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.er_member m
    where m.org_id = p_org_id
      and m.user_id = auth.uid()
      and m.role = 'owner'
  );
$$;

revoke all on function public.er_can_read_org(uuid) from public;
revoke all on function public.er_can_write_org(uuid) from public;
revoke all on function public.er_is_org_admin(uuid) from public;
grant execute on function public.er_can_read_org(uuid) to authenticated;
grant execute on function public.er_can_write_org(uuid) to authenticated;
grant execute on function public.er_is_org_admin(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS and grants
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'er_org','er_member','er_invite','er_advisor_link',
    'er_fact_definition','er_coverage_requirement',
    'er_document','er_entity','er_session','er_message','er_question_ledger',
    'er_turn','er_observation','er_evidence','er_fact','er_requirement_state',
    'er_conflict','er_snapshot','er_projection_result','er_score_run',
    'er_score_pillar','er_artifact','er_artifact_version',
    'er_artifact_section','er_work_item','er_financial_period','er_addback',
    'er_debt_item','er_valuation_run','er_share_link','er_share_access_log',
    'er_comment','er_event','er_ai_call'
  ]
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
  end loop;
end $$;

create policy er_org_select on public.er_org
for select to authenticated
using (public.er_can_read_org(id));

create policy er_org_insert on public.er_org
for insert to authenticated
with check (created_by = (select auth.uid()) and not is_demo);

create policy er_org_update on public.er_org
for update to authenticated
using (public.er_is_org_admin(id))
with check (public.er_is_org_admin(id) and not is_demo);

create policy er_org_delete on public.er_org
for delete to authenticated
using (public.er_is_org_admin(id) and not is_demo);

create policy er_member_select on public.er_member
for select to authenticated
using (public.er_can_read_org(org_id));

create policy er_member_write on public.er_member
for all to authenticated
using (public.er_is_org_admin(org_id))
with check (
  public.er_is_org_admin(org_id)
  or (
    user_id = (select auth.uid())
    and role = 'owner'
    and exists (
      select 1 from public.er_org o
      where o.id = org_id and o.created_by = (select auth.uid())
    )
  )
);

create policy er_invite_select on public.er_invite
for select to authenticated
using (public.er_is_org_admin(org_id));

create policy er_advisor_link_select on public.er_advisor_link
for select to authenticated
using (
  public.er_can_read_org(org_id)
  or public.er_can_read_org(advisor_org_id)
);

create policy er_advisor_link_write on public.er_advisor_link
for all to authenticated
using (public.er_is_org_admin(org_id))
with check (public.er_is_org_admin(org_id));

create policy er_taxonomy_read on public.er_fact_definition
for select to authenticated using (true);

create policy er_requirement_read on public.er_coverage_requirement
for select to authenticated using (true);

do $$
declare
  t text;
begin
  foreach t in array array[
    'er_document','er_entity','er_session','er_message','er_question_ledger',
    'er_turn','er_observation','er_evidence','er_fact','er_requirement_state',
    'er_conflict','er_snapshot','er_projection_result','er_score_run',
    'er_score_pillar','er_artifact','er_artifact_version',
    'er_artifact_section','er_work_item','er_financial_period','er_addback',
    'er_debt_item','er_valuation_run','er_share_access_log',
    'er_comment','er_event','er_ai_call'
  ]
  loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.er_can_read_org(org_id))',
      t || '_select', t
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (public.er_can_write_org(org_id))',
      t || '_insert', t
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (public.er_can_write_org(org_id)) with check (public.er_can_write_org(org_id))',
      t || '_update', t
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (public.er_can_write_org(org_id))',
      t || '_delete', t
    );
  end loop;
end $$;

create policy er_share_link_select on public.er_share_link
for select to authenticated
using (public.er_can_read_org(org_id));

create policy er_share_link_update on public.er_share_link
for update to authenticated
using (public.er_is_org_admin(org_id))
with check (public.er_is_org_admin(org_id));

do $$
declare
  t text;
begin
  foreach t in array array[
    'er_org','er_member','er_advisor_link','er_fact_definition',
    'er_coverage_requirement','er_document','er_entity','er_session',
    'er_message','er_question_ledger','er_turn','er_observation',
    'er_evidence','er_fact','er_requirement_state','er_conflict',
    'er_snapshot','er_projection_result','er_score_run','er_score_pillar',
    'er_artifact','er_artifact_version','er_artifact_section','er_work_item',
    'er_financial_period','er_addback','er_debt_item','er_valuation_run',
    'er_share_access_log','er_comment','er_event','er_ai_call'
  ]
  loop
    execute format('grant select on public.%I to authenticated',t);
  end loop;

  foreach t in array array[
    'er_org','er_member','er_advisor_link','er_document','er_entity',
    'er_session','er_message','er_question_ledger','er_turn',
    'er_observation','er_evidence','er_fact','er_requirement_state',
    'er_conflict','er_snapshot','er_projection_result','er_score_run',
    'er_score_pillar','er_artifact','er_artifact_version',
    'er_artifact_section','er_work_item','er_financial_period','er_addback',
    'er_debt_item','er_valuation_run','er_comment','er_event','er_ai_call'
  ]
  loop
    execute format(
      'grant insert, update, delete on public.%I to authenticated',t
    );
  end loop;
end $$;

-- Never expose stored token/passcode hashes.
grant select (
  id,org_id,email,role,status,invited_by,accepted_by,
  expires_at,accepted_at,created_at
) on public.er_invite to authenticated;

grant select (
  id,org_id,artifact_id,artifact_version_id,label,disclosure_stage,
  expires_at,revoked_at,max_accesses,access_count,watermark,
  created_by,created_at
) on public.er_share_link to authenticated;

grant update (label,expires_at,revoked_at,max_accesses,watermark)
on public.er_share_link to authenticated;

-- ---------------------------------------------------------------------------
-- Narrow privileged RPCs
-- ---------------------------------------------------------------------------

create or replace function public.er_create_org(
  p_name text,
  p_slug text,
  p_kind text default 'business'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;
  if p_kind not in ('business','advisor') then
    raise exception 'invalid org kind';
  end if;

  insert into public.er_org(name,slug,kind,created_by)
  values (trim(p_name),lower(trim(p_slug)),p_kind,auth.uid())
  returning id into v_org;

  insert into public.er_member(org_id,user_id,role)
  values (v_org,auth.uid(),'owner');

  return v_org;
end;
$$;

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
  if p_role not in ('owner','collaborator','advisor','employee') then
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

create or replace function public.er_accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.er_invite%rowtype;
  v_email text;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select lower(email) into v_email
  from auth.users where id = auth.uid();

  select * into v_inv
  from public.er_invite
  where token_hash = extensions.digest(p_token,'sha256')
  for update;

  if not found or v_inv.status <> 'pending' then
    raise exception 'invalid invite';
  end if;
  if v_inv.expires_at <= now() then
    update public.er_invite
      set status = 'expired'
      where id = v_inv.id;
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

create or replace function public.er_create_share_link(
  p_org_id uuid,
  p_artifact_id uuid,
  p_artifact_version_id uuid,
  p_stage text,
  p_expires_at timestamptz,
  p_passcode text default null,
  p_max_accesses integer default null,
  p_watermark text default null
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
  if p_stage not in ('teaser','nda','loi','buyer_only') then
    raise exception 'invalid disclosure stage';
  end if;
  if p_expires_at <= now() then
    raise exception 'expiry must be in the future';
  end if;
  if not exists (
    select 1 from public.er_artifact a
    where a.org_id = p_org_id and a.id = p_artifact_id
  ) then
    raise exception 'artifact not found';
  end if;
  if p_artifact_version_id is not null and not exists (
    select 1 from public.er_artifact_version v
    where v.org_id = p_org_id
      and v.artifact_id = p_artifact_id
      and v.id = p_artifact_version_id
  ) then
    raise exception 'artifact version mismatch';
  end if;

  v_token := encode(extensions.gen_random_bytes(32),'hex');

  insert into public.er_share_link(
    org_id,artifact_id,artifact_version_id,disclosure_stage,
    token_hash,passcode_hash,expires_at,max_accesses,watermark,created_by
  )
  values (
    p_org_id,p_artifact_id,p_artifact_version_id,p_stage,
    extensions.digest(v_token,'sha256'),
    case when nullif(p_passcode,'') is null then null
         else extensions.crypt(p_passcode,extensions.gen_salt('bf')) end,
    p_expires_at,p_max_accesses,p_watermark,auth.uid()
  )
  returning id into v_id;

  return jsonb_build_object('share_link_id',v_id,'token',v_token);
end;
$$;

create or replace function public.er_share_link_read(
  p_token text,
  p_passcode text default null,
  p_request_path text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_link public.er_share_link%rowtype;
  v_version uuid;
  v_headers jsonb;
  v_result jsonb;
begin
  v_headers := coalesce(
    nullif(current_setting('request.headers',true),'')::jsonb,
    '{}'::jsonb
  );

  select * into v_link
  from public.er_share_link
  where token_hash = extensions.digest(p_token,'sha256')
  for update;

  if not found
     or v_link.revoked_at is not null
     or v_link.expires_at <= now()
     or (
       v_link.max_accesses is not null
       and v_link.access_count >= v_link.max_accesses
     )
     or (
       v_link.passcode_hash is not null
       and extensions.crypt(coalesce(p_passcode,''),v_link.passcode_hash)
           <> v_link.passcode_hash
     )
  then
    raise exception 'share link unavailable' using errcode = '42501';
  end if;

  if v_link.artifact_version_id is not null then
    select id into v_version
    from public.er_artifact_version
    where org_id = v_link.org_id
      and id = v_link.artifact_version_id
      and artifact_id = v_link.artifact_id
      and review_state in ('approved','disclosed');
  else
    select id into v_version
    from public.er_artifact_version
    where org_id = v_link.org_id
      and artifact_id = v_link.artifact_id
      and review_state in ('approved','disclosed')
    order by version desc
    limit 1;
  end if;

  if v_version is null then
    raise exception 'no approved artifact version';
  end if;

  update public.er_share_link
  set access_count = access_count + 1
  where id = v_link.id;

  insert into public.er_share_access_log(
    org_id,share_link_id,accessed_by,ip_address,
    user_agent,request_path,outcome
  )
  values (
    v_link.org_id,v_link.id,auth.uid(),
    split_part(coalesce(v_headers->>'x-forwarded-for',''),',',1),
    v_headers->>'user-agent',p_request_path,'granted'
  );

  select jsonb_build_object(
    'org',jsonb_build_object('name',o.name),
    'share',jsonb_build_object(
      'stage',v_link.disclosure_stage,
      'watermark',v_link.watermark,
      'expiresAt',v_link.expires_at
    ),
    'artifact',jsonb_build_object(
      'id',a.id,
      'type',a.artifact_type,
      'title',a.title,
      'versionId',av.id,
      'version',av.version,
      'sections',coalesce((
        select jsonb_agg(jsonb_build_object(
          'key',s.section_key,
          'title',s.title,
          'position',s.position,
          'markdown',s.content_markdown,
          'provenance',s.provenance
        ) order by s.position)
        from public.er_artifact_section s
        where s.org_id = v_link.org_id
          and s.artifact_version_id = av.id
          and s.approval_state = 'approved'
      ),'[]'::jsonb)
    )
  )
  into v_result
  from public.er_org o
  join public.er_artifact a
    on a.org_id = o.id and a.id = v_link.artifact_id
  join public.er_artifact_version av
    on av.org_id = o.id and av.id = v_version
  where o.id = v_link.org_id;

  return v_result;
end;
$$;

create or replace function public.er_demo_read(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_org uuid;
  v_result jsonb;
begin
  select id into v_org
  from public.er_org
  where slug = lower(p_slug)
    and is_demo
    and status = 'active';

  if v_org is null then
    raise exception 'demo not found';
  end if;

  select jsonb_build_object(
    'org',jsonb_build_object(
      'id',o.id,'slug',o.slug,'name',o.name,'settings',o.settings
    ),
    'entities',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',e.id,'type',e.entity_type,'name',e.name,'attributes',e.attributes
      ) order by e.entity_type,e.name)
      from public.er_entity e
      where e.org_id = v_org and e.active
    ),'[]'::jsonb),
    'facts',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',f.id,'entityId',f.entity_id,'key',d.key,'value',f.value,
        'grade',f.evidence_grade,'confidence',f.confidence,'asOf',f.as_of_date
      ))
      from public.er_fact f
      join public.er_fact_definition d on d.id = f.fact_definition_id
      where f.org_id = v_org
        and f.status = 'current'
        and d.sensitivity = 'normal'
    ),'[]'::jsonb),
    'projections',coalesce((
      select jsonb_agg(jsonb_build_object(
        'key',p.projection_key,'version',p.projection_version,
        'value',p.value,'missing',p.missing_fact_keys
      ))
      from public.er_projection_result p
      where p.org_id = v_org
        and p.snapshot_id = (
          select id from public.er_snapshot
          where org_id = v_org order by created_at desc limit 1
        )
    ),'[]'::jsonb),
    'score',(
      select jsonb_build_object(
        'readiness',r.readiness_score,
        'completeness',r.evidence_completeness,
        'provisional',r.is_provisional,
        'pillars',coalesce((
          select jsonb_agg(jsonb_build_object(
            'key',p.pillar_key,'points',p.points,
            'weight',p.weight,'coverage',p.input_coverage,
            'rationale',p.rationale
          ) order by p.weight desc)
          from public.er_score_pillar p
          where p.score_run_id = r.id
        ),'[]'::jsonb)
      )
      from public.er_score_run r
      where r.org_id = v_org
      order by r.created_at desc limit 1
    ),
    'financialPeriods',coalesce((
      select jsonb_agg(to_jsonb(fp) - 'org_id' order by fp.period_start)
      from public.er_financial_period fp where fp.org_id = v_org
    ),'[]'::jsonb),
    'addbacks',coalesce((
      select jsonb_agg(to_jsonb(a) - 'org_id')
      from public.er_addback a where a.org_id = v_org
    ),'[]'::jsonb),
    'debts',coalesce((
      select jsonb_agg(to_jsonb(d) - 'org_id')
      from public.er_debt_item d where d.org_id = v_org
    ),'[]'::jsonb),
    'valuations',coalesce((
      select jsonb_agg(to_jsonb(v) - 'org_id' order by v.created_at desc)
      from public.er_valuation_run v where v.org_id = v_org
    ),'[]'::jsonb),
    'workItems',coalesce((
      select jsonb_agg(to_jsonb(w) - 'org_id' order by w.priority,w.due_date)
      from public.er_work_item w where w.org_id = v_org
    ),'[]'::jsonb),
    'documents',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',d.id,'name',d.name,'type',d.document_type,
        'status',d.status,'stage',d.disclosure_stage
      ))
      from public.er_document d where d.org_id = v_org
    ),'[]'::jsonb),
    'artifacts',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',a.id,'type',a.artifact_type,'title',a.title,
        'stage',a.disclosure_stage,'status',a.status
      ))
      from public.er_artifact a
      where a.org_id = v_org and a.status = 'approved'
    ),'[]'::jsonb)
  )
  into v_result
  from public.er_org o where o.id = v_org;

  return v_result;
end;
$$;

create or replace function public.er_json_matches(
  p_value jsonb,
  p_type text
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_type
    when 'string' then jsonb_typeof(p_value) = 'string'
    when 'date' then jsonb_typeof(p_value) = 'string'
      and (p_value #>> '{}') ~ '^\d{4}-\d{2}-\d{2}$'
    when 'number' then jsonb_typeof(p_value) = 'number'
    when 'money' then jsonb_typeof(p_value) = 'number'
    when 'integer' then jsonb_typeof(p_value) = 'number'
      and mod((p_value #>> '{}')::numeric,1) = 0
    when 'percent' then jsonb_typeof(p_value) = 'number'
      and (p_value #>> '{}')::numeric between 0 and 100
    when 'boolean' then jsonb_typeof(p_value) = 'boolean'
    when 'enum' then jsonb_typeof(p_value) = 'string'
    when 'object' then jsonb_typeof(p_value) = 'object'
    when 'array' then jsonb_typeof(p_value) = 'array'
    else false
  end;
$$;

create or replace function public.er_commit_turn(
  p_org_id uuid,
  p_session_id uuid,
  p_idempotency_key text,
  p_answer_message jsonb,
  p_observations jsonb,
  p_facts jsonb,
  p_requirement_states jsonb,
  p_conflicts jsonb,
  p_turn jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.er_turn%rowtype;
  v_answer_id uuid;
  v_turn_id uuid;
  v_ordinal integer;
  v_item jsonb;
  v_observation_id uuid;
  v_definition public.er_fact_definition%rowtype;
  v_value jsonb;
  v_entity_id uuid;
begin
  if not public.er_can_write_org(p_org_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Row lock serializes turns within a session.
  perform 1
  from public.er_session
  where id = p_session_id and org_id = p_org_id and status = 'active'
  for update;

  if not found then
    raise exception 'active session not found';
  end if;

  select * into v_existing
  from public.er_turn
  where session_id = p_session_id
    and idempotency_key = p_idempotency_key;

  if found then
    return jsonb_build_object(
      'turnId',v_existing.id,
      'answerMessageId',v_existing.answer_message_id,
      'ordinal',v_existing.ordinal,
      'idempotentReplay',true
    );
  end if;

  if coalesce(p_answer_message->>'client_message_id','') = ''
     or coalesce(p_answer_message->>'content','') = ''
  then
    raise exception 'answer message requires client_message_id and content';
  end if;

  insert into public.er_message(
    id,org_id,session_id,client_message_id,role,content,status,metadata
  )
  values (
    coalesce((p_answer_message->>'id')::uuid,gen_random_uuid()),
    p_org_id,p_session_id,p_answer_message->>'client_message_id',
    'user',p_answer_message->>'content','complete',
    coalesce(p_answer_message->'metadata','{}'::jsonb)
  )
  on conflict (session_id,client_message_id) do nothing
  returning id into v_answer_id;

  if v_answer_id is null then
    select id into v_answer_id
    from public.er_message
    where session_id = p_session_id
      and client_message_id = p_answer_message->>'client_message_id'
      and content = p_answer_message->>'content';

    if v_answer_id is null then
      raise exception 'idempotency key reused with different message content';
    end if;
  end if;

  for v_item in
    select value from jsonb_array_elements(
      coalesce(p_observations,'[]'::jsonb)
    )
  loop
    v_observation_id :=
      coalesce((v_item->>'id')::uuid,gen_random_uuid());
    v_entity_id := (v_item->>'entity_id')::uuid;
    v_value := v_item->'value';

    if not exists (
      select 1 from public.er_entity
      where org_id = p_org_id and id = v_entity_id
    ) then
      raise exception 'observation entity is outside org';
    end if;

    if v_item->>'fact_definition_id' is not null then
      select * into strict v_definition
      from public.er_fact_definition
      where id = (v_item->>'fact_definition_id')::uuid and active;

      if not public.er_json_matches(v_value,v_definition.data_type) then
        raise exception 'invalid value for fact %',v_definition.key;
      end if;
      if v_definition.data_type = 'enum'
         and v_definition.enum_values is not null
         and not exists (
           select 1 from jsonb_array_elements_text(v_definition.enum_values) e
           where e = (v_value #>> '{}')
         )
      then
        raise exception 'invalid enum value for fact %',v_definition.key;
      end if;
    end if;

    insert into public.er_observation(
      id,org_id,session_id,entity_id,fact_definition_id,freeform_key,
      value,confidence,evidence_grade,status,source_message_id,
      source_document_id,quote,created_by
    )
    values (
      v_observation_id,p_org_id,p_session_id,v_entity_id,
      (v_item->>'fact_definition_id')::uuid,v_item->>'freeform_key',
      v_value,coalesce((v_item->>'confidence')::numeric,0.7),
      coalesce(v_item->>'evidence_grade','owner_stated'),
      coalesce(v_item->>'status','resolved'),v_answer_id,
      (v_item->>'source_document_id')::uuid,v_item->>'quote',auth.uid()
    );

    insert into public.er_evidence(
      org_id,observation_id,source_type,source_message_id,
      source_document_id,excerpt,grade
    )
    values (
      p_org_id,v_observation_id,
      case when v_item->>'source_document_id' is null
           then 'message' else 'document' end,
      v_answer_id,(v_item->>'source_document_id')::uuid,
      coalesce(v_item->>'quote',p_answer_message->>'content'),
      coalesce(v_item->>'evidence_grade','owner_stated')
    );
  end loop;

  for v_item in
    select value from jsonb_array_elements(coalesce(p_facts,'[]'::jsonb))
  loop
    v_entity_id := (v_item->>'entity_id')::uuid;
    v_value := v_item->'value';

    select * into strict v_definition
    from public.er_fact_definition
    where id = (v_item->>'fact_definition_id')::uuid and active;

    if not exists (
      select 1 from public.er_entity
      where org_id = p_org_id and id = v_entity_id
    ) then
      raise exception 'fact entity is outside org';
    end if;

    if not public.er_json_matches(v_value,v_definition.data_type) then
      raise exception 'invalid value for fact %',v_definition.key;
    end if;

    update public.er_fact
    set status = 'superseded',superseded_at = now()
    where org_id = p_org_id
      and entity_id = v_entity_id
      and fact_definition_id = v_definition.id
      and status = 'current';

    insert into public.er_fact(
      id,org_id,entity_id,fact_definition_id,value,status,
      evidence_grade,confidence,derived_from_observation_id,
      as_of_date,created_by
    )
    values (
      coalesce((v_item->>'id')::uuid,gen_random_uuid()),
      p_org_id,v_entity_id,v_definition.id,v_value,'current',
      coalesce(v_item->>'evidence_grade','owner_stated'),
      coalesce((v_item->>'confidence')::numeric,0.7),
      (v_item->>'observation_id')::uuid,
      (v_item->>'as_of_date')::date,auth.uid()
    );
  end loop;

  for v_item in
    select value from jsonb_array_elements(
      coalesce(p_requirement_states,'[]'::jsonb)
    )
  loop
    insert into public.er_requirement_state(
      org_id,session_id,requirement_id,entity_id,status,
      coverage,best_evidence_grade,notes
    )
    values (
      p_org_id,p_session_id,(v_item->>'requirement_id')::uuid,
      (v_item->>'entity_id')::uuid,v_item->>'status',
      coalesce((v_item->>'coverage')::numeric,0),
      v_item->>'best_evidence_grade',v_item->>'notes'
    )
    on conflict (session_id,requirement_id,entity_id)
    do update set
      status = excluded.status,
      coverage = excluded.coverage,
      best_evidence_grade = excluded.best_evidence_grade,
      notes = excluded.notes,
      updated_at = now();
  end loop;

  for v_item in
    select value from jsonb_array_elements(coalesce(p_conflicts,'[]'::jsonb))
  loop
    insert into public.er_conflict(
      id,org_id,entity_id,fact_definition_id,current_fact_id,
      conflicting_observation_id,current_value,proposed_value
    )
    values (
      coalesce((v_item->>'id')::uuid,gen_random_uuid()),
      p_org_id,(v_item->>'entity_id')::uuid,
      (v_item->>'fact_definition_id')::uuid,
      (v_item->>'current_fact_id')::uuid,
      (v_item->>'conflicting_observation_id')::uuid,
      v_item->'current_value',v_item->'proposed_value'
    );
  end loop;

  select coalesce(max(ordinal),0) + 1 into v_ordinal
  from public.er_turn where session_id = p_session_id;

  if v_ordinal > 60 then
    raise exception 'session turn cap reached';
  end if;

  insert into public.er_turn(
    org_id,session_id,ordinal,idempotency_key,answer_message_id,
    next_intent_key,extraction_model,extraction
  )
  values (
    p_org_id,p_session_id,v_ordinal,p_idempotency_key,v_answer_id,
    nullif(p_turn->>'next_intent_key',''),
    p_turn->>'extraction_model',
    coalesce(p_turn->'extraction','{}'::jsonb)
  )
  returning id into v_turn_id;

  update public.er_session
  set turn_count = v_ordinal,updated_at = now()
  where id = p_session_id;

  insert into public.er_event(
    org_id,event_type,actor_user_id,subject_type,subject_id,payload
  )
  values (
    p_org_id,'turn.committed',auth.uid(),'session',p_session_id,
    jsonb_build_object('turnId',v_turn_id,'ordinal',v_ordinal)
  );

  return jsonb_build_object(
    'turnId',v_turn_id,
    'answerMessageId',v_answer_id,
    'ordinal',v_ordinal,
    'nextIntentKey',p_turn->>'next_intent_key',
    'idempotentReplay',false
  );
end;
$$;

revoke all on function public.er_json_matches(jsonb,text) from public;
revoke all on function public.er_create_org(text,text,text) from public;
revoke all on function public.er_create_invite(uuid,text,text,timestamptz) from public;
revoke all on function public.er_accept_invite(text) from public;
revoke all on function public.er_create_share_link(
  uuid,uuid,uuid,text,timestamptz,text,integer,text
) from public;
revoke all on function public.er_share_link_read(text,text,text) from public;
revoke all on function public.er_demo_read(text) from public;
revoke all on function public.er_commit_turn(
  uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb
) from public;

grant execute on function public.er_create_org(text,text,text) to authenticated;
grant execute on function public.er_create_invite(uuid,text,text,timestamptz)
  to authenticated;
grant execute on function public.er_accept_invite(text) to authenticated;
grant execute on function public.er_create_share_link(
  uuid,uuid,uuid,text,timestamptz,text,integer,text
) to authenticated;
grant execute on function public.er_share_link_read(text,text,text)
  to anon,authenticated;
grant execute on function public.er_demo_read(text) to anon,authenticated;
grant execute on function public.er_commit_turn(
  uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb
) to authenticated;

commit;
```

The RLS helpers deliberately use `SECURITY DEFINER` so membership policies do not query an RLS-protected membership table recursively. This is the Supabase-recommended pattern for role tables. [Supabase RLS guidance](https://supabase.com/docs/guides/troubleshooting/rls-performance-and-best-practices-Z5Jjwv).

Before applying to the shared project, the database agent must run:

```text
1. Empty local database migration.
2. Migration rerun/idempotency check.
3. anon cannot SELECT any er_* table.
4. anon can call er_demo_read only for the demo org.
5. cross-org read/write denial for every org-owned table.
6. invite token/email mismatch test.
7. share expiry/revocation/passcode/max-access test.
8. concurrent er_commit_turn test with one session.
9. fact supersession and partial-unique-index test.
```

---

## 4. Over-engineering cuts

| Expensive v1 concept | Collapse it to | Surface retained |
|---|---|---|
| Persist every projection result for every request | Pure TypeScript projections; persist only fixture outputs, score runs, and artifact source packets | All analysis pages |
| Open-ended versioned taxonomy | Freeze 45–60 score/interview fact keys; free-form observations remain | Hybrid taxonomy story |
| General conflict-resolution engine | One “keep existing / accept proposed” conflict card | Conflict detection and resolution |
| Fully adaptive 14-domain interview | Fixed intent queue with deterministic skip/probe rules | Adaptive-looking interview |
| Three distinct AI objection conversations | One objection generator parameterized by persona; fixture results precomputed | All three personas |
| Rich-text artifact editor and real diffs | Markdown textarea per section; version changelog plus side-by-side text | Edit, regenerate, versions, review |
| Independent implementation for nine artifact types | One artifact/version/section engine plus nine template manifests | Entire artifact catalog |
| General disclosure authorization matrix | One artifact per share link plus stage label | Teaser/NDA/LOI/buyer-only sharing |
| Scheduler-driven refresh and drift alerts | `updated_at` comparison at read time | Staleness, refresh, changelog |
| Full advisor tenancy workflows | `er_advisor_link` plus read-only portfolio cards | Advisor portal |
| Employee-scoped contribution system | Invite as `employee`; limit UI to one assigned domain | Employee contribution |
| Universal financial ingestion | One prescribed CSV layout plus manual add-back form | Monthly P&L, SDE, add-backs |
| Benchmark engine | Frozen benchmark records with source/date/sample-size fields | Benchmark page |
| Deterministic PDF service | Dedicated print route and browser print CSS | “Print / Save as PDF” |
| Stripe/Resend integration | Mock entitlement and in-app invite URL copy | Billing/email surface |
| Dollar-impact optimizer | `normalized SDE × configured multiple delta` | Score-lift dollar scenarios |
| Full data room | Document register/status/link only | Checklist and readiness surface |
| White-label engine | Advisor name/logo fields used by print CSS | Branded advisor export |
| Arbitrary comments everywhere | One polymorphic comment table and one shared panel | Collaboration across surfaces |

Do not cut the canonical tables. Cut independent behavior behind them.

---

## 5. Cascade fixture

Use **generated-once-then-frozen SQL**.

### Source-of-truth files

```text
supabase/fixtures/cascade.ts       # Human-readable canonical source
supabase/fixtures/generate.ts      # Validates, computes, emits SQL
supabase/seed.sql                  # Generated output, committed and frozen
```

Workflow:

1. Author Cascade as typed canonical input.
2. Generator validates every fact against `er_fact_definition`.
3. Generator creates observations and evidence first.
4. Generator resolves them into current facts.
5. Generator runs the actual projection registry.
6. Generator creates snapshot, projections, score, artifacts and work items.
7. Generator emits deterministic UUIDs and idempotent SQL.
8. Commit `seed.sql`; production executes SQL directly as the migration owner.
9. Never run a fixture script against production with a service-role key.

Recommended volume:

| Record | Count |
|---|---:|
| Organization | 1 |
| Entities | 55–65 |
| Employees | 11 |
| Named customers | 12 |
| Vendors/referrers/advisors | 6–8 |
| Processes | 10–12 |
| Systems/assets/contracts | 18–22 |
| Observations | 190–220 |
| Current canonical facts | 150–175 |
| Superseded/disputed facts | 8–12 |
| Evidence records | 120–150 |
| Coverage requirements | 50–60 |
| Requirement states | 50–60 |
| Interview messages | 32–40 |
| Monthly financial periods | 36 |
| Annual financial periods | 3 |
| Add-backs | 8–10 |
| Debt items | 3–4 |
| Documents | 20–25 |
| Open conflicts | 3 |
| Snapshots | 2 |
| Projection results | 15–18 per snapshot |
| Score runs | 2, each with 8 pillars |
| Artifacts | 9 |
| Artifact sections | 45–60 |
| Work items | 16–20 |
| Events | 25–35 |

Make it imperfect:

- Top customer around 22%.
- Top three around 46%.
- Owner works 48 hours/week.
- Four owner-exclusive processes.
- Incomplete technician-routing SOP.
- February cash squeeze.
- Healthy recurring route revenue.
- Two weakly documented add-backs.
- One assignability ambiguity.
- One employee retention risk.
- Asking price 20–25% above illustrative valuation.
- Evidence completeness around 68–74%.
- Readiness score around 58–65.

### Anonymous exposure

- `anon` has no `SELECT` grant on any `er_*` table.
- `/demo` calls `rpc('er_demo_read', { p_slug: 'cascade-pest-control' })`.
- The RPC returns only sanitized facts, projections, scores, financial summaries, artifact metadata, work items, and document-register metadata.
- It excludes members, invites, messages, quotes, evidence excerpts, URLs, access logs, AI calls, token hashes and passcode hashes.
- Demo AI controls are disabled.
- `is_demo` is protected from authenticated updates by RLS.
- There is exactly one demo org via the partial unique index.

---

## 6. Score specification

Keep the weights. They total 100 and correctly emphasize the three stated deal-killers:

| Pillar | Weight |
|---|---:|
| Owner dependency | 20 |
| Financial hygiene | 15 |
| Revenue quality | 15 |
| Customer concentration | 12 |
| Team and succession | 12 |
| Documentation | 12 |
| Growth story | 8 |
| Legal and clean-up | 6 |

Owner dependency, team and documentation are correlated, but the correlation is commercially real: a business can have capable employees yet still depend on undocumented owner decisions.

### Calculation rules

For each metric:

```text
metric points ∈ {0,25,50,75,100}
pillar = Σ(metric points × metric weight) / Σ(available metric weight)
```

A pillar is unavailable if known metric weight is below 60%.

```text
overall =
  Σ(available pillar score × published pillar weight)
  / Σ(available published pillar weight)
```

- Do not emit an overall score until available pillar weight is at least 70.
- Label it `provisional` until available pillar weight is 100.
- Never substitute zero for missing input.
- Display input coverage and evidence completeness beside the score.

### Owner dependency — 20%

| Fact key | Metric weight | 100 / 75 / 50 / 25 / 0 |
|---|---:|---|
| `owner.hours_per_week` | 25 | ≤10 / ≤20 / ≤35 / ≤50 / >50 |
| `owner.exclusive_critical_process_count` | 30 | 0 / 1 / 2–3 / 4–5 / ≥6 |
| `owner.owner_only_decision_pct` | 20 | ≤10 / ≤25 / ≤50 / ≤75 / >75 |
| `owner.relationship_owned_revenue_pct` | 25 | ≤10 / ≤25 / ≤50 / ≤75 / >75 |

### Financial hygiene — 15%

| Fact key | Weight | 100 / 75 / 50 / 25 / 0 |
|---|---:|---|
| `financial.monthly_close_days` | 20 | ≤10 / ≤20 / ≤30 / ≤45 / >45 |
| `financial.statement_completeness_pct` | 20 | 100 / ≥90 / ≥75 / ≥50 / <50 |
| `financial.clean_reconciled_years` | 20 | ≥3 / 2 / 1 / partial current year / 0 |
| `financial.addback_documented_pct` | 20 | ≥90 / ≥70 / ≥50 / ≥25 / <25 |
| `financial.book_tax_variance_pct` | 20 | ≤1 / ≤3 / ≤5 / ≤10 / >10 |

### Revenue quality — 15%

| Fact key | Weight | 100 / 75 / 50 / 25 / 0 |
|---|---:|---|
| `revenue.recurring_pct` | 25 | ≥70 / ≥50 / ≥30 / ≥10 / <10 |
| `revenue.contracted_pct` | 20 | ≥80 / ≥60 / ≥40 / ≥20 / <20 |
| `revenue.gross_retention_pct` | 20 | ≥95 / ≥90 / ≥80 / ≥70 / <70 |
| `revenue.monthly_cv` | 20 | ≤0.10 / ≤0.20 / ≤0.35 / ≤0.50 / >0.50 |
| `revenue.gross_margin_cv` | 15 | ≤0.03 / ≤0.06 / ≤0.10 / ≤0.15 / >0.15 |

`monthly_cv = standard deviation(monthly revenue) / mean(monthly revenue)` over the latest 24 complete months after removing trend.

### Customer concentration — 12%

| Fact key | Weight | 100 / 75 / 50 / 25 / 0 |
|---|---:|---|
| `customer.top1_revenue_pct` | 40 | ≤10 / ≤15 / ≤25 / ≤35 / >35 |
| `customer.top3_revenue_pct` | 30 | ≤25 / ≤40 / ≤55 / ≤70 / >70 |
| `customer.revenue_hhi` | 20 | ≤1000 / ≤1500 / ≤2500 / ≤3500 / >3500 |
| `customer.transferable_contract_revenue_pct` | 10 | ≥90 / ≥75 / ≥50 / ≥25 / <25 |

HHI uses percentage shares squared, so its range is 0–10,000.

### Team and succession — 12%

| Fact key | Weight | 100 / 75 / 50 / 25 / 0 |
|---|---:|---|
| `team.key_roles_with_backup_pct` | 30 | ≥90 / ≥75 / ≥50 / ≥25 / <25 |
| `team.manager_unattended_days` | 25 | ≥30 / ≥14 / ≥7 / ≥2 / <2 |
| `team.high_retention_risk_count` | 20 | 0 / 1 / 2 / 3 / ≥4 |
| `team.voluntary_turnover_pct` | 15 | ≤10 / ≤15 / ≤25 / ≤35 / >35 |
| `team.median_tenure_years` | 10 | ≥5 / ≥3 / ≥2 / ≥1 / <1 |

### Documentation — 12%

| Fact key | Weight | 100 / 75 / 50 / 25 / 0 |
|---|---:|---|
| `documentation.critical_sop_coverage_pct` | 40 | ≥90 / ≥75 / ≥50 / ≥25 / <25 |
| `documentation.tested_sop_pct` | 25 | ≥80 / ≥60 / ≥40 / ≥20 / <20 |
| `documentation.system_transfer_plan_pct` | 20 | 100 / ≥80 / ≥60 / ≥30 / <30 |
| `documentation.current_within_12m_pct` | 15 | ≥90 / ≥75 / ≥50 / ≥25 / <25 |

A “tested SOP” has been followed by someone other than its author in the last 12 months.

### Growth story — 8%

| Fact key | Weight | 100 / 75 / 50 / 25 / 0 |
|---|---:|---|
| `growth.revenue_cagr_3y_pct` | 30 | ≥15 / ≥8 / ≥3 / ≥0 / <0 |
| `growth.qualified_pipeline_to_revenue_pct` | 25 | ≥50 / ≥35 / ≥20 / ≥10 / <10 |
| `growth.lead_source_hhi` | 20 | ≤1500 / ≤2500 / ≤3500 / ≤5000 / >5000 |
| `growth.validated_initiative_pct` | 25 | ≥80 / ≥60 / ≥40 / ≥20 / <20 |

A validated initiative must have an owner, budget, expected outcome, milestone date, and at least one supporting observation.

### Legal and clean-up — 6%

| Fact key | Weight | 100 / 75 / 50 / 25 / 0 |
|---|---:|---|
| `legal.assignability_known_pct` | 25 | 100 / ≥80 / ≥60 / ≥30 / <30 |
| `legal.permits_insurance_current_pct` | 25 | 100 / ≥90 / ≥75 / ≥50 / <50 |
| `legal.open_material_matter_count` | 25 | 0 / — / 1 / 2 / ≥3 |
| `legal.unresolved_lien_count` | 15 | 0 / — / 1 / 2 / ≥3 |
| `legal.ip_employee_assignment_pct` | 10 | 100 / ≥90 / ≥75 / ≥50 / <50 |

For the two count metrics, unused 75-point bands are intentional: a material dispute or lien should cause a visible step-down.

### Evidence completeness

Calculate this over active `er_coverage_requirement` rows, not score metrics alone.

Evidence factors:

| Grade | Factor |
|---|---:|
| `owner_stated` | 0.40 |
| `collaborator_stated` | 0.60 |
| `document_supported` | 0.85 |
| `third_party_verified` | 1.00 |

Coverage factors:

| Requirement state | Factor |
|---|---:|
| `satisfied` | 1.00 |
| `partial` | Stored `coverage`, capped at 0.75 |
| `disputed` | Stored `coverage × 0.25` |
| `missing` | 0 |
| `not_applicable` | Removed from denominator |

Freshness factors for date-sensitive requirements:

| Age | Factor |
|---|---:|
| ≤12 months | 1.00 |
| 13–24 months | 0.75 |
| >24 months | 0.50 |
| No date | 0.50 |

Formula:

```text
requirement_weight = importance

evidence_completeness =
  100 ×
  Σ(requirement_weight × coverage_factor × evidence_factor × freshness_factor)
  /
  Σ(requirement_weight for applicable requirements)
```

For non-date-sensitive requirements, `freshness_factor = 1`.

If several facts support a requirement:

- Coverage uses the requirement state.
- Evidence factor uses the highest valid, non-disputed supporting grade.
- Freshness uses the newest supporting evidence.
- A disputed supporting fact cannot contribute more than `0.25`.
- An owner statement backed later by a document upgrades the factor; it is not double-counted.