import Link from 'next/link';

import {
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  ProgressBar,
  ScoreDial,
  Stat,
  StatCell,
  StatGroup,
  TBody,
  THead,
  Table,
  TableEmptyRow,
  Td,
  Th,
  Tr,
  buttonClasses,
} from '@/components/ui';
import { freshnessTone } from '@/features/collaboration';
import { formatDate, formatNumber, formatRatioAsPct } from '@/lib/format';

import type { AdvisorPortfolio, ClientCard } from './queries';

export function PortfolioView({
  portfolio,
}: {
  portfolio: AdvisorPortfolio;
}) {
  if (portfolio.clients.length === 0) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="No clients are connected yet"
            description="A client connects you from their own account, using the link below. That is deliberate: only a business owner can grant access to their own numbers, so nobody can attach themselves to a business they were not invited into."
          />
        </CardBody>
      </Card>
    );
  }

  const { analytics } = portfolio;

  return (
    <div className="space-y-6">
      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label="Clients"
            value={formatNumber(analytics.clientCount)}
            sub={`${formatNumber(analytics.scoredCount)} have a recorded score`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Average readiness"
            value={
              analytics.averageReadiness === null
                ? 'Not yet scored'
                : `${formatNumber(analytics.averageReadiness, { decimals: 1 })} / 100`
            }
            sub="Across clients with a recorded score only."
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Average evidence completeness"
            value={
              analytics.averageEvidence === null
                ? 'Not yet measured'
                : `${formatNumber(analytics.averageEvidence, { decimals: 1 })}%`
            }
            sub="How much is actually known, not how good it is."
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Ready to list"
            value={formatNumber(analytics.readyToList)}
            tone={analytics.readyToList > 0 ? 'positive' : 'neutral'}
            sub={`${formatNumber(analytics.staleClients)} have gone stale`}
          />
        </StatCell>
      </StatGroup>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {portfolio.clients.map((client) => (
          <ClientCardView key={client.orgId} client={client} />
        ))}
      </div>

      <Card flush>
        <CardHeader
          title="What your whole book is missing"
          description="The same diligence requirement, unanswered across more than one client. Counted by requirement, not by wording."
        />
        <Table caption="Most common gaps across the portfolio">
          <THead>
            <Tr>
              <Th>Requirement</Th>
              <Th>Section</Th>
              <Th numeric>Clients missing it</Th>
            </Tr>
          </THead>
          <TBody>
            {analytics.commonGaps.length === 0 ? (
              <TableEmptyRow colSpan={3}>
                Nothing is missing across more than one client yet. This table
                fills in as your clients work through their interviews.
              </TableEmptyRow>
            ) : (
              analytics.commonGaps.map((gap) => (
                <Tr key={gap.intentKey}>
                  <Td>
                    <span className="text-ink">{gap.question}</span>
                    <span className="mt-0.5 block text-2xs text-ink-faint">
                      {gap.intentKey}
                    </span>
                  </Td>
                  <Td muted nowrap>
                    {gap.domain.replace(/_/g, ' ')}
                  </Td>
                  <Td numeric>{formatNumber(gap.clientCount)}</Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}

export function ClientCardView({ client }: { client: ClientCard }) {
  return (
    <Card>
      <CardHeader
        title={client.orgName}
        description={client.readyReason}
        actions={
          <Badge tone={client.readyToList ? 'positive' : 'neutral'}>
            {client.readyToList ? 'Ready to list' : 'Not ready'}
          </Badge>
        }
      />

      <CardBody className="space-y-4">
        <div className="flex items-start gap-5">
          <ScoreDial
            score={client.readinessScore}
            size="sm"
            provisional={client.provisional}
            showLabel={false}
          />

          <div className="min-w-0 flex-1 space-y-3">
            <ProgressBar
              value={client.evidenceCompleteness}
              label="Evidence completeness"
              valueLabel={
                client.evidenceCompleteness === null
                  ? 'Not measured'
                  : `${Math.round(client.evidenceCompleteness)}%`
              }
              tone="info"
            />

            <ProgressBar
              value={
                client.interviewCompletion === null
                  ? null
                  : client.interviewCompletion * 100
              }
              label="Interview sittings finished"
              valueLabel={
                client.interviewCompletion === null
                  ? 'None started'
                  : `${formatRatioAsPct(client.interviewCompletion)} of ${formatNumber(client.interviewsStarted)}`
              }
              tone="positive"
            />
          </div>
        </div>

        <dl className="space-y-1.5 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-ink-muted">Biggest gap</dt>
            <dd className="min-w-0 text-right text-ink-strong">
              {client.biggestGapTitle ?? 'Nothing outstanding'}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-ink-muted">Jobs outstanding</dt>
            <dd data-numeric="" className="text-ink-strong">
              {formatNumber(client.openWorkItems)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-ink-muted">Last activity</dt>
            <dd className="text-ink-strong">
              {client.lastActivityAt
                ? formatDate(client.lastActivityAt)
                : 'Never'}
            </dd>
          </div>
        </dl>
      </CardBody>

      <CardFooter>
        <Badge tone={freshnessTone(client.freshness.state)}>
          {client.freshness.label}
        </Badge>
        <Link
          href={`/advisor/${client.orgId}`}
          className={buttonClasses({ variant: 'secondary', size: 'sm' })}
        >
          Open client
        </Link>
      </CardFooter>
    </Card>
  );
}
