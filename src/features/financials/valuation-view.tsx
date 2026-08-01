import Link from 'next/link';

import {
  Alert,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  SourceNote,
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
import type { AnalysisBundle } from '@/projections';

export function ValuationView({ bundle }: { bundle: AnalysisBundle }) {
  const valuation = bundle.valuation;

  return (
    <Stack gap="lg">
      {!valuation.hasMultipleBand ? (
        <Card>
          <CardBody padding="roomy">
            <EmptyState
              bare
              title="No sourced multiple band has been recorded"
              description="Handover will not invent a valuation multiple. Record a band from a broker, appraiser or documented transaction set before relying on a range. Your earnings work can continue in the meantime."
              action={
                <Link href="/financials/sde" className={buttonClasses({ variant: 'secondary' })}>
                  Review defensible earnings
                </Link>
              }
            />
          </CardBody>
        </Card>
      ) : null}

      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label="Indicative enterprise value"
            value={formatMoneyRange(valuation.enterpriseValueLow, valuation.enterpriseValueHigh, { compact: true })}
            sub="Before debt, fees and tax"
            tone="info"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Defensible earnings"
            value={formatMoney(valuation.normalizedEarnings)}
            sub="Normalized SDE used in the range"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Recorded multiple band"
            value={valuation.hasMultipleBand ? formatMultipleRange(valuation.multipleLow, valuation.multipleHigh) : 'Not established'}
            sub={valuation.method === 'sde_multiple' ? 'SDE multiple' : valuation.method === 'ebitda_multiple' ? 'EBITDA multiple' : 'Revenue multiple'}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Owner asking price"
            value={formatMoney(valuation.askingPrice)}
            sub={valuation.askingMultiple === null ? 'No supported asking multiple yet' : `${formatMultiple(valuation.askingMultiple)} of defensible earnings`}
            tone={valuation.gapToHigh !== null && valuation.gapToHigh > 0 ? 'caution' : 'neutral'}
          />
        </StatCell>
      </StatGroup>

      {valuation.hasMultipleBand && valuation.normalizedEarnings === null ? (
        <Alert tone="caution" title="The multiple is ready, but earnings are not">
          Add trailing net income and review the add-backs. The range is withheld
          until defensible earnings have a starting point.
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card elevation="raised">
          <CardHeader
            title="Range on defensible earnings"
            description="The range Handover carries into proceeds and price-gap work."
          />
          <CardBody padding="roomy">
            <p data-numeric="" className="text-3xl font-medium tracking-tight text-ink-strong">
              {formatMoneyRange(valuation.enterpriseValueLow, valuation.enterpriseValueHigh)}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Midpoint {formatMoney(valuation.midpoint)}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Same band on seller-presented earnings"
            description="For comparison only. A buyer will challenge the add-backs before accepting this case."
          />
          <CardBody padding="roomy">
            <p data-numeric="" className="text-3xl font-medium tracking-tight text-ink-strong">
              {formatMoneyRange(valuation.sellerValueLow, valuation.sellerValueHigh)}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Based on {formatMoney(valuation.sellerPresentedEarnings)} of seller-presented SDE
            </p>
          </CardBody>
        </Card>
      </div>

      {valuation.askingPrice !== null && valuation.enterpriseValueHigh !== null ? (
        <Alert
          tone={valuation.gapToHigh !== null && valuation.gapToHigh > 0 ? 'caution' : 'positive'}
          title={valuation.gapToHigh !== null && valuation.gapToHigh > 0 ? 'The asking price is above the range' : 'The asking price is within or below the range'}
        >
          The asking price is {formatMoney(valuation.gapToHigh)} relative to the
          top of the defensible range ({formatPct(valuation.expectationGapHighPct, { signed: true })}).
        </Alert>
      ) : null}

      <Card>
        <CardHeader title="Assumptions behind this range" />
        <CardBody>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
            {valuation.assumptions.map((assumption, index) => (
              <li key={index}>{assumption}</li>
            ))}
          </ul>
          {valuation.benchmark ? (
            <SourceNote
              className="mt-5"
              source={`${valuation.benchmark.label}: ${valuation.benchmark.source}`}
              asOf={valuation.benchmark.sourceDate}
              sampleSize={valuation.benchmark.sampleSize}
            />
          ) : (
            <p className="mt-5 text-2xs text-ink-faint">
              Source: stored valuation run for this organization. External source details were not recorded.
            </p>
          )}
        </CardBody>
        <CardFooter>
          <span>Projection: valuation range v1</span>
          <span>Snapshot {bundle.snapshotId} · through {bundle.cutoff}</span>
        </CardFooter>
      </Card>

      <Alert tone="info" title="Illustrative, not an appraisal">
        {valuation.disclaimer}
      </Alert>

      <div className="flex justify-end">
        <Link href="/financials/net-proceeds" className={buttonClasses({ variant: 'primary' })}>
          Estimate what reaches you
        </Link>
      </div>
    </Stack>
  );
}
