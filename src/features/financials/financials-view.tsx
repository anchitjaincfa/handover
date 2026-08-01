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
  TFoot,
  THead,
  Table,
  Td,
  Th,
  ThRow,
  Tr,
  buttonClasses,
} from '@/components/ui';
import { formatMoney, formatPct } from '@/lib/format';
import type { AnalysisBundle } from '@/projections';

import { PnlImport } from './pnl-import';

export function FinancialsView({
  bundle,
  canWrite,
}: {
  bundle: AnalysisBundle;
  canWrite: boolean;
}) {
  const { annualPnl, monthlyPnl } = bundle;

  return (
    <Stack gap="lg">
      {!bundle.hasAnyData ? (
        <Alert tone="info" title="No financial history yet">
          Start with a monthly profit-and-loss CSV. Once the figures are here,
          Handover can build the earnings bridge, valuation range and proceeds
          estimate without an AI model.
        </Alert>
      ) : null}

      {annualPnl.length > 0 ? (
        <Card flush>
          <CardHeader
            title="Annual and trailing results"
            description="The longer view buyers use to check growth, margin and earnings consistency."
          />
          <CardBody padding="none">
            <Table caption="Annual and trailing profit and loss">
              <THead>
                <ThRow>
                  <Th>Period</Th>
                  <Th numeric>Revenue</Th>
                  <Th numeric>Gross profit</Th>
                  <Th numeric>Gross margin</Th>
                  <Th numeric>Operating income</Th>
                  <Th numeric>Net income</Th>
                  <Th numeric>Revenue growth</Th>
                </ThRow>
              </THead>
              <TBody>
                {annualPnl.map((row) => (
                  <Tr key={row.id}>
                    <Td nowrap>
                      {row.label}
                      <span className="sr-only">Source record {row.id}</span>
                    </Td>
                    <Td numeric nowrap>{formatMoney(row.revenue)}</Td>
                    <Td numeric nowrap>{formatMoney(row.grossProfit)}</Td>
                    <Td numeric nowrap>{formatPct(row.grossMarginPct)}</Td>
                    <Td numeric nowrap>{formatMoney(row.operatingIncome)}</Td>
                    <Td numeric nowrap>{formatMoney(row.netIncome)}</Td>
                    <Td numeric nowrap>{formatPct(row.revenueGrowthPct)}</Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </CardBody>
          <ProjectionFooter bundle={bundle} label="financial period records" />
        </Card>
      ) : (
        <Card>
          <CardBody padding="roomy">
            <EmptyState
              bare
              title="No annual statements recorded"
              description="Annual and trailing statements will appear here when they are added. Monthly imports can still be reviewed below."
            />
          </CardBody>
        </Card>
      )}

      {monthlyPnl.monthCount > 0 ? (
        <>
          <StatGroup columns={4}>
            <StatCell>
              <Stat
                label="Months loaded"
                value={String(monthlyPnl.monthCount)}
                sub="Monthly records in this snapshot"
              />
            </StatCell>
            <StatCell>
              <Stat
                label="Average monthly revenue"
                value={formatMoney(monthlyPnl.averageMonthlyRevenue)}
                sub="Across the months shown"
              />
            </StatCell>
            <StatCell>
              <Stat
                label="Strongest revenue month"
                value={formatMoney(monthlyPnl.bestMonth?.revenue)}
                sub={monthlyPnl.bestMonth?.label ?? 'Not established'}
              />
            </StatCell>
            <StatCell>
              <Stat
                label="Operating-loss months"
                value={String(monthlyPnl.lossMonths.length)}
                sub="Months where gross profit did not cover operating expense"
                tone={monthlyPnl.lossMonths.length > 0 ? 'caution' : 'neutral'}
              />
            </StatCell>
          </StatGroup>

          <Card flush>
            <CardHeader
              title="Monthly profit and loss"
              description="Each row comes from one stored monthly record. Expenses are shown as positive costs."
            />
            <CardBody padding="none">
              <Table caption="Monthly profit and loss" density="compact">
                <THead>
                  <ThRow>
                    <Th>Month</Th>
                    <Th numeric>Revenue</Th>
                    <Th numeric>Direct cost</Th>
                    <Th numeric>Gross profit</Th>
                    <Th numeric>Gross margin</Th>
                    <Th numeric>Operating expense</Th>
                    <Th numeric>Operating income</Th>
                    <Th numeric>Net income</Th>
                  </ThRow>
                </THead>
                <TBody>
                  {monthlyPnl.rows.map((row) => (
                    <Tr key={row.id} emphasis={row.operatingLoss}>
                      <Td nowrap>
                        {row.label}
                        <span className="sr-only">Source record {row.id}</span>
                      </Td>
                      <Td numeric nowrap>{formatMoney(row.revenue)}</Td>
                      <Td numeric nowrap>{formatMoney(row.cogs)}</Td>
                      <Td numeric nowrap>{formatMoney(row.grossProfit)}</Td>
                      <Td numeric nowrap>{formatPct(row.grossMarginPct)}</Td>
                      <Td numeric nowrap>{formatMoney(row.operatingExpense)}</Td>
                      <Td numeric nowrap className={row.operatingLoss ? 'text-critical' : undefined}>
                        {formatMoney(row.operatingIncome)}
                      </Td>
                      <Td numeric nowrap>{formatMoney(row.netIncome)}</Td>
                    </Tr>
                  ))}
                </TBody>
                <TFoot>
                  <Tr>
                    <Td>Loaded-period total</Td>
                    <Td numeric nowrap>{formatMoney(monthlyPnl.totals.revenue)}</Td>
                    <Td numeric nowrap>{formatMoney(monthlyPnl.totals.cogs)}</Td>
                    <Td numeric nowrap>{formatMoney(monthlyPnl.totals.grossProfit)}</Td>
                    <Td numeric nowrap>{formatPct(monthlyPnl.totals.grossMarginPct)}</Td>
                    <Td numeric nowrap>{formatMoney(monthlyPnl.totals.operatingExpense)}</Td>
                    <Td numeric nowrap>{formatMoney(monthlyPnl.totals.operatingIncome)}</Td>
                    <Td numeric nowrap>{formatMoney(monthlyPnl.totals.netIncome)}</Td>
                  </Tr>
                </TFoot>
              </Table>
            </CardBody>
            <ProjectionFooter bundle={bundle} label="monthly financial period records" />
          </Card>
        </>
      ) : (
        <Card>
          <CardBody padding="roomy">
            <EmptyState
              bare
              title="No monthly figures yet"
              description="Monthly revenue and costs will appear here after the first CSV import. Missing months are not treated as zero."
            />
          </CardBody>
        </Card>
      )}

      <PnlImport canWrite={canWrite} />

      <Card>
        <CardHeader
          title="What these figures feed"
          description="Each next screen uses the same resolved snapshot, so the numbers cannot drift apart."
        />
        <CardBody className="flex flex-wrap gap-3">
          <Link href="/financials/sde" className={buttonClasses({ variant: 'secondary' })}>
            Review SDE and add-backs
          </Link>
          <Link href="/financials/valuation" className={buttonClasses({ variant: 'secondary' })}>
            See valuation range
          </Link>
          <Link href="/financials/net-proceeds" className={buttonClasses({ variant: 'secondary' })}>
            Estimate net proceeds
          </Link>
        </CardBody>
      </Card>
    </Stack>
  );
}

function ProjectionFooter({
  bundle,
  label,
}: {
  bundle: AnalysisBundle;
  label: string;
}) {
  return (
    <CardFooter>
      <span>Source: {label}</span>
      <span>Snapshot {bundle.snapshotId} · through {bundle.cutoff}</span>
    </CardFooter>
  );
}
