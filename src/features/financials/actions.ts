'use server';

import { revalidatePath } from 'next/cache';

import { requireOrgContext } from '@/features/org';
import { createClient } from '@/lib/supabase/server';

import { monthEnd, parsePnlCsv } from './csv';
import type { PnlImportState } from './import-state';

const MAX_CSV_BYTES = 1_000_000;

export async function importPnlCsvAction(
  _previous: PnlImportState,
  formData: FormData,
): Promise<PnlImportState> {
  const context = await requireOrgContext('/financials');

  if (!context.canWrite) {
    return {
      status: 'error',
      message: 'Your seat can view financials but cannot change them.',
      importedRows: 0,
    };
  }

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return {
      status: 'error',
      message: 'Choose a CSV file first.',
      importedRows: 0,
    };
  }

  if (file.size > MAX_CSV_BYTES) {
    return {
      status: 'error',
      message: 'The CSV is larger than 1 MB. Split it into a smaller file.',
      importedRows: 0,
    };
  }

  const basis = formData.get('basis') === 'cash' ? 'cash' : 'accrual';
  const parsed = parsePnlCsv(await file.text());

  if (!parsed.ok) {
    const first = parsed.errors[0];
    return {
      status: 'error',
      message: first
        ? `Line ${first.line}${first.column ? `, ${first.column}` : ''}: ${first.message}`
        : 'The CSV could not be read.',
      importedRows: 0,
    };
  }

  const rows = parsed.rows.map((row) => ({
    org_id: context.org.id,
    period_start: `${row.month}-01`,
    period_end: monthEnd(row.month),
    period_type: 'month' as const,
    basis,
    revenue: row.revenue,
    cogs: row.cogs,
    operating_expense: row.operatingExpense,
    owner_comp: row.ownerComp,
    depreciation_amortization: row.depreciationAmortization,
    interest: row.interest,
    taxes: row.taxes,
    source_document_id: null,
  }));

  const supabase = await createClient();
  const { error } = await supabase.from('er_financial_period').upsert(rows, {
    onConflict: 'org_id,period_start,period_end,basis',
  });

  if (error) {
    return {
      status: 'error',
      message: 'The figures were valid, but could not be saved. Try again or ask the business owner to check your access.',
      importedRows: 0,
    };
  }

  revalidatePath('/financials');
  revalidatePath('/financials/sde');
  revalidatePath('/financials/valuation');
  revalidatePath('/financials/net-proceeds');
  revalidatePath('/financials/price-gap');

  return {
    status: 'success',
    message: `${rows.length} ${rows.length === 1 ? 'month was' : 'months were'} imported. Existing months on the same accounting basis were replaced.`,
    importedRows: rows.length,
  };
}
