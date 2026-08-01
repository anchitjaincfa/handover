import type { PillarKey } from '@/contracts/projections';

/**
 * URL slugs for `/analysis/pillars/[pillar]`.
 *
 * The database keys are snake_case; a URL a 63-year-old might read aloud on
 * the phone to their accountant should not be.
 */
export const PILLAR_SLUG: Record<PillarKey, string> = {
  owner_dependency: 'owner-dependency',
  financial_hygiene: 'financial-hygiene',
  revenue_quality: 'revenue-quality',
  customer_concentration: 'customer-concentration',
  team_succession: 'team-succession',
  documentation: 'documentation',
  growth_story: 'growth-story',
  legal_cleanup: 'legal-cleanup',
};

const BY_SLUG = new Map<string, PillarKey>(
  (Object.entries(PILLAR_SLUG) as [PillarKey, string][]).map(
    ([key, slug]) => [slug, key],
  ),
);

export function pillarFromSlug(slug: string): PillarKey | null {
  return BY_SLUG.get(slug) ?? null;
}

export function pillarHref(pillar: PillarKey): string {
  return `/analysis/pillars/${PILLAR_SLUG[pillar]}`;
}

export const PILLAR_SLUGS = Object.values(PILLAR_SLUG);

/**
 * Pillars that have a dedicated screen of their own, so the generic pillar
 * page can point at the richer view instead of duplicating it.
 */
export const PILLAR_DEEP_LINK: Partial<Record<PillarKey, { href: string; label: string }>> = {
  owner_dependency: {
    href: '/analysis/owner-dependency',
    label: 'Open the owner-dependency map',
  },
  customer_concentration: {
    href: '/analysis/concentration',
    label: 'Open the customer concentration view',
  },
  revenue_quality: {
    href: '/analysis/seasonality',
    label: 'Open the seasonality calendar',
  },
  growth_story: {
    href: '/analysis/growth',
    label: 'Open the growth story',
  },
  financial_hygiene: {
    href: '/financials',
    label: 'Open the financial statements',
  },
};
