/**
 * Taxonomy loader.
 *
 * The generator must validate every fixture fact against `er_fact_definition`
 * exactly as the database will. There is no database available at generate
 * time, so this module parses the applied taxonomy migration
 * (`supabase/migrations/0004_er_taxonomy_seed.sql`) and rebuilds the definition
 * and coverage-requirement tables in memory.
 *
 * Parsing the migration rather than duplicating the key list is deliberate:
 * a duplicated list drifts, and a drifted list produces a seed that fails to
 * apply. The migration is frozen (owned by another agent), so this is a
 * read-only dependency.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = join(HERE, '..', '..');
const TAXONOMY_SQL = join(
  REPO_ROOT,
  'supabase',
  'migrations',
  '0004_er_taxonomy_seed.sql',
);

export type TaxonomyDataType =
  | 'text'
  | 'number'
  | 'money'
  | 'percentage'
  | 'boolean'
  | 'date'
  | 'enum'
  | 'json'
  | 'entity_ref'
  | 'string'
  | 'integer'
  | 'percent'
  | 'object'
  | 'array';

export type Cardinality = 'one' | 'many' | 'time_series';
export type Sensitivity =
  | 'normal'
  | 'public'
  | 'confidential'
  | 'restricted';

export interface FactDefinition {
  key: string;
  domain: string;
  label: string;
  dataType: TaxonomyDataType;
  unit: string | null;
  enumValues: readonly string[] | null;
  scoreEligible: boolean;
  sensitivity: Sensitivity;
  cardinality: Cardinality;
  subjectEntityKind: string | null;
}

export interface CoverageRequirement {
  intentKey: string;
  arc: 'transferability' | 'diligence' | 'transaction';
  domain: string;
  label: string;
  requiredFactKeys: readonly string[];
  primaryFactKey: string;
  importance: number;
  applicabilityKind: 'always' | 'expression';
}

/* ------------------------------------------------------------------ */
/* A very small SQL-literal tokenizer.                                  */
/* It only has to handle what 0004 actually contains: single-quoted     */
/* strings with '' escapes, `null`, numbers, booleans, `array[...]      */
/* ::text[]` and `'...'::jsonb`.                                        */
/* ------------------------------------------------------------------ */

type Token = string | number | boolean | null | string[];

