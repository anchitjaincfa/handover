import type { Metadata } from 'next';

import {
  INTRODUCTION_STATUS_LABEL,
  INTRODUCTION_STATUS_TONE,
  TRANSFERABILITY_LABEL,
  TRANSFERABILITY_TONE,
  buildRelationshipRegistry,
  loadGenerationPacket,
  type RegistryRow,
} from '@/features/artifacts';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageContainer,
  PageHeader,
  ProvenanceQuote,
  Stack,
  TBody,
  Table,
  TableEmptyRow,
  THead,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { formatMoney, formatPct } from '@/lib/format';

import { requirePageOrg } from '../_lib/guard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Relationship registry',
};

export default async function RegistryPage() {
  const guard = await requirePageOrg();
  if (!guard.ok) return guard.node;

  const { context } = guard;

  const packet = await loadGenerationPacket({
    orgId: context.orgId,
    orgName: context.orgName,
  });

  const registry = buildRelationshipRegistry(packet);

  const groups = [
    { key: 'customers', title: 'Customers', rows: registry.customers },
    { key: 'vendors', title: 'Suppliers and vendors', rows: registry.vendors },
    { key: 'referrers', title: 'Referral sources', rows: registry.referrers },
  ].filter((group) => group.rows.length > 0);

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          breadcrumbs={[
            { label: 'Documents', href: '/artifacts' },
            { label: 'Relationship registry' },
          ]}
          title="Relationship registry"
          description="Who holds each relationship today, who is meant to inherit it, and how far the introduction has actually got. A relationship nobody has been introduced to is revenue a buyer will not pay for."
        />

        {registry.rows.length === 0 ? (
          <EmptyState
            title="No relationships recorded yet"
            description="Customers, suppliers and referral sources appear here as the interview records them. Each one will show who owns it, whether it transfers, and what still has to happen."
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardBody>
                  <p className="text-2xs text-ink-muted">
                    Revenue that transfers cleanly
                  </p>
                  <p className="mt-1 text-xl font-semibold text-ink-strong">
                    {registry.transferableRevenuePct === null
                      ? 'Not established'
                      : formatPct(registry.transferableRevenuePct, {
                          decimals: 0,
                        })}
                  </p>
                </CardBody>
              </Card>
              <Card>
                <CardBody>
                  <p className="text-2xs text-ink-muted">
                    Revenue held personally by the owner
                  </p>
                  <p className="mt-1 text-xl font-semibold text-critical">
                    {registry.ownerHeldRevenuePct === null
                      ? 'Not established'
                      : formatPct(registry.ownerHeldRevenuePct, {
                          decimals: 0,
                        })}
                  </p>
                </CardBody>
              </Card>
              <Card>
                <CardBody>
                  <p className="text-2xs text-ink-muted">
                    Relationships with no successor
                  </p>
                  <p className="mt-1 text-xl font-semibold text-ink-strong">
                    {registry.unassigned.length}
                  </p>
                </CardBody>
              </Card>
            </div>

            {registry.projectionMissing ? (
              <Alert tone="caution" title="The transferability analysis has not run yet">
                The list below is built from the recorded facts alone. The
                percentages and the transferability ratings come from the
                analysis, which runs once the interview has enough to work with.
              </Alert>
            ) : null}

            {registry.unassigned.length > 0 ? (
              <Alert tone="critical" title="Nobody is lined up for these">
                {registry.unassigned.length} relationship
                {registry.unassigned.length === 1 ? '' : 's'} have no named
                successor and no evidence that they would survive a change of
                owner. Each one is a line a buyer will strike out of the
                revenue.
              </Alert>
            ) : null}

            {groups.map((group) => (
              <Card key={group.key}>
                <CardHeader title={group.title} />
                <CardBody padding="none">
                  <Table>
                    <THead>
                      <Tr>
                        <Th>Who</Th>
                        <Th numeric>Value</Th>
                        <Th>Held by</Th>
                        <Th>Successor</Th>
                        <Th>Transfers</Th>
                        <Th>Introduction</Th>
                      </Tr>
                    </THead>
                    <TBody>
                      {group.rows.length === 0 ? (
                        <TableEmptyRow colSpan={6}>
                          None recorded.
                        </TableEmptyRow>
                      ) : (
                        group.rows.map((row) => (
                          <RelationshipRow key={row.entityId} row={row} />
                        ))
                      )}
                    </TBody>
                  </Table>
                </CardBody>
              </Card>
            ))}
          </>
        )}
      </Stack>
    </PageContainer>
  );
}

function RelationshipRow({ row }: { row: RegistryRow }) {
  return (
    <Tr>
      <Td>
        <span className="font-medium text-ink-strong">{row.name}</span>
        {row.hasContract === false ? (
          <span className="mt-0.5 block text-2xs text-critical">
            No written contract
          </span>
        ) : row.contractAssignable === false ? (
          <span className="mt-0.5 block text-2xs text-caution">
            Contract does not assign
          </span>
        ) : null}
        {row.quote ? (
          <span className="mt-1 inline-block">
            <ProvenanceQuote
              quote={row.quote}
              source={row.quoteSource ?? 'Exit interview'}
              sourceDate={row.quoteDate}
              supports={row.name}
            />
          </span>
        ) : null}
      </Td>
      <Td numeric>
        {row.economicValue === null
          ? 'Not established'
          : formatMoney(row.economicValue)}
      </Td>
      <Td muted>{row.currentOwner ?? 'Not established'}</Td>
      <Td muted>
        {row.successor ?? (
          <span className="text-critical">Nobody</span>
        )}
      </Td>
      <Td>
        <Badge tone={TRANSFERABILITY_TONE[row.transferability]} size="sm">
          {TRANSFERABILITY_LABEL[row.transferability]}
        </Badge>
      </Td>
      <Td>
        <Badge
          tone={INTRODUCTION_STATUS_TONE[row.introductionStatus]}
          size="sm"
        >
          {INTRODUCTION_STATUS_LABEL[row.introductionStatus]}
        </Badge>
      </Td>
    </Tr>
  );
}
