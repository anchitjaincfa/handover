import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  HeatGrid,
  HeatLegend,
  Stack,
  Stat,
  StatCell,
  StatGroup,
  TBody,
  Table,
  Td,
  Th,
  ThRow,
  Tr,
} from '@/components/ui';
import { UNKNOWN_DISPLAY, formatMoney, formatMonth } from '@/lib/format';
import type { AnalysisBundle, SeasonalityMonth } from '@/projections';

/**
 * The seasonality calendar.
 *
 * Every advisor tells a seller their business is seasonal. This page is
 * specific: which month is the trough, how deep it is, and which months do
 * not cover their own costs — because that is what sets the working capital
 * a buyer has to bring, and it is where a thinly capitalised buyer fails.
 */
export function SeasonalityView({ bundle }: { bundle: AnalysisBundle }) {
  const seasonality = bundle.seasonality;

  if (seasonality.monthsAnalyzed === 0) {
    return (
      <Card>
        <CardBody padding="roomy">
          <EmptyState
            bare
            title="No monthly history yet"
            description="Annual totals hide the shape of a year. Import three years of monthly revenue on the financials page and this calendar shows a buyer exactly which month they can afford to close in and which month will worry them."
          />
        </CardBody>
      </Card>
    );
  }

  const cells = seasonality.calendar.map((month) => ({
    key: String(month.month),
    row: 'Revenue',
    column: month.shortLabel,
    intensity: month.intensity,
    display:
      month.averageRevenue === null
        ? 'No data'
        : formatMoney(month.averageRevenue),
  }));

  const indexCells = seasonality.calendar.map((month) => ({
    key: `index-${month.month}`,
    row: 'Index',
    column: month.shortLabel,
    intensity: month.index === null ? null : Math.min(1, month.index / 160),
    display: month.index === null ? 'No data' : String(month.index),
  }));

  const squeeze = seasonality.calendar.filter(
    (month) => month.operatingLoss === true,
  );

  const troughMonth = seasonality.calendar.find(
    (month) => month.month === seasonality.troughMonth,
  );

  return (
    <Stack gap="lg">
      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label="Busiest month"
            value={
              seasonality.peakMonth === null
                ? UNKNOWN_DISPLAY
                : formatMonth(seasonality.peakMonth, { style: 'long' })
            }
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Slowest month"
            value={
              seasonality.troughMonth === null
                ? UNKNOWN_DISPLAY
                : formatMonth(seasonality.troughMonth, { style: 'long' })
            }
            sub={
              troughMonth?.index !== null && troughMonth?.index !== undefined
                ? `${troughMonth.index}% of an average month`
                : undefined
            }
            tone="caution"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Peak to trough"
            value={
              seasonality.peakToTroughRatio === null
                ? UNKNOWN_DISPLAY
                : `${seasonality.peakToTroughRatio.toFixed(2)}x`
            }
            sub="How much bigger the best month is than the worst"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Cash is lowest in"
            value={
              seasonality.cashLowPointMonth === null
                ? UNKNOWN_DISPLAY
                : formatMonth(seasonality.cashLowPointMonth, { style: 'long' })
            }
            sub={
              seasonality.cashLowBalance === null
                ? 'Cash trough rarely matches the revenue trough'
                : `Around ${formatMoney(seasonality.cashLowBalance)} in the bank`
            }
          />
        </StatCell>
      </StatGroup>

      <Card>
        <CardHeader
          title="The year, month by month"
          description="Average revenue for each calendar month across every year on file, and the index against an average month."
        />
        <CardBody>
          <HeatGrid
            cells={[...cells, ...indexCells]}
            rows={['Revenue', 'Index']}
            columns={seasonality.calendar.map((month) => month.shortLabel)}
            label="Average revenue and seasonality index by calendar month"
            showValues={false}
            footer={
              <HeatLegend
                lowLabel="Quiet"
                highLabel="Busy"
                className="mt-2"
              />
            }
          />
        </CardBody>
      </Card>

      {squeeze.length > 0 ? (
        <Alert
          tone="caution"
          title={`${squeeze.length} ${squeeze.length === 1 ? 'month does' : 'months do'} not cover their own costs`}
        >
          {squeeze
            .map((month) => month.label)
            .join(', ')}
          . Revenue falls in those months and payroll, rent, insurance and
          vehicle payments do not. A lender models the trough, not the average,
          and the working capital a buyer has to bring is set here — not on
          your best month.
        </Alert>
      ) : null}

      <Card>
        <CardHeader title="Every month" />
        <CardBody padding="none">
          <Table density="compact" caption="Seasonality by calendar month">
            <ThRow>
              <Th>Month</Th>
              <Th numeric align="right">
                Average revenue
              </Th>
              <Th numeric align="right">
                Index
              </Th>
              <Th numeric align="right">
                Average operating income
              </Th>
              <Th>Notes</Th>
            </ThRow>
            <TBody>
              {seasonality.calendar.map((month) => (
                <MonthRow key={month.month} month={month} />
              ))}
            </TBody>
          </Table>
        </CardBody>
      </Card>
    </Stack>
  );
}

function MonthRow({ month }: { month: SeasonalityMonth }) {
  const notes = [month.staffingNote, month.cashNote].filter(Boolean);

  return (
    <Tr emphasis={month.isTrough}>
      <Td nowrap>
        {month.label}
        {month.observations > 1 ? (
          <span className="ml-1 text-2xs text-ink-faint">
            ({month.observations} years)
          </span>
        ) : null}
      </Td>
      <Td numeric align="right">
        {month.averageRevenue === null
          ? UNKNOWN_DISPLAY
          : formatMoney(month.averageRevenue)}
      </Td>
      <Td numeric align="right">
        {month.index === null ? UNKNOWN_DISPLAY : month.index}
      </Td>
      <Td numeric align="right">
        {month.averageOperatingIncome === null
          ? UNKNOWN_DISPLAY
          : formatMoney(month.averageOperatingIncome)}
      </Td>
      <Td muted>{notes.length > 0 ? notes.join(' ') : '—'}</Td>
    </Tr>
  );
}
