import Link from 'next/link';

import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  PageHeader,
  ProgressBar,
  ScoreDial,
  Stack,
  TBody,
  THead,
  Table,
  TableEmptyRow,
  Td,
  Th,
  ThRow,
  Tr,
  scoreLabel,
} from '@/components/ui';
import type {
  MetricScore,
  PillarProjectionOutput,
} from '@/contracts/projections';
import {
  formatMoneyRange,
  formatNumber,
  formatRatioAsPct,
  humanizeKey,
} from '@/lib/format';

import {
  PILLAR_LABEL,
  PILLAR_QUESTION,
  type DashboardWorkItem,
} from '../model';
import type { TraceIndex } from '../trace';
import { buildTrace } from '../trace';
import { TraceDisclosure } from './trace';

/**
 * One pillar, opened up: the metrics that band into it, the facts behind each
 * metric, and the work that would move it.
 *
 * Shared by the demo and the authenticated analysis route so the two can never
 * describe the same pillar differently.
 */
export function PillarDetail({
  pillar,
  breadcrumbs,
  traceIndex,
  workItems,
  backHref,
  backLabel = 'Back to the dashboard',
  metricLabels,
}: {
  pillar: PillarProjectionOutput | null;
  breadcrumbs?: readonly { label: string; href?: string }[];
  traceIndex?: TraceIndex;
  workItems?: readonly DashboardWorkItem[];
  backHref: string;
  backLabel?: string;
  /** Owner-facing names for score metric keys, when the caller has them. */
  metricLabels?: Readonly<Record<string, string>>;
}) {
  if (!pillar) {
    return (
      <Stack gap="lg">
        <PageHeader
          title="Pillar not found"
          description="That pillar is not part of the eight-pillar score."
          breadcrumbs={breadcrumbs}
        />
        <EmptyState
          title="Nothing to show"
          description="The readiness score has eight pillars: how much depends on you, how clean the books are, how predictable the revenue is, how spread out the customers are, whether the team can run it, what is written down, where the growth comes from, and legal clean-up."
          action={
            <Link
              href={backHref}
              className="text-sm font-medium text-accent underline decoration-accent/30 underline-offset-2"
            >
              {backLabel}
            </Link>
          }
        />
      </Stack>
    );
  }

  const label = PILLAR_LABEL[pillar.pillarKey];
  const related = (workItems ?? []).filter(
    (item) => item.pillarKey === pillar.pillarKey,
  );

  return (
    <Stack gap="lg">
      <PageHeader
        title={label}
        description={PILLAR_QUESTION[pillar.pillarKey]}
        breadcrumbs={breadcrumbs}
        status={
          pillar.available ? (
            <Badge tone="neutral">
              Weight {formatNumber(pillar.publishedWeight)} of 100
            </Badge>
          ) : (
            <Badge tone="caution" dot>
              Not enough evidence to score
            </Badge>
          )
        }
      />

      <Card>
        <CardBody padding="roomy">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[auto_1fr]">
            <ScoreDial
              score={pillar.available ? pillar.points : null}
              size="md"
              showGrade={false}
              caption={
                pillar.available
                  ? scoreLabel(pillar.points)
                  : 'Below the 60% input threshold'
              }
              showLabel={false}
            />

            <div className="min-w-0">
              <p className="measure text-sm text-ink">{pillar.rationale}</p>

              <div className="mt-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
                    Input coverage
                  </span>
                  <span
                    data-numeric=""
                    className="text-xs font-medium text-ink"
                  >
                    {formatRatioAsPct(pillar.inputCoverage)}
                  </span>
                </div>
                <ProgressBar
                  className="mt-1.5"
                  value={pillar.inputCoverage * 100}
                  tone={pillar.available ? 'positive' : 'caution'}
                  label={`${label} input coverage`}
                />
                <p className="measure mt-2 text-xs text-ink-muted">
                  A pillar needs 60% of its metric weight answered before it is
                  scored at all. Below that it is left blank rather than being
                  reported as a low score, because an unanswered question is not
                  the same as a bad answer.
                </p>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {!pillar.available ? (
        <Alert tone="caution" title="This pillar is not being scored yet">
          <p className="measure">
            It carries {formatNumber(pillar.publishedWeight)} of the 100 points
            of weight in the readiness score. Until enough of its inputs are
            answered, that weight is withheld from the published score rather
            than counted as zero — which is why the headline number is marked
            provisional.
          </p>
        </Alert>
      ) : null}

      <Card flush>
        <CardHeader
          title="The metrics behind this pillar"
          description="Each metric bands to 0, 25, 50, 75 or 100. Nothing else can move the score."
        />
        <Table caption={`${label} metrics`} wrapperClassName="border-t border-line">
          <THead>
            <Tr>
              <Th>Metric</Th>
              <Th numeric>Measured</Th>
              <Th numeric>Band</Th>
              <Th numeric>Weight</Th>
              <Th>Why</Th>
            </Tr>
          </THead>
          <TBody>
            {pillar.metrics.length === 0 ? (
              <TableEmptyRow colSpan={5}>
                No metric has an input yet. They appear as the interview covers
                this domain.
              </TableEmptyRow>
            ) : (
              pillar.metrics.map((metric) => (
                <MetricRow
                  key={metric.metricKey}
                  metric={metric}
                  traceIndex={traceIndex}
                  metricLabels={metricLabels}
                />
              ))
            )}
          </TBody>
        </Table>
        <CardFooter>
          <span>
            Bands are frozen. A metric with no input is left unscored, never set
            to zero.
          </span>
        </CardFooter>
      </Card>

      <Card flush>
        <CardHeader
          title="What would move this pillar"
          description="Work items the gap ranking attributed to this pillar."
        />
        <Table
          caption={`Work items for ${label}`}
          wrapperClassName="border-t border-line"
        >
          <THead>
            <Tr>
              <Th>Action</Th>
              <Th numeric>Score</Th>
              <Th numeric>Value if fixed</Th>
            </Tr>
          </THead>
          <TBody>
            {related.length === 0 ? (
              <TableEmptyRow colSpan={3}>
                Nothing is queued against this pillar. Work items appear here as
                the interview finds gaps in it.
              </TableEmptyRow>
            ) : (
              related.map((item) => (
                <Tr key={item.id}>
                  <ThRow>
                    {item.title}
                    {item.description ? (
                      <span className="mt-0.5 block max-w-prose text-xs font-normal text-ink-muted">
                        {item.description}
                      </span>
                    ) : null}
                  </ThRow>
                  <Td numeric nowrap>
                    {item.scoreLift === null
                      ? '—'
                      : `+${formatNumber(item.scoreLift)}`}
                  </Td>
                  <Td numeric nowrap>
                    {formatMoneyRange(item.impactLow, item.impactHigh, {
                      compact: true,
                      fallback: '—',
                    })}
                  </Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </Card>

      <p className="text-sm">
        <Link
          href={backHref}
          className="font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
        >
          {backLabel}
        </Link>
      </p>
    </Stack>
  );
}

function MetricRow({
  metric,
  traceIndex,
  metricLabels,
}: {
  metric: MetricScore;
  traceIndex?: TraceIndex;
  metricLabels?: Readonly<Record<string, string>>;
}) {
  const label = metricLabels?.[metric.metricKey] ?? humanizeKey(metric.metricKey);

  const trace = buildTrace({
    label,
    display:
      metric.value === null
        ? 'Not measured'
        : formatNumber(metric.value, { decimals: 2 }),
    method: metric.rationale,
    factIds: metric.factIds,
    index: traceIndex,
  });

  return (
    <Tr>
      <ThRow>
        {label}
        <span className="mt-0.5 block font-mono text-2xs font-normal text-ink-faint">
          {metric.metricKey}
        </span>
        {metric.factIds.length > 0 ? (
          <span className="mt-1.5 block">
            <TraceDisclosure record={trace} />
          </span>
        ) : null}
      </ThRow>

      <Td numeric nowrap>
        {metric.value === null
          ? 'Not measured'
          : formatNumber(metric.value, { decimals: 2 })}
      </Td>

      <Td numeric nowrap>
        {metric.points === null ? (
          <span className="text-ink-faint">Unscored</span>
        ) : (
          formatNumber(metric.points)
        )}
      </Td>

      <Td numeric nowrap muted>
        {formatNumber(metric.weight)}
      </Td>

      <Td muted>
        <span className="block max-w-prose">{metric.rationale}</span>
      </Td>
    </Tr>
  );
}
