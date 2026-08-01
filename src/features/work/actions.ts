'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import type { WorkItemStatus } from '@/contracts/domain';
import type { TablesUpdate } from '@/contracts/database';
import { createClient } from '@/lib/supabase/server';
import {
  EVENT_TYPE,
  appendEvent,
  resolveWorkspace,
  type WorkspaceContext,
} from '@/features/collaboration';

import { DATA_ROOM_BY_KEY } from './data-room-catalog';

export interface WorkActionResult {
  ok: boolean;
  message: string | null;
}

export const IDLE_WORK_RESULT: WorkActionResult = {
  ok: false,
  message: null,
};

const statusSchema = z.enum([
  'open',
  'in_progress',
  'blocked',
  'done',
  'dismissed',
]);

const horizonSchema = z.enum(['90d', '6mo', '12mo']);
const effortSchema = z.enum(['small', 'medium', 'large']);

function field(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

/**
 * Every mutation in this feature starts here. `employee` never passes: the
 * database refuses the write through `er_can_write_org`, and refusing in the
 * action as well means the UI can say something useful instead of showing a
 * Postgres error.
 */
async function requireWriter(
  orgId: string,
): Promise<WorkspaceContext | null> {
  const resolution = await resolveWorkspace({ orgId });
  if (resolution.status !== 'ok') return null;
  if (!resolution.context.canWrite) return null;
  return resolution.context;
}

// ---------------------------------------------------------------------------
// Single item
// ---------------------------------------------------------------------------

const updateSchema = z.object({
  orgId: z.string().uuid(),
  workItemId: z.string().uuid(),
  path: z.string().startsWith('/'),
  status: statusSchema.nullable(),
  assignee: z.string().nullable(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  horizon: horizonSchema.nullable(),
});

export async function updateWorkItem(formData: FormData): Promise<void> {
  const parsed = updateSchema.safeParse({
    orgId: field(formData, 'orgId'),
    workItemId: field(formData, 'workItemId'),
    path: field(formData, 'path'),
    status: field(formData, 'status'),
    assignee: field(formData, 'assignee'),
    dueDate: field(formData, 'dueDate'),
    horizon: field(formData, 'horizon'),
  });

  if (!parsed.success) return;

  const input = parsed.data;
  const context = await requireWriter(input.orgId);
  if (!context) return;

  const now = new Date().toISOString();
  const patch: TablesUpdate<'er_work_item'> = { updated_at: now };

  if (input.status) {
    patch.status = input.status;
    patch.completed_at = input.status === 'done' ? now : null;
  }

  if (formData.has('assignee')) {
    patch.assignee_user_id =
      input.assignee && input.assignee !== 'unassigned'
        ? input.assignee
        : null;
  }

  if (formData.has('dueDate')) {
    patch.due_date = input.dueDate;
  }

  if (formData.has('horizon')) {
    patch.horizon = input.horizon;
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('er_work_item')
    .update(patch)
    .eq('org_id', input.orgId)
    .eq('id', input.workItemId)
    .select('title, status')
    .maybeSingle();

  if (error || !data) return;

  await appendEvent({
    orgId: input.orgId,
    type: eventForStatus(input.status),
    subjectType: 'work_item',
    subjectId: input.workItemId,
    payload: { title: data.title, status: data.status },
  });

  revalidatePath(input.path);
}

function eventForStatus(status: WorkItemStatus | null) {
  if (status === 'done') return EVENT_TYPE.WORK_ITEM_COMPLETED;
  if (status === 'dismissed') return EVENT_TYPE.WORK_ITEM_DISMISSED;
  if (status === 'open') return EVENT_TYPE.WORK_ITEM_REOPENED;
  return EVENT_TYPE.WORK_ITEM_UPDATED;
}

// ---------------------------------------------------------------------------
// Bulk
// ---------------------------------------------------------------------------

const bulkSchema = z.object({
  orgId: z.string().uuid(),
  path: z.string().startsWith('/'),
  ids: z.array(z.string().uuid()).min(1).max(200),
  operation: z.enum(['status', 'assignee', 'horizon', 'due']),
  status: statusSchema.nullable(),
  assignee: z.string().nullable(),
  horizon: horizonSchema.nullable(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
});

export async function bulkUpdateWorkItems(
  _previous: WorkActionResult,
  formData: FormData,
): Promise<WorkActionResult> {
  const ids = formData
    .getAll('ids')
    .filter((value): value is string => typeof value === 'string');

  const parsed = bulkSchema.safeParse({
    orgId: field(formData, 'orgId'),
    path: field(formData, 'path'),
    ids,
    operation: field(formData, 'operation'),
    status: field(formData, 'status'),
    assignee: field(formData, 'assignee'),
    horizon: field(formData, 'horizon'),
    dueDate: field(formData, 'dueDate'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: 'Pick at least one job and one change to make.',
    };
  }

  const input = parsed.data;
  const context = await requireWriter(input.orgId);

  if (!context) {
    return {
      ok: false,
      message: 'Your access is read-only, so these jobs cannot be changed.',
    };
  }

  const now = new Date().toISOString();
  const patch: TablesUpdate<'er_work_item'> = { updated_at: now };

  if (input.operation === 'status') {
    if (!input.status) {
      return { ok: false, message: 'Choose a status to set.' };
    }
    patch.status = input.status;
    patch.completed_at = input.status === 'done' ? now : null;
  }

  if (input.operation === 'assignee') {
    patch.assignee_user_id =
      input.assignee && input.assignee !== 'unassigned'
        ? input.assignee
        : null;
  }

  if (input.operation === 'horizon') {
    patch.horizon = input.horizon;
  }

  if (input.operation === 'due') {
    patch.due_date = input.dueDate;
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('er_work_item')
    .update(patch)
    .eq('org_id', input.orgId)
    .in('id', input.ids)
    .select('id');

  if (error) {
    return {
      ok: false,
      message: 'Nothing was changed. Try again in a moment.',
    };
  }

  const changed = data?.length ?? 0;

  await appendEvent({
    orgId: input.orgId,
    type: EVENT_TYPE.WORK_ITEM_BULK_UPDATED,
    subjectType: 'work_item',
    payload: { count: changed, title: `${changed} jobs updated` },
  });

  revalidatePath(input.path);

  return {
    ok: true,
    message: `${changed} ${changed === 1 ? 'job' : 'jobs'} updated.`,
  };
}

// ---------------------------------------------------------------------------
// Creating work
// ---------------------------------------------------------------------------

const createSchema = z.object({
  orgId: z.string().uuid(),
  path: z.string().startsWith('/'),
  title: z.string().trim().min(3).max(300),
  description: z.string().trim().max(4000).nullable(),
  workType: z.enum([
    'gap',
    'cleanup',
    'data_room',
    'conflict',
    'refresh',
    'objection_fix',
  ]),
  priority: z.coerce.number().int().min(1).max(5),
  effort: effortSchema.nullable(),
  horizon: horizonSchema.nullable(),
  assignee: z.string().nullable(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
});

/**
 * A hand-written job. Note what is deliberately absent: `score_lift`,
 * `impact_low` and `impact_high` are not accepted from a form. Only the
 * projections may set them, so a typed-in guess can never masquerade as a
 * traceable figure.
 */
export async function createWorkItem(
  _previous: WorkActionResult,
  formData: FormData,
): Promise<WorkActionResult> {
  const parsed = createSchema.safeParse({
    orgId: field(formData, 'orgId'),
    path: field(formData, 'path'),
    title: formData.get('title'),
    description: field(formData, 'description'),
    workType: field(formData, 'workType'),
    priority: field(formData, 'priority') ?? '3',
    effort: field(formData, 'effort'),
    horizon: field(formData, 'horizon'),
    assignee: field(formData, 'assignee'),
    dueDate: field(formData, 'dueDate'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: 'Give the job a title of at least three characters.',
    };
  }

  const input = parsed.data;
  const context = await requireWriter(input.orgId);

  if (!context) {
    return {
      ok: false,
      message: 'Your access is read-only, so you cannot add jobs.',
    };
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('er_work_item')
    .insert({
      org_id: input.orgId,
      work_type: input.workType,
      title: input.title,
      description: input.description,
      priority: input.priority,
      effort: input.effort,
      horizon: input.horizon,
      assignee_user_id:
        input.assignee && input.assignee !== 'unassigned'
          ? input.assignee
          : null,
      due_date: input.dueDate,
      status: 'open',
    })
    .select('id')
    .single();

  if (error || !data) {
    return { ok: false, message: 'That job did not save. Try again.' };
  }

  await appendEvent({
    orgId: input.orgId,
    type: EVENT_TYPE.WORK_ITEM_CREATED,
    subjectType: 'work_item',
    subjectId: data.id,
    payload: { title: input.title },
  });

  revalidatePath(input.path);

  return { ok: true, message: 'Added to the plan.' };
}

const promoteSchema = z.object({
  orgId: z.string().uuid(),
  path: z.string().startsWith('/'),
  requirementId: z.string().uuid(),
  title: z.string().trim().min(3).max(300),
  importance: z.coerce.number().int().min(1).max(5),
});

/**
 * Turns an unsatisfied coverage requirement into a tracked job. Severity comes
 * straight from the requirement's stored importance, inverted so 5 becomes
 * priority 1 — no judgement is added here.
 */
export async function trackGapAsWorkItem(formData: FormData): Promise<void> {
  const parsed = promoteSchema.safeParse({
    orgId: field(formData, 'orgId'),
    path: field(formData, 'path'),
    requirementId: field(formData, 'requirementId'),
    title: formData.get('title'),
    importance: field(formData, 'importance') ?? '3',
  });

  if (!parsed.success) return;

  const input = parsed.data;
  const context = await requireWriter(input.orgId);
  if (!context) return;

  const supabase = await createClient();

  const { data: existing } = await supabase
    .from('er_work_item')
    .select('id')
    .eq('org_id', input.orgId)
    .eq('source_type', 'coverage_requirement')
    .eq('source_id', input.requirementId)
    .maybeSingle();

  if (existing) return;

  const { data, error } = await supabase
    .from('er_work_item')
    .insert({
      org_id: input.orgId,
      work_type: 'gap',
      title: input.title,
      description:
        'Buyer view: this question has no answer on file yet.\n\nFix: answer it in the interview, or record the document that answers it.',
      priority: 6 - input.importance,
      status: 'open',
      source_type: 'coverage_requirement',
      source_id: input.requirementId,
    })
    .select('id')
    .single();

  if (error || !data) return;

  await appendEvent({
    orgId: input.orgId,
    type: EVENT_TYPE.WORK_ITEM_CREATED,
    subjectType: 'work_item',
    subjectId: data.id,
    payload: { title: input.title },
  });

  revalidatePath(input.path);
}

// ---------------------------------------------------------------------------
// Data room
// ---------------------------------------------------------------------------

const dataRoomSchema = z.object({
  orgId: z.string().uuid(),
  path: z.string().startsWith('/'),
  checklistKey: z.string().min(1),
  status: z.enum(['missing', 'requested', 'listed', 'reviewed', 'verified']),
  externalUrl: z
    .string()
    .url()
    .max(2000)
    .nullable(),
  assignee: z.string().nullable(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
});

/**
 * Saves one row of the diligence checklist.
 *
 * Two records are touched: `er_document` holds what the document is, its
 * status and the link, and an `er_work_item` of type `data_room` holds the
 * owner and the due date, so a document request behaves like every other job
 * on the plan. Handover stores no files — only the link the owner supplies.
 */
export async function saveDataRoomRow(
  _previous: WorkActionResult,
  formData: FormData,
): Promise<WorkActionResult> {
  const parsed = dataRoomSchema.safeParse({
    orgId: field(formData, 'orgId'),
    path: field(formData, 'path'),
    checklistKey: field(formData, 'checklistKey'),
    status: field(formData, 'status') ?? 'missing',
    externalUrl: field(formData, 'externalUrl'),
    assignee: field(formData, 'assignee'),
    dueDate: field(formData, 'dueDate'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message:
        'Check the link — it needs to start with http:// or https:// — then save again.',
    };
  }

  const input = parsed.data;
  const catalog = DATA_ROOM_BY_KEY[input.checklistKey];

  if (!catalog) {
    return { ok: false, message: 'That checklist row is not recognised.' };
  }

  const context = await requireWriter(input.orgId);

  if (!context) {
    return {
      ok: false,
      message: 'Your access is read-only, so the checklist cannot be changed.',
    };
  }

  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data: existing } = await supabase
    .from('er_document')
    .select('id, metadata')
    .eq('org_id', input.orgId)
    .eq('document_type', catalog.documentType)
    .maybeSingle();

  let documentId = existing?.id ?? null;

  if (documentId) {
    const { error } = await supabase
      .from('er_document')
      .update({
        status: input.status,
        external_url: input.externalUrl,
        updated_at: now,
        metadata: { checklist_key: catalog.key },
      })
      .eq('org_id', input.orgId)
      .eq('id', documentId);

    if (error) {
      return { ok: false, message: 'That row did not save. Try again.' };
    }
  } else {
    const { data, error } = await supabase
      .from('er_document')
      .insert({
        org_id: input.orgId,
        name: catalog.name,
        document_type: catalog.documentType,
        status: input.status,
        disclosure_stage: catalog.stage,
        external_url: input.externalUrl,
        metadata: { checklist_key: catalog.key },
        created_by: context.userId,
      })
      .select('id')
      .single();

    if (error || !data) {
      return { ok: false, message: 'That row did not save. Try again.' };
    }

    documentId = data.id;
  }

  const wantsJob =
    input.assignee !== null || input.dueDate !== null;

  const { data: job } = await supabase
    .from('er_work_item')
    .select('id')
    .eq('org_id', input.orgId)
    .eq('work_type', 'data_room')
    .eq('source_id', documentId)
    .maybeSingle();

  const producedStatus =
    input.status === 'reviewed' || input.status === 'verified'
      ? 'done'
      : 'open';

  if (job) {
    await supabase
      .from('er_work_item')
      .update({
        assignee_user_id:
          input.assignee && input.assignee !== 'unassigned'
            ? input.assignee
            : null,
        due_date: input.dueDate,
        status: producedStatus,
        completed_at: producedStatus === 'done' ? now : null,
        updated_at: now,
      })
      .eq('org_id', input.orgId)
      .eq('id', job.id);
  } else if (wantsJob || producedStatus === 'done') {
    await supabase.from('er_work_item').insert({
      org_id: input.orgId,
      work_type: 'data_room',
      title: `Produce: ${catalog.name}`,
      description: `Buyer view: ${catalog.why}\n\nFix: put the document somewhere a buyer's accountant can open, and paste the link on the checklist. Handover does not store files.`,
      priority: catalog.lenderCritical ? 2 : 3,
      status: producedStatus,
      completed_at: producedStatus === 'done' ? now : null,
      assignee_user_id:
        input.assignee && input.assignee !== 'unassigned'
          ? input.assignee
          : null,
      due_date: input.dueDate,
      source_type: 'document',
      source_id: documentId,
    });
  }

  await appendEvent({
    orgId: input.orgId,
    type: existing ? EVENT_TYPE.DOCUMENT_UPDATED : EVENT_TYPE.DOCUMENT_REQUESTED,
    subjectType: 'document',
    subjectId: documentId,
    payload: { title: catalog.name, status: input.status },
  });

  revalidatePath(input.path);

  return { ok: true, message: `${catalog.name} saved.` };
}
