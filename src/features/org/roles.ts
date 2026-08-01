import { MEMBER_ROLE, type MemberRole } from '@/contracts/domain';

/**
 * The four seats, described the way an owner would describe them — not the way
 * the RLS policy is written. The permission sentence under each one is the
 * literal effect of `er_can_write_org` / `er_is_org_admin`, so nothing here
 * over-promises.
 */

export interface RoleDescriptor {
  role: MemberRole;
  label: string;
  /** One line, for a select option or a table cell. */
  summary: string;
  /** What this seat can actually do. Shown when inviting. */
  permissions: string;
  /** True when the seat can change facts, documents and artifacts. */
  canWrite: boolean;
  /** True when the seat can invite, remove people and delete the business. */
  isAdmin: boolean;
}

export const ROLE_ORDER: readonly MemberRole[] = [
  MEMBER_ROLE.OWNER,
  MEMBER_ROLE.COLLABORATOR,
  MEMBER_ROLE.ADVISOR,
  MEMBER_ROLE.EMPLOYEE,
];

export const ROLE_DESCRIPTORS: Record<MemberRole, RoleDescriptor> = {
  owner: {
    role: MEMBER_ROLE.OWNER,
    label: 'Owner',
    summary: 'Runs the business and the account',
    permissions:
      'Can see and change everything, invite and remove people, share documents, and delete the business from Handover.',
    canWrite: true,
    isAdmin: true,
  },
  collaborator: {
    role: MEMBER_ROLE.COLLABORATOR,
    label: 'Collaborator',
    summary: 'A spouse, partner, or manager helping you get this done',
    permissions:
      'Can see everything and answer questions, upload documents and edit the write-ups. Cannot invite people or delete anything.',
    canWrite: true,
    isAdmin: false,
  },
  advisor: {
    role: MEMBER_ROLE.ADVISOR,
    label: 'Advisor',
    summary: 'Your CPA, attorney, or broker',
    permissions:
      'Can see everything and leave comments. Cannot change your answers, invite people, or share anything outside.',
    canWrite: false,
    isAdmin: false,
  },
  employee: {
    role: MEMBER_ROLE.EMPLOYEE,
    label: 'Employee',
    summary: 'Single-section contributor access is temporarily paused',
    permissions:
      'Cannot open business data while Handover finishes enforcing single-section access in the database. New employee invitations are unavailable.',
    canWrite: false,
    isAdmin: false,
  },
};

export function roleLabel(role: MemberRole | string): string {
  return (
    ROLE_DESCRIPTORS[role as MemberRole]?.label ??
    'Unknown role'
  );
}

export function isAdminRole(role: MemberRole | string): boolean {
  return ROLE_DESCRIPTORS[role as MemberRole]?.isAdmin ?? false;
}

export function canWriteRole(role: MemberRole | string): boolean {
  return ROLE_DESCRIPTORS[role as MemberRole]?.canWrite ?? false;
}

export const ROLE_SELECT_OPTIONS = ROLE_ORDER.map((role) => ({
  value: role,
  label: `${ROLE_DESCRIPTORS[role].label} — ${ROLE_DESCRIPTORS[role].summary}`,
}));
