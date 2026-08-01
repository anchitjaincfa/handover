# Database tests

Plain SQL, run against a database that already has migrations 0001–0004 and
`supabase/seed.sql` applied. No test framework and no new dependency: the suite
is a set of `do $$ ... raise exception ... $$` blocks, so a failure aborts the
script with a message and a non-zero exit code from `psql`.

```bash
node scripts/test/run-db-tests.mjs "postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres"
```

or, one file at a time:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f tests/db/01_rls_roles.sql
```

## What each file covers

| File | Covers |
|---|---|
| `01_rls_roles.sql` | RLS as `anon`, owner, collaborator, advisor and an unconfirmed invitee |
| `02_share_link_lockout.sql` | Five wrong passcodes persist `denied` rows, lockout engages, expiry and revocation deny, a correct passcode succeeds after the lock window |
| `03_demo_rpc_exposure.sql` | `er_demo_read` returns the demo org and leaks nothing outside its allow-list |
| `04_seed_integrity.sql` | The seeded fixture reconciles: totals tie, one current fact per key, no orphan provenance |

## Why roles are simulated with `set local role`

Supabase RLS keys off `auth.uid()`, which reads `request.jwt.claims`. The tests
set both — `set local role authenticated` plus
`set local request.jwt.claims` — inside a transaction that is always rolled
back, so no test user survives the run. Test users are created in `auth.users`
with fixed UUIDs and removed in the teardown block of each file.
