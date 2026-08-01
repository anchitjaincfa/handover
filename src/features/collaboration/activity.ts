import 'server-only';

import type { Json } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';

import type { OrgPerson } from './comment-model';
import { listOrgPeople } from './comments';

/**
 * The activity feed is a READ of `er_event`. Nothing in this module writes —
 * appends go through `appendEvent` / `er_append_event` only.
 */

export const ACTIVITY_CATEGORIES = [
  'all',
  'interview',
  'work',
  'documents',
  'people',
  'money',
  'sharing',
] as const;

export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

export const ACTIVITY_CATEGORY_LABEL: Record<ActivityCategory, string> = {
  all: 'Everything',
  interview: 'Interview and answers',
  work: 'Work items',
  documents: 'Documents and artifacts',
  people: 'People and access',
  money: 'Financials',
  sharing: 'Sharing',
};

/** Which `er_event.event_type` prefixes belong to each filter. */
const CATEGORY_PREFIXES: Record<
  Exclude<ActivityCategory, 'all'>,
  readonly string[]
> = {
  interview: ['session', 'turn', 'entity', 'conflict', 'fact', 'analysis'],
  work: ['work_item', 'comment'],
  documents: ['document', 'artifact'],
  people: ['member', 'invite', 'advisor', 'org'],
  money: ['financial', 'addback', 'debt', 'valuation'],
  sharing: ['share_link', 'share'],
};

export const ACTIVITY_WINDOWS = ['7d', '30d', '90d', 'all'] as const;
export type ActivityWindow = (typeof ACTIVITY_WINDOWS)[number];

export const ACTIVITY_WINDOW_LABEL: Record<ActivityWindow, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  all: 'All time',
};

const WINDOW_DAYS: Record<ActivityWindow, number | null> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  all: null,
};

export interface ActivityEntry {
  id: string;
  eventType: string;
  category: Exclude<ActivityCategory, 'all'> | 'other';
  title: string;
  detail: string | null;
  actorName: string;
  actorUserId: string | null;
  occurredAt: string;
  subjectType: string | null;
  subjectId: string | null;
  tone: 'neutral' | 'positive' | 'caution' | 'critical' | 'info';
}

export interface ActivityFilters {
  category: ActivityCategory;
  window: ActivityWindow;
  actorUserId: string | null;
}

export interface ActivityPage {
  entries: ActivityEntry[];
  people: OrgPerson[];
  totalShown: number;
  truncated: boolean;
  filters: ActivityFilters;
}

export function parseActivityFilters(
  params: Record<string, string | string[] | undefined>,
): ActivityFilters {
  const read = (key: string): string | null => {
    const value = params[key];
    if (Array.isArray(value)) return value[0] ?? null;
    return value ?? null;
  };

  const category = read('category');
  const window = read('window');
  const actor = read('actor');

  return {
    category: (ACTIVITY_CATEGORIES as readonly string[]).includes(
      category ?? '',
    )
      ? (category as ActivityCategory)
      : 'all',
    window: (ACTIVITY_WINDOWS as readonly string[]).includes(window ?? '')
      ? (window as ActivityWindow)
      : '30d',
    actorUserId: actor && actor !== 'all' ? actor : null,
  };
}

function categoryOf(
  eventType: string,
): Exclude<ActivityCategory, 'all'> | 'other' {
  const prefix = eventType.split('.')[0];

  for (const [category, prefixes] of Object.entries(CATEGORY_PREFIXES)) {
    if (prefixes.includes(prefix)) {
      return category as Exclude<ActivityCategory, 'all'>;
    }
  }

  return 'other';
}

/**
 * Plain-language titles. Written for the owner: "Ray marked a job done", not
 * "work_item.completed". Anything unmapped falls back to a readable form of
 * the event type rather than being hidden.
 */
const EVENT_TITLE: Record<string, string> = {
  'org.created': 'Workspace created',
  'org.updated': 'Workspace settings changed',
  'member.joined': 'Someone joined the workspace',
  'member.role_changed': 'A member’s role changed',
  'member.scope_assigned': 'A team member was given a section to fill in',
  'member.scope_cleared': 'A team member’s section assignment was removed',
  'invite.created': 'An invitation was created',
  'invite.accepted': 'An invitation was accepted',
  'invite.revoked': 'An invitation was revoked',
  'advisor.invite_created': 'A client connection link was created',
  'advisor.client_linked': 'An advisor was connected to this business',
  'advisor.branding_updated': 'Advisor branding was updated',
  'session.started': 'An interview sitting started',
  'session.completed': 'An interview sitting finished',
  'session.paused': 'An interview sitting was paused',
  'entity.created': 'A person, customer or process was added',
  'document.requested': 'A document was added to the diligence list',
  'document.updated': 'A document on the diligence list changed',
  'artifact.created': 'A document was generated',
  'artifact.version_created': 'A new version of a document was saved',
  'artifact.approved': 'A document was approved',
  'work_item.created': 'A job was added to the plan',
  'work_item.updated': 'A job was updated',
  'work_item.assigned': 'A job was assigned',
  'work_item.completed': 'A job was completed',
  'work_item.reopened': 'A completed job was reopened',
  'work_item.dismissed': 'A job was set aside',
  'work_item.bulk_updated': 'Several jobs were updated at once',
  'comment.created': 'A comment was added',
  'comment.resolved': 'A comment thread was resolved',
  'comment.reopened': 'A comment thread was reopened',
  'comment.mentioned': 'Someone was mentioned in a comment',
  'financial.period_imported': 'Monthly financials were imported',
  'addback.created': 'An add-back was recorded',
  'addback.reviewed': 'An add-back was reviewed',
  'valuation.created': 'A valuation was recalculated',
  'share_link.created': 'A share link was created',
  'share_link.revoked': 'A share link was revoked',
  'share_link.accessed': 'A share link was opened',
  'share_link.denied': 'A share link was refused',
};

