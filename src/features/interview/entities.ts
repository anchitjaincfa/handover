import 'server-only';

import type { Db } from '@/features/interview/rpc';

/**
 * `er_commit_turn` refuses any observation or fact whose entity is not already
 * in the organization, so entity resolution happens here, before the commit.
 * The LLM never creates an entity: it proposes a stable `externalKey` and a
 * display name, and this module decides whether that is a new row.
 */

export interface EntityRef {
  entityId: string | null;
  externalKey: string | null;
  entityType: string;
  displayName: string;
}

const PRIMARY_BUSINESS_KEY = 'business:primary';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export function externalKeyFor(ref: EntityRef): string {
  if (ref.externalKey && ref.externalKey.trim().length > 0) {
    return ref.externalKey.trim().slice(0, 160);
  }

  return `${ref.entityType}:${slugify(ref.displayName) || 'unnamed'}`;
}

/**
 * Every organization has exactly one `business` entity. Requirement states,
 * roll-up facts and the interview agenda all hang off it.
 */
export async function ensureBusinessEntity(
  db: Db,
  orgId: string,
  orgName: string,
): Promise<string> {
  const existing = await db
    .from('er_entity')
    .select('id')
    .eq('org_id', orgId)
    .eq('entity_type', 'business')
    .eq('active', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing.error) throw new Error(existing.error.message);
  if (existing.data) return existing.data.id;

  const inserted = await db
    .from('er_entity')
    .upsert(
      {
        org_id: orgId,
        entity_type: 'business',
        name: orgName,
        external_key: PRIMARY_BUSINESS_KEY,
      },
      { onConflict: 'org_id,external_key' },
    )
    .select('id')
    .single();

  if (inserted.error) throw new Error(inserted.error.message);

  return inserted.data.id;
}

export interface ResolvedEntities {
  /** Keyed by the ref's external key, and additionally by any supplied id. */
  byKey: Map<string, string>;
  created: number;
}

/**
 * Resolve a batch of entity references to `er_entity.id`, creating rows for
 * genuinely new subjects. Unknown ids are dropped rather than trusted: the
 * client and the model both supply untrusted input.
 */
export async function resolveEntities(
  db: Db,
  orgId: string,
  refs: readonly EntityRef[],
): Promise<ResolvedEntities> {
  const byKey = new Map<string, string>();

  if (refs.length === 0) return { byKey, created: 0 };

  const { data: existing, error } = await db
    .from('er_entity')
    .select('id,external_key')
    .eq('org_id', orgId)
    .eq('active', true)
    .limit(2_000);

  if (error) throw new Error(error.message);

  const idSet = new Set<string>();
  const keyToId = new Map<string, string>();

  for (const row of existing ?? []) {
    idSet.add(row.id);
    if (row.external_key) keyToId.set(row.external_key, row.id);
  }

  const toCreate = new Map<string, EntityRef>();

  for (const ref of refs) {
    const key = externalKeyFor(ref);

    if (ref.entityId && idSet.has(ref.entityId)) {
      byKey.set(key, ref.entityId);
      byKey.set(ref.entityId, ref.entityId);
      continue;
    }

    const known = keyToId.get(key);

    if (known) {
      byKey.set(key, known);
      continue;
    }

    if (!toCreate.has(key)) toCreate.set(key, ref);
  }

  if (toCreate.size === 0) return { byKey, created: 0 };

  const { data: inserted, error: insertError } = await db
    .from('er_entity')
    .upsert(
      [...toCreate.entries()].map(([key, ref]) => ({
        org_id: orgId,
        entity_type: ref.entityType,
        name: ref.displayName.slice(0, 200),
        external_key: key,
      })),
      { onConflict: 'org_id,external_key' },
    )
    .select('id,external_key');

  if (insertError) throw new Error(insertError.message);

  for (const row of inserted ?? []) {
    if (row.external_key) byKey.set(row.external_key, row.id);
  }

  return { byKey, created: inserted?.length ?? 0 };
}
