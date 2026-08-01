import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Stat,
  StatCell,
  StatGroup,
  TBody,
  THead,
  Table,
  Th,
  Tr,
} from '@/components/ui';
import type { OrgPerson } from '@/features/collaboration';
import { formatNumber } from '@/lib/format';

import {
  DATA_ROOM_SECTIONS,
  DATA_ROOM_SECTION_LABEL,
  type DataRoomSection,
} from './data-room-catalog';
import { DataRoomTableRow } from './data-room-row';
import type { DataRoomBoard } from './queries';

/**
 * The standard diligence checklist. Handover holds the list, the status, the
 * owner, the date and a link — never the file itself. That limitation is
 * stated on the page rather than dressed up as an upload button that does
 * nothing.
 */
export function DataRoomView({
  board,
  orgId,
  path,
  canWrite,
}: {
  board: DataRoomBoard;
  orgId: string;
  path: string;
  canWrite: boolean;
}) {
  if (board.rows.length === 0) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="No checklist rows are visible to you"
            description="The diligence checklist is scoped to the section you were assigned. Ask the owner if you were expecting to see more of it."
          />
        </CardBody>
      </Card>
    );
  }

  const people: readonly OrgPerson[] = board.people;

  return (
    <div className="space-y-6">
      <Alert tone="info" title="Handover does not store your files">
        This is a register, not a file cabinet. Put each document wherever it
        already lives — your drive, your accountant&rsquo;s portal, a state
        filing site — and paste the link here. That keeps the originals under
        your control and keeps nothing sensitive on our servers.
      </Alert>

      <StatGroup columns={3}>
        <StatCell>
          <Stat
            label="Produced and checked"
            value={`${formatNumber(board.produced)} of ${formatNumber(board.rows.length)}`}
            sub="Counted as done once someone has actually reviewed it."
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Still outstanding"
            value={formatNumber(board.outstanding)}
            tone={board.outstanding > 0 ? 'caution' : 'positive'}
            sub="Every one of these becomes a request during diligence."
          />
        </StatCell>
        <StatCell>
          <Stat
            label="A lender will block on"
            value={formatNumber(board.lenderCriticalOutstanding)}
            tone={board.lenderCriticalOutstanding > 0 ? 'critical' : 'positive'}
            sub="An SBA file does not move without these."
          />
        </StatCell>
      </StatGroup>

      {DATA_ROOM_SECTIONS.map((section) => {
        const rows = board.rows.filter((row) => row.catalog.section === section);
        if (rows.length === 0) return null;

        return (
          <SectionTable
            key={section}
            section={section}
            rows={rows}
            orgId={orgId}
            path={path}
            people={people}
            canWrite={canWrite}
          />
        );
      })}
    </div>
  );
}

function SectionTable({
  section,
  rows,
  orgId,
  path,
  people,
  canWrite,
}: {
  section: DataRoomSection;
  rows: DataRoomBoard['rows'];
  orgId: string;
  path: string;
  people: readonly OrgPerson[];
  canWrite: boolean;
}) {
  const done = rows.filter(
    (row) => row.status === 'reviewed' || row.status === 'verified',
  ).length;

  return (
    <Card flush>
      <CardHeader
        title={DATA_ROOM_SECTION_LABEL[section]}
        actions={
          <span className="text-xs text-ink-muted">
            {formatNumber(done)} of {formatNumber(rows.length)} done
          </span>
        }
      />
      <Table caption={`${DATA_ROOM_SECTION_LABEL[section]} documents`}>
        <THead>
          <Tr>
            <Th>Document</Th>
            {canWrite ? (
              <Th colSpan={4}>Status, owner, date and link</Th>
            ) : (
              <>
                <Th>Status</Th>
                <Th>Owner</Th>
                <Th>Due</Th>
                <Th>Link</Th>
              </>
            )}
          </Tr>
        </THead>
        <TBody>
          {rows.map((row) => (
            <DataRoomTableRow
              key={row.catalog.key}
              row={row}
              orgId={orgId}
              path={path}
              people={people}
              canWrite={canWrite}
            />
          ))}
        </TBody>
      </Table>
    </Card>
  );
}
