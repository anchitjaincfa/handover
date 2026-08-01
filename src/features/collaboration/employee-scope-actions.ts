'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import type { Json } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';

import { resolveWorkspace } from './access';
import type { ContributorInviteResult } from './employee-scope-action-state';
import {
  CONTRIBUTABLE_DOMAINS,
  DOMAIN_DESCRIPTORS,
  type KnowledgeDomain,
} from './domains';
import { EVENT_TYPE, appendEvent } from './events';

const domainSchema = z.enum(
  CONTRIBUTABLE_DOMAINS as unknown as [KnowledgeDomain, ...KnowledgeDomain[]],
);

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
 * Employee contribution links fail closed until their single-domain scope is
 * enforced by database RPCs. Keep this server-side refusal even though the UI
 * does not render a form: a stale client must not be able to create a link.
 */
export async function createContributorInvite(
  _previous: ContributorInviteResult,
  _formData: FormData,
): Promise<ContributorInviteResult> {
  return {
    ok: false,
    message:
      'Contribution links are temporarily unavailable while Handover finishes enforcing single-section access in the database.',
    inviteUrl: null,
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
