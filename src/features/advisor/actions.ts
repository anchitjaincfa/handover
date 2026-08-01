'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import type { Json } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';
import {
  EVENT_TYPE,
  appendEvent,
  resolveWorkspace,
} from '@/features/collaboration';

export interface AdvisorActionResult {
  ok: boolean;
  message: string | null;
}

export const IDLE_ADVISOR_RESULT: AdvisorActionResult = {
  ok: false,
  message: null,
};

function field(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

const brandingSchema = z.object({
  advisorOrgId: z.string().uuid(),
  path: z.string().startsWith('/'),
  name: z.string().trim().min(1).max(160).nullable(),
  logoUrl: z.string().url().max(2000).nullable(),
});

/**
 * Advisor branding is stored on the advisor organization's `settings` and read
 * by the print routes. Only the owner of the advisor org can change it —
 * `er_org_update` is gated on `er_is_org_admin`.
 */
export async function saveAdvisorBranding(
  _previous: AdvisorActionResult,
  formData: FormData,
): Promise<AdvisorActionResult> {
  const parsed = brandingSchema.safeParse({
    advisorOrgId: field(formData, 'advisorOrgId'),
    path: field(formData, 'path'),
    name: field(formData, 'name'),
    logoUrl: field(formData, 'logoUrl'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message:
        'Check the logo address — it needs to be a full https:// link to an image file.',
    };
  }

  const input = parsed.data;
  const resolution = await resolveWorkspace({ orgId: input.advisorOrgId });

  if (resolution.status !== 'ok' || !resolution.context.isOwner) {
    return {
      ok: false,
      message: 'Only the owner of the advisory practice can change branding.',
    };
  }

  const supabase = await createClient();

  const { data: current } = await supabase
    .from('er_org')
    .select('settings')
    .eq('id', input.advisorOrgId)
    .single();

  const settings: Record<string, Json> = {};

  if (
    current?.settings &&
    typeof current.settings === 'object' &&
    !Array.isArray(current.settings)
  ) {
    for (const [key, value] of Object.entries(current.settings)) {
      if (value !== undefined) settings[key] = value;
    }
  }

  settings.advisorBranding = {
    name: input.name,
    logoUrl: input.logoUrl,
  };

  const { error } = await supabase
    .from('er_org')
    .update({ settings, updated_at: new Date().toISOString() })
    .eq('id', input.advisorOrgId);

  if (error) {
    return { ok: false, message: 'That did not save. Try again in a moment.' };
  }

  await appendEvent({
    orgId: input.advisorOrgId,
    type: EVENT_TYPE.ADVISOR_BRANDING_UPDATED,
    subjectType: 'org',
    subjectId: input.advisorOrgId,
    payload: { title: input.name ?? 'Branding cleared' },
  });

  revalidatePath(input.path);

  return {
    ok: true,
    message: 'Saved. Printed documents will carry this name and logo.',
  };
}

const connectSchema = z.object({
  advisorOrgId: z.string().uuid(),
  businessOrgId: z.string().uuid(),
  accessLevel: z.enum(['read', 'comment', 'edit']),
  path: z.string().startsWith('/'),
});

/**
 * The client — not the advisor — creates the link. `er_advisor_link_write`
 * requires `er_is_org_admin` on the BUSINESS org, so an advisor can never
 * attach themselves to a business. The invite flow is therefore a copyable
 * link the client opens and confirms.
 */
export async function connectAdvisor(
  _previous: AdvisorActionResult,
  formData: FormData,
): Promise<AdvisorActionResult> {
  const parsed = connectSchema.safeParse({
    advisorOrgId: field(formData, 'advisorOrgId'),
    businessOrgId: field(formData, 'businessOrgId'),
    accessLevel: field(formData, 'accessLevel') ?? 'read',
    path: field(formData, 'path'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: 'Choose which business this advisor should be able to see.',
    };
  }

  const input = parsed.data;
  const resolution = await resolveWorkspace({ orgId: input.businessOrgId });

  if (resolution.status !== 'ok' || !resolution.context.isOwner) {
    return {
      ok: false,
      message:
        'Only the owner of a business can give an advisor access to it.',
    };
  }

  const supabase = await createClient();

  const { data: existing } = await supabase
    .from('er_advisor_link')
    .select('id, status')
    .eq('org_id', input.businessOrgId)
    .eq('advisor_org_id', input.advisorOrgId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('er_advisor_link')
      .update({
        status: 'active',
        access_level: input.accessLevel,
        revoked_at: null,
      })
      .eq('org_id', input.businessOrgId)
      .eq('id', existing.id);

    if (error) {
      return { ok: false, message: 'That did not save. Try again.' };
    }
  } else {
    const { error } = await supabase.from('er_advisor_link').insert({
      org_id: input.businessOrgId,
      advisor_org_id: input.advisorOrgId,
      access_level: input.accessLevel,
      status: 'active',
      created_by: resolution.context.userId,
    });

    if (error) {
      return {
        ok: false,
        message:
          'That advisor could not be connected. Check the link they sent you and try again.',
      };
    }
  }

  await appendEvent({
    orgId: input.businessOrgId,
    type: EVENT_TYPE.ADVISOR_CLIENT_LINKED,
    subjectType: 'advisor',
    subjectId: input.advisorOrgId,
    payload: { title: 'Advisor connected', status: input.accessLevel },
  });

  revalidatePath(input.path);
  revalidatePath('/advisor');

  return {
    ok: true,
    message:
      'Connected. They can now see this business from their portfolio, at the access level you chose.',
  };
}

const revokeSchema = z.object({
  businessOrgId: z.string().uuid(),
  advisorOrgId: z.string().uuid(),
  path: z.string().startsWith('/'),
});

export async function revokeAdvisorLink(formData: FormData): Promise<void> {
  const parsed = revokeSchema.safeParse({
    businessOrgId: field(formData, 'businessOrgId'),
    advisorOrgId: field(formData, 'advisorOrgId'),
    path: field(formData, 'path'),
  });

  if (!parsed.success) return;

  const input = parsed.data;
  const resolution = await resolveWorkspace({ orgId: input.businessOrgId });
  if (resolution.status !== 'ok' || !resolution.context.isOwner) return;

  const supabase = await createClient();

  await supabase
    .from('er_advisor_link')
    .update({ status: 'revoked', revoked_at: new Date().toISOString() })
    .eq('org_id', input.businessOrgId)
    .eq('advisor_org_id', input.advisorOrgId);

  revalidatePath(input.path);
}

const inviteLogSchema = z.object({
  advisorOrgId: z.string().uuid(),
  label: z.string().trim().max(160).nullable(),
});

/**
 * Records that a client connection link was generated. There is no email and
 * no token: the link is simply the advisor org id, and the client's own
 * ownership of their business is what authorises the connection.
 */
export async function recordClientInvite(
  formData: FormData,
): Promise<void> {
  const parsed = inviteLogSchema.safeParse({
    advisorOrgId: field(formData, 'advisorOrgId'),
    label: field(formData, 'label'),
  });

  if (!parsed.success) return;

  const resolution = await resolveWorkspace({
    orgId: parsed.data.advisorOrgId,
  });

  if (resolution.status !== 'ok') return;

  await appendEvent({
    orgId: parsed.data.advisorOrgId,
    type: EVENT_TYPE.ADVISOR_INVITE_CREATED,
    subjectType: 'advisor',
    subjectId: parsed.data.advisorOrgId,
    payload: { title: parsed.data.label ?? 'Client connection link copied' },
  });
}
