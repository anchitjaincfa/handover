import Link from 'next/link';

import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Stack,
  Stat,
  StatCell,
  StatGroup,
  buttonClasses,
} from '@/components/ui';
import {
  formatMoney,
  formatMoneyRange,
  formatMultiple,
  formatMultipleRange,
  formatPct,
} from '@/lib/format';
import type { AnalysisBundle, PriceGapVerdict } from '@/projections';

const VERDICT = {
  inside_range: { label: 'Inside the range', tone: 'positive' },
  above_range: { label: 'Above the range', tone: 'caution' },
  below_range: { label: 'Below the range', tone: 'info' },
  not_established: { label: 'Not established', tone: 'neutral' },
} as const satisfies Record<
  PriceGapVerdict,
  { label: string; tone: 'positive' | 'caution' | 'info' | 'neutral' }
>;

export function PriceGapView({ bundle }: { bundle: AnalysisBundle }) {
  const gap = bundle.priceGap;
  const verdict = VERDICT[gap.verdict];

  return (
    <Stack gap="lg">
      <Card elevation="raised">
        <CardHeader
          title="The conversation a buyer will have with the numbers"
          actions={<Badge tone={verdict.tone}>{verdict.label}</Badge>}
        />
        <CardBody padding="roomy">
          <p className="max-w-3xl text-xl font-medium leading-snug tracking-tight text-ink-strong">
            {gap.headline}
          </p>
        </CardBody>
        <CardFooter>
          <span>Projection: price gap over valuation range v1</span>
          <span>Snapshot {bundle.snapshotId} · through {bundle.cutoff}</span>
        </CardFooter>
      </Card>

      <StatGroup columns={4}>
        <StatCell>
          <Stat label="Owner asking price" value={formatMoney(gap.askingPrice)} sub="Owner-stated expectation" />
        </StatCell>
        <StatCell>
          <Stat
            label="Defensible range"
            value={formatMoneyRange(gap.rangeLow, gap.rangeHigh, { compact: true })}
            sub={`Midpoint ${formatMoney(gap.midpoint)}`}
            tone="info"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Gap to top of range"
            value={formatMoney(gap.gapToHigh)}
            sub={formatPct(gap.gapToHighPct, { signed: true })}
            tone={gap.verdict === 'above_range' ? 'critical' : 'neutral'}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Asking multiple"
            value={formatMultiple(gap.askingMultiple)}
            sub={gap.multipleLow === null ? 'No multiple band recorded' : `Recorded band ${formatMultipleRange(gap.multipleLow, gap.multipleHigh)}`}
          />
        </StatCell>
      </StatGroup>

      {gap.verdict === 'not_established' ? (
        <Alert tone="info" title="The comparison is incomplete">
          {gap.askingPrice === null
            ? 'Record the price you have in mind. It remains an owner-stated fact and is never treated as a valuation.'
            : 'A sourced multiple band and defensible earnings are needed before the asking price can be compared.'}
        </Alert>
      ) : null}

      {gap.verdict === 'above_range' ? (
        <Alert tone="caution" title="Closing this gap takes evidence or a changed expectation">
          A higher price needs higher defensible earnings, a documented reason for
          a stronger multiple, or both. Seller-presented add-backs do not close the
          gap until a buyer can support them.
        </Alert>
      ) : null}

      {gap.verdict === 'inside_range' ? (
        <Alert tone="positive" title="The asking price is supported by the current range">
          Keep the earnings evidence current. A range is still illustrative, and a
          buyer or lender will run its own adjustments.
        </Alert>
      ) : null}

      {gap.verdict === 'below_range' ? (
        <Alert tone="info" title="The asking price may leave value on the table">
          Review the range with a qualified adviser before going to market. The
          recorded expectation may also be stale.
        </Alert>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader title="Low end" description="Defensible earnings × low multiple" />
          <CardBody padding="roomy">
            <p data-numeric="" className="text-2xl font-medium tracking-tight text-ink-strong">
              {formatMoney(gap.rangeLow)}
            </p>
          </CardBody>
        </Card>
        <Card elevation="raised">
          <CardHeader title="Owner expectation" description="What the owner said the business should sell for" />
          <CardBody padding="roomy">
            <p data-numeric="" className="text-2xl font-medium tracking-tight text-ink-strong">
              {formatMoney(gap.askingPrice)}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="High end" description="Defensible earnings × high multiple" />
          <CardBody padding="roomy">
            <p data-numeric="" className="text-2xl font-medium tracking-tight text-ink-strong">
              {formatMoney(gap.rangeHigh)}
            </p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Price is not the retirement number"
          description="The amount needed after debt, fees and tax is tracked separately from the asking price."
        />
        <CardBody className="flex flex-wrap items-center justify-between gap-6">
          <Stat
            label="Owner's after-tax target"
            value={formatMoney(gap.netProceedsTarget)}
            sub="Recorded separately from the asking price"
          />
          <Link href="/financials/net-proceeds" className={buttonClasses({ variant: 'secondary' })}>
            See the proceeds waterfall
          </Link>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Assumptions carried into the comparison" />
        <CardBody>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
            {gap.assumptions.map((assumption, index) => (
              <li key={index}>{assumption}</li>
            ))}
          </ul>
        </CardBody>
      </Card>
    </Stack>
  );
}
