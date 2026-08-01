/**
 * SQL emission helpers.
 *
 * Small on purpose: the generator's job is to be obviously correct, and the
 * only way to be obviously correct about SQL string building is to have one
 * escaping function that everything goes through.
 */

export type Sql = { readonly raw: string };

/** Marks a fragment as already-valid SQL, so `lit` will not quote it. */
export const raw = (text: string): Sql => ({ raw: text });

const isSql = (v: unknown): v is Sql =>
  typeof v === 'object' && v !== null && 'raw' in (v as object);

/** A Postgres literal for any JavaScript value the fixture can hold. */
export function lit(value: unknown): string {
  if (isSql(value)) return value.raw;
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`sql: non-finite number ${value}`);
    }
    return String(value);
  }
  if (typeof value === 'string') return quote(value);
  throw new Error(`sql: unsupported literal ${typeof value}`);
}

/** Single-quoted, with embedded quotes doubled. No dollar quoting anywhere. */
export function quote(text: string): string {
  return `'${text.replace(/'/g, "''")}'`;
}

/** A `jsonb` literal. */
export function json(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  return `${quote(JSON.stringify(value))}::jsonb`;
}

/** A `uuid[]` literal. */
export function uuidArray(ids: readonly string[]): string {
  if (ids.length === 0) return `'{}'::uuid[]`;
  return `array[${ids.map(quote).join(',')}]::uuid[]`;
}

/** A `text[]` literal. */
export function textArray(values: readonly string[]): string {
  if (values.length === 0) return `'{}'::text[]`;
  return `array[${values.map(quote).join(',')}]::text[]`;
}

/** `timestamptz` literal. */
export const ts = (iso: string): string => `${quote(iso)}::timestamptz`;

/** `date` literal. */
export const date = (iso: string): string => `${quote(iso)}::date`;

/**
 * Resolves `er_fact_definition.id` at apply time. The taxonomy migration
 * generates its own UUIDs, so the seed can never hard-code them.
 */
export const factDefinition = (key: string): Sql =>
  raw(
    `(select d.id from public.er_fact_definition d where d.key = ${quote(key)} and d.active)`,
  );

/** Resolves `er_coverage_requirement.id` at apply time. */
export const coverageRequirement = (intentKey: string): Sql =>
  raw(
    `(select r.id from public.er_coverage_requirement r where r.intent_key = ${quote(intentKey)})`,
  );

/**
 * Builds a multi-row INSERT. Rows are chunked because the Supabase MCP
 * gateway rejects statements much above 20 KB, and a 4,000-row single INSERT
 * is unreviewable anyway.
 */
export function insert(
  table: string,
  columns: readonly string[],
  rows: readonly (readonly unknown[])[],
  chunkSize = 40,
): string[] {
  if (rows.length === 0) return [];
  const out: string[] = [];
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    for (const row of chunk) {
      if (row.length !== columns.length) {
        throw new Error(
          `sql: ${table} expects ${columns.length} values, got ${row.length}`,
        );
      }
    }
    const values = chunk
      .map((row) => `  (${row.map(lit).join(', ')})`)
      .join(',\n');
    out.push(
      `insert into public.${table}\n  (${columns.join(', ')})\nvalues\n${values};`,
    );
  }
  return out;
}

/** Splits a script into top-level statements for chunked application. */
export function splitStatements(script: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inQuote = false;
  let inLineComment = false;

  for (let i = 0; i < script.length; i += 1) {
    const ch = script[i];

    if (inLineComment) {
      current += ch;
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (!inQuote && ch === '-' && script[i + 1] === '-') {
      inLineComment = true;
      current += ch;
      continue;
    }
    if (ch === "'") {
      current += ch;
      if (inQuote && script[i + 1] === "'") {
        current += "'";
        i += 1;
      } else {
        inQuote = !inQuote;
      }
      continue;
    }
    current += ch;
    if (ch === ';' && !inQuote) {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
    }
  }
  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}
