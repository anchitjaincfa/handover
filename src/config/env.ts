import 'server-only';

import { z } from 'zod';

const booleanFromEnv = z
  .enum(['true', 'false', '1', '0'])
  .default('false')
  .transform((value) => value === 'true' || value === '1');

const gatewayModelId = z
  .string()
  .regex(
    /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9._-]*$/,
    'Expected an AI Gateway model ID in provider/model format',
  );

const EnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  // Public values. These are intentionally publishable and are also consumed
  // directly by src/lib/supabase/browser.ts.
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),

  // Server-only feature configuration. Do not import this module from a
  // Client Component.
  AI_ENABLED: booleanFromEnv,
  BILLING_MODE: z.enum(['disabled', 'mock', 'stripe']).default('mock'),
  DEMO_ORG_SLUG: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .default('cascade-pest-control'),

  AI_INTERVIEW_MODEL: gatewayModelId.default(
    'anthropic/claude-sonnet-5',
  ),
  AI_ARTIFACT_MODEL: gatewayModelId.default(
    'anthropic/claude-opus-5',
  ),
});

export type ServerEnv = z.infer<typeof EnvSchema>;

export const env: ServerEnv = EnvSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  AI_ENABLED: process.env.AI_ENABLED,
  BILLING_MODE: process.env.BILLING_MODE,
  DEMO_ORG_SLUG: process.env.DEMO_ORG_SLUG,
  AI_INTERVIEW_MODEL: process.env.AI_INTERVIEW_MODEL,
  AI_ARTIFACT_MODEL: process.env.AI_ARTIFACT_MODEL,
});

/**
 * Public:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 *
 * Server-only:
 *   AI_ENABLED
 *   BILLING_MODE
 *   DEMO_ORG_SLUG
 *   AI_INTERVIEW_MODEL
 *   AI_ARTIFACT_MODEL
 *
 * Intentionally absent:
 *   ANTHROPIC_API_KEY
 *   AI_GATEWAY_API_KEY
 *
 * Gateway authentication is supplied through Vercel OIDC.
 */
