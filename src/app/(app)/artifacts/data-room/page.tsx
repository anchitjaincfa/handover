import type { Metadata } from 'next';

import {
  buildDataRoomRegister,
  dataRoomByCategory,
  DATA_ROOM_STATUS_LABEL,
  DATA_ROOM_STATUS_TONE,
  loadGenerationPacket,
  type DataRoomRow,
} from '@/features/artifacts';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  PageContainer,
  PageHeader,
  ProgressBar,
  Stack,
  TBody,
  Table,
  THead,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { formatPct } from '@/lib/format';

import { requirePageOrg } from '../_lib/guard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Data-room checklist',
};

export default async function DataRoomPage() {
  const guard = await requirePageOrg();
  if (!guard.ok) return guard.node;

  const { context } = guard;

  const packet = await loadGenerationPacket({
    orgId: context.orgId,
    orgName: context.orgName,
  });

  const register = buildDataRoomRegister(packet.documents);
  const groups = dataRoomByCategory(register);

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          breadcrumbs={[
            { label: 'Documents', href: '/artifacts' },
            { label: 'Data-room checklist' },
          ]}
          title="Data-room checklist"
          description="Every document a buyer and their lender will ask for, and where yours stands. This is a register, not a filing cabinet — Handover records the status and a link, and never holds the file itself."
        />

        <Card>
          <CardBody className="space-y-3">
            <ProgressBar
              value={register.completionPct}
              label={`${register.present} of ${register.total} documents located`}
              valueLabel={formatPct(register.completionPct, { decimals: 0 })}
              tone={
                register.completionPct >= 70
                  ? 'positive'
                  : register.completionPct >= 40
                    ? 'caution'
                    : 'critical'
              }
            />
            {register.criticalMissing > 0 ? (
              <Alert tone="critical">
                {register.criticalMissing} document
                {register.criticalMissing === 1 ? '' : 's'} a lender will not
                proceed without {register.criticalMissing === 1 ? 'is' : 'are'}{' '}
                still missing. These are the ones to chase first.
              </Alert>
            ) : null}
          </CardBody>
        </Card>

        <Alert tone="neutral" title="Handover does not store your documents">
          Nothing here uploads a tax return or a payroll register. You record
          where the document lives and whether it is ready; you send the file
          itself the way you always would. Keeping your books on someone else&rsquo;s
          server is a decision you should make deliberately, not by accident.
        </Alert>

        {groups.map((group) => (
          <Card key={group.key}>
            <CardHeader
              title={group.title}
              description={`${group.rows.filter((row) => row.status === 'missing').length} of ${group.rows.length} not started.`}
            />
            <CardBody padding="none">
              <Table>
                <THead>
                  <Tr>
                    <Th>Document</Th>
                    <Th>Status</Th>
                    <Th>Why they want it</Th>
                  </Tr>
                </THead>
                <TBody>
                  {group.rows.map((row) => (
                    <RegisterRow key={row.item.documentType} row={row} />
                  ))}
                </TBody>
              </Table>
            </CardBody>
          </Card>
        ))}

        {register.additional.length > 0 ? (
          <Card>
            <CardHeader
              title="Other documents on file"
              description="Recorded against this business but not on the standard checklist."
            />
            <CardBody padding="none">
              <Table>
                <THead>
                  <Tr>
                    <Th>Document</Th>
                    <Th>Type</Th>
                    <Th>Status</Th>
                  </Tr>
                </THead>
                <TBody>
                  {register.additional.map((document) => (
                    <Tr key={document.id}>
                      <Td>{document.name}</Td>
                      <Td muted>{document.documentType}</Td>
                      <Td muted>{document.status}</Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            </CardBody>
          </Card>
        ) : null}
      </Stack>
    </PageContainer>
  );
}

function RegisterRow({ row }: { row: DataRoomRow }) {
  const link = row.documents.find((document) => document.externalUrl);

  return (
    <Tr>
      <Td>
        <span className="font-medium text-ink-strong">{row.item.label}</span>
        {row.item.critical ? (
          <span className="ml-2 text-2xs text-critical">Required</span>
        ) : null}
        {link?.externalUrl ? (
          <a
            href={link.externalUrl}
            rel="noreferrer noopener"
            target="_blank"
            className="mt-0.5 block text-2xs text-accent underline underline-offset-2"
          >
            Where it lives
          </a>
        ) : null}
      </Td>
      <Td>
        <Badge tone={DATA_ROOM_STATUS_TONE[row.status]} size="sm">
          {DATA_ROOM_STATUS_LABEL[row.status]}
        </Badge>
      </Td>
      <Td muted className="max-w-md">
        {row.item.purpose}
      </Td>
    </Tr>
  );
}
