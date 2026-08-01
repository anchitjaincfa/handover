/**
 * Pass one of the generator: everything that does NOT depend on projections.
 *
 * org → documents → entities → sessions → messages → observations → evidence
 * → facts → requirement states → conflicts → financial periods and lines →
 * add-backs → debt.
 *
 * Every fact is validated against the taxonomy parsed out of migration 0004
 * before a single line of SQL is written. A fixture that would fail
 * `er_commit_turn`'s validation must fail here first, loudly.
 */

import {
  ADDBACKS,
  ANNUAL,
  DEBTS,
  MONTHLY,
  TTM,
  TTM_COGS_LINES,
  TTM_OPEX_LINES,
  TTM_OTHER_LINES,
  TTM_REVENUE_LINES,
  TTM_END,
  TTM_START,
} from './cascade-financials.ts';
import {
  BUSINESS,
  CONFLICTS,
  DOCUMENTS,
  ENTITIES,
  FACTS,
  MESSAGES,
  ORG,
  REQUIREMENT_STATES,
  SESSIONS,
  SUPERSEDED_FACTS,
  type FactSpec,
} from './cascade.ts';
import { id } from './uuid.ts';
import {
  coverageRequirement,
  date,
  factDefinition,
  insert,
  json,
  quote,
  raw,
  ts,
} from './sql.ts';
import { loadTaxonomy, valueMatchesDefinition } from './taxonomy.ts';

export const ORG_ID = id('org', ORG.slug);

export const entityId = (key: string) => id('entity', key);
export const documentId = (key: string) => id('document', key);
export const sessionId = (key: string) => id('session', key);
export const messageId = (key: string) => id('message', key);
export const factId = (key: string) => id('fact', key);
export const observationId = (key: string) => id('observation', key);
export const evidenceId = (key: string) => id('evidence', key);
export const periodId = (key: string) => id('period', key);

/** A fact's stable key: entity + taxonomy key + period + status ordinal. */
const factKeyOf = (f: FactSpec, ordinal = 0) =>
  `${f.entity}|${f.key}|${f.periodKey ?? 'current'}|${ordinal}`;

export interface Problem {
  where: string;
  detail: string;
}

export interface CoreResult {
  statements: string[];
  problems: Problem[];
  counts: Record<string, number>;
  /** Fact external key → generated UUID, for the projection pass. */
  factIds: Map<string, string>;
}

