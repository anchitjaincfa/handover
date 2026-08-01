import 'server-only';

import { env } from '@/config/env';
import { createClient } from '@/lib/supabase/server';
import type { ErDemoReadResult } from '@/contracts/rpc';

/** The seeded demonstration organization. Defaults to `cascade-pest-control`. */
export const DEMO_ORG_SLUG = env.DEMO_ORG_SLUG;

/**
 * The only way the public demo reads anything.
 *
 * `anon` has zero table grants. A direct `from('er_fact')` would not error —
 * it would quietly return an empty array, and the demo would render a page of
 * dashes that looks like a bug in the product. Everything goes through the
 * `er_demo_read` SECURITY DEFINER RPC, which allow-lists columns.
 *
 * This never calls a model. The demo works with `AI_ENABLED=false`, which is
 * the default and the CI state.
 */

export interface DemoReadOutcome {
  payload: ErDemoReadResult | null;
  /** Set when the RPC failed or the org is not seeded. Rendered, not thrown. */
  problem: string | null;
}

export async function readDemoOrg(slug: string): Promise<DemoReadOutcome> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('er_demo_read', {
    p_slug: slug,
  });

  if (error) {
    return {
      payload: null,
      problem: `The demonstration data could not be loaded (${error.message}).`,
    };
  }

  if (!data) {
    return {
      payload: null,
      problem:
        'The demonstration business has not been seeded into this environment yet.',
    };
  }

  // why: the RPC is declared `Returns: Json` in the generated database types,
  // and the shape is frozen in `src/contracts/rpc.ts` as ErDemoReadResult.
  // There is no generated bridge between the two, so the contract type is
  // asserted here, in one place, rather than at every call site.
  const payload = data as unknown as ErDemoReadResult;

  if (!payload.org || typeof payload.org.id !== 'string') {
    return {
      payload: null,
      problem:
        'The demonstration business has not been seeded into this environment yet.',
    };
  }

  return { payload, problem: null };
}
