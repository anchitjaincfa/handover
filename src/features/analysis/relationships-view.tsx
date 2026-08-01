import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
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
import { UNKNOWN_DISPLAY, formatMoney, formatPct } from '@/lib/format';
import {
  TRANSFERABILITY_LABEL,
  type AnalysisBundle,
  type RelationshipRow,
  type Transferability,
} from '@/projections';

/**
 * Relationship transferability: which relationships come with the business
 * and which ones are the owner's personally.
 */

const TONE: Record<Transferability, 'positive' | 'caution' | 'critical' | 'neutral'> =
  {
    high: 'positive',
    medium: 'caution',
    low: 'critical',
    unknown: 'neutral',
  };

const ENTITY_LABEL = {
  customer: 'Customer',
  vendor: 'Supplier',
  referrer: 'Referrer',
} as const;

export function RelationshipsView({ bundle }: { bundle: AnalysisBundle }) {
  const relationships = bundle.relationships;

  if (relationships.relationships.length === 0) {
    return (
      <Card>
        <CardBody padding="roomy">
          <EmptyState
            bare
            title="No relationships recorded yet"
            description="A relationship held by an employee who is staying transfers with the business. One held by you personally may not. Once the interview has recorded who inside the business each major account deals with, this page shows which is which and what each is worth."
          />
        </CardBody>
      </Card>
    );
  }

  return (
    <Stack gap="lg">
      <StatGroup columns={3}>
        <StatCell>
          <Stat
            label="Transfers cleanly"
            value={
              relationships.transferableRevenuePct === null
                ? UNKNOWN_DISPLAY
                : formatPct(relationships.transferableRevenuePct)
            }
            sub={`${formatMoney(relationships.transferableValue)} of revenue under an assignable agreement`}
            tone="positive"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Held by you personally"
            value={
              relationships.ownerHeldRevenuePct === null
                ? UNKNOWN_DISPLAY
                : formatPct(relationships.ownerHeldRevenuePct)
            }
            sub={`${relationships.ownerHeldCount} accounts, ${formatMoney(relationships.ownerHeldValue)}`}
            tone="caution"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="May not transfer at all"
            value={formatMoney(relationships.atRiskValue)}
            sub="Nothing in writing, and nobody else has the relationship"
            tone="critical"
          />
        </StatCell>
      </StatGroup>

      <Card>
        <CardHeader
          title="Every relationship, and whether it comes with the business"
          description="A buyer prices the ones that might leave. Introducing a named employee, and papering the agreement while you are still here, is the cheapest fix in this file."
        />
        <CardBody padding="none">
          <Table density="compact" caption="Relationship transferability">
            <ThRow>
              <Th>Relationship</Th>
              <Th>Type</Th>
              <Th numeric align="right">
                Worth
              </Th>
              <Th>Held by</Th>
              <Th>Transfers?</Th>
            </ThRow>
            <TBody>
              {relationships.relationships.map((row) => (
                <RelationshipTableRow key={row.entityId} row={row} />
              ))}
            </TBody>
          </Table>
        </CardBody>
      </Card>
    </Stack>
  );
}

function RelationshipTableRow({ row }: { row: RelationshipRow }) {
  return (
    <Tr>
      <Td>
        <span className="text-sm text-ink-strong">{row.name}</span>
        <span className="mt-0.5 block max-w-prose text-2xs leading-relaxed text-ink-muted">
          {row.reason}
        </span>
      </Td>
      <Td muted nowrap>
        {ENTITY_LABEL[row.entityType]}
      </Td>
      <Td numeric align="right">
        {row.economicValue === null
          ? UNKNOWN_DISPLAY
          : formatMoney(row.economicValue)}
      </Td>
      <Td muted>
        {row.currentOwner ?? UNKNOWN_DISPLAY}
        {row.ownerHeld ? (
          <span className="block text-2xs text-caution">That is you</span>
        ) : null}
      </Td>
      <Td>
        <Badge tone={TONE[row.transferability]} size="sm">
          {TRANSFERABILITY_LABEL[row.transferability]}
        </Badge>
      </Td>
    </Tr>
  );
}
