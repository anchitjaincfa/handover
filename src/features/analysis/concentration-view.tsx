import {
  Badge,
  BarChart,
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
import type {
  AnalysisBundle,
  ConcentrationCustomer,
  ContractAssignability,
} from '@/projections';

/**
 * Customer concentration: the bar chart every buyer builds first, the
 * Herfindahl index, and — the part that actually decides deals — whether each
 * named account is under a contract that can be handed to a new owner.
 */

const ASSIGNABILITY_LABEL: Record<ContractAssignability, string> = {
  assignable: 'Transfers without permission',
  consent_required: 'Customer must consent',
  non_assignable: 'Cannot be transferred',
  no_contract: 'Nothing in writing',
  unknown: 'Not established',
};

const ASSIGNABILITY_TONE: Record<
  ContractAssignability,
  'positive' | 'caution' | 'critical' | 'neutral'
> = {
  assignable: 'positive',
  consent_required: 'caution',
  non_assignable: 'critical',
  no_contract: 'critical',
  unknown: 'neutral',
};

export function ConcentrationView({ bundle }: { bundle: AnalysisBundle }) {
  const concentration = bundle.score.bundle.customer_concentration.value;

  if (concentration.customers.length === 0) {
    return (
      <Card>
        <CardBody padding="roomy">
          <EmptyState
            bare
            title="No customer list yet"
            description="Every buyer and every lender builds a concentration table before they do anything else. Once the interview has recorded revenue by customer for your largest accounts, this page shows the same table they will build — plus whether each contract can actually be handed over."
          />
        </CardBody>
      </Card>
    );
  }

  const bars = concentration.customers.slice(0, 12).map((customer) => ({
    key: customer.entityId,
    label: customer.name,
    value: customer.revenuePct,
    display: formatPct(customer.revenuePct),
    tone:
      customer.revenuePct >= 15
        ? ('critical' as const)
        : customer.revenuePct >= 10
          ? ('caution' as const)
          : ('positive' as const),
    note: customer.ownerHeld ? 'You hold this relationship personally' : undefined,
  }));

  return (
    <Stack gap="lg">
      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label="Largest customer"
            value={
              concentration.top1RevenuePct === null
                ? UNKNOWN_DISPLAY
                : formatPct(concentration.top1RevenuePct)
            }
            sub="Above 20% and most buyers start structuring around it"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Top three"
            value={
              concentration.top3RevenuePct === null
                ? UNKNOWN_DISPLAY
                : formatPct(concentration.top3RevenuePct)
            }
            sub="The standard test on a letter of intent"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Spread of the whole base"
            value={
              concentration.revenueHhi === null
                ? UNKNOWN_DISPLAY
                : String(concentration.revenueHhi)
            }
            sub="Herfindahl index, 0 to 10,000. Lower is better."
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Contracted and transferable"
            value={
              concentration.transferableContractRevenuePct === null
                ? UNKNOWN_DISPLAY
                : formatPct(concentration.transferableContractRevenuePct)
            }
            sub="Revenue under an agreement that survives a sale"
          />
        </StatCell>
      </StatGroup>

      <Card>
        <CardHeader
          title="Revenue by customer"
          description="Each named account as a share of total revenue."
        />
        <CardBody>
          <BarChart
            data={bars}
            label="Revenue share by named customer"
            monochrome={false}
            reference={{ value: 10, label: 'the 10% line buyers watch' }}
            footer={
              concentration.unnamedRevenueTtm !== null ? (
                <p className="text-2xs text-ink-faint">
                  {formatMoney(concentration.namedRevenueTtm)} of{' '}
                  {formatMoney(concentration.businessRevenueTtm)} is accounted
                  for by named customers. The remaining{' '}
                  {formatMoney(concentration.unnamedRevenueTtm)} sits behind
                  accounts nobody has listed, so the index above understates
                  concentration if that tail is itself lumpy.
                </p>
              ) : null
            }
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Can each account be handed over?"
          description="A contract that needs the customer's consent hands that customer a vote on whether your sale happens. A handshake hands them a decision."
        />
        <CardBody padding="none">
          <Table density="compact" caption="Named customers and contract status">
            <ThRow>
              <Th>Customer</Th>
              <Th numeric align="right">
                Revenue
              </Th>
              <Th numeric align="right">
                Share
              </Th>
              <Th>Contract</Th>
              <Th>Relationship held by</Th>
            </ThRow>
            <TBody>
              {concentration.customers.map((customer) => (
                <CustomerRow key={customer.entityId} customer={customer} />
              ))}
            </TBody>
          </Table>
        </CardBody>
      </Card>

      {concentration.handshakeRevenuePct !== null ||
      concentration.consentRequiredRevenuePct !== null ? (
        <Card>
          <CardHeader title="What that adds up to" />
          <CardBody>
            <ul className="space-y-2 text-sm text-ink">
              {concentration.handshakeRevenuePct !== null ? (
                <li>
                  <span data-numeric="" className="font-medium text-ink-strong">
                    {formatPct(concentration.handshakeRevenuePct)}
                  </span>{' '}
                  of revenue is on a handshake with nothing in writing. That is
                  revenue a buyer cannot lend against and cannot rely on.
                </li>
              ) : null}
              {concentration.consentRequiredRevenuePct !== null ? (
                <li>
                  <span data-numeric="" className="font-medium text-ink-strong">
                    {formatPct(concentration.consentRequiredRevenuePct)}
                  </span>{' '}
                  needs someone else&rsquo;s written consent before it can
                  transfer. Each of those is a phone call that has to go well.
                </li>
              ) : null}
            </ul>
          </CardBody>
        </Card>
      ) : null}
    </Stack>
  );
}

function CustomerRow({ customer }: { customer: ConcentrationCustomer }) {
  const assignability = customer.contractAssignability ?? 'unknown';

  return (
    <Tr>
      <Td>
        <span className="text-sm text-ink-strong">{customer.name}</span>
      </Td>
      <Td numeric align="right">
        {formatMoney(customer.revenueTtm)}
      </Td>
      <Td numeric align="right">
        {formatPct(customer.revenuePct)}
      </Td>
      <Td>
        <Badge tone={ASSIGNABILITY_TONE[assignability]} size="sm">
          {ASSIGNABILITY_LABEL[assignability]}
        </Badge>
      </Td>
      <Td muted>
        {customer.relationshipOwnerName ?? UNKNOWN_DISPLAY}
        {customer.ownerHeld ? (
          <span className="block text-2xs text-caution">
            Leaves with you unless it is introduced
          </span>
        ) : null}
      </Td>
    </Tr>
  );
}
