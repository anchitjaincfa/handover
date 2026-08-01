import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  TBody,
  Table,
  Td,
  Th,
  ThRow,
  Tr,
} from '@/components/ui';
import { UNKNOWN_DISPLAY, formatMoney } from '@/lib/format';
import type { GapRankingDetail, RankedGapDetail } from '@/projections';

/**
 * The gap register, ranked by what fixing it is actually worth.
 *
 * Every score lift here is recomputed by the simulator, and every dollar
 * figure is defensible SDE times a multiple delta with the assumptions
 * attached. Nothing on this table is an opinion.
 */

const EFFORT_LABEL = {
  small: 'A few hours',
  medium: 'Weeks',
  large: 'Months',
} as const;

const HORIZON_LABEL = {
  '90d': 'Next 90 days',
  '6mo': 'Within 6 months',
  '12mo': 'Within 12 months',
} as const;

function priorityTone(priority: number) {
  if (priority <= 1) return 'critical' as const;
  if (priority <= 2) return 'caution' as const;
  if (priority <= 3) return 'info' as const;
  return 'neutral' as const;
}

export function GapTable({
  gaps,
  limit,
  title = 'What to fix, in order',
}: {
  gaps: GapRankingDetail;
  limit?: number;
  title?: string;
}) {
  const rows = limit ? gaps.gaps.slice(0, limit) : gaps.gaps;

  return (
    <Card>
      <CardHeader
        title={title}
        description="Ordered by what each one is worth to the deal, not by how loudly it came up. The score lift is recomputed against your live pillars; the value is your defensible earnings times the change in multiple."
      />
      <CardBody padding="none">
        {rows.length === 0 ? (
          <div className="px-5 py-4">
            <EmptyState
              bare
              size="sm"
              title="Nothing to fix yet"
              description="Once the interview has established enough to score a pillar, the things worth fixing will be listed here with what each is worth."
            />
          </div>
        ) : (
          <Table density="compact" caption={title}>
            <ThRow>
              <Th>Gap</Th>
              <Th>Pillar</Th>
              <Th numeric align="right">
                Score lift
              </Th>
              <Th numeric align="right">
                Value
              </Th>
              <Th>Effort</Th>
            </ThRow>
            <TBody>
              {rows.map((gap) => (
                <GapRow key={gap.key} gap={gap} />
              ))}
            </TBody>
          </Table>
        )}
      </CardBody>
    </Card>
  );
}

function GapRow({ gap }: { gap: RankedGapDetail }) {
  return (
    <Tr>
      <Td>
        <div className="flex items-start gap-2">
          <Badge tone={priorityTone(gap.priority)} size="sm">
            {gap.priority}
          </Badge>
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink-strong">{gap.title}</p>
            {gap.description ? (
              <p className="mt-0.5 max-w-prose text-xs leading-relaxed text-ink-muted">
                {gap.description}
              </p>
            ) : null}
            {gap.scenario ? (
              <p className="mt-1 text-2xs text-ink-faint">
                Moves this from “{gap.scenario.fromBandLabel ?? 'not established'}
                ” to “{gap.scenario.toBandLabel}”.
              </p>
            ) : null}
          </div>
        </div>
      </Td>
      <Td muted>{gap.pillarLabel ?? '—'}</Td>
      <Td numeric align="right">
        {gap.scoreLift === null
          ? UNKNOWN_DISPLAY
          : `+${gap.scoreLift.toFixed(1)}`}
      </Td>
      <Td numeric align="right">
        {gap.impactHigh === null
          ? UNKNOWN_DISPLAY
          : formatMoney(gap.impactHigh)}
      </Td>
      <Td muted nowrap>
        {gap.effort ? EFFORT_LABEL[gap.effort] : '—'}
        {gap.horizon ? (
          <span className="block text-2xs text-ink-faint">
            {HORIZON_LABEL[gap.horizon]}
          </span>
        ) : null}
      </Td>
    </Tr>
  );
}
