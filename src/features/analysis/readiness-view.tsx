import Link from 'next/link';

import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  EvidenceLegend,
  PillarBar,
  ProgressBar,
  ScoreDial,
  Stack,
  Stat,
  StatCell,
  StatGroup,
} from '@/components/ui';
import { UNKNOWN_DISPLAY, formatPct } from '@/lib/format';
import { PILLAR_LABEL, PILLAR_QUESTION, type AnalysisBundle } from '@/projections';

import { GapTable } from './gap-table';
import { pillarHref } from './pillar-routes';

/**
 * The readiness overview.
 *
 * Two numbers, side by side, never merged: how sellable the business is, and
 * how much we actually know. Merging them would reward an owner for inventing
 * answers and punish an honest "I don't know".
 */
export function ReadinessView({ bundle }: { bundle: AnalysisBundle }) {
  const { score, evidence, gaps } = bundle;

  return (
    <Stack gap="lg">
      <Card>
        <CardBody padding="roomy">
          <div className="flex flex-wrap items-start justify-between gap-8">
            <ScoreDial
              score={score.readinessScore}
              size="lg"
              provisional={score.provisional && score.readinessScore !== null}
            />

            <div className="min-w-0 flex-1 space-y-3">
              <p className="max-w-prose text-sm leading-relaxed text-ink">
                {score.headline}
              </p>

              {score.suppressionReason ? (
                <Alert tone="info" title="No score yet">
                  {score.suppressionReason}
                </Alert>
              ) : null}

              <div className="max-w-sm space-y-3 pt-1">
                <ProgressBar
                  value={evidence.percentage}
                  label="Evidence completeness"
                  valueLabel={formatPct(evidence.percentage, { decimals: 0 })}
                  tone="info"
                />
                <ProgressBar
                  value={score.availableWeight}
                  label="Share of the score established"
                  valueLabel={`${score.availableWeight} of 100`}
                  tone="neutral"
                />
              </div>

              <p className="max-w-prose text-xs leading-relaxed text-ink-muted">
                These are two different things. The readiness score is how
                sellable the business is. Evidence completeness is how much of
                it we can actually show a buyer. A high score on thin evidence
                is not a strong position.
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label="Readiness"
            value={
              score.readinessScore === null
                ? UNKNOWN_DISPLAY
                : String(Math.round(score.readinessScore))
            }
            sub={score.provisional ? 'Provisional' : 'All eight pillars scored'}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Evidence"
            value={formatPct(evidence.percentage, { decimals: 0 })}
            sub={`${evidence.applicableRequirementCount} things a buyer will ask for`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Gaps worth fixing"
            value={String(gaps.totalOpen)}
            sub={`${gaps.quickWins} can be done quickly`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Pillars not yet scored"
            value={String(score.unavailablePillars.length)}
            sub={
              score.unavailablePillars.length === 0
                ? 'Nothing outstanding'
                : score.unavailablePillars
                    .map((pillar) => PILLAR_LABEL[pillar])
                    .join(', ')
            }
          />
        </StatCell>
      </StatGroup>

      <Card>
        <CardHeader
          title="The eight pillars"
          description="Each pillar is scored only when enough of it has been answered. A pillar with too little behind it is left unscored rather than counted as a zero."
        />
        <CardBody padding="none">
          <ul className="divide-y divide-line">
            {score.pillars.map((pillar) => (
              <li key={pillar.pillarKey} className="px-5">
                <Link
                  href={pillarHref(pillar.pillarKey)}
                  className="block rounded-sm outline-offset-2 hover:bg-surface-sunken/60"
                >
                  <PillarBar
                    label={PILLAR_LABEL[pillar.pillarKey]}
                    points={pillar.points}
                    weight={pillar.publishedWeight}
                    inputCoverage={pillar.inputCoverage}
                    rationale={pillar.rationale}
                  />
                  <p className="pb-3 text-xs text-ink-faint">
                    {PILLAR_QUESTION[pillar.pillarKey]}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      {score.biggestDrags.length > 0 ? (
        <Card>
          <CardHeader
            title="What is holding the number down"
            description="Points lost, weighted by how much each pillar counts toward the total."
          />
          <CardBody>
            <ul className="space-y-2">
              {score.biggestDrags.map((drag) => (
                <li
                  key={drag.pillarKey}
                  className="flex items-baseline justify-between gap-4 text-sm"
                >
                  <Link
                    href={pillarHref(drag.pillarKey)}
                    className="text-ink underline decoration-dotted underline-offset-2"
                  >
                    {drag.label}
                  </Link>
                  <span data-numeric="" className="text-ink-muted">
                    {drag.points} of 100, weight {drag.weight} —{' '}
                    <span className="text-critical">
                      −{drag.weightedPointsLost.toFixed(1)}
                    </span>{' '}
                    off the total
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}

      <GapTable gaps={gaps} limit={10} />

      <EvidenceLegend />
    </Stack>
  );
}