function splitTopLevel(row: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inQuote = false;
  let current = '';
  for (let i = 0; i < row.length; i += 1) {
    const ch = row[i];
    if (inQuote) {
      current += ch;
      if (ch === "'") {
        if (row[i + 1] === "'") {
          current += "'";
          i += 1;
        } else {
          inQuote = false;
        }
      }
      continue;
    }
    if (ch === "'") {
      inQuote = true;
      current += ch;
      continue;
    }
    if (ch === '(' || ch === '[') depth += 1;
    if (ch === ')' || ch === ']') depth -= 1;
    if (ch === ',' && depth === 0) {
      out.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim() !== '') out.push(current.trim());
  return out;
}

function unquote(literal: string): string {
  return literal.slice(1, -1).replace(/''/g, "'");
}

function parseToken(raw: string): Token {
  const text = raw.trim();
  if (/^null$/i.test(text)) return null;
  if (/^true$/i.test(text)) return true;
  if (/^false$/i.test(text)) return false;
  if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
  if (text.startsWith("'")) {
    const closing = text.lastIndexOf("'");
    return unquote(text.slice(0, closing + 1));
  }
  if (/^array\s*\[/i.test(text)) {
    const inner = text.slice(text.indexOf('[') + 1, text.lastIndexOf(']'));
    return splitTopLevel(inner).map((item) => unquote(item.trim()));
  }
  throw new Error(`taxonomy parser: unrecognised literal ${text}`);
}

/**
 * Pulls every `(...)` row out of a `from (values ... ) as v(cols)` block.
 * Rows are separated by `),\n(` at depth 0.
 */
function extractValueRows(block: string): string[][] {
  const rows: string[][] = [];
  let depth = 0;
  let inQuote = false;
  let start = -1;
  for (let i = 0; i < block.length; i += 1) {
    const ch = block[i];
    if (inQuote) {
      if (ch === "'") {
        if (block[i + 1] === "'") i += 1;
        else inQuote = false;
      }
      continue;
    }
    if (ch === "'") {
      inQuote = true;
      continue;
    }
    if (ch === '(') {
      if (depth === 0) start = i + 1;
      depth += 1;
      continue;
    }
    if (ch === ')') {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        rows.push(splitTopLevel(block.slice(start, i)));
        start = -1;
      }
    }
  }
  return rows;
}

function blocksBetween(sql: string, marker: string): string[] {
  const blocks: string[] = [];
  let cursor = 0;
  for (;;) {
    const head = sql.indexOf(marker, cursor);
    if (head === -1) break;
    const open = sql.indexOf('from (values', head);
    if (open === -1) break;
    const close = sql.indexOf('\n) as v(', open);
    if (close === -1) break;
    blocks.push(sql.slice(open + 'from (values'.length, close));
    cursor = close;
  }
  return blocks;
}

let cached: {
  definitions: Map<string, FactDefinition>;
  requirements: Map<string, CoverageRequirement>;
} | null = null;

export function loadTaxonomy(): {
  definitions: Map<string, FactDefinition>;
  requirements: Map<string, CoverageRequirement>;
} {
  if (cached) return cached;

  const sql = readFileSync(TAXONOMY_SQL, 'utf8');

  const definitions = new Map<string, FactDefinition>();
  for (const block of blocksBetween(
    sql,
    'insert into public.er_fact_definition',
  )) {
    for (const row of extractValueRows(block)) {
      if (row.length < 11) continue;
      const cells = row.map(parseToken);
      const enumRaw = cells[5];
      definitions.set(String(cells[0]), {
        key: String(cells[0]),
        domain: String(cells[1]),
        label: String(cells[2]),
        dataType: String(cells[3]) as TaxonomyDataType,
        unit: cells[4] === null ? null : String(cells[4]),
        enumValues:
          enumRaw === null
            ? null
            : (JSON.parse(String(enumRaw)) as string[]),
        scoreEligible: cells[6] === true,
        sensitivity: String(cells[7]) as Sensitivity,
        cardinality: String(cells[8]) as Cardinality,
        subjectEntityKind:
          cells[9] === null ? null : String(cells[9]),
      });
    }
  }

  const requirements = new Map<string, CoverageRequirement>();
  for (const block of blocksBetween(
    sql,
    'insert into public.er_coverage_requirement',
  )) {
    for (const row of extractValueRows(block)) {
      if (row.length < 9) continue;
      const cells = row.map(parseToken);
      const rule = JSON.parse(String(cells[7])) as { kind: string };
      requirements.set(String(cells[0]), {
        intentKey: String(cells[0]),
        arc: String(cells[1]) as CoverageRequirement['arc'],
        domain: String(cells[2]),
        label: String(cells[3]),
        requiredFactKeys: cells[4] as string[],
        primaryFactKey: String(cells[5]),
        importance: Number(cells[6]),
        applicabilityKind:
          rule.kind === 'expression' ? 'expression' : 'always',
      });
    }
  }

  if (definitions.size === 0 || requirements.size === 0) {
    throw new Error(
      'taxonomy parser: parsed 0 rows — 0004 migration layout changed',
    );
  }

  cached = { definitions, requirements };
  return cached;
}

/** Postgres `er_json_matches` + enum check, reimplemented for generate time. */
export function valueMatchesDefinition(
  definition: FactDefinition,
  value: unknown,
): string | null {
  const t = definition.dataType;
  const isNumber = typeof value === 'number' && Number.isFinite(value);

  switch (t) {
    case 'text':
    case 'string':
    case 'entity_ref':
      if (typeof value !== 'string') return `expected string`;
      return null;
    case 'date':
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
        return `expected YYYY-MM-DD`;
      return null;
    case 'number':
    case 'money':
      if (!isNumber) return `expected number`;
      return null;
    case 'integer':
      if (!isNumber || !Number.isInteger(value))
        return `expected integer`;
      return null;
    case 'percentage':
    case 'percent':
      if (!isNumber) return `expected number`;
      if (value < 0 || value > 100) return `percent out of 0..100`;
      return null;
    case 'boolean':
      if (typeof value !== 'boolean') return `expected boolean`;
      return null;
    case 'enum': {
      if (typeof value !== 'string') return `expected enum string`;
      if (
        definition.enumValues &&
        !definition.enumValues.includes(value)
      ) {
        return `"${value}" not in [${definition.enumValues.join(', ')}]`;
      }
      return null;
    }
    case 'json':
    case 'object':
      if (
        typeof value !== 'object' ||
        value === null ||
        Array.isArray(value)
      )
        return `expected object`;
      return null;
    case 'array':
      if (!Array.isArray(value)) return `expected array`;
      return null;
    default:
      return `unknown data_type ${t}`;
  }
}
