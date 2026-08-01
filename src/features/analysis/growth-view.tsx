import {
  BarChart,
  Card,
  CardBody,
  CardHeader,
  DonutChart,
  EmptyState,
  Stack,
  Stat,
  StatCell,
  StatGroup,
} from '@/components/ui';
import { UNKNOWN_DISPLAY, formatMoney, formatPct } from '@/lib/format';
import { VALIDATION_LABEL, type AnalysisBundle } from '@/projections';

import { MetricRow } from './metric-row';
import type { AnalysisSnapshot } from '@/projections';

/**
 * The growth story: is there upside a buyer can test, or only upside the
 * owner can describe?
 */
export function GrowthView({
  bundle,
  snapshot,
}: {
  bundle: AnalysisBundle;
  snapshot: AnalysisSnapshot;
}) {
  const growth = bundle.score.bundle.growth_story.value;

  const annualBars = growth.annualRevenue.map((point) => ({
    key: point.period,
    label: point.period,
    value: point.value,
    display: formatMoney(point.value),
  }));

  const leadSlices = growth.leadSources.map((source) => ({
    key: source.name,
    label: source.name.replace(/_/g, ' '),
    value: source.sharePct,
    display: formatPct(source.sharePct),
  }));

  return (
    <Stack gap="lg">
      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label="Revenue growth"
            value={
              growth.revenueCagr3yPct === null
                ? UNKNOWN_DISPLAY
                : formatPct(growth.revenueCagr3yPct, { signed: true })
            }
            sub={
              growth.cagrFromStatedTrend
                ? 'Banded from the trend you described, not from figures'
                : 'Compounded, from your annual revenue'
            }
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Open quotes"
            value={
              growth.pipelineValue === null
                ? UNKNOWN_DISPLAY
                : formatMoney(growth.pipelineValue)
            }
            sub={
              growth.qualifiedPipelineToRevenuePct === null
                ? 'As a share of a year: not established'
                : `${formatPct(growth.qualifiedPipelineToRevenuePct)} of a year's revenue`
            }
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Lead source spread"
            value={
              growth.leadSourceHhi === null
                ? UNKNOWN_DISPLAY
                : String(growth.leadSourceHhi)
            }
            sub="0 to 10,000. Lower means more than one way in."
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Plans with evidence"
            value={
              growth.validatedInitiativePct === null
                ? UNKNOWN_DISPLAY
                : formatPct(growth.validatedInitiativePct)
            }
            sub="Buyers pay for upside they can test"
          />
        </StatCell>
      </StatGroup>

      {annualBars.length > 0 ? (
        <Card>
          <CardHeader title="Revenue by year" />
          <CardBody>
            <BarChart
              data={annualBars}
              label="Revenue by fiscal year"
              orientation="vertical"
            />
          </CardBody>
        </Card>
      ) : null}

      {leadSlices.length > 0 ? (
        <Card>
          <CardHeader
            title="Where new business comes from"
            description="A buyer needs to know whether leads come from a repeatable system or from one channel that could change overnight."
          />
          <CardBody>
            <DonutChart
              data={leadSlices}
              label="Share of new business by lead source"
              centerValue={
                growth.leadSourceHhi === null ? '—' : String(growth.leadSourceHhi)
              }
              centerLabel="spread index"
            />
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title="Growth plans on file"
          description="A plan counts as validated when it has an owner, a budget, an expected result, a date, and at least one piece of evidence behind it."
        />
        <CardBody padding={growth.initiatives.length === 0 ? 'default' : 'none'}>
          {growth.initiatives.length === 0 ? (
            <EmptyState
              bare
              size="sm"
              title="No growth plans recorded"
              description="Upside you can describe is worth nothing at the closing table. Upside with an owner, a budget and a result someone measured is worth real money."
            />
          ) : (
            <ul className="divide-y divide-line">
              {growth.initiatives.map((initiative) => {
                const detail = growth.initiatives.find(
                  (candidate) => candidate.entityId === initiative.entityId,
                );

                return (
                  <li
                    key={initiative.entityId}
                    className="flex items-baseline justify-between gap-4 px-5 py-3"
                  >
                    <span className="text-sm text-ink-strong">
                      {initiative.name}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {detail?.validated
                        ? VALIDATION_LABEL.validated
                        : UNKNOWN_DISPLAY}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="How this pillar is scored" />
        <CardBody>
          {bundle.score.bundle.growth_story.value.metrics.map((metric) => (
            <MetricRow
              key={metric.metricKey}
              metric={metric}
              snapshot={snapshot}
              showLadder={false}
            />
          ))}
        </CardBody>
      </Card>
    </Stack>
  );
}
