import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PrintOnly,
  SourceNote,
  TBody,
  THead,
  Table,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { domainLabel } from '@/features/collaboration';
import {
  formatDate,
  formatMoneyRange,
  formatNumber,
} from '@/lib/format';

import {
  EFFORT_LABEL,
  HORIZON_LABEL,
  HORIZON_ORDER,
  WORK_STATUS_LABEL,
  WORK_TYPE_LABEL,
  severityLabel,
} from './copy';
import type { ScoreTrajectory } from './queries';
import type { WorkItemRecord, WorkSummary } from './types';

/**
 * The printable plan: everything outstanding, grouped by timeframe, ordered by
 * value impact inside each group. Designed to be handed to a CPA on paper —
 * the app shell is already print-hidden, so this page prints as just this.
 */
export function ActionPlan({
  orgName,
  items,
  summary,
  trajectory,
  canSeeMoney,
  generatedAt,
}: {
  orgName: string;
  items: readonly WorkItemRecord[];
  summary: WorkSummary;
  trajectory: ScoreTrajectory;
  canSeeMoney: boolean;
  generatedAt: string;
}) {
  const outstanding = items.filter(
    (item) => item.status !== 'done' && item.status !== 'dismissed',
  );

  const completed = items.filter((item) => item.status === 'done');

  if (items.length === 0) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="There is no plan to print yet"
            description="The action plan is built from the gaps, clean-ups and objections the interview produces. Finish the first arc of the interview and this page fills itself in."
          />
        </CardBody>
      </Card>
    );
  }

  const untimed = outstanding.filter((item) => item.horizon === null);

  return (
    <div className="space-y-6">
      <PrintOnly>
        <h1 className="text-xl font-medium text-ink-strong">
          {orgName} — exit readiness action plan
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Prepared {formatDate(generatedAt, 'long')}. Dollar figures are
          scenario calculations, not offers or valuations.
        </p>
      </PrintOnly>

      <Card>
        <CardHeader
          title="What this plan is worth"
          description="Both figures come from the readiness scorer and the valuation projection. Neither is an offer."
          level={3}
        />
        <CardBody>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-2xs tracking-wide text-ink-muted uppercase">
                Jobs outstanding
              </dt>
              <dd
                data-numeric=""
                className="mt-1 text-2xl font-medium text-ink-strong"
              >
                {formatNumber(outstanding.length)}
              </dd>
            </div>
            <div>
              <dt className="text-2xs tracking-wide text-ink-muted uppercase">
                Score today, and after
              </dt>
              <dd
                data-numeric=""
                className="mt-1 text-2xl font-medium text-ink-strong"
              >
                {trajectory.currentScore === null
                  ? 'Not yet scored'
                  : `${Math.round(trajectory.currentScore)} → ${
                      trajectory.projectedScore === null
                        ? '—'
                        : Math.round(trajectory.projectedScore)
                    }`}
              </dd>
            </div>
            <div>
              <dt className="text-2xs tracking-wide text-ink-muted uppercase">
                Value at stake
              </dt>
              <dd
                data-numeric=""
                className="mt-1 text-2xl font-medium text-ink-strong"
              >
                {canSeeMoney
                  ? formatMoneyRange(
                      summary.impactLowAvailable,
                      summary.impactHighAvailable,
                      { compact: true, fallback: 'Not yet calculated' },
                    )
                  : 'Hidden'}
              </dd>
            </div>
          </dl>

          {trajectory.currentScore !== null &&
          trajectory.projectedScore !== null ? (
            <p className="mt-4 text-sm text-ink-muted">
              The second figure is a projection built from the score lift
              attached to each job. It becomes the real score only when the
              scorer next runs against updated answers.
            </p>
          ) : null}
        </CardBody>
      </Card>

      {HORIZON_ORDER.map((horizon) => {
        const rows = outstanding.filter((item) => item.horizon === horizon);
        if (rows.length === 0) return null;

        return (
          <PhaseTable
            key={horizon}
            title={HORIZON_LABEL[horizon]}
            rows={rows}
            canSeeMoney={canSeeMoney}
          />
        );
      })}

      {untimed.length > 0 ? (
        <PhaseTable
          title="No timeframe set"
          rows={untimed}
          canSeeMoney={canSeeMoney}
        />
      ) : null}

      {completed.length > 0 ? (
        <PhaseTable
          title="Already done"
          rows={completed}
          canSeeMoney={canSeeMoney}
          showStatus
        />
      ) : null}

      <Alert tone="info">
        Nothing on this page is advice. It is a list of the things a buyer or a
        lender will test, in the order they cost you the most, based on the
        answers on file today.
      </Alert>

      <SourceNote
        source="Handover readiness scorer and valuation projection"
        asOf={formatDate(generatedAt)}
      />
    </div>
  );
}

function PhaseTable({
  title,
  rows,
  canSeeMoney,
  showStatus = false,
}: {
  title: string;
  rows: readonly WorkItemRecord[];
  canSeeMoney: boolean;
  showStatus?: boolean;
}) {
  return (
    <Card flush>
      <CardHeader
        title={title}
        actions={
          <span className="text-xs text-ink-muted">
            {formatNumber(rows.length)}{' '}
            {rows.length === 1 ? 'job' : 'jobs'}
          </span>
        }
      />
      <Table caption={`${title} — action plan`} density="compact">
        <THead>
          <Tr>
            <Th>Job</Th>
            <Th>Severity</Th>
            <Th>Owner</Th>
            <Th>Due</Th>
            <Th numeric>Score lift</Th>
            {canSeeMoney ? <Th numeric>Value impact</Th> : null}
            {showStatus ? <Th>Status</Th> : null}
          </Tr>
        </THead>
        <TBody>
          {rows.map((item) => (
            <Tr key={item.id}>
              <Td>
                <span className="font-medium text-ink-strong">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  {WORK_TYPE_LABEL[item.workType]} · {domainLabel(item.domain)}
                  {item.effort ? ` · ${EFFORT_LABEL[item.effort]}` : ''}
                </span>
              </Td>
              <Td muted nowrap>
                {severityLabel(item.priority)}
              </Td>
              <Td muted nowrap>
                {item.assigneeName ?? 'Nobody yet'}
              </Td>
              <Td muted nowrap>
                {item.dueDate ? formatDate(item.dueDate) : 'No date'}
              </Td>
              <Td numeric muted={item.scoreLift === null}>
                {item.scoreLift === null
                  ? '—'
                  : `+${formatNumber(item.scoreLift, { decimals: 1 })}`}
              </Td>
              {canSeeMoney ? (
                <Td numeric>
                  {formatMoneyRange(item.impactLow, item.impactHigh, {
                    compact: true,
                    fallback: '—',
                  })}
                </Td>
              ) : null}
              {showStatus ? (
                <Td muted nowrap>
                  {WORK_STATUS_LABEL[item.status]}
                </Td>
              ) : null}
            </Tr>
          ))}
        </TBody>
      </Table>
    </Card>
  );
}
