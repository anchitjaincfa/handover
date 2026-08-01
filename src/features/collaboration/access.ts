import 'server-only';

import { cookies } from 'next/headers';

import type { MemberRole, OrgKind } from '@/contracts/domain';
import type { Json } from '@/contracts/database';
import { createClient, getVerifiedClaims } from '@/lib/supabase/server';

import {
  isContributableDomain,
  type KnowledgeDomain,
} from './domains';

/**
 * Who is asking, which organization they are looking at, and what the database
 * will actually let them do.
 *
 * IMPORTANT — this is a *query-layer* guard, not decoration. `er_can_read_org`
 * grants every member of an org SELECT on every `er_*` table for that org,
 * including `employee`. Row-level security therefore does NOT scope an employee
 * to one domain; this module and the queries that call it are the only thing
 * that does. Never render an owner figure without going through
 * `assertOwnerFinancialAccess` or `context.canSeeMoney`.
 */

/** Cookie the org switcher is expected to set. Falls back gracefully. */
export const ACTIVE_ORG_COOKIE = 'handover.org';

export interface OrgSummary {
  id: string;
  slug: string;
  name: string;
  kind: OrgKind;
  isDemo: boolean;
  settings: Record<string, unknown>;
  updatedAt: string;
}

export interface MembershipSummary {
  org: OrgSummary;
  role: MemberRole;
  displayName: string | null;
}

export interface WorkspaceContext {
  userId: string;
  email: string | null;
  org: OrgSummary;
  role: MemberRole;
  memberships: readonly MembershipSummary[];
  /** Set only for `employee`. `null` means nothing has been assigned yet. */
  employeeDomain: KnowledgeDomain | null;
  /** Mirrors `er_can_write_org` for a direct member. */
  canWrite: boolean;
  /** Mirrors `er_is_org_admin`. */
  isOwner: boolean;
  /**
   * False for `employee`. Gates every dollar figure: SDE, valuation, asking
   * price, work-item impact, and anyone's compensation.
   */
  canSeeMoney: boolean;
}

export type WorkspaceResolution =
  | { status: 'signed_out' }
  | { status: 'no_membership' }
  | { status: 'not_found'; memberships: readonly MembershipSummary[] }
  | { status: 'ok'; context: WorkspaceContext };

interface ResolveOptions {
  /** Explicit org, usually from a route param or `?org=`. */
  orgId?: string | null;
  /** Prefer a membership of this kind when nothing else selects one. */
  preferKind?: OrgKind;
}

function asRecord(value: Json | null | undefined): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function asMemberRole(value: string): MemberRole {
  switch (value) {
    case 'owner':
    case 'collaborator':
    case 'advisor':
    case 'employee':
      return value;
    default:
      // why: the column is a text CHECK constraint, so an unknown value can
      // only mean a migration added a role. Treat it as the least privileged.
      return 'employee';
  }
}

function asOrgKind(value: string): OrgKind {
  return value === 'advisor' ? 'advisor' : 'business';
}

/**
 * Reads the domain an `employee` is scoped to.
 *
 * Two places are checked, in order:
 *   `settings.employeeScopes[userId].domain`   — assigned after they joined
 *   `settings.employeeInviteScopes[email]`     — chosen when the link was made
 *
 * The email fallback exists because an invite is created before the invitee
 * has a user id, and an `employee` has no write access to `er_org`, so nothing
 * can promote the pending value on their behalf. The owner can confirm it from
 * the contributors page at any time.
 */
export function readEmployeeDomain(
  settings: Record<string, unknown>,
  userId: string,
  email?: string | null,
): KnowledgeDomain | null {
  const scopes = settings.employeeScopes;

  if (scopes && typeof scopes === 'object' && !Array.isArray(scopes)) {
    const entry = (scopes as Record<string, unknown>)[userId];
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      const domain = (entry as Record<string, unknown>).domain;
      if (isContributableDomain(domain)) return domain;
    }
  }

  if (!email) return null;

  const pending = settings.employeeInviteScopes;
  if (pending && typeof pending === 'object' && !Array.isArray(pending)) {
    const domain = (pending as Record<string, unknown>)[
      email.trim().toLowerCase()
    ];
    if (isContributableDomain(domain)) return domain;
  }

  return null;
}

/** Pending `email -> domain` assignments recorded on an organization. */
export function readPendingEmployeeScopes(
  settings: Record<string, unknown>,
): Record<string, KnowledgeDomain> {
  const out: Record<string, KnowledgeDomain> = {};
  const pending = settings.employeeInviteScopes;

  if (!pending || typeof pending !== 'object' || Array.isArray(pending)) {
    return out;
  }

  for (const [email, domain] of Object.entries(
    pending as Record<string, unknown>,
  )) {
    if (isContributableDomain(domain)) out[email] = domain;
  }

  return out;
}

export interface EmployeeScopeAssignment {
  userId: string;
  displayName: string | null;
  domain: KnowledgeDomain | null;
  assignedAt: string | null;
}

