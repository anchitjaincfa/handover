import Link from 'next/link';

import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ProgressBar,
  SourceNote,
  TBody,
  THead,
  Table,
  TableEmptyRow,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { domainLabel } from '@/features/collaboration';
import {
  formatDate,
  formatMoneyRange,
  formatNumber,
  formatRatioAsPct,
} from '@/lib/format';

import { trackGapAsWorkItem } from './actions';
import { WORK_STATUS_LABEL, WORK_STATUS_TONE, severityLabel } from './copy';
import type { GapRegister } from './queries';

const STATE_LABEL: Record<string, string> = {
  missing: 'No answer',
  partial: 'Partly answered',
  disputed: 'Two answers disagree',
  unanswered: 'Not asked yet',
};

const STATE_TONE: Record<string, 'neutral' | 'caution' | 'critical' | 'info'> =
  {
    missing: 'caution',
    partial: 'info',
    disputed: 'critical',
    unanswered: 'neutral',
  };

/**
 * The gap register: every coverage requirement a buyer would test that is not
 * yet satisfied, ranked by the importance stored on the requirement itself.
 * Where the `gap.ranking` projection has run, its dollar-ranked view is shown
 * above the raw register.
 */
export function GapRegisterView({
  register,
  orgId,
  path,
  canWrite,
  canSeeMoney,
}: {
  register: GapRegister;
  orgId: string;
  path: string;
  canWrite: boolean;
  canSeeMoney: boolean;
}) {
  const coverage =
    register.totalApplicable === 0
      ? 1
      : 1 - register.unsatisfied / register.totalApplicable;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="How much of the buyer’s checklist is answered"
          description="Eighty-eight standard diligence questions, filtered to the ones that apply to your business."
          level={3}
        />
        <CardBody>
          <ProgressBar
            value={coverage * 100}
            label="Requirements satisfied"
            valueLabel={`${formatRatioAsPct(coverage)} of ${formatNumber(register.totalApplicable)}`}
            size="md"
            tone={coverage > 0.8 ? 'positive' : coverage > 0.5 ? 'caution' : 'critical'}
          />
          <p className="mt-3 text-sm text-ink-muted">
            {register.unsatisfied === 0
              ? 'Every applicable requirement has an answer on file. Keep them current — buyers date-check everything.'
              : `${formatNumber(register.unsatisfied)} still have no usable answer. Each one is a question you will be asked in person if it is not answered here first.`}
          </p>
        </CardBody>
      </Card>

      {canSeeMoney && register.ranked.length > 0 ? (
        <Card flush>
          <CardHeader
            title="Ranked by what it costs you"
            description="From the gap-ranking projection. The dollar figures are scenario calculations, not offers."
          />
          <Table caption="Gaps ranked by deal impact">
            <THead>
              <Tr>
                <Th>Gap</Th>
                <Th>Severity</Th>
                <Th>Timeframe</Th>
                <Th numeric>Score lift</Th>
                <Th numeric>Value impact</Th>
              </Tr>
            </THead>
            <TBody>
              {register.ranked.slice(0, 20).map((gap) => (
                <Tr key={gap.key}>
                  <Td>
                    <span className="font-medium text-ink-strong">
                      {gap.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {gap.description}
                    </span>
                  </Td>
                  <Td>
                    <Badge>{severityLabel(gap.priority)}</Badge>
                  </Td>
                  <Td muted nowrap>
                    {gap.horizon}
                  </Td>
                  <Td numeric muted={gap.scoreLift === null}>
                    {gap.scoreLift === null
                      ? '—'
                      : `+${formatNumber(gap.scoreLift, { decimals: 1 })}`}
                  </Td>
                  <Td numeric>
                    {formatMoneyRange(gap.impactLow, gap.impactHigh, {
                      compact: true,
                      fallback: '—',
                    })}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
          <CardBody padding="tight">
            <SourceNote
              source="Projection gap.ranking"
              asOf={
                register.rankedComputedAt
                  ? formatDate(register.rankedComputedAt)
                  : undefined
              }
            />
          </CardBody>
        </Card>
      ) : null}

      {canSeeMoney && register.ranked.length === 0 ? (
        <Alert tone="info">
          The ranked view appears once the gap-ranking projection has run
          against a scored snapshot. Until then the register below is ordered by
          how much each question matters in diligence.
        </Alert>
      ) : null}

      <Card flush>
        <CardHeader
          title="Every unanswered requirement"
          description="Ordered by how much a buyer cares. Put one on the plan and it becomes a tracked job like any other."
        />

        {register.rows.length === 0 ? (
          <CardBody>
            <EmptyState
              bare
              title="Nothing outstanding"
              description="Every applicable diligence requirement has an answer recorded against it. New gaps appear here whenever a requirement becomes applicable or an answer goes stale."
            />
          </CardBody>
        ) : (
          <Table caption="Unsatisfied coverage requirements">
            <THead>
              <Tr>
                <Th>What a buyer will ask</Th>
                <Th>Section</Th>
                <Th numeric>Importance</Th>
                <Th>State</Th>
                <Th>On the plan</Th>
              </Tr>
            </THead>
            <TBody>
              {register.rows.length === 0 ? (
                <TableEmptyRow colSpan={5}>Nothing outstanding.</TableEmptyRow>
              ) : (
                register.rows.map((row) => (
                  <Tr key={row.requirementId}>
                    <Td>
                      <span className="text-ink">{row.question}</span>
                      <span className="mt-0.5 block text-2xs text-ink-faint">
                        {row.intentKey}
                      </span>
                    </Td>
                    <Td muted nowrap>
                      {domainLabel(row.domain)}
                    </Td>
                    <Td numeric>{row.importance} / 5</Td>
                    <Td>
                      <Badge tone={STATE_TONE[row.state] ?? 'neutral'}>
                        {STATE_LABEL[row.state] ?? row.state}
                      </Badge>
                    </Td>
                    <Td>
                      {row.workItemId ? (
                        <Link
                          href={`/work/${row.workItemId}`}
                          className="text-sm font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
                        >
                          <Badge
                            tone={
                              row.workItemStatus
                                ? WORK_STATUS_TONE[row.workItemStatus]
                                : 'neutral'
                            }
                          >
                            {row.workItemStatus
                              ? WORK_STATUS_LABEL[row.workItemStatus]
                              : 'Tracked'}
                          </Badge>
                        </Link>
                      ) : canWrite ? (
                        <form action={trackGapAsWorkItem}>
                          <input type="hidden" name="orgId" value={orgId} />
                          <input type="hidden" name="path" value={path} />
                          <input
                            type="hidden"
                            name="requirementId"
                            value={row.requirementId}
                          />
                          <input
                            type="hidden"
                            name="title"
                            value={row.question.slice(0, 300)}
                          />
                          <input
                            type="hidden"
                            name="importance"
                            value={String(row.importance)}
                          />
                          <Button type="submit" size="sm" variant="ghost">
                            Add to plan
                          </Button>
                        </form>
                      ) : (
                        <span className="text-xs text-ink-faint">
                          Not tracked
                        </span>
                      )}
                    </Td>
                  </Tr>
                ))
              )}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
