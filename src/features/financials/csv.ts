/**
 * The monthly profit-and-loss CSV import.
 *
 * One prescribed layout, validated hard, with an error report an owner can
 * act on. This file is pure — it parses and validates and nothing else, so
 * the same code runs in the browser for the preview and on the server before
 * anything is written.
 *
 * Money is DOLLARS (`docs/DECISIONS.md` D2). A cell may be written as
 * `12,450`, `$12,450`, `12450.00` or `(3,200)` for a negative; anything else
 * is rejected with the row and column named rather than being guessed at.
 */

export const PNL_CSV_COLUMNS = [
  'month',
  'revenue',
  'cogs',
  'operating_expense',
  'owner_comp',
  'depreciation_amortization',
  'interest',
  'taxes',
] as const;

export type PnlCsvColumn = (typeof PNL_CSV_COLUMNS)[number];

/** Columns that must be present. The rest default to zero. */
export const REQUIRED_COLUMNS: readonly PnlCsvColumn[] = [
  'month',
  'revenue',
  'cogs',
  'operating_expense',
];

export const PNL_CSV_TEMPLATE = `${PNL_CSV_COLUMNS.join(',')}
2026-01,68200,32100,45300,18000,3200,1500,0
2026-02,63900,25800,45700,18000,3200,1600,0`;

export const COLUMN_LABEL: Record<PnlCsvColumn, string> = {
  month: 'Month',
  revenue: 'Revenue',
  cogs: 'Direct cost',
  operating_expense: 'Operating expenses',
  owner_comp: 'Owner compensation',
  depreciation_amortization: 'Depreciation and amortisation',
  interest: 'Interest',
  taxes: 'Taxes',
};

export interface PnlCsvRow {
  /** `YYYY-MM`. */
  month: string;
  revenue: number;
  cogs: number;
  operatingExpense: number;
  ownerComp: number;
  depreciationAmortization: number;
  interest: number;
  taxes: number;
}

export interface PnlCsvError {
  /** 1-based line number in the uploaded file, header included. */
  line: number;
  column: string | null;
  message: string;
  /** The offending text, so the owner can find it in their spreadsheet. */
  value: string | null;
}

export interface PnlCsvResult {
  rows: PnlCsvRow[];
  errors: PnlCsvError[];
  /** True when there is at least one usable row and no errors at all. */
  ok: boolean;
  /** Columns found in the header that we do not use. Not an error. */
  ignoredColumns: string[];
}

/** RFC 4180-ish: handles quoted fields, escaped quotes and CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      quoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (character !== '\r') {
      field += character;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((entry) => entry.some((cell) => cell.trim() !== ''));
}

/**
 * A money cell. Accepts `$`, thousands separators and accounting parentheses;
 * rejects anything else rather than guessing at what the owner meant.
 */
export function parseMoneyCell(raw: string): number | null {
  const trimmed = raw.trim();

  if (trimmed === '' || trimmed === '-') return 0;

  const negative = /^\(.*\)$/.test(trimmed);
  const body = trimmed
    .replace(/^\((.*)\)$/, '$1')
    .replace(/\$/g, '')
    .replace(/,/g, '')
    .trim();

  if (!/^-?\d+(\.\d{1,2})?$/.test(body)) return null;

  const value = Number(body);
  if (!Number.isFinite(value)) return null;

  return negative ? -Math.abs(value) : value;
}

/** `2026-01`, `2026/01`, `01/2026` and `Jan 2026` all normalise to `2026-01`. */
export function parseMonthCell(raw: string): string | null {
  const trimmed = raw.trim();

  const iso = /^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?$/.exec(trimmed);
  if (iso) return normaliseMonth(Number(iso[1]), Number(iso[2]));

  const us = /^(\d{1,2})[-/](\d{4})$/.exec(trimmed);
  if (us) return normaliseMonth(Number(us[2]), Number(us[1]));

  const named = /^([A-Za-z]{3,9})\s+(\d{4})$/.exec(trimmed);
  if (named) {
    const index = MONTH_NAMES.findIndex((name) =>
      name.startsWith(named[1].slice(0, 3).toLowerCase()),
    );
    if (index !== -1) return normaliseMonth(Number(named[2]), index + 1);
  }

  return null;
}

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

