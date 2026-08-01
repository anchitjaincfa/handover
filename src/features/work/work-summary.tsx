import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  Stat,
  StatCell,
  StatGroup,
  Timeline,
  scoreTone,
} from '@/components/ui';
import { formatDate, formatMoneyRange, formatNumber } from '@/lib/format';

import type { ScoreTrajectory } from './queries';
import type { WorkSummary } from './types';

export function WorkSummaryStats({
  summary,
  canSeeMoney,
}: {
  summary: WorkSummary;
  canSeeMoney: boolean;
}) {
  const outstanding = summary.open + summary.inProgress + summary.blocked;

  return (
    <StatGroup columns={4}>
      <StatCell>
        <Stat
          label="Still to do"
          value={formatNumber(outstanding)}
          sub={`${formatNumber(summary.done)} done, ${formatNumber(summary.dismissed)} set aside`}
        />
      </StatCell>

      <StatCell>
        <Stat
          label="Past their date"
          value={formatNumber(summary.overdue)}
          tone={summary.overdue > 0 ? 'critical' : 'neutral'}
          sub={
            summary.overdue > 0
              ? 'A buyer reads a missed internal deadline as a missed external one.'
              : 'Nothing has slipped.'
          }
        />
      </StatCell>

      <StatCell>
        <Stat
          label="Score points available"
          value={
            summary.scoreLiftAvailable === null
              ? 'Not yet calculated'
              : `+${formatNumber(summary.scoreLiftAvailable, { decimals: 1 })}`
          }
          sub={
            summary.scoreLiftBanked !== null && summary.scoreLiftBanked > 0
              ? `+${formatNumber(summary.scoreLiftBanked, { decimals: 1 })} already earned and waiting on the next score run`
              : 'From the readiness scorer, not an estimate.'
          }
        />
      </StatCell>

      <StatCell>
        <Stat
          label="Value at stake"
          value={
            canSeeMoney
              ? formatMoneyRange(
                  summary.impactLowAvailable,
                  summary.impactHighAvailable,
                  { compact: true, fallback: 'Not yet calculated' },
                )
              : 'Hidden'
          }
          sub={
            canSeeMoney
              ? 'A scenario, not an offer. Assumptions are on each job.'
              : 'Money figures are hidden from contributor logins.'
          }
        />
      </StatCell>
    </StatGroup>
  );
}

export function ScoreTrajectoryCard({
  trajectory,
}: {
  trajectory: ScoreTrajectory;
}) {
  return (
    <Card>
      <CardHeader
        title="Where finishing this plan takes your score"
        description="The recorded figure comes from the scorer. Anything marked projected is arithmetic on the score lift already attached to each job — it becomes real at the next score run."
        level={3}
      />
      <CardBody className="space-y-4">
        {trajectory.empty ? (
          <Alert tone="info">
            Nothing has been scored yet. Finish enough of the interview for the
            readiness score to run, and the trajectory will appear here.
          </Alert>
        ) : (
          <>
            {trajectory.provisional ? (
              <Alert tone="caution">
                The current score is provisional — some pillars still do not
                have enough answers to be scored at all.
              </Alert>
            ) : null}

            <Timeline
              entries={trajectory.points.map((point, index) => ({
                id: `${point.label}-${index}`,
                timestamp:
                  point.kind === 'recorded' && trajectory.recordedAt
                    ? formatDate(trajectory.recordedAt)
                    : 'Projected',
                title: (
                  <span className="flex items-center gap-2">
                    <span>{point.label}</span>
                    <Badge
                      tone={
                        point.kind === 'recorded'
                          ? scoreTone(point.score)
                          : 'info'
                      }
                    >
                      {point.score === null
                        ? 'Not scored'
                        : `${Math.round(point.score)} / 100`}
                    </Badge>
                  </span>
                ),
                description: point.note,
                tone: point.kind === 'recorded' ? 'neutral' : 'info',
              }))}
            />

            {trajectory.points.length === 1 ? (
              <p className="text-xs text-ink-muted">
                None of the outstanding jobs carry a score lift yet, so there is
                nothing to project beyond today&rsquo;s figure.
              </p>
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}
