/**
 * Financial statements and the owner-facing views over deterministic money
 * projections. Server-only loading stays in `./server` so this browser-safe
 * barrel cannot pull request cookies or Supabase into a client bundle.
 */

export { FinancialsView } from './financials-view';
export { SdeView } from './sde-view';
export { ValuationView } from './valuation-view';
export { NetProceedsView } from './net-proceeds-view';
export { PriceGapView } from './price-gap-view';
export { PnlImport } from './pnl-import';

export {
  COLUMN_LABEL,
  PNL_CSV_COLUMNS,
  PNL_CSV_TEMPLATE,
  REQUIRED_COLUMNS,
  monthEnd,
  parseCsv,
  parseMoneyCell,
  parseMonthCell,
  parsePnlCsv,
  type PnlCsvColumn,
  type PnlCsvError,
  type PnlCsvResult,
  type PnlCsvRow,
} from './csv';
