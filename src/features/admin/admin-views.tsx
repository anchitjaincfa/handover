import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ProgressBar,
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
} from '@/components/ui';
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  formatRatioAsPct,
} from '@/lib/format';

import type { AdminGate } from './allowlist';
import type { AdminMetrics, AiLedger } from './queries';

/** The standing disclaimer. It appears on every admin page. */
export function LocalAdminNotice() {
  return (
    <Alert tone="caution" title="This is a local admin view, not a superuser">
      There is no service-role key in this product. Everything below is scoped
      by row-level security to the organizations this signed-in account belongs
      to, so it is an operator&rsquo;s view of their own reach — not a
      cross-tenant console. Numbers here will not match a warehouse query.
    </Alert>
  );
}

export function AdminGateNotice({ gate }: { gate: Exclude<AdminGate, { status: 'allowed' }> }) {
  if (gate.status === 'not_configured') {
    return (
      <EmptyState
        title="The admin view is switched off"
        description="No administrator emails have been configured for this deployment, so nobody can open it. Set HANDOVER_ADMIN_EMAILS to a comma-separated list of addresses and redeploy."
      />
    );
  }

  if (gate.status === 'signed_out') {
    return (
      <EmptyState
        title="Sign in first"
        description="The admin view checks your email address against an explicit allowlist, so it needs to know who you are."
      />
    );
  }

  return (
    <EmptyState
      title="Not on the allowlist"
      description="This account is not one of the addresses configured for the admin view. Nothing here is available to it."
    />
  );
}

const ARC_LABEL: Record<string, string> = {
  transferability: 'Arc 1 — Transferability',
  diligence: 'Arc 2 — Diligence',
  transaction: 'Arc 3 — Transaction',
  unassigned: 'No arc recorded',
};

