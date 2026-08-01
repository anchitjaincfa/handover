/**
 * Taxonomy domains and the three interview arcs.
 *
 * `docs/taxonomy.md` Part 3: the owner experiences three conversations, the
 * data model has fourteen domains. This file is the mapping between them, plus
 * the prefix rule that puts a fact key in a domain.
 */

import type { InterviewArc } from '@/contracts/domain';

export const DOMAIN_LABEL: Record<string, string> = {
  owner_dependency: 'What depends on you',
  customers: 'Customers',
  revenue_model: 'What you sell',
  seasonality: 'Seasonality',
  financials: 'Financials',
  people: 'People',
  suppliers: 'Suppliers',
  operations: 'How the work gets done',
  systems: 'Systems',
  assets: 'Equipment and property',
  legal: 'Legal',
  sales_marketing: 'Where work comes from',
  risks: 'Risks',
  transition: 'The handover itself',
};

export const ARC_DOMAINS: Record<InterviewArc, readonly string[]> = {
  transferability: [
    'owner_dependency',
    'customers',
    'revenue_model',
    'people',
    'operations',
  ],
  diligence: [
    'financials',
    'suppliers',
    'systems',
    'assets',
    'legal',
    'seasonality',
  ],
  transaction: ['sales_marketing', 'risks', 'transition'],
};

const PREFIX_TO_DOMAIN: readonly (readonly [string, string])[] = [
  ['owner.', 'owner_dependency'],
  ['customers.', 'customers'],
  ['customer.', 'customers'],
  ['revenue.', 'revenue_model'],
  ['financials.', 'financials'],
  ['addback.', 'financials'],
  ['business.', 'financials'],
  ['employee.', 'people'],
  ['people.', 'people'],
  ['supplier.', 'suppliers'],
  ['ops.', 'operations'],
  ['system.', 'systems'],
  ['asset.', 'assets'],
  ['legal.', 'legal'],
  ['lease.', 'legal'],
  ['license.', 'legal'],
  ['insurance.', 'legal'],
  ['sales.', 'sales_marketing'],
  ['marketing.', 'sales_marketing'],
  ['initiative.', 'sales_marketing'],
  ['risk.', 'risks'],
  ['transition.', 'transition'],
  ['proceeds.', 'transition'],
];

/** The domain a taxonomy fact key belongs to, or `null` when unrecognised. */
export function domainForFactKey(key: string): string | null {
  for (const [prefix, domain] of PREFIX_TO_DOMAIN) {
    if (key.startsWith(prefix)) return domain;
  }
  return null;
}

export function arcForDomain(domain: string): InterviewArc | null {
  for (const arc of Object.keys(ARC_DOMAINS) as InterviewArc[]) {
    if (ARC_DOMAINS[arc].includes(domain)) return arc;
  }
  return null;
}
