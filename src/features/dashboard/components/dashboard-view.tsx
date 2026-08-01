import type { ReactNode } from 'react';

import {
  EvidenceBadge,
  PageHeader,
  Stack,
  Stat,
  StatCell,
  StatGroup,
} from '@/components/ui';

import type { DashboardModel } from '../model';
import { CostliestGaps } from './costliest-gaps';
import { DashboardEmpty } from './dashboard-empty';
import { FreshnessPanel } from './freshness-panel';
import { InterviewProgress } from './interview-progress';
import { NextActions } from './next-actions';
import { PillarGrid } from './pillar-grid';
import { PriceExpectationGap } from './price-gap';
import { ReadinessSummary } from './readiness-summary';
import { RecentActivity } from './recent-activity';

/**
 * The whole dashboard, from one model.
 *
 * The authenticated home and the public Cascade demo both render this. That is
 * deliberate: if the demo ever shows something the product does not, the demo
 * is lying, and this is the cheapest way to make that impossible.
 */
export function DashboardView({
  model,
  title,
  description,
  actions,
  aboveFold,
  now,
}: {
  model: DashboardModel;
  title: ReactNode;
  description?: ReactNode;
  /** Header controls. In the demo these are disabled and explained. */
  actions?: ReactNode;
  /** Slot between the header and the score, e.g. the demo's tour invitation. */
  aboveFold?: ReactNode;
  now?: Date;
}) {
  if (model.isEmpty) {
    return <DashboardEmpty orgName={model.org.name} />;
  }

  return (
    <Stack gap="lg">
      <PageHeader title={title} description={description} actions={actions}>
        {model.headline.length > 0 ? (
          <StatGroup
            columns={
              model.headline.length >= 4
                ? 4
                : model.headline.length === 3
                  ? 3
                  : 2
            }
          >
            {model.headline.map((figure) => (
              <StatCell key={figure.key}>
                <Stat
                  label={figure.label}
                  value={figure.display ?? 'Not established'}
                  sub={figure.sub ?? undefined}
                  size="md"
                  meta={
                    figure.grade ? (
                      <EvidenceBadge grade={figure.grade} />
                    ) : undefined
                  }
                />
              </StatCell>
            ))}
          </StatGroup>
        ) : null}
      </PageHeader>

      {aboveFold}

      <ReadinessSummary
        score={model.score}
        evidence={model.evidence}
        computedAt={model.scoreComputedAt}
        scoreTrace={model.traces.readiness}
        evidenceTrace={model.traces.evidence}
        readinessHref={model.links.readiness}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <PillarGrid
          pillars={model.score?.pillars ?? []}
          pillarBase={model.links.pillarBase}
          traces={model.traces.pillars}
        />

        <Stack gap="md">
          <CostliestGaps gaps={model.gaps} workHref={model.links.work} />
          <InterviewProgress
            progress={model.interview}
            interviewHref={model.links.interview}
            readOnly={model.readOnly}
          />
        </Stack>
      </div>

      <NextActions
        items={model.workItems}
        workHref={model.links.work}
        readOnly={model.readOnly}
      />

      <PriceExpectationGap
        valuation={model.valuation}
        sde={model.sde}
        askingPriceTrace={model.traces.askingPrice}
        rangeTrace={model.traces.defensibleRange}
        priceGapHref={model.links.priceGap}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <FreshnessPanel subjects={model.freshness} now={now} />
        <RecentActivity
          entries={model.activity}
          activityHref={model.links.activity}
        />
      </div>
    </Stack>
  );
}
