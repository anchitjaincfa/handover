#!/usr/bin/env node
/**
 * Generates `supabase/seed.sql` from the typed Cascade fixture.
 *
 *   node supabase/fixtures/generate.ts            # write seed.sql
 *   node supabase/fixtures/generate.ts --check    # verify only, write nothing
 *
 * The output is deterministic: every identifier is a UUID v5 of a stable
 * string, every list is emitted in declaration order, and no timestamp comes
 * from the clock. Running it twice produces byte-identical SQL.
 *
 * It refuses to write if any reconciliation check from `docs/fixture.md` §13
 * fails, or if any fact fails the same validation `er_commit_turn` applies.
 */

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { reconcile } from './cascade-financials.ts';
import { reconcileFixture } from './cascade.ts';
import { buildCore } from './generate-core.ts';
import { buildAnalysis } from './generate-analysis.ts';
import { SCORE_RESULT, EVIDENCE_COMPLETENESS } from './cascade-projections.ts';
import { REPO_ROOT } from './taxonomy.ts';

const checkOnly = process.argv.includes('--check');

/**
 * `--demo-subset` also writes `supabase/seed.demo.sql`: exactly the tables
 * `er_demo_read` returns, and nothing else. The full seed is ~1.3 MB, which
 * cannot be pushed through a management API one statement at a time; the
 * subset is what makes the public demo render while the integrator applies
 * the full file with psql.
 */
const demoSubset = process.argv.includes('--demo-subset');
const DEMO_TABLES = [
  'er_org', 'er_document', 'er_entity', 'er_financial_period',
  'er_financial_line', 'er_addback', 'er_debt_item', 'er_snapshot',
  'er_projection_result', 'er_score_run', 'er_score_pillar',
  'er_valuation_run', 'er_artifact', 'er_artifact_version', 'er_work_item',
  'er_event',
];

/* ---------------- reconciliation ---------------- */

const checks = [...reconcile(), ...reconcileFixture()];
const failed = checks.filter((c) => !c.ok);
for (const c of failed) {
  console.error(`RECONCILIATION FAILED  #${c.id} ${c.label}: ${c.detail}`);
}

/* ---------------- build ---------------- */

const core = buildCore();
for (const p of core.problems) {
  console.error(`VALIDATION FAILED  ${p.where}: ${p.detail}`);
}

const analysis = buildAnalysis(core.factIds);

const statements = [
  ...core.statements,
  ...analysis.statements,
  'commit;',
];

const script = `${statements.join('\n\n')}\n`;

/* ---------------- report ---------------- */

const counts = { ...core.counts, ...analysis.counts };
console.log('Cascade fixture');
console.log(`  reconciliation checks : ${checks.length} run, ${failed.length} failed`);
console.log(`  fact validation       : ${core.problems.length} problems`);
for (const [k, v] of Object.entries(counts)) {
  console.log(`  ${k.padEnd(22)}: ${v}`);
}
console.log(`  sql statements        : ${statements.length}`);
console.log(`  sql bytes             : ${script.length}`);
console.log('');
console.log('Readiness score');
for (const p of SCORE_RESULT.pillars) {
  console.log(
    `  ${p.pillarKey.padEnd(24)} weight ${String(p.publishedWeight).padStart(2)}  ` +
      `points ${String(p.points ?? 'n/a').padStart(6)}  coverage ${p.inputCoverage}%`,
  );
}
console.log(
  `  OVERALL ${SCORE_RESULT.readinessScore} / 100 ` +
    `(available weight ${SCORE_RESULT.availableWeight}, ` +
    `provisional ${SCORE_RESULT.provisional})`,
);
console.log(`  evidence completeness ${EVIDENCE_COMPLETENESS.percentage}%`);

if (failed.length > 0 || core.problems.length > 0) {
  console.error('\nRefusing to write seed.sql.');
  process.exit(1);
}

if (checkOnly) {
  console.log('\n--check: nothing written.');
} else {
  const target = join(REPO_ROOT, 'supabase', 'seed.sql');
  writeFileSync(target, script, 'utf8');
  console.log(`\nWrote ${target}`);

  if (demoSubset) {
    const keep = statements.filter(
      (s) =>
        s.startsWith('begin;') ||
        s.startsWith('commit;') ||
        s.startsWith('delete from public.er_org') ||
        DEMO_TABLES.some((t) => s.startsWith(`insert into public.${t}\n`)),
    );
    const subsetPath = join(REPO_ROOT, 'supabase', 'seed.demo.sql');
    writeFileSync(subsetPath, `${keep.join('\n\n')}\n`, 'utf8');
    console.log(
      `Wrote ${subsetPath} (${keep.length} statements, ${keep.join('').length} bytes)`,
    );
  }
}
