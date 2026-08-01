import Link from 'next/link';

import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  EvidenceBadge,
  EvidenceLegend,
  Stack,
  Stat,
  StatCell,
  StatGroup,
  TBody,
  THead,
  Table,
  Td,
  Th,
  ThRow,
  Tr,
  buttonClasses,
} from '@/components/ui';
import { formatMoney, formatPct } from '@/lib/format';
import type { AnalysisBundle } from '@/projections';

const STATUS_LABEL = {
  unreviewed: 'Not reviewed',
  accepted: 'Accepted',
  rejected: 'Rejected',
  adjusted: 'Adjusted',
} as const;

const DEFENSIBILITY_LABEL = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
} as const;

export function SdeView({ bundle }: { bundle: AnalysisBundle }) {
  const sde = bundle.sde;

  if (sde.netIncome === null && !sde.hasAddbacks) {
    return (
      <Card>
        <CardBody padding="roomy">
          <EmptyState
            bare
            title="There is not enough information to build SDE"
            description="Add trailing net income or a trailing profit-and-loss statement, then record the costs you believe a buyer should add back. Nothing missing is counted as zero."
            action={
              <Link href="/financials" className={buttonClasses({ variant: 'primary' })}>
                Add financial history
              </Link>
            }
          />
        </CardBody>
      </Card>
    );
  }

  return (
    <Stack gap="lg">
      {sde.netIncome === null ? (
        <Alert tone="caution" title="Net income is missing">
          Add-backs are listed, but neither trailing net income nor a trailing
          statement is available. SDE is withheld until that starting point is known.
        </Alert>
      ) : null}

      <StatGroup columns={4}>
        <StatCell>
          <Stat label="Book net income" value={formatMoney(sde.netIncome)} sub="Starting point" />
        </StatCell>
        <StatCell>
          <Stat
            label="Seller-presented SDE"
            value={formatMoney(sde.sellerPresentedSde)}
            sub={`${formatPct(sde.sellerSdeMarginPct)} of trailing revenue`}
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Defensible SDE"
            value={formatMoney(sde.defensibleSde)}
            sub={`${formatPct(sde.defensibleSdeMarginPct)} of trailing revenue`}
            tone="info"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Contested spread"
            value={formatMoney(sde.contestedSpread)}
            sub={`${formatPct(sde.contestedSpreadPctOfSeller)} of seller-presented SDE`}
            tone={sde.contestedSpread > 0 ? 'caution' : 'neutral'}
          />
        </StatCell>
      </StatGroup>

      <Card flush>
        <CardHeader
          title="The earnings bridge"
          description="Seller-presented SDE includes every claimed adjustment. Defensible SDE includes the amount that survives the recorded review."
          actions={
            sde.defensibility ? (
              <Badge tone={sde.defensibility === 'high' ? 'positive' : sde.defensibility === 'medium' ? 'caution' : 'critical'}>
                {DEFENSIBILITY_LABEL[sde.defensibility]} defensibility
              </Badge>
            ) : null
          }
        />
        <CardBody padding="none">
          {sde.lines.length > 0 ? (
            <Table caption="SDE add-back bridge">
              <THead>
                <ThRow>
                  <Th>Adjustment</Th>
                  <Th>Period</Th>
                  <Th numeric>Claimed</Th>
                  <Th numeric>Included</Th>
                  <Th>Evidence</Th>
                  <Th>Buyer view</Th>
                  <Th>Review</Th>
                </ThRow>
              </THead>
              <TBody>
                {sde.lines.map((line) => (
                  <Tr key={line.id} emphasis={line.contested}>
                    <Td>
                      <p className="font-medium text-ink-strong">{line.label}</p>
                      <p className="mt-0.5 max-w-md text-xs text-ink-muted">{line.reason}</p>
                      <span className="sr-only">Source add-back record {line.id}</span>
                    </Td>
                    <Td muted nowrap>{line.periodLabel ?? 'Not tied to a period'}</Td>
                    <Td numeric nowrap>{formatMoney(line.amount)}</Td>
                    <Td numeric nowrap>{formatMoney(line.includedAmount)}</Td>
                    <Td nowrap>
                      <EvidenceBadge grade={line.evidenceGrade} variant="full" />
                      {line.evidenceDocumentName ? (
                        <p className="mt-1 text-2xs text-ink-faint">{line.evidenceDocumentName}</p>
                      ) : null}
                    </Td>
                    <Td nowrap>
                      <Badge tone={line.buyerDefensibility === 'high' ? 'positive' : line.buyerDefensibility === 'medium' ? 'caution' : 'critical'}>
                        {DEFENSIBILITY_LABEL[line.buyerDefensibility]}
                      </Badge>
                    </Td>
                    <Td nowrap>{STATUS_LABEL[line.advisorStatus]}</Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          ) : (
            <EmptyState
              title="No add-backs recorded"
              description="The bridge currently stops at book net income. Personal, one-time and non-operating costs will appear here when they are recorded."
            />
          )}
        </CardBody>
        <CardFooter>
          <span>Projection: normalized SDE v1</span>
          <span>Snapshot {bundle.snapshotId} · through {bundle.cutoff}</span>
        </CardFooter>
      </Card>

      <Alert tone="info" title="Why two earnings numbers">
        A buyer can agree that a cost appears in the books and still reject it
        as an add-back. The spread is the part to document or resolve before a
        buyer uses it to cut the price.
      </Alert>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <EvidenceLegend includeDisputed={false} />
        <Link href="/financials/valuation" className={buttonClasses({ variant: 'primary' })}>
          See the valuation range
        </Link>
      </div>
    </Stack>
  );
}