export function AdminMetricsView({
  metrics,
  scopeOrgCount,
}: {
  metrics: AdminMetrics;
  scopeOrgCount: number;
}) {
  if (scopeOrgCount === 0) {
    return (
      <EmptyState
        title="This account cannot see any organizations"
        description="Metrics are read through the same row-level security as every other page. Join or create an organization and the counters below will populate."
      />
    );
  }

  return (
    <div className="space-y-6">
      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label="Organizations in reach"
            value={formatNumber(metrics.orgCount)}
            sub={`${formatNumber(metrics.businessOrgCount)} business, ${formatNumber(metrics.advisorOrgCount)} advisory, ${formatNumber(metrics.demoOrgCount)} demo`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Created recently"
            value={formatNumber(metrics.orgsCreatedInWindow)}
            sub={`In the last ${metrics.recentSignupWindowDays} days`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Interviews started"
            value={formatNumber(metrics.interviewsStarted)}
            sub={`${formatNumber(metrics.interviewsActive)} still open, ${formatNumber(metrics.interviewsAbandoned)} abandoned`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Interviews completed"
            value={formatNumber(metrics.interviewsCompleted)}
            sub={
              metrics.completionRate === null
                ? 'No sittings recorded yet'
                : `${formatRatioAsPct(metrics.completionRate)} completion`
            }
          />
        </StatCell>
      </StatGroup>

      <Card flush>
        <CardHeader
          title="Funnel by arc"
          description="Sittings of kind exit_interview and refresh, grouped by the arc they were started in."
        />
        <Table caption="Interview funnel by arc">
          <THead>
            <Tr>
              <Th>Arc</Th>
              <Th numeric>Started</Th>
              <Th numeric>Completed</Th>
              <Th numeric>Abandoned</Th>
              <Th numeric>Completion</Th>
              <Th numeric>Median turns</Th>
            </Tr>
          </THead>
          <TBody>
            {metrics.funnel.length === 0 ? (
              <TableEmptyRow colSpan={6}>
                No interview sittings have been recorded in reach of this
                account.
              </TableEmptyRow>
            ) : (
              metrics.funnel.map((row) => (
                <Tr key={row.arc}>
                  <Td>{ARC_LABEL[row.arc] ?? row.arc}</Td>
                  <Td numeric>{formatNumber(row.started)}</Td>
                  <Td numeric>{formatNumber(row.completed)}</Td>
                  <Td numeric>{formatNumber(row.abandoned)}</Td>
                  <Td numeric muted={row.completionRate === null}>
                    {row.completionRate === null
                      ? '—'
                      : formatRatioAsPct(row.completionRate)}
                  </Td>
                  <Td numeric muted={row.medianTurns === null}>
                    {row.medianTurns === null
                      ? '—'
                      : formatNumber(row.medianTurns, { decimals: 1 })}
                  </Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </Card>

      <Card>
        <CardHeader
          title="How far organizations get"
          description="Reaching a score and producing a document are the two moments the product has to earn."
          level={3}
        />
        <CardBody className="space-y-4">
          <ProgressBar
            value={
              metrics.orgCount === 0
                ? null
                : (metrics.orgsWithScore / metrics.orgCount) * 100
            }
            label="Organizations with a recorded readiness score"
            valueLabel={`${formatNumber(metrics.orgsWithScore)} of ${formatNumber(metrics.orgCount)}`}
            size="md"
          />
          <ProgressBar
            value={
              metrics.orgCount === 0
                ? null
                : (metrics.orgsWithArtifacts / metrics.orgCount) * 100
            }
            label="Organizations with at least one generated document"
            valueLabel={`${formatNumber(metrics.orgsWithArtifacts)} of ${formatNumber(metrics.orgCount)}`}
            size="md"
            tone="info"
          />
          <p className="text-sm text-ink-muted">
            {formatNumber(metrics.workItemsOpen)} work items are outstanding
            across these organizations, and {formatNumber(metrics.workItemsDone)}{' '}
            have been completed.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

export function AiLedgerView({ ledger }: { ledger: AiLedger }) {
  if (ledger.totalCalls === 0) {
    return (
      <EmptyState
        title="No model calls recorded in this window"
        description="Every call is written to er_ai_call with its purpose, model, tokens, latency and cost. With AI_ENABLED set to false — the default, and the state the public demo runs in — nothing is called and this stays empty."
      />
    );
  }

  return (
    <div className="space-y-6">
      {ledger.truncated ? (
        <Alert tone="info">
          Showing the most recent {formatNumber(ledger.totalCalls)} calls in the
          window. Older calls in the same period are not included in these
          totals.
        </Alert>
      ) : null}

      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label={`Calls, last ${ledger.windowDays} days`}
            value={formatNumber(ledger.totalCalls)}
            sub={`${formatNumber(ledger.totalErrors)} failed`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Spend"
            value={formatMoney(ledger.totalCostUsd, { cents: true })}
            sub={
              ledger.costPerOrgUsd === null
                ? 'No organizations with calls'
                : `${formatMoney(ledger.costPerOrgUsd, { cents: true })} per organization`
            }
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Tokens"
            value={formatNumber(
              ledger.totalInputTokens + ledger.totalOutputTokens,
            )}
            sub={`${formatNumber(ledger.totalInputTokens)} in, ${formatNumber(ledger.totalOutputTokens)} out`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Error rate"
            value={
              ledger.errorRate === null
                ? '—'
                : formatRatioAsPct(ledger.errorRate)
            }
            tone={
              ledger.errorRate !== null && ledger.errorRate > 0.05
                ? 'critical'
                : 'neutral'
            }
            sub="Calls recorded with status error."
          />
        </StatCell>
      </StatGroup>

      <Card flush>
        <CardHeader
          title="Cost by purpose"
          description="Purpose is set by the caller when it logs the call, so this is the product surface that spent the money."
        />
        <Table caption="AI cost by purpose">
          <THead>
            <Tr>
              <Th>Purpose</Th>
              <Th numeric>Calls</Th>
              <Th numeric>Failed</Th>
              <Th numeric>Input tokens</Th>
              <Th numeric>Output tokens</Th>
              <Th numeric>Median latency</Th>
              <Th numeric>95th latency</Th>
              <Th numeric>Cost</Th>
            </Tr>
          </THead>
          <TBody>
            {ledger.byPurpose.map((row) => (
              <Tr key={row.purpose}>
                <Td>{row.purpose}</Td>
                <Td numeric>{formatNumber(row.calls)}</Td>
                <Td numeric muted={row.errors === 0}>
                  {formatNumber(row.errors)}
                </Td>
                <Td numeric>{formatNumber(row.inputTokens)}</Td>
                <Td numeric>{formatNumber(row.outputTokens)}</Td>
                <Td numeric muted={row.medianLatencyMs === null}>
                  {row.medianLatencyMs === null
                    ? '—'
                    : `${formatNumber(row.medianLatencyMs)} ms`}
                </Td>
                <Td numeric muted={row.p95LatencyMs === null}>
                  {row.p95LatencyMs === null
                    ? '—'
                    : `${formatNumber(row.p95LatencyMs)} ms`}
                </Td>
                <Td numeric>{formatMoney(row.costUsd, { cents: true })}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </Card>

      <Card flush>
        <CardHeader
          title="Cost by model"
          description="Every call goes through Vercel AI Gateway; the provider and model are recorded as the gateway reported them."
        />
        <Table caption="AI cost by model">
          <THead>
            <Tr>
              <Th>Model</Th>
              <Th>Provider</Th>
              <Th numeric>Calls</Th>
              <Th numeric>Cost</Th>
            </Tr>
          </THead>
          <TBody>
            {ledger.byModel.map((row) => (
              <Tr key={`${row.provider}/${row.model}`}>
                <Td>{row.model}</Td>
                <Td muted>{row.provider}</Td>
                <Td numeric>{formatNumber(row.calls)}</Td>
                <Td numeric>{formatMoney(row.costUsd, { cents: true })}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </Card>

      <Card flush>
        <CardHeader
          title="Failures"
          description="Grouped by error code, purpose and model. This is where a bad prompt or a gateway problem shows up first."
        />
        <Table caption="Recent AI failures">
          <THead>
            <Tr>
              <Th>Error</Th>
              <Th>Purpose</Th>
              <Th>Model</Th>
              <Th numeric>Count</Th>
              <Th>Last seen</Th>
            </Tr>
          </THead>
          <TBody>
            {ledger.errors.length === 0 ? (
              <TableEmptyRow colSpan={5}>
                No failed calls in this window.
              </TableEmptyRow>
            ) : (
              ledger.errors.map((row) => (
                <Tr key={`${row.errorCode}-${row.purpose}-${row.model}`}>
                  <Td>{row.errorCode}</Td>
                  <Td muted>{row.purpose}</Td>
                  <Td muted>{row.model}</Td>
                  <Td numeric>{formatNumber(row.count)}</Td>
                  <Td muted nowrap>
                    {formatDateTime(row.lastSeenAt)}
                  </Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
