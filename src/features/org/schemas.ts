import { z } from 'zod';

import { MEMBER_ROLE, ORG_KIND } from '@/contracts/domain';

/**
 * Everything the organization screens accept. The slug rule matches the
 * database CHECK (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) so a bad value is refused with
 * a sentence rather than a Postgres error.
 */

export const orgNameSchema = z
  .string()
  .trim()
  .min(2, 'Give the business a name with at least two characters.')
  .max(120, 'That name is too long. Keep it under 120 characters.');

export const orgSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'The web address needs at least three characters.')
  .max(60, 'The web address is too long. Keep it under 60 characters.')
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Use lower-case letters, numbers and single hyphens. No spaces.',
  );

export const orgKindSchema = z.enum([ORG_KIND.BUSINESS, ORG_KIND.ADVISOR]);

export const memberRoleSchema = z.enum([
  MEMBER_ROLE.OWNER,
  MEMBER_ROLE.COLLABORATOR,
  MEMBER_ROLE.ADVISOR,
  MEMBER_ROLE.EMPLOYEE,
]);

export const createOrgSchema = z.object({
  name: orgNameSchema,
  slug: orgSlugSchema.optional(),
  kind: orgKindSchema.default(ORG_KIND.BUSINESS),
});

export type CreateOrgInput = z.infer<typeof createOrgSchema>;

export const updateOrgSchema = z.object({
  orgId: z.uuid('That organization id is not valid.'),
  name: orgNameSchema,
});

export const switchOrgSchema = z.object({
  orgId: z.uuid('That organization id is not valid.'),
});

export const inviteSchema = z.object({
  orgId: z.uuid('That organization id is not valid.'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter the email address to invite.')
    .max(254, 'That email address is too long.')
    .toLowerCase()
    .pipe(z.email('That does not look like an email address.')),
  role: memberRoleSchema.refine(
    (role) => role !== MEMBER_ROLE.EMPLOYEE,
    'Employee contributor invitations are temporarily unavailable.',
  ),
  /** Days until the link stops working. Kept short on purpose. */
  expiresInDays: z.coerce
    .number()
    .int('Choose a whole number of days.')
    .min(1, 'An invitation has to last at least one day.')
    .max(30, 'Invitations cannot last longer than 30 days.')
    .default(7),
});

export type InviteInput = z.infer<typeof inviteSchema>;

export const revokeInviteSchema = z.object({
  orgId: z.uuid(),
  inviteId: z.uuid(),
});

export const memberRoleChangeSchema = z.object({
  orgId: z.uuid(),
  userId: z.uuid(),
  role: memberRoleSchema.refine(
    (role) => role !== MEMBER_ROLE.EMPLOYEE,
    'Employee contributor access is temporarily unavailable.',
  ),
});

export const removeMemberSchema = z.object({
  orgId: z.uuid(),
  userId: z.uuid(),
});

export const acceptInviteSchema = z.object({
  token: z
    .string()
    .trim()
    .min(16, 'That invitation link is incomplete.')
    .max(256, 'That invitation link is not valid.')
    .regex(/^[a-f0-9]+$/i, 'That invitation link is not valid.'),
});

export const exportRequestSchema = z.object({
  orgId: z.uuid(),
  /** What the person wants the copy for. Recorded with the request. */
  reason: z.string().trim().max(500).optional(),
});

export const deleteOrgSchema = z.object({
  orgId: z.uuid(),
  /** Must match the organization name exactly. Checked server-side too. */
  confirmation: z.string().trim().min(1, 'Type the name to confirm.'),
});

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(120, 'That name is too long.')
    .optional(),
});

/** Turn a business name into a usable, unique-ish web address. */
export function slugFromName(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');

  const stem = base.length >= 3 ? base : 'business';
  const suffix = Math.random().toString(36).slice(2, 7);

  return `${stem}-${suffix}`;
}