/** All employee scope assignments recorded on an organization. */
export function readEmployeeScopes(
  settings: Record<string, unknown>,
): Record<string, { domain: KnowledgeDomain | null; assignedAt: string | null }> {
  const out: Record<
    string,
    { domain: KnowledgeDomain | null; assignedAt: string | null }
  > = {};

  const scopes = settings.employeeScopes;
  if (!scopes || typeof scopes !== 'object' || Array.isArray(scopes)) return out;

  for (const [userId, raw] of Object.entries(
    scopes as Record<string, unknown>,
  )) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const entry = raw as Record<string, unknown>;
    out[userId] = {
      domain: isContributableDomain(entry.domain) ? entry.domain : null,
      assignedAt:
        typeof entry.assignedAt === 'string' ? entry.assignedAt : null,
    };
  }

  return out;
}

export async function resolveWorkspace(
  options: ResolveOptions = {},
): Promise<WorkspaceResolution> {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) return { status: 'signed_out' };

  const userId = String(claims.sub);
  const email = typeof claims.email === 'string' ? claims.email : null;

  const supabase = await createClient();

  const { data: memberRows } = await supabase
    .from('er_member')
    .select('org_id, role, display_name')
    .eq('user_id', userId);

  if (!memberRows || memberRows.length === 0) {
    return { status: 'no_membership' };
  }

  const { data: orgRows } = await supabase
    .from('er_org')
    .select('id, slug, name, kind, is_demo, settings, updated_at')
    .in(
      'id',
      memberRows.map((row) => row.org_id),
    );

  const orgById = new Map<string, OrgSummary>();
  for (const row of orgRows ?? []) {
    orgById.set(row.id, {
      id: row.id,
      slug: row.slug,
      name: row.name,
      kind: asOrgKind(row.kind),
      isDemo: row.is_demo,
      settings: asRecord(row.settings),
      updatedAt: row.updated_at,
    });
  }

  const memberships: MembershipSummary[] = [];
  for (const row of memberRows) {
    const org = orgById.get(row.org_id);
    if (!org) continue;
    memberships.push({
      org,
      role: asMemberRole(row.role),
      displayName: row.display_name,
    });
  }

  memberships.sort((a, b) => a.org.name.localeCompare(b.org.name));

  if (memberships.length === 0) return { status: 'no_membership' };

  const cookieStore = await cookies();
  const cookieOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value ?? null;

  const requestedId = options.orgId ?? null;

  let selected: MembershipSummary | undefined;

  if (requestedId) {
    // An explicit org is a hard requirement: never silently show another one.
    selected = memberships.find((m) => m.org.id === requestedId);
    if (!selected) return { status: 'not_found', memberships };
  } else {
    selected =
      (cookieOrgId
        ? memberships.find((m) => m.org.id === cookieOrgId)
        : undefined) ??
      (options.preferKind
        ? memberships.find((m) => m.org.kind === options.preferKind)
        : undefined) ??
      memberships[0];
  }

  if (!selected) {
    return { status: 'not_found', memberships };
  }

  const role = selected.role;
  const employeeDomain =
    role === 'employee'
      ? readEmployeeDomain(selected.org.settings, userId, email)
      : null;

  return {
    status: 'ok',
    context: {
      userId,
      email,
      org: selected.org,
      role,
      memberships,
      employeeDomain,
      canWrite: role === 'owner' || role === 'collaborator',
      isOwner: role === 'owner',
      canSeeMoney: role !== 'employee',
    },
  };
}

/**
 * Throws when a caller has reached a money figure it must not see. Use it at
 * the top of any query that selects `impact_low`, `impact_high`, an add-back,
 * a valuation, or compensation.
 */
export function assertOwnerFinancialAccess(context: WorkspaceContext): void {
  if (!context.canSeeMoney) {
    throw new Error(
      'Blocked: this view contains owner financial figures and the current member is scoped to a single domain.',
    );
  }
}

/** True when the member may open advisor-only or admin-only surfaces. */
export function isAdvisorWorkspace(context: WorkspaceContext): boolean {
  return context.org.kind === 'advisor';
}

/**
 * Staleness is derived on read — there is no cron and no service-role key.
 * Everything in the product that says "out of date" comes through here.
 */
export const STALE_AFTER_DAYS = 90;
export const AGING_AFTER_DAYS = 45;

export type Freshness = 'fresh' | 'aging' | 'stale' | 'unknown';

export interface FreshnessResult {
  state: Freshness;
  days: number | null;
  label: string;
}

export function freshnessFrom(
  updatedAt: string | null | undefined,
  now: Date = new Date(),
): FreshnessResult {
  if (!updatedAt) {
    return { state: 'unknown', days: null, label: 'Never updated' };
  }

  const then = new Date(updatedAt).getTime();
  if (Number.isNaN(then)) {
    return { state: 'unknown', days: null, label: 'Never updated' };
  }

  const days = Math.max(
    0,
    Math.floor((now.getTime() - then) / 86_400_000),
  );

  if (days >= STALE_AFTER_DAYS) {
    return { state: 'stale', days, label: `Out of date — ${days} days old` };
  }
  if (days >= AGING_AFTER_DAYS) {
    return { state: 'aging', days, label: `Ageing — ${days} days old` };
  }
  return { state: 'fresh', days, label: `Updated ${days} days ago` };
}

export function freshnessTone(
  state: Freshness,
): 'neutral' | 'positive' | 'caution' | 'critical' {
  if (state === 'fresh') return 'positive';
  if (state === 'aging') return 'caution';
  if (state === 'stale') return 'critical';
  return 'neutral';
}