function normaliseMonth(year: number, month: number): string | null {
  if (month < 1 || month > 12) return null;
  if (year < 1900 || year > 2200) return null;
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function parsePnlCsv(text: string): PnlCsvResult {
  const table = parseCsv(text);
  const errors: PnlCsvError[] = [];

  if (table.length === 0) {
    return {
      rows: [],
      errors: [
        {
          line: 1,
          column: null,
          message: 'The file is empty.',
          value: null,
        },
      ],
      ok: false,
      ignoredColumns: [],
    };
  }

  const header = table[0].map((cell) =>
    cell.trim().toLowerCase().replace(/\s+/g, '_'),
  );

  const columnIndex = new Map<PnlCsvColumn, number>();

  for (const column of PNL_CSV_COLUMNS) {
    const index = header.indexOf(column);
    if (index !== -1) columnIndex.set(column, index);
  }

  const missing = REQUIRED_COLUMNS.filter(
    (column) => !columnIndex.has(column),
  );

  if (missing.length > 0) {
    errors.push({
      line: 1,
      column: missing.join(', '),
      message: `The header is missing ${missing.length === 1 ? 'a required column' : 'required columns'}. Expected: ${PNL_CSV_COLUMNS.join(', ')}.`,
      value: table[0].join(','),
    });

    return { rows: [], errors, ok: false, ignoredColumns: [] };
  }

  const ignoredColumns = header.filter(
    (column) =>
      column !== '' &&
      !PNL_CSV_COLUMNS.includes(column as PnlCsvColumn),
  );

  const rows: PnlCsvRow[] = [];
  const seen = new Map<string, number>();

  for (let index = 1; index < table.length; index += 1) {
    const line = index + 1;
    const cells = table[index];

    const monthRaw = cells[columnIndex.get('month') as number] ?? '';
    const month = parseMonthCell(monthRaw);

    if (month === null) {
      errors.push({
        line,
        column: 'month',
        message:
          'Not a month we can read. Use 2026-02, 02/2026 or Feb 2026.',
        value: monthRaw,
      });
      continue;
    }

    const duplicateOf = seen.get(month);
    if (duplicateOf !== undefined) {
      errors.push({
        line,
        column: 'month',
        message: `${month} already appears on line ${duplicateOf}. Each month may only appear once.`,
        value: monthRaw,
      });
      continue;
    }

    const numbers: Partial<Record<PnlCsvColumn, number>> = {};
    let rowFailed = false;

    for (const column of PNL_CSV_COLUMNS) {
      if (column === 'month') continue;

      const cellIndex = columnIndex.get(column);
      const raw = cellIndex === undefined ? '' : (cells[cellIndex] ?? '');
      const value = parseMoneyCell(raw);

      if (value === null) {
        errors.push({
          line,
          column,
          message: `Not an amount we can read. Use 12450, 12,450, $12,450 or (3,200) for a negative.`,
          value: raw,
        });
        rowFailed = true;
        continue;
      }

      if (value < 0 && (column === 'revenue' || column === 'cogs')) {
        errors.push({
          line,
          column,
          message: `${COLUMN_LABEL[column]} cannot be negative.`,
          value: raw,
        });
        rowFailed = true;
        continue;
      }

      numbers[column] = value;
    }

    if (rowFailed) continue;

    seen.set(month, line);

    rows.push({
      month,
      revenue: numbers.revenue ?? 0,
      cogs: numbers.cogs ?? 0,
      operatingExpense: numbers.operating_expense ?? 0,
      ownerComp: numbers.owner_comp ?? 0,
      depreciationAmortization: numbers.depreciation_amortization ?? 0,
      interest: numbers.interest ?? 0,
      taxes: numbers.taxes ?? 0,
    });
  }

  if (rows.length === 0 && errors.length === 0) {
    errors.push({
      line: 1,
      column: null,
      message: 'The file has a header but no rows of figures.',
      value: null,
    });
  }

  rows.sort((a, b) => a.month.localeCompare(b.month));

  return {
    rows,
    errors,
    ok: errors.length === 0 && rows.length > 0,
    ignoredColumns,
  };
}

/** Last day of a `YYYY-MM`, so a row becomes a closed period. */
export function monthEnd(month: string): string {
  const [year, index] = month.split('-').map(Number);
  const day = new Date(year, index, 0).getDate();
  return `${month}-${String(day).padStart(2, '0')}`;
}
