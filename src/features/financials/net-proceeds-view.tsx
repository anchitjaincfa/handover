import Link from 'next/link';

import {
  Alert,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  Stack,
  Stat,
  StatCell,
  StatGroup,
  TBody,
  THead,
  Table,
  Td,
  Th,
  ThRow,
  Tr,
  buttonClasses,
} from '@/components/ui';
import { formatMoney, formatMoneyRange, formatPct } from '@/lib/format';
import type { AnalysisBundle } from '@/projections';

export function NetProceedsView({ bundle }: { bundle: AnalysisBundle }) {
  const proceeds = bundle.netProceeds;

  if (!proceeds.hasEnterpriseValue) {
    return (
      <Card>
        <CardBody padding="roomy">
          <EmptyState
            bare
            title="A valuation range is needed first"
            description="Net proceeds start with a supported enterprise value. Add defensible earnings and a sourced multiple band; Handover will then deduct recorded debt, costs and estimated tax."
            action={
              <Link href="/financials/valuation" className={buttonClasses({ variant: 'primary' })}>
                Review valuation inputs
              </Link>
            }
          />
        </CardBody>
      </Card>
    );
  }

  return (
    <Stack gap="lg">
      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label="Net proceeds"
            value={formatMoneyRange(proceeds.netProceedsLow, proceeds.netProceedsHigh, { compact: true })}
            sub="After recorded debt, costs and estimated tax"
            tone="info"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Cash available at closing"
            value={formatMoneyRange(proceeds.cashAtCloseLow, proceeds.cashAtCloseHigh, { compact: true })}
            sub={`After a ${formatPct(proceeds.escrowPct)} assumed holdback`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Owner's after-tax target"
            value={formatMoney(proceeds.netProceedsTarget)}
            sub="The retirement-planning number recorded in the interview"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Shortfall at high end"
            value={formatMoney(proceeds.shortfallHigh)}
            sub={proceeds.shortfallHigh === null ? 'Target or proceeds not established' : proceeds.shortfallHigh > 0 ? 'Still below the stated target' : 'High-end proceeds meet the target'}
            tone={proceeds.shortfallHigh !== null && proceeds.shortfallHigh > 0 ? 'critical' : 'neutral'}
          />
        </StatCell>
      </StatGroup>

      {proceeds.estimatedTaxesLow === null ? (
        <Alert tone="caution" title="Tax has not been estimated">
          No blended tax rate is recorded. The net line below is therefore
          before tax and should not be used for retirement planning.
        </Alert>
      ) : null}

      <Card flush elevation="raised">
        <CardHeader
          title="What reaches the owner"
          description="Low and high cases use the two ends of the same defensible valuation range."
        />
        <CardBody padding="none">
          <Table caption="Net proceeds waterfall">
            <THead>
              <ThRow>
                <Th>Waterfall step</Th>
                <Th numeric>Low case</Th>
                <Th numeric>High case</Th>
              </ThRow>
            </THead>
            <TBody>
              {proceeds.waterfall.map((step) => (
                <Tr key={step.key} emphasis={step.kind === 'total'}>
                  <Td>
                    <p className={step.kind === 'total' ? 'font-semibold text-ink-strong' : 'font-medium text-ink'}>
                      {step.label}
                    </p>
                    {step.note ? <p className="mt-0.5 max-w-2xl text-xs text-ink-muted">{step.note}</p> : null}
                  </Td>
                  <Td numeric nowrap className={step.kind === 'negative' ? 'text-critical' : step.kind === 'total' ? 'font-semibold text-ink-strong' : undefined}>
                    {formatMoney(step.low)}
                  </Td>
                  <Td numeric nowrap className={step.kind === 'negative' ? 'text-critical' : step.kind === 'total' ? 'font-semibold text-ink-strong' : undefined}>
                    {formatMoney(step.high)}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </CardBody>
        <CardFooter>
          <span>Projection: net proceeds v1</span>
          <span>Snapshot {bundle.snapshotId} · through {bundle.cutoff}</span>
        </CardFooter>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Escrow and cash timing" />
          <CardBody>
            <p className="text-sm leading-relaxed text-ink-muted">
              The estimate assumes {formatMoneyRange(proceeds.escrowLow, proceeds.escrowHigh)}
              {' '}is held back. That money may be owed to you, but it is not cash you can spend at closing.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Recorded debt paid at closing" />
          <CardBody>
            {proceeds.debtLines.length > 0 ? (
              <ul className="divide-y divide-line">
                {proceeds.debtLines.map((debt) => (
                  <li key={debt.id} className="flex items-start justify-between gap-4 py-2 text-sm">
                    <div>
                      <p className="font-medium text-ink">{debt.lender}</p>
                      <p className="text-xs text-ink-muted">{debt.debtType}{debt.lienOn ? ` · lien on ${debt.lienOn}` : ''}</p>
                    </div>
                    <span data-numeric="" className="shrink-0 text-ink-strong">{formatMoney(debt.balance)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">No individual debt items are recorded.</p>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Assumptions to confirm with your advisers" />
        <CardBody>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
            {proceeds.assumptions.map((assumption, index) => (
              <li key={index}>{assumption}</li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <Alert tone="caution" title="Planning estimate only">
        {proceeds.disclaimer}
      </Alert>

      <div className="flex justify-end">
        <Link href="/financials/price-gap" className={buttonClasses({ variant: 'primary' })}>
          Review the price expectation gap
        </Link>
      </div>
    </Stack>
  );
}
