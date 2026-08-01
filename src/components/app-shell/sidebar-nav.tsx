'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import {
  NAV_GROUP_ORDER,
  NAV_ROUTES,
  ROUTE_GROUP_LABEL,
  isRouteActive,
  type RouteGroup,
  type RouteId,
} from '@/contracts/routes';
import { cx } from '@/components/ui';

import { NavIcon } from './nav-icon';

export interface SidebarNavProps {
  /**
   * Per-route trailing content, keyed by route id — usually a count of open
   * items. Server-rendered by the layout and passed down.
   */
  badges?: Partial<Record<RouteId, ReactNode>>;
  /** Route ids to omit, e.g. hide the advisor group for a business org. */
  hiddenRouteIds?: readonly RouteId[];
  /** Nav groups to omit entirely. */
  hiddenGroups?: readonly RouteGroup[];
  className?: string;
  /** Called after a link is followed — closes the mobile drawer. */
  onNavigate?: () => void;
}

/**
 * Primary navigation, generated entirely from `src/contracts/routes.ts`.
 * A worker who adds a route to the manifest with `nav: true` gets it here for
 * free; nothing about the shell needs editing.
 */
export function SidebarNav({
  badges,
  hiddenRouteIds = [],
  hiddenGroups = [],
  className,
  onNavigate,
}: SidebarNavProps) {
  const pathname = usePathname() ?? '/';
  const hiddenIds = new Set<string>(hiddenRouteIds);
  const hidden = new Set<string>(hiddenGroups);

  return (
    <nav aria-label="Primary" className={cx('space-y-6', className)}>
      {NAV_GROUP_ORDER.filter((group) => !hidden.has(group)).map((group) => {
        const routes = NAV_ROUTES.filter(
          (route) => route.group === group && !hiddenIds.has(route.id),
        );

        if (routes.length === 0) return null;

        return (
          <div key={group}>
            <h2 className="px-3 pb-1.5 text-2xs font-semibold tracking-wider text-ink-faint uppercase">
              {ROUTE_GROUP_LABEL[group]}
            </h2>

            <ul className="space-y-0.5">
              {routes.map((route) => {
                const active = isRouteActive(pathname, route.path);
                const badge = badges?.[route.id as RouteId];

                return (
                  <li key={route.id}>
                    <Link
                      href={route.path}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cx(
                        'group flex items-center gap-2.5 rounded-md px-3 py-1.5 text-sm transition-colors',
                        active
                          ? 'bg-accent-soft font-medium text-accent-ink'
                          : 'text-ink-muted hover:bg-surface-sunken hover:text-ink',
                      )}
                    >
                      <NavIcon
                        icon={route.icon}
                        className={active ? 'text-accent' : 'text-ink-faint'}
                      />
                      <span className="min-w-0 flex-1 truncate">{route.label}</span>
                      {badge}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
