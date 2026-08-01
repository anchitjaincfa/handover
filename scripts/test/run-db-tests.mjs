#!/usr/bin/env node
/**
 * Runs every SQL file in `tests/db/` against a Postgres URL.
 *
 *   node scripts/test/run-db-tests.mjs "$DATABASE_URL"
 *   DATABASE_URL=... node scripts/test/run-db-tests.mjs
 *
 * Shells out to `psql` because the dependency set is frozen and there is no
 * Postgres driver in it. Each file is self-contained and rolls itself back, so
 * the order does not matter and a failure leaves nothing behind.
 */

import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEST_DIR = join(ROOT, 'tests', 'db');

const url = process.argv[2] ?? process.env.DATABASE_URL;
if (!url) {
  console.error(
    'Usage: node scripts/test/run-db-tests.mjs "postgresql://..."\n' +
      'Or set DATABASE_URL. Use the direct connection string, not the pooler:\n' +
      'the tests create temporary functions and need a session-scoped connection.',
  );
  process.exit(2);
}

const probe = spawnSync('psql', ['--version'], { encoding: 'utf8' });
if (probe.error) {
  console.error(
    'psql is not on PATH. Install the Postgres client tools, or run each file\n' +
      'through the Supabase SQL editor instead — the files are plain SQL.',
  );
  process.exit(2);
}

const files = readdirSync(TEST_DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort();

let failures = 0;

for (const file of files) {
  process.stdout.write(`\n=== ${file} ===\n`);
  const result = spawnSync(
    'psql',
    [url, '-v', 'ON_ERROR_STOP=1', '-q', '-f', join(TEST_DIR, file)],
    { encoding: 'utf8', stdio: 'inherit' },
  );
  if (result.status !== 0) {
    failures += 1;
    console.error(`FAILED ${file}`);
  }
}

console.log(
  `\n${files.length - failures} of ${files.length} database test files passed.`,
);
process.exit(failures === 0 ? 0 : 1);
