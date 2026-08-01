import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Select,
  TBody,
  THead,
  Table,
  TableEmptyRow,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { formatDate } from '@/lib/format';

import type { WorkspaceContext } from './access';
import {
  CONTRIBUTABLE_DOMAINS,
  DOMAIN_DESCRIPTORS,
  domainLabel,
} from './domains';
import { ContributorInviteForm } from './contributor-invite-form';
import { assignContributorDomain } from './employee-scope-actions';
import { loadContributorBoard } from './employee-scope';

/**
 * Owner-facing management of employee contribution links. Exported so the
 * members-and-invites page can mount it too — it does not have to live only on
 * the contributors route.
 */
export async function ContributorPanel({
  context,
  path,
}: {
  context: WorkspaceContext;
  path: string;
}) {
  if (!context.isOwner) {
    return (
      <Alert tone="info" title="Owner only">
        Contribution links let you bring in a member of your team without
        showing them your pay or your asking price. Only the owner of the
        business can create or change them.
      </Alert>
    );
  }

  const board = await loadContributorBoard(context);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Invite someone to fill in one section"
          description="Your operations lead can complete the parts they know best. They will never see your compensation, the add-backs, the valuation, or the price you are asking."
        />
        <CardBody>
          <ContributorInviteForm orgId={context.org.id} path={path} />
        </CardBody>
      </Card>

      <Card flush>
        <CardHeader
          title="Contributors"
          description="Everyone with a single-section login, and what they can see."
        />
        <Table caption="Contributors and their assigned section">
          <THead>
            <Tr>
              <Th>Person</Th>
              <Th>Section they can see</Th>
              <Th>Assigned</Th>
              <Th>Change</Th>
            </Tr>
          </THead>
          <TBody>
            {board.contributors.length === 0 ? (
              <TableEmptyRow colSpan={4}>
                Nobody has accepted a contribution link yet. Once they sign in,
                they appear here and you can change their section at any time.
              </TableEmptyRow>
            ) : (
              board.contributors.map((row) => (
                <Tr key={row.userId}>
                  <Td>
                    <span className="font-medium text-ink-strong">
                      {row.displayName}
                    </span>
                  </Td>
                  <Td>
                    {row.domain ? (
                      <Badge tone="info">{domainLabel(row.domain)}</Badge>
                    ) : (
                      <Badge tone="caution">Nothing assigned</Badge>
                    )}
                  </Td>
                  <Td muted nowrap>
                    {row.assignedAt
                      ? formatDate(row.assignedAt)
                      : formatDate(row.joinedAt)}
                  </Td>
                  <Td>
                    <form
                      action={assignContributorDomain}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="hidden"
                        name="orgId"
                        value={context.org.id}
                      />
                      <input type="hidden" name="userId" value={row.userId} />
                      <input type="hidden" name="path" value={path} />
                      <Select
                        name="domain"
                        size="sm"
                        aria-label={`Section for ${row.displayName}`}
                        defaultValue={row.domain ?? ''}
                        options={[
                          { value: '', label: 'No access to any section' },
                          ...CONTRIBUTABLE_DOMAINS.map((key) => ({
                            value: key,
                            label: DOMAIN_DESCRIPTORS[key].label,
                          })),
                        ]}
                      />
                      <Button type="submit" size="sm" variant="secondary">
                        Save
                      </Button>
                    </form>
                  </Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </Card>

      <Card flush>
        <CardHeader
          title="Links you have created but nobody has used yet"
          description="Handover never emails an invitation. If a link has gone unused, send it again yourself."
        />
        <Table caption="Outstanding contribution links">
          <THead>
            <Tr>
              <Th>Email</Th>
              <Th>Section</Th>
              <Th>Created</Th>
              <Th>Expires</Th>
            </Tr>
          </THead>
          <TBody>
            {board.pending.length === 0 ? (
              <TableEmptyRow colSpan={4}>
                No outstanding links. Create one above when you want help
                filling in a section.
              </TableEmptyRow>
            ) : (
              board.pending.map((row) => (
                <Tr key={row.inviteId}>
                  <Td>{row.email}</Td>
                  <Td>
                    {row.domain ? (
                      <Badge tone="info">{domainLabel(row.domain)}</Badge>
                    ) : (
                      <Badge tone="caution">Nothing assigned</Badge>
                    )}
                  </Td>
                  <Td muted nowrap>
                    {formatDate(row.createdAt)}
                  </Td>
                  <Td muted nowrap>
                    {formatDate(row.expiresAt)}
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

/** The banner an `employee` sees at the top of every page they can reach. */
export function EmployeeScopeBanner({
  context,
}: {
  context: WorkspaceContext;
}) {
  if (context.role !== 'employee') return null;

  if (!context.employeeDomain) {
    return (
      <Alert tone="caution" title="Nothing has been assigned to you yet">
        You have a contributor login for {context.org.name}, but the owner has
        not chosen which section you should fill in. Ask them to assign one.
      </Alert>
    );
  }

  const descriptor = DOMAIN_DESCRIPTORS[context.employeeDomain];

  return (
    <Alert tone="info" title={`You are helping with: ${descriptor.label}`}>
      {descriptor.purpose} Everything else in this business — the owner’s pay,
      the valuation, and the asking price — is hidden from your login.
    </Alert>
  );
}
