import Link from 'next/link';

import type { PillarKey } from '@/contracts/projections';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EvidenceLegend,
  ScoreDial,
  Stack,
  buttonClasses,
} from '@/components/ui';
import { formatMoney, formatPct } from '@/lib/format';
import {
  PILLAR_LABEL,
  PILLAR_QUESTION,
  type AnalysisBundle,
  type AnalysisSnapshot,
  type ScoreLiftScenario,
} from '@/projections';

import { MetricRow } from './metric-row';
import { PILLAR_DEEP_LINK } from './pillar-routes';

/**
 * One pillar in full: the metrics, where this business falls on each band,
 * the facts underneath with their evidence grades and the owner's own words,
 * and what would move it.
 */
export function PillarView({
  pillarKey,
  bundle,
  snapshot,
}: {
  pillarKey: PillarKey;
  bundle: AnalysisBundle;
  snapshot: AnalysisSnapshot;
}) {
  const pillar = bundle.score.pillars.find(
    (candidate) => candidate.pillarKey === pillarKey,
  );

  if (!pillar) return null;

  const lifts = bundle.lifts.filter((lift) => lift.pillarKey === pillarKey);
  const deepLink = PILLAR_DEEP_LINK[pillarKey];

  return (
    <Stack gap="lg">
      <Card>
        <CardBody padding="roomy">
          <div className="flex flex-wrap items-start justify-between gap-8">
            <ScoreDial
              score={pillar.points}
              size="md"
              showGrade={false}
              caption={`Weight ${pillar.publishedWeight} of 100`}
            />

            <div className="min-w-0 flex-1 space-y-3">
              <p className="text-sm font-medium text-ink-strong">
                {PILLAR_QUESTION[pillarKey]}
              </p>
              <p className="max-w-prose text-sm leading-relaxed text-ink-muted">
                {pillar.rationale}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={pillar.available ? 'neutral' : 'caution'} size="sm">
                  {formatPct(pillar.inputCoverage * 100, { decimals: 0 })} of
                  this pillar answered
                </Badge>
                <Badge tone="neutral" size="sm">
                  {pillar.metrics.length} measures
                </Badge>
              </div>

              {deepLink ? (
                <Link
                  href={deepLink.href}
                  className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                >
                  {deepLink.label}
                </Link>
              ) : null}
            </div>
          </div>
        </CardBody>
      </Card>

      {!pillar.available ? (
        <Alert tone="info" title="Not scored yet">
          A pillar is only scored once 60% of what it measures has been
          answered. Everything still missing is listed against each measure
          below. Nothing here is being counted against you as a zero.
        </Alert>
      ) : null}

      <Card>
        <CardHeader
          title="The measures"
          description="Each one bands to 0, 25, 50, 75 or 100. The pillar is the weighted average of the measures that have an answer."
        />
        <CardBody>
          {pillar.metrics.map((metric) => (
            <MetricRow
              key={metric.metricKey}
              metric={metric}
              snapshot={snapshot}
            />
          ))}
        </CardBody>
      </Card>

      <WhatWouldMoveIt lifts={lifts} />

      <EvidenceLegend />
    </Stack>
  );
}

function WhatWouldMoveIt({ lifts }: { lifts: readonly ScoreLiftScenario[] }) {
  return (
    <Card>
      <CardHeader
        title="What would move it"
        description="Each of these moves one measure up one band. The score change is recomputed against your live pillars — it is not an estimate."
      />
      <CardBody>
        {lifts.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Nothing here can be improved by one band right now. Either every
            measure is already at the top, or the answers needed to work it out
            have not been given yet.
          </p>
        ) : (
          <ul className="space-y-4">
            {lifts.map((lift) => (
              <li
                key={lift.metricKey}
                className="border-t border-line pt-4 first:border-t-0 first:pt-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-ink-strong">
                    {lift.metricLabel}
                  </span>
                  <span data-numeric="" className="text-sm text-accent">
                    {lift.overallDelta === null
                      ? 'No change to the headline'
                      : `+${lift.overallDelta.toFixed(1)} on the readiness score`}
                    {lift.dollars.valueDelta
                      ? ` · ${formatMoney(lift.dollars.valueDelta)}`
                      : ''}
                  </span>
                </div>

                <p className="mt-1 max-w-prose text-sm leading-relaxed text-ink">
                  {lift.whatToDo}
                </p>

                <p className="mt-1 text-xs text-ink-muted">
                  From “{lift.fromBandLabel ?? 'not established'}” to “
                  {lift.toBandLabel}”.
                  {lift.pillarDelta !== null
                    ? ` The pillar goes from ${lift.pillarBefore} to ${lift.pillarAfter}.`
                    : ''}
                </p>

                <details className="mt-1.5">
                  <summary className="cursor-pointer text-2xs text-ink-faint">
                    How the money figure is worked out
                  </summary>
                  <ul className="mt-1.5 space-y-1 border-l-2 border-line pl-3 text-2xs leading-relaxed text-ink-muted">
                    {lift.dollars.assumptions.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

export { PILLAR_LABEL };
