'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import type { Json } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';

import { resolveWorkspace } from './access';
import {
  CONTRIBUTABLE_DOMAINS,
  DOMAIN_DESCRIPTORS,
  type KnowledgeDomain,
} from './domains';
import { EVENT_TYPE, appendEvent } from './events';

export interface ContributorInviteResult {
  ok: boolean;
  message: string | null;
  /** Relative path the owner copies and sends themselves. Never emailed. */
  inviteUrl: string | null;
}

export const IDLE_CONTRIBUTOR_INVITE: ContributorInviteResult = {
  ok: false,
  message: null,
  inviteUrl: null,
};

const domainSchema = z.enum(
  CONTRIBUTABLE_DOMAINS as unknown as [KnowledgeDomain, ...KnowledgeDomain[]],
);

const inviteSchema = z.object({
  orgId: z.string().uuid(),
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
  domain: domainSchema,
  path: z.string().startsWith('/'),
});

function field(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function asSettings(value: Json | null | undefined): Record<string, Json> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const out: Record<string, Json> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) out[key] = entry;
    }
    return out;
  }
  return {};
}

function asObject(value: Json | undefined): Record<string, Json> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const out: Record<string, Json> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) out[key] = entry;
    }
    return out;
  }
  return {};
}

async function loadSettings(
  orgId: string,
): Promise<Record<string, Json> | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('er_org')
    .select('settings')
    .eq('id', orgId)
    .single();

  if (!data) return null;
  return asSettings(data.settings);
}

async function saveSettings(
  orgId: string,
  settings: Record<string, Json>,
): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('er_org')
    .update({ settings, updated_at: new Date().toISOString() })
    .eq('id', orgId);

  return !error;
}

/**
 * Creates an `employee` invitation scoped to one domain, and returns the link
 * for the owner to send themselves. Nothing is emailed from this product.
 */
export async function createContributorInvite(
  _previous: ContributorInviteResult,
  formData: FormData,
): Promise<ContributorInviteResult> {
  const parsed = inviteSchema.safeParse({
    orgId: field(formData, 'orgId'),
    email: field(formData, 'email'),
    domain: field(formData, 'domain'),
    path: field(formData, 'path'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message:
        'Enter a working email address and pick the section they should fill in.',
      inviteUrl: null,
    };
  }

  const input = parsed.data;
  const resolution = await resolveWorkspace({ orgId: input.orgId });

  if (resolution.status !== 'ok' || !resolution.context.isOwner) {
    return {
      ok: false,
      message: 'Only the owner of this business can invite a contributor.',
      inviteUrl: null,
    };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc('er_create_invite', {
    p_org_id: input.orgId,
    p_email: input.email,
    p_role: 'employee',
  });

  if (error || !data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      ok: false,
      message: 'That invitation could not be created. Try again in a moment.',
      inviteUrl: null,
    };
  }

  const token = (data as Record<string, Json>).token;
  if (typeof token !== 'string') {
    return {
      ok: false,
      message: 'That invitation could not be created. Try again in a moment.',
      inviteUrl: null,
    };
  }

  const settings = await loadSettings(input.orgId);
  if (settings) {
    const pending = asObject(settings.employeeInviteScopes);
    pending[input.email] = input.domain;
    settings.employeeInviteScopes = pending;
    await saveSettings(input.orgId, settings);
  }

  await appendEvent({
    orgId: input.orgId,
    type: EVENT_TYPE.MEMBER_SCOPE_ASSIGNED,
    subjectType: 'invite',
    payload: {
      email: input.email,
      domain: input.domain,
      title: `Invited to fill in ${DOMAIN_DESCRIPTORS[input.domain].label}`,
    },
  });

  revalidatePath(input.path);

  return {
    ok: true,
    message: `Link ready. Send it to ${input.email} yourself — Handover does not send email. They will see only "${DOMAIN_DESCRIPTORS[input.domain].label}" and nothing about your pay or your asking price.`,
    inviteUrl: `/invite/${token}`,
  };
}

const assignSchema = z.object({
  orgId: z.string().uuid(),
  userId: z.string().uuid(),
  domain: z.union([domainSchema, z.literal('')]),
  path: z.string().startsWith('/'),
});

/** Assigns, changes or clears the single domain an employee can see. */
export async function assignContributorDomain(
  formData: FormData,
): Promise<void> {
  const parsed = assignSchema.safeParse({
    orgId: field(formData, 'orgId'),
    userId: field(formData, 'userId'),
    domain: formData.get('domain') ?? '',
    path: field(formData, 'path'),
  });

  if (!parsed.success) return;

  const input = parsed.data;
  const resolution = await resolveWorkspace({ orgId: input.orgId });
  if (resolution.status !== 'ok' || !resolution.context.isOwner) return;

  const settings = await loadSettings(input.orgId);
  if (!settings) return;

  const scopes = asObject(settings.employeeScopes);

  if (input.domain === '') {
    delete scopes[input.userId];
  } else {
    scopes[input.userId] = {
      domain: input.domain,
      assignedAt: new Date().toISOString(),
      assignedBy: resolution.context.userId,
    };
  }

  settings.employeeScopes = scopes;

  const saved = await saveSettings(input.orgId, settings);
  if (!saved) return;

  await appendEvent({
    orgId: input.orgId,
    type:
      input.domain === ''
        ? EVENT_TYPE.MEMBER_SCOPE_CLEARED
        : EVENT_TYPE.MEMBER_SCOPE_ASSIGNED,
    subjectType: 'member',
    payload:
      input.domain === ''
        ? { title: 'Section assignment removed' }
        : {
            domain: input.domain,
            title: `Assigned ${DOMAIN_DESCRIPTORS[input.domain].label}`,
          },
  });

  revalidatePath(input.path);
}
