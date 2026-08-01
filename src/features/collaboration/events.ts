import 'server-only';

import type { Json } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';

/**
 * `er_event` is append-only. Migration 0002 revoked INSERT from `authenticated`
 * and replaced it with the `er_append_event` SECURITY DEFINER function, which
 * stamps `actor_user_id` from `auth.uid()` and rejects anything outside the
 * allow-listed event-type prefixes. Never insert into `er_event` directly, and
 * never invent an event type that does not start with one of the prefixes in
 * `EVENT_TYPE` below.
 */

export const EVENT_TYPE = {
  WORK_ITEM_CREATED: 'work_item.created',
  WORK_ITEM_UPDATED: 'work_item.updated',
  WORK_ITEM_ASSIGNED: 'work_item.assigned',
  WORK_ITEM_COMPLETED: 'work_item.completed',
  WORK_ITEM_REOPENED: 'work_item.reopened',
  WORK_ITEM_DISMISSED: 'work_item.dismissed',
  WORK_ITEM_BULK_UPDATED: 'work_item.bulk_updated',

  COMMENT_CREATED: 'comment.created',
  COMMENT_RESOLVED: 'comment.resolved',
  COMMENT_REOPENED: 'comment.reopened',
  COMMENT_MENTIONED: 'comment.mentioned',

  DOCUMENT_REQUESTED: 'document.requested',
  DOCUMENT_UPDATED: 'document.updated',

  MEMBER_SCOPE_ASSIGNED: 'member.scope_assigned',
  MEMBER_SCOPE_CLEARED: 'member.scope_cleared',

  ADVISOR_INVITE_CREATED: 'advisor.invite_created',
  ADVISOR_CLIENT_LINKED: 'advisor.client_linked',
  ADVISOR_BRANDING_UPDATED: 'advisor.branding_updated',
} as const;

export type EventType = (typeof EVENT_TYPE)[keyof typeof EVENT_TYPE];

export interface AppendEventInput {
  orgId: string;
  type: EventType;
  subjectType?: string | null;
  subjectId?: string | null;
  payload?: Record<string, Json>;
}

interface RpcCapableClient {
  rpc(
    name: string,
    args: Record<string, unknown>,
  ): PromiseLike<{ error: { message: string } | null }>;
}

/**
 * Appends one audit event. Returns `false` when the write was refused rather
 * than throwing: a failed audit line must never roll back the user's actual
 * change, and the caller has already succeeded by the time we get here.
 */
export async function appendEvent(
  input: AppendEventInput,
): Promise<boolean> {
  const supabase = await createClient();

  // why: `er_append_event` exists in migration 0002 but is absent from the
  // generated `Database['public']['Functions']` map in src/contracts/database.ts
  // (a frozen, generated file). Casting to a minimal RPC surface is the only
  // way to call it without editing that contract. See INTEGRATION_NOTES.
  const rpc = supabase as unknown as RpcCapableClient;

  const { error } = await rpc.rpc('er_append_event', {
    p_org_id: input.orgId,
    p_event_type: input.type,
    p_subject_type: input.subjectType ?? null,
    p_subject_id: input.subjectId ?? null,
    p_payload: input.payload ?? {},
  });

  return !error;
}