const EVENT_TONE: Record<string, ActivityEntry['tone']> = {
  'work_item.completed': 'positive',
  'artifact.approved': 'positive',
  'invite.accepted': 'positive',
  'comment.resolved': 'positive',
  'work_item.dismissed': 'caution',
  'work_item.reopened': 'caution',
  'share_link.denied': 'critical',
  'share_link.revoked': 'caution',
  'invite.revoked': 'caution',
};

function titleFor(eventType: string): string {
  const known = EVENT_TITLE[eventType];
  if (known) return known;

  const [, ...rest] = eventType.split('.');
  const tail = rest.join(' ').replace(/_/g, ' ');
  return tail ? tail.charAt(0).toUpperCase() + tail.slice(1) : eventType;
}

function detailFor(payload: Json): string | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null;
  }

  const record = payload as Record<string, Json>;
  const candidates = ['title', 'name', 'summary', 'label', 'status'];

  for (const key of candidates) {
    const value = record[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }

  const mentioned = record.mentioned;
  if (Array.isArray(mentioned) && mentioned.length > 0) {
    return `Mentioned: ${mentioned.filter((v) => typeof v === 'string').join(', ')}`;
  }

  const count = record.count;
  if (typeof count === 'number') {
    return `${count} item${count === 1 ? '' : 's'}`;
  }

  return null;
}

const PAGE_LIMIT = 120;

export async function loadActivity(
  orgId: string,
  filters: ActivityFilters,
): Promise<ActivityPage> {
  const supabase = await createClient();
  const people = await listOrgPeople(orgId);

  let query = supabase
    .from('er_event')
    .select(
      'id, event_type, actor_user_id, subject_type, subject_id, payload, occurred_at',
    )
    .eq('org_id', orgId)
    .order('occurred_at', { ascending: false })
    .limit(PAGE_LIMIT + 1);

  const days = WINDOW_DAYS[filters.window];
  if (days !== null) {
    const since = new Date(Date.now() - days * 86_400_000).toISOString();
    query = query.gte('occurred_at', since);
  }

  if (filters.actorUserId) {
    query = query.eq('actor_user_id', filters.actorUserId);
  }

  const { data } = await query;

  const nameFor = (userId: string | null): string => {
    if (!userId) return 'Handover';
    return (
      people.find((person) => person.userId === userId)?.displayName ??
      'A member who has since left'
    );
  };

  let entries: ActivityEntry[] = (data ?? []).map((row) => ({
    id: row.id,
    eventType: row.event_type,
    category: categoryOf(row.event_type),
    title: titleFor(row.event_type),
    detail: detailFor(row.payload),
    actorName: nameFor(row.actor_user_id),
    actorUserId: row.actor_user_id,
    occurredAt: row.occurred_at,
    subjectType: row.subject_type,
    subjectId: row.subject_id,
    tone: EVENT_TONE[row.event_type] ?? 'neutral',
  }));

  if (filters.category !== 'all') {
    entries = entries.filter((entry) => entry.category === filters.category);
  }

  const truncated = entries.length > PAGE_LIMIT;

  return {
    entries: entries.slice(0, PAGE_LIMIT),
    people,
    totalShown: Math.min(entries.length, PAGE_LIMIT),
    truncated,
    filters,
  };
}

/** Most recent event timestamp for an org. Used by the advisor portfolio. */
export async function lastActivityAt(
  orgIds: readonly string[],
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (orgIds.length === 0) return out;

  const supabase = await createClient();

  const { data } = await supabase
    .from('er_event')
    .select('org_id, occurred_at')
    .in('org_id', [...orgIds])
    .order('occurred_at', { ascending: false })
    .limit(2000);

  for (const row of data ?? []) {
    if (!out[row.org_id]) out[row.org_id] = row.occurred_at;
  }

  return out;
}
