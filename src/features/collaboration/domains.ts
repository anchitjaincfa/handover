/**
 * The 14 knowledge domains, mirrored from `docs/taxonomy.md` Part 1 and the
 * `domain` column on `er_fact_definition` / `er_coverage_requirement`.
 *
 * This module is the single place that decides which domains an `employee`
 * contributor may be scoped to, and which ones are owner-only. It is imported
 * by the query layer, not just by components — see `access.ts`.
 */

export const KNOWLEDGE_DOMAINS = [
  'owner_dependency',
  'customers',
  'revenue_model',
  'seasonality',
  'financials',
  'people',
  'suppliers',
  'operations',
  'systems',
  'assets',
  'legal',
  'sales_marketing',
  'risks',
  'transition',
] as const;

export type KnowledgeDomain = (typeof KNOWLEDGE_DOMAINS)[number];

export interface DomainDescriptor {
  key: KnowledgeDomain;
  label: string;
  /** One sentence, written for the person who will be filling it in. */
  purpose: string;
  /**
   * `false` means the domain can hold the owner's pay, the asking price, or
   * the deal terms, so an employee contributor may never be scoped to it.
   */
  contributable: boolean;
}

export const DOMAIN_DESCRIPTORS: Record<KnowledgeDomain, DomainDescriptor> = {
  owner_dependency: {
    key: 'owner_dependency',
    label: 'What the owner does',
    purpose:
      'The jobs that only the owner does today, and how long each one takes.',
    contributable: true,
  },
  customers: {
    key: 'customers',
    label: 'Customers',
    purpose:
      'Who the accounts are, who they deal with, and what is written down.',
    contributable: true,
  },
  revenue_model: {
    key: 'revenue_model',
    label: 'How the money comes in',
    purpose:
      'Service lines, pricing, how much of the revenue repeats on its own.',
    contributable: true,
  },
  seasonality: {
    key: 'seasonality',
    label: 'Busy and slow seasons',
    purpose: 'The shape of the year, and what breaks in the slow months.',
    contributable: true,
  },
  financials: {
    key: 'financials',
    label: 'Financial statements',
    purpose:
      'Books, close process, add-backs, and the owner’s own compensation.',
    contributable: false,
  },
  people: {
    key: 'people',
    label: 'The team',
    purpose: 'Roster, roles, licences, and who is hard to replace.',
    contributable: false,
  },
  suppliers: {
    key: 'suppliers',
    label: 'Suppliers and vendors',
    purpose: 'Who supplies the business and what happens if one of them stops.',
    contributable: true,
  },
  operations: {
    key: 'operations',
    label: 'How the work gets done',
    purpose: 'Day-to-day process, written procedures, quality, and scheduling.',
    contributable: true,
  },
  systems: {
    key: 'systems',
    label: 'Software and systems',
    purpose:
      'What the business runs on, who owns each account, how access transfers.',
    contributable: true,
  },
  assets: {
    key: 'assets',
    label: 'Equipment and property',
    purpose: 'Vehicles, tools, premises, and what condition they are in.',
    contributable: true,
  },
  legal: {
    key: 'legal',
    label: 'Legal and compliance',
    purpose: 'Licences, insurance, contracts, and open matters.',
    contributable: false,
  },
  sales_marketing: {
    key: 'sales_marketing',
    label: 'Sales and marketing',
    purpose: 'Where new work comes from and who brings it in.',
    contributable: true,
  },
  risks: {
    key: 'risks',
    label: 'Risks',
    purpose: 'What could go wrong, and what is already in place for it.',
    contributable: true,
  },
  transition: {
    key: 'transition',
    label: 'The sale itself',
    purpose:
      'The owner’s plans, the price they want, and what they will accept.',
    contributable: false,
  },
};

export const CONTRIBUTABLE_DOMAINS: readonly KnowledgeDomain[] =
  KNOWLEDGE_DOMAINS.filter((key) => DOMAIN_DESCRIPTORS[key].contributable);

export function isKnowledgeDomain(value: unknown): value is KnowledgeDomain {
  return (
    typeof value === 'string' &&
    (KNOWLEDGE_DOMAINS as readonly string[]).includes(value)
  );
}

export function isContributableDomain(
  value: unknown,
): value is KnowledgeDomain {
  return isKnowledgeDomain(value) && DOMAIN_DESCRIPTORS[value].contributable;
}

export function domainLabel(value: string | null | undefined): string {
  if (isKnowledgeDomain(value)) return DOMAIN_DESCRIPTORS[value].label;
  return 'Unassigned';
}
