#!/usr/bin/env node
/**
 * Smoke test for the public demo.
 *
 *   node scripts/verify/demo-smoke.mjs
 *
 * Calls `er_demo_read` exactly the way `/demo` does — anonymous, through the
 * publishable key, with no table access of any kind — and asserts the payload
 * would actually render. If this script is green and the page is blank, the
 * bug is in the page, not the data.
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from
 * `.env.local`. Uses `fetch` against PostgREST rather than the Supabase client,
 * so it has no dependency on the app's module graph and runs before a build.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function loadEnv() {
  const env = { ...process.env };
  for (const file of ['.env.local', '.env']) {
    try {
      const text = readFileSync(join(ROOT, file), 'utf8');
      for (const line of text.split('\n')) {
        const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
        if (!match) continue;
        const [, key, rawValue] = match;
        if (env[key]) continue;
        env[key] = rawValue.trim().replace(/^["']|["']$/g, '');
      }
    } catch {
      /* file is optional */
    }
  }
  return env;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const slug = env.DEMO_ORG_SLUG ?? 'cascade-pest-control';

if (!url || !key) {
  console.error(
    'Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY\n' +
      'in .env.local first (vercel env pull .env.local).',
  );
  process.exit(2);
}

const failures = [];
const checks = [];

function check(label, condition, detail = '') {
  checks.push({ label, ok: Boolean(condition), detail });
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
}

const response = await fetch(`${url}/rest/v1/rpc/er_demo_read`, {
  method: 'POST',
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ p_slug: slug }),
});

if (!response.ok) {
  console.error(
    `er_demo_read failed: HTTP ${response.status}\n${await response.text()}`,
  );
  process.exit(1);
}

const payload = await response.json();

/* ---------------- shape ---------------- */

check('organization returned', payload?.org?.slug === slug, payload?.org?.slug);
check('organization is named', Boolean(payload?.org?.name));
check(
  'entities populated',
  Array.isArray(payload.entities) && payload.entities.length >= 40,
  `${payload.entities?.length ?? 0} entities`,
);
check(
  'projections populated',
  Array.isArray(payload.projections) && payload.projections.length >= 15,
  `${payload.projections?.length ?? 0} projections`,
);
check(
  'financial periods populated',
  Array.isArray(payload.financialPeriods) &&
    payload.financialPeriods.length >= 39,
  `${payload.financialPeriods?.length ?? 0} periods`,
);
check(
  'add-backs populated',
  Array.isArray(payload.addbacks) && payload.addbacks.length >= 8,
);
check('debt populated', Array.isArray(payload.debts) && payload.debts.length >= 3);
check(
  'valuation populated',
  Array.isArray(payload.valuations) && payload.valuations.length >= 1,
);
check(
  'work items populated',
  Array.isArray(payload.workItems) && payload.workItems.length >= 15,
);
check(
  'documents populated',
  Array.isArray(payload.documents) && payload.documents.length >= 20,
);
check(
  'approved artifacts listed',
  Array.isArray(payload.artifacts) && payload.artifacts.length >= 5,
);

/* ---------------- the score ---------------- */

const score = payload.score;
check('score returned', Boolean(score));
check(
  'readiness score present',
  typeof score?.readiness === 'number' || typeof score?.readiness === 'string',
  String(score?.readiness),
);
check('eight pillars', score?.pillars?.length === 8, `${score?.pillars?.length}`);
check(
  'every pillar carries a rationale',
  (score?.pillars ?? []).every((p) => typeof p.rationale === 'string' && p.rationale.length > 30),
);
check(
  'pillar weights total 100',
  Math.abs(
    (score?.pillars ?? []).reduce((s, p) => s + Number(p.weight), 0) - 100,
  ) < 0.01,
);
check(
  'headline equals the weighted pillar average',
  (() => {
    const available = (score?.pillars ?? []).filter((p) => p.points !== null);
    if (available.length === 0) return false;
    const weight = available.reduce((s, p) => s + Number(p.weight), 0);
    const computed =
      available.reduce((s, p) => s + Number(p.points) * Number(p.weight), 0) /
      weight;
    return Math.abs(computed - Number(score.readiness)) < 0.02;
  })(),
);

/* ---------------- the numbers the demo actually shows ---------------- */

const projection = (key) =>
  payload.projections.find((p) => p.key === key)?.value;

const concentration = projection('customer.concentration');
check(
  'top customer is 14.03%',
  Math.abs(Number(concentration?.top1RevenuePct) - 14.03) < 0.01,
  String(concentration?.top1RevenuePct),
);
const sde = projection('sde.normalized');
check('seller SDE is 411,300', Number(sde?.reportedSde) === 411_300, String(sde?.reportedSde));
check(
  'defensible SDE is 361,700',
  Number(sde?.normalizedSde) === 361_700,
  String(sde?.normalizedSde),
);
const valuation = projection('valuation.range');
check(
  'valuation range is 940,420 to 1,193,610',
  Number(valuation?.enterpriseValueLow) === 940_420 &&
    Number(valuation?.enterpriseValueHigh) === 1_193_610,
);
check('asking price is 4,200,000', Number(valuation?.askingPrice) === 4_200_000);

const ttm = payload.financialPeriods.find(
  (p) => p.period_start === '2025-07-01' && p.period_end === '2026-06-30',
);
check('trailing revenue is 1,420,300', Number(ttm?.revenue) === 1_420_300);

const february = payload.financialPeriods.find(
  (p) => p.period_start === '2026-02-01',
);
check('February revenue is 63,900', Number(february?.revenue) === 63_900);

check(
  'every projection declares its missing inputs',
  payload.projections.every((p) => Array.isArray(p.missing)),
);

/* ---------------- the leak checks ---------------- */

const allowed = new Set([
  'org', 'entities', 'facts', 'projections', 'score', 'financialPeriods',
  'addbacks', 'debts', 'valuations', 'workItems', 'documents', 'artifacts',
]);
const extra = Object.keys(payload).filter((k) => !allowed.has(k));
check('no key outside the allow-list', extra.length === 0, extra.join(', '));

const serialized = JSON.stringify(payload);
for (const forbidden of [
  'token_hash',
  'passcode_hash',
  'user_id',
  'created_by',
  'external_url',
  'checksum',
]) {
  check(`"${forbidden}" is not in the payload`, !serialized.includes(forbidden));
}

check(
  'no interview quote leaked through a fact',
  !(payload.facts ?? []).some((f) => 'quote' in f),
);
check(
  'only approved artifacts are listed',
  (payload.artifacts ?? []).every((a) => a.status === 'approved'),
);

/* ---------------- report ---------------- */

for (const c of checks) {
  console.log(
    `${c.ok ? 'ok  ' : 'FAIL'} ${c.label}${c.detail ? `  (${c.detail})` : ''}`,
  );
}
console.log(
  `\n${checks.length - failures.length} of ${checks.length} checks passed.`,
);
if (failures.length > 0) {
  console.error('\nThe demo would not render correctly:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`Payload size: ${(serialized.length / 1024).toFixed(0)} KB.`);