export function buildCore(): CoreResult {
  const { definitions, requirements } = loadTaxonomy();
  const problems: Problem[] = [];
  const out: string[] = [];
  const counts: Record<string, number> = {};
  const factIds = new Map<string, string>();

  const entityKeys = new Set(ENTITIES.map((e) => e.key));
  const documentKeys = new Set(DOCUMENTS.map((d) => d.key));
  const messageKeys = new Set(MESSAGES.map((m) => m.key));

  /* ---------------- validation ---------------- */

  const validate = (f: FactSpec, ordinal: number) => {
    const where = `${f.entity} ${f.key}`;
    const def = definitions.get(f.key);
    if (!def) {
      problems.push({ where, detail: 'fact key is not in the taxonomy' });
      return false;
    }
    if (!entityKeys.has(f.entity)) {
      problems.push({ where, detail: 'entity does not exist' });
      return false;
    }
    if (f.doc && !documentKeys.has(f.doc)) {
      problems.push({ where, detail: `document ${f.doc} does not exist` });
      return false;
    }
    if (f.msg && !messageKeys.has(f.msg)) {
      problems.push({ where, detail: `message ${f.msg} does not exist` });
      return false;
    }
    if (f.unknownReason) {
      if (f.value !== null) {
        problems.push({ where, detail: 'unknown fact must have a null value' });
        return false;
      }
      return true;
    }
    const mismatch = valueMatchesDefinition(def, f.value);
    if (mismatch) {
      problems.push({ where, detail: `${mismatch} (got ${JSON.stringify(f.value)})` });
      return false;
    }
    if (def.cardinality === 'time_series' && !f.periodKey) {
      problems.push({ where, detail: 'time-series fact needs a period key' });
      return false;
    }
    if (def.cardinality !== 'time_series' && f.periodKey) {
      problems.push({ where, detail: 'non time-series fact must not set a period key' });
      return false;
    }
    void ordinal;
    return true;
  };

  const allFacts = [...FACTS, ...SUPERSEDED_FACTS];
  const seen = new Set<string>();
  const validFacts: Array<{ spec: FactSpec; key: string }> = [];
  for (const f of allFacts) {
    const isSuperseded = f.status === 'superseded';
    const key = factKeyOf(f, isSuperseded ? 1 : 0);
    if (seen.has(key)) {
      problems.push({
        where: `${f.entity} ${f.key}`,
        detail: 'duplicate current fact for this entity, key and period',
      });
      continue;
    }
    if (!validate(f, isSuperseded ? 1 : 0)) continue;
    seen.add(key);
    validFacts.push({ spec: f, key });
    factIds.set(key, factId(key));
  }

  for (const r of REQUIREMENT_STATES) {
    if (!requirements.has(r.intentKey)) {
      problems.push({
        where: `requirement ${r.intentKey}`,
        detail: 'intent key is not in the taxonomy',
      });
    }
  }

  /* ---------------- header ---------------- */

  out.push(
    [
      '-- Handover demo seed — Cascade Pest Control, Inc.',
      '-- GENERATED FILE. Do not edit by hand.',
      '--   source:    supabase/fixtures/cascade.ts',
      '--   generator: supabase/fixtures/generate.ts',
      '--   regenerate: node supabase/fixtures/generate.ts',
      '--',
      '-- FICTIONAL. Every person, account and figure is invented for the public demo.',
      '-- Money is US dollars, numeric(14,2). See DECISIONS.md D2.',
      '--',
      '-- Idempotent: deletes the demo organization by its deterministic id and',
      '-- rebuilds it. Run it as the migration owner; it never needs a service role.',
    ].join('\n'),
  );
  out.push('begin;');
  out.push(
    `delete from public.er_org where id = ${quote(ORG_ID)} or (is_demo and slug = ${quote(ORG.slug)});`,
  );

  /* ---------------- org ---------------- */

  out.push(
    ...insert(
      'er_org',
      ['id', 'slug', 'name', 'kind', 'status', 'is_demo', 'settings', 'created_at', 'updated_at'],
      [[
        ORG_ID, ORG.slug, ORG.name, ORG.kind, 'active', true,
        raw(json(ORG.settings)), raw(ts('2026-06-24T15:02:00Z')), raw(ts('2026-07-31T11:30:00Z')),
      ]],
    ),
  );
  counts.organizations = 1;

  /* ---------------- documents ---------------- */

  out.push(
    ...insert(
      'er_document',
      ['id', 'org_id', 'name', 'document_type', 'status', 'disclosure_stage', 'metadata', 'created_at', 'updated_at'],
      DOCUMENTS.map((d) => [
        documentId(d.key), ORG_ID, d.name, d.documentType, d.status, d.stage,
        raw(json({ externalKey: d.key, note: d.note })),
        raw(ts('2026-07-08T14:40:00Z')), raw(ts('2026-07-31T09:00:00Z')),
      ]),
    ),
  );
  counts.documents = DOCUMENTS.length;

  /* ---------------- entities ---------------- */

  out.push(
    ...insert(
      'er_entity',
      ['id', 'org_id', 'entity_type', 'name', 'external_key', 'attributes', 'active', 'created_at', 'updated_at'],
      ENTITIES.map((e) => [
        entityId(e.key), ORG_ID, e.type, e.name, e.key,
        raw(json(e.attributes ?? {})), true,
        raw(ts('2026-06-24T15:05:00Z')), raw(ts('2026-07-31T09:00:00Z')),
      ]),
      30,
    ),
  );
  counts.entities = ENTITIES.length;

  /* ---------------- sessions and messages ---------------- */

  out.push(
    ...insert(
      'er_session',
      ['id', 'org_id', 'kind', 'status', 'arc', 'title', 'turn_count', 'started_at', 'completed_at', 'updated_at', 'metadata'],
      SESSIONS.map((s) => {
        const turns = MESSAGES.filter(
          (m) => m.session === s.key && m.role === 'user',
        ).length;
        return [
          sessionId(s.key), ORG_ID, s.kind, s.status, s.arc, s.title, turns,
          raw(ts(`${s.date}T15:00:00Z`)),
          raw(ts(`${s.date}T16:10:00Z`)),
          raw(ts(`${s.date}T16:10:00Z`)),
          raw(json({ externalKey: s.key, date: s.date })),
        ];
      }),
    ),
  );
  counts.sessions = SESSIONS.length;

  const sessionDate = new Map(SESSIONS.map((s) => [s.key, s.date]));
  const messageAt = (m: (typeof MESSAGES)[number]) => {
    const day = sessionDate.get(m.session)!;
    const base = Date.parse(`${day}T15:00:00Z`);
    return new Date(base + m.minutesIn * 60_000).toISOString();
  };

  out.push(
    ...insert(
      'er_message',
      ['id', 'org_id', 'session_id', 'client_message_id', 'role', 'content', 'status', 'metadata', 'created_at'],
      MESSAGES.map((m) => [
        messageId(m.key), ORG_ID, sessionId(m.session), m.key, m.role,
        m.content, 'complete',
        raw(json({
          externalKey: m.key,
          ...(m.quoteRef ? { fixtureQuote: m.quoteRef } : {}),
          ...(m.intentKey ? { intentKey: m.intentKey } : {}),
        })),
        raw(ts(messageAt(m))),
      ]),
      25,
    ),
  );
  counts.messages = MESSAGES.length;

  /* ---------------- observations, evidence, facts ---------------- */

  const observationRows: unknown[][] = [];
  const evidenceRows: unknown[][] = [];
  const factRows: unknown[][] = [];

  for (const { spec, key } of validFacts) {
    const def = definitions.get(spec.key)!;
    const isUnknown = Boolean(spec.unknownReason);
    const obsId = observationId(key);
    const grade = spec.grade;
    const confidence = spec.confidence ?? (grade === 'owner_stated' ? 0.7 : 0.9);
    const observedAt = spec.status === 'superseded'
      ? '2026-06-24T15:30:00Z'
      : '2026-07-22T14:00:00Z';

    if (!isUnknown) {
      observationRows.push([
        obsId, ORG_ID,
        spec.msg
          ? raw(quote(sessionId(MESSAGES.find((m) => m.key === spec.msg)!.session)))
          : null,
        entityId(spec.entity),
        factDefinition(spec.key),
        raw(json(spec.value)),
        confidence, grade,
        spec.status === 'superseded' ? 'resolved' : 'resolved',
        spec.msg ? messageId(spec.msg) : null,
        spec.doc ? documentId(spec.doc) : null,
        spec.quote ?? null,
        raw(ts(observedAt)),
        raw(ts(observedAt)),
      ]);

      evidenceRows.push([
        evidenceId(key), ORG_ID, obsId,
        spec.doc ? 'document' : spec.msg ? 'message' : 'manual',
        spec.msg ? messageId(spec.msg) : null,
        spec.doc ? documentId(spec.doc) : null,
        spec.quote ??
          (spec.doc
            ? DOCUMENTS.find((d) => d.key === spec.doc)!.note
            : `Recorded during the Handover intake for ${def.label}.`),
        grade,
        raw(ts(observedAt)),
        raw(json({ factKey: spec.key })),
      ]);
    }

    factRows.push([
      factId(key), ORG_ID, entityId(spec.entity), factDefinition(spec.key),
      isUnknown ? null : raw(json(spec.value)),
      spec.status ?? 'current',
      grade, confidence,
      isUnknown ? null : obsId,
      spec.asOf ? raw(date(spec.asOf)) : null,
      spec.periodKey ?? 'current',
      isUnknown,
      spec.unknownReason ?? null,
      raw(ts(observedAt)),
      spec.status === 'superseded'
        ? raw(ts(
            (spec as unknown as { supersededAt?: string }).supersededAt ??
              '2026-07-08T15:20:00Z',
          ))
        : null,
      raw(ts(observedAt)),
    ]);
  }

  out.push(
    ...insert(
      'er_observation',
      ['id', 'org_id', 'session_id', 'entity_id', 'fact_definition_id', 'value', 'confidence', 'evidence_grade', 'status', 'source_message_id', 'source_document_id', 'quote', 'observed_at', 'created_at'],
      observationRows,
      20,
    ),
  );
  counts.observations = observationRows.length;

  out.push(
    ...insert(
      'er_evidence',
      ['id', 'org_id', 'observation_id', 'source_type', 'source_message_id', 'source_document_id', 'excerpt', 'grade', 'captured_at', 'metadata'],
      evidenceRows,
      20,
    ),
  );
  counts.evidence = evidenceRows.length;

  out.push(
    ...insert(
      'er_fact',
      ['id', 'org_id', 'entity_id', 'fact_definition_id', 'value', 'status', 'evidence_grade', 'confidence', 'derived_from_observation_id', 'as_of_date', 'period_key', 'is_unknown', 'unknown_reason', 'effective_at', 'superseded_at', 'created_at'],
      factRows,
      20,
    ),
  );
  counts.facts = factRows.length;
  counts.currentFacts = factRows.filter((r) => r[5] === 'current').length;
  counts.supersededFacts = factRows.filter((r) => r[5] === 'superseded').length;

  /* ---------------- requirement states ---------------- */

  const lastSession = sessionId('sess.july22');
  out.push(
    ...insert(
      'er_requirement_state',
      ['id', 'org_id', 'session_id', 'requirement_id', 'entity_id', 'status', 'coverage', 'best_evidence_grade', 'notes', 'updated_at'],
      REQUIREMENT_STATES.filter((r) => requirements.has(r.intentKey)).map((r) => [
        id('reqstate', r.intentKey), ORG_ID, lastSession,
        coverageRequirement(r.intentKey), entityId(BUSINESS),
        r.status, r.coverage, r.grade, r.note,
        raw(ts('2026-07-22T16:00:00Z')),
      ]),
      20,
    ),
  );
  counts.requirementStates = REQUIREMENT_STATES.filter((r) =>
    requirements.has(r.intentKey),
  ).length;

  /* ---------------- conflicts ---------------- */

  const conflictObservationRows: unknown[][] = [];
  const conflictRows: unknown[][] = [];
  for (const c of CONFLICTS) {
    const obsId = observationId(`conflict|${c.key}`);
    conflictObservationRows.push([
      obsId, ORG_ID, lastSession, entityId(c.entity),
      factDefinition(c.factKey), raw(json(c.proposedValue)),
      0.6, c.proposedGrade, 'disputed', null, null, c.proposedQuote,
      raw(ts('2026-07-22T14:20:00Z')), raw(ts('2026-07-22T14:20:00Z')),
    ]);
    const currentKey = `${c.entity}|${c.factKey}|current|0`;
    conflictRows.push([
      id('conflict', c.key), ORG_ID, entityId(c.entity),
      factDefinition(c.factKey),
      factIds.get(currentKey) ?? null,
      obsId,
      raw(json(c.currentValue)), raw(json(c.proposedValue)),
      'open', raw(ts('2026-07-22T14:20:00Z')),
    ]);
  }

  out.push(
    ...insert(
      'er_observation',
      ['id', 'org_id', 'session_id', 'entity_id', 'fact_definition_id', 'value', 'confidence', 'evidence_grade', 'status', 'source_message_id', 'source_document_id', 'quote', 'observed_at', 'created_at'],
      conflictObservationRows,
    ),
  );
  out.push(
    ...insert(
      'er_conflict',
      ['id', 'org_id', 'entity_id', 'fact_definition_id', 'current_fact_id', 'conflicting_observation_id', 'current_value', 'proposed_value', 'status', 'created_at'],
      conflictRows,
    ),
  );
  counts.conflicts = CONFLICTS.length;
  counts.observations += conflictObservationRows.length;

  /* ---------------- financial periods ---------------- */

  const periodRows: unknown[][] = [];
  for (const m of MONTHLY) {
    periodRows.push([
      periodId(m.key), ORG_ID, raw(date(m.periodStart)), raw(date(m.periodEnd)),
      'month', 'accrual', m.revenue, m.cogs, m.operatingExpense,
      m.ownerComp, m.interest, 0, m.depreciationAmortization,
      raw(quote(documentId('doc.pl_statements'))),
      raw(ts('2026-07-08T14:40:00Z')),
    ]);
  }
  for (const a of ANNUAL) {
    periodRows.push([
      periodId(`fy${a.fiscalYear}`), ORG_ID,
      raw(date(`${a.fiscalYear}-01-01`)), raw(date(`${a.fiscalYear}-12-31`)),
      'year', 'accrual', a.revenue, a.cogs, a.operatingExpense,
      a.ownerComp, a.interest, 0, a.depreciationAmortization,
      raw(quote(documentId(`doc.f1120s_${a.fiscalYear}`))),
      raw(ts('2026-07-08T14:40:00Z')),
    ]);
  }
  periodRows.push([
    periodId('ttm'), ORG_ID, raw(date(TTM_START)), raw(date(TTM_END)),
    'year', 'accrual', TTM.revenue, TTM.cogs, TTM.operatingExpense,
    TTM.ownerComp, TTM.interest, 0, TTM.depreciationAmortization,
    raw(quote(documentId('doc.pl_statements'))),
    raw(ts('2026-07-08T14:40:00Z')),
  ]);

  out.push(
    ...insert(
      'er_financial_period',
      ['id', 'org_id', 'period_start', 'period_end', 'period_type', 'basis', 'revenue', 'cogs', 'operating_expense', 'owner_comp', 'interest', 'taxes', 'depreciation_amortization', 'source_document_id', 'created_at'],
      periodRows,
      20,
    ),
  );
  counts.financialPeriods = periodRows.length;

  /* ---------------- financial lines (TTM detail) ---------------- */

  const lineRows: unknown[][] = [];
  let sort = 0;
  const pushLines = (lines: readonly { lineKey: string; label: string; category: string; amount: number }[]) => {
    for (const l of lines) {
      lineRows.push([
        id('line', 'ttm', l.lineKey), ORG_ID, periodId('ttm'),
        l.lineKey, l.label, l.category, l.amount, sort++,
        raw(ts('2026-07-08T14:40:00Z')),
      ]);
    }
  };
  pushLines(TTM_REVENUE_LINES);
  pushLines(TTM_COGS_LINES);
  pushLines(TTM_OPEX_LINES);
  pushLines(TTM_OTHER_LINES);

  out.push(
    ...insert(
      'er_financial_line',
      ['id', 'org_id', 'period_id', 'line_key', 'label', 'category', 'amount', 'sort_order', 'created_at'],
      lineRows,
      25,
    ),
  );
  counts.financialLines = lineRows.length;

  /* ---------------- add-backs and debt ---------------- */

  out.push(
    ...insert(
      'er_addback',
      ['id', 'org_id', 'financial_period_id', 'category', 'description', 'amount', 'recurring', 'evidence_grade', 'buyer_defensibility', 'advisor_status', 'advisor_amount', 'evidence_document_id', 'notes', 'created_at', 'updated_at'],
      ADDBACKS.map((a) => [
        id('addback', a.key), ORG_ID, periodId('ttm'), a.category,
        a.description, a.amount, a.recurring, a.evidenceGrade,
        a.buyerDefensibility, a.advisorStatus, a.advisorAmount,
        a.evidenceDocumentKey ? documentId(a.evidenceDocumentKey) : null,
        a.notes,
        raw(ts('2026-07-22T14:00:00Z')), raw(ts('2026-07-31T09:00:00Z')),
      ]),
    ),
  );
  counts.addbacks = ADDBACKS.length;

  out.push(
    ...insert(
      'er_debt_item',
      ['id', 'org_id', 'lender', 'debt_type', 'balance', 'interest_rate', 'monthly_payment', 'maturity_date', 'lien_on', 'payoff_at_close', 'notes', 'created_at', 'updated_at'],
      DEBTS.map((d) => [
        id('debt', d.key), ORG_ID, d.lender, d.debtType, d.balance,
        d.interestRate, d.monthlyPayment,
        d.maturityDate ? raw(date(d.maturityDate)) : null,
        d.lienOn, d.payoffAtClose, d.notes,
        raw(ts('2026-07-08T14:40:00Z')), raw(ts('2026-07-31T09:00:00Z')),
      ]),
    ),
  );
  counts.debtItems = DEBTS.length;

  return { statements: out, problems, counts, factIds };
}
