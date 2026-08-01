'use client';

import { useActionState, useState } from 'react';

import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Select,
  buttonClasses,
} from '@/components/ui';

import { importPnlCsvAction } from './actions';
import { PNL_CSV_TEMPLATE, parsePnlCsv, type PnlCsvResult } from './csv';
import { INITIAL_PNL_IMPORT_STATE } from './import-state';

export function PnlImport({ canWrite }: { canWrite: boolean }) {
  const [state, action, pending] = useActionState(
    importPnlCsvAction,
    INITIAL_PNL_IMPORT_STATE,
  );
  const [preview, setPreview] = useState<PnlCsvResult | null>(null);

  return (
    <Card>
      <CardHeader
        title="Import monthly profit and loss"
        description="Upload one row per month. We check every cell before anything is saved. Importing the same month and accounting basis replaces that month."
        actions={
          <a
            download="handover-monthly-pnl-template.csv"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(PNL_CSV_TEMPLATE)}`}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            Download template
          </a>
        }
      />
      <CardBody>
        <form action={action} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <Field
              label="CSV file"
              hint="Required columns: month, revenue, cogs, operating_expense. Optional columns default to zero."
            >
              <input
                name="file"
                type="file"
                accept=".csv,text/csv"
                disabled={!canWrite || pending}
                required
                onChange={async (event) => {
                  const file = event.currentTarget.files?.[0];
                  setPreview(file ? parsePnlCsv(await file.text()) : null);
                }}
                className="block w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink file:mr-3 file:rounded file:border-0 file:bg-surface-sunken file:px-3 file:py-1 file:text-xs file:font-medium disabled:cursor-not-allowed disabled:opacity-60"
              />
            </Field>
            <Field label="Accounting basis">
              <Select
                name="basis"
                disabled={!canWrite || pending}
                options={[
                  { value: 'accrual', label: 'Accrual' },
                  { value: 'cash', label: 'Cash' },
                ]}
              />
            </Field>
          </div>

          {preview ? <ImportPreview result={preview} /> : null}

          {state.status !== 'idle' ? (
            <Alert
              tone={state.status === 'success' ? 'positive' : 'critical'}
              title={state.status === 'success' ? 'Import complete' : 'Import not saved'}
            >
              {state.message}
            </Alert>
          ) : null}

          {!canWrite ? (
            <Alert tone="info" title="View-only access">
              Ask an owner or editor to upload the monthly figures.
            </Alert>
          ) : null}

          <Button type="submit" disabled={!canWrite || pending || preview?.ok === false}>
            {pending ? 'Importing…' : 'Import monthly figures'}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function ImportPreview({ result }: { result: PnlCsvResult }) {
  if (!result.ok) {
    return (
      <Alert tone="critical" title={`${result.errors.length} ${result.errors.length === 1 ? 'problem' : 'problems'} to fix`}>
        <ul className="list-disc space-y-1 pl-5">
          {result.errors.slice(0, 5).map((error, index) => (
            <li key={`${error.line}-${error.column}-${index}`}>
              Line {error.line}{error.column ? `, ${error.column}` : ''}: {error.message}
            </li>
          ))}
        </ul>
      </Alert>
    );
  }

  const first = result.rows[0];
  const last = result.rows[result.rows.length - 1];

  return (
      <Alert tone="positive" title="Ready to import">
      {result.rows.length} {result.rows.length === 1 ? 'month' : 'months'} from{' '}
      {first.month} through {last.month} passed validation.
      {result.ignoredColumns.length > 0
        ? ` We will ignore: ${result.ignoredColumns.join(', ')}.`
        : ''}
    </Alert>
  );
}
