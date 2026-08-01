import Link from 'next/link';

import {
  Alert,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  SourceNote,
} from '@/components/ui';
import type {
  NormalizedSdeOutput,
  ValuationRangeOutput,
} from '@/contracts/projections';
import {
  formatMoney,
  formatMultipleRange,
  formatPct,
} from '@/lib/format';

import type { TraceRecord } from '../trace';
import { TraceDisclosure } from './trace';

/**
 * The price expectation gap.
 *
 * Stated as a fact, never as a judgement. The asking price is what the owner
 * said. The range is what the valuation projection produced from normalized
 * earnings and a segment multiple. The card puts them next to each other and
 * lets the reader draw the conclusion.
 */
export function PriceExpectationGap({
  valuation,
  sde,
  askingPriceTrace,
  rangeTrace,
  priceGapHref,
  className,
}: {
  valuation: ValuationRangeOutput | null;
  sde: NormalizedSdeOutput | null;
  askingPriceTrace?: TraceRecord | null;
  rangeTrace?: TraceRecord | null;
  priceGapHref: string;
  className?: string;
}) {
  if (!valuation) {
    return (
      <Card className={className}>
        <CardHeader title="Price expectation" />
        <CardBody>
          <EmptyState
            bare
            title="No range calculated yet"
            description="The defensible range appears once the financials are in and the add-backs have been reviewed. It is built from normalized earnings and the multiple range for your size and segment, and every input is shown."
          />
        </CardBody>
      </Card>
    );
  }

  const hasRange =
    valuation.enterpriseValueLow !== null &&
    valuation.enterpriseValueHigh !== null;
  const asking = valuation.askingPrice;
  const above =
    asking !== null &&
    valuation.enterpriseValueHigh !== null &&
    asking > valuation.enterpriseValueHigh;
  const below =
    asking !== null &&
    valuation.enterpriseValueLow !== null &&
    asking < valuation.enterpriseValueLow;

  return (
    <Card className={className}>
      <CardHeader
        title="Price expectation"
        description="What you have said you want, and what the numbers currently support. Both are shown; neither is a judgement about the other."
      />

      <CardBody padding="roomy">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <figure>
            <figcaption className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
              Your asking price
            </figcaption>
            <p
              data-numeric=""
              className="mt-1 text-3xl font-medium tracking-tight text-ink-strong"
            >
              {formatMoney(asking, { fallback: 'Not stated' })}
            </p>
            {askingPriceTrace ? (
              <TraceDisclosure record={askingPriceTrace} className="mt-2" />
            ) : (
              <p className="mt-1 text-xs text-ink-muted">
                Recorded from what you told the interview.
              </p>
            )}
          </figure>

          <figure>
            <figcaption className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
              Defensible range today
            </figcaption>
            <p
              data-numeric=""
              className="mt-1 text-3xl font-medium tracking-tight text-ink-strong"
            >
              {hasRange
                ? `${formatMoney(valuation.enterpriseValueLow)} – ${formatMoney(valuation.enterpriseValueHigh)}`
                : 'Not established'}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {formatMultipleRange(
                valuation.multipleLow,
                valuation.multipleHigh,
              )}{' '}
              on {formatMoney(valuation.normalizedEarnings)} of{' '}
              {methodLabel(valuation.method)}
            </p>
            {rangeTrace ? (
              <TraceDisclosure record={rangeTrace} className="mt-2" />
            ) : null}
          </figure>
        </div>

        <RangeBar valuation={valuation} className="mt-6" />

        {asking !== null && hasRange ? (
          <Alert
            tone={above ? 'caution' : below ? 'info' : 'positive'}
            className="mt-6"
            title={
              above
                ? 'Your asking price is above the range these numbers support'
                : below
                  ? 'Your asking price is below the range these numbers support'
                  : 'Your asking price sits inside the range these numbers support'
            }
          >
            <p className="measure">
              {above ? (
                <>
                  {valuation.expectationGapHighPct !== null ? (
                    <>
                      Your price sits{' '}
                      <span data-numeric="">
                        {formatPct(valuation.expectationGapHighPct, {
                          decimals: 0,
                        })}
                      </span>{' '}
                      above the top of the range.{' '}
                    </>
                  ) : null}
                  That is a statement about the current file, not about the
                  business. Closing gaps moves the range; it is the only thing
                  that does.
                </>
              ) : below ? (
                <>
                  A price below the defensible range usually means the file has
                  not been shown at its strongest. Work through the gaps before
                  you take it to market.
                </>
              ) : (
                <>
                  Your expectation and the evidence currently agree. Keep the
                  file current and the range will hold.
                </>
              )}
            </p>
          </Alert>
        ) : null}

        {sde ? (
          <p className="measure mt-4 text-xs text-ink-muted">
            The range is built on{' '}
            <span data-numeric="">{formatMoney(sde.normalizedSde)}</span> of
            normalized earnings, after{' '}
            <span data-numeric="">
              {formatMoney(sde.advisorAcceptedAddbacks)}
            </span>{' '}
            of add-backs that would survive a buyer&rsquo;s review out of{' '}
            <span data-numeric="">{formatMoney(sde.proposedAddbacks)}</span>{' '}
            proposed.
          </p>
        ) : null}

        {valuation.assumptions.length > 0 ? (
          <details className="mt-4">
            <summary className="cursor-pointer list-none text-xs font-medium text-ink-muted hover:text-accent [&::-webkit-details-marker]:hidden">
              Assumptions behind this range
            </summary>
            <ul className="mt-2 space-y-1">
              {valuation.assumptions.map((assumption) => (
                <li key={assumption} className="text-xs text-ink-muted">
                  {assumption}
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        {valuation.benchmark ? (
          <SourceNote
            className="mt-4"
            source={`${valuation.benchmark.label} · ${valuation.benchmark.source}`}
            asOf={valuation.benchmark.sourceDate}
            sampleSize={valuation.benchmark.sampleSize}
          />
        ) : null}
      </CardBody>

      <CardFooter>
        <span>
          This is an indicative range, not an appraisal or a fairness opinion.
        </span>
        <Link
          href={priceGapHref}
          className="font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
        >
          Open the price expectation gap
        </Link>
      </CardFooter>
    </Card>
  );
}

/**
 * A single axis with the defensible band and the asking price marked on it.
 * Hand-rolled SVG, like every chart in this product.
 */
function RangeBar({
  valuation,
  className,
}: {
  valuation: ValuationRangeOutput;
  className?: string;
}) {
  const low = valuation.enterpriseValueLow;
  const high = valuation.enterpriseValueHigh;
  const asking = valuation.askingPrice;

  if (low === null || high === null) return null;

  const ceiling = Math.max(high, asking ?? high) * 1.08;
  const floor = 0;
  const span = ceiling - floor || 1;
  const pos = (value: number) => ((value - floor) / span) * 100;

  return (
    <figure className={className}>
      <div
        role="img"
        aria-label={`Defensible range ${formatMoney(low)} to ${formatMoney(high)}${asking !== null ? `, asking price ${formatMoney(asking)}` : ''}`}
        className="relative h-11"
      >
        <div className="absolute top-4 h-2.5 w-full rounded-xs bg-viz-track" />
        <div
          className="absolute top-4 h-2.5 rounded-xs bg-accent"
          style={{
            left: `${pos(low)}%`,
            width: `${Math.max(1, pos(high) - pos(low))}%`,
          }}
        />
        {asking !== null ? (
          <span
            className="absolute top-1.5 h-8 w-0.5 bg-caution"
            style={{ left: `${Math.min(99.6, pos(asking))}%` }}
          />
        ) : null}
      </div>

      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1 text-2xs text-ink-faint">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2 w-4 rounded-xs bg-accent" />
          Defensible range
        </span>
        {asking !== null ? (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-3 w-0.5 bg-caution" />
            Asking price
          </span>
        ) : null}
      </figcaption>

      <table className="sr-only">
        <caption>Price expectation against the defensible range</caption>
        <tbody>
          <tr>
            <th scope="row">Range low</th>
            <td>{formatMoney(low)}</td>
          </tr>
          <tr>
            <th scope="row">Range high</th>
            <td>{formatMoney(high)}</td>
          </tr>
          <tr>
            <th scope="row">Asking price</th>
            <td>{formatMoney(asking, { fallback: 'Not stated' })}</td>
          </tr>
        </tbody>
      </table>
    </figure>
  );
}

function methodLabel(method: ValuationRangeOutput['method']): string {
  if (method === 'sde_multiple') return 'seller’s discretionary earnings';
  if (method === 'ebitda_multiple') return 'adjusted EBITDA';
  return 'revenue';
}
