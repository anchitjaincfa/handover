import Link from 'next/link';

import {
  PageContainer,
  PageHeader,
  Stack,
  buttonClasses,
} from '@/components/ui';
import {
  AdminGateNotice,
  AiLedgerView,
  LocalAdminNotice,
  checkAdminAccess,
  loadAdminScope,
  loadAiLedger,
} from '@/features/admin';

export const metadata = {
  title: 'AI cost ledger',
};

const WINDOWS = [7, 30, 90] as const;

export default async function AdminAiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const gate = await checkAdminAccess();

  if (gate.status !== 'allowed') {
    return (
      <PageContainer>
        <PageHeader title="AI cost ledger" />
        <AdminGateNotice gate={gate} />
      </PageContainer>
    );
  }

  const scope = await loadAdminScope();

  if (!scope) {
    return (
      <PageContainer>
        <PageHeader title="AI cost ledger" />
        <AdminGateNotice gate={{ status: 'signed_out' }} />
      </PageContainer>
    );
  }

  const raw = params.window;
  const requested = Number.parseInt(
    Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? ''),
    10,
  );

  const windowDays = (WINDOWS as readonly number[]).includes(requested)
    ? requested
    : 30;

  const ledger = await loadAiLedger(scope, windowDays);

  return (
    <PageContainer>
      <PageHeader
        title="AI cost ledger"
        description={`Every model call recorded in er_ai_call, for the organizations ${gate.email} can read.`}
        actions={
          <Link
            href="/admin/metrics"
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            Admin metrics
          </Link>
        }
      />

      <Stack gap="lg">
        <LocalAdminNotice />

        <nav
          aria-label="Reporting window"
          data-print="hide"
          className="flex flex-wrap items-center gap-2"
        >
          <span className="text-xs text-ink-muted">Window:</span>
          {WINDOWS.map((days) => (
            <Link
              key={days}
              href={`/admin/ai?window=${days}`}
              aria-current={days === windowDays ? 'page' : undefined}
              className={buttonClasses({
                variant: days === windowDays ? 'secondary' : 'ghost',
                size: 'sm',
              })}
            >
              {days} days
            </Link>
          ))}
        </nav>

        <AiLedgerView ledger={ledger} />
      </Stack>
    </PageContainer>
  );
}
