import Link from 'next/link';
import type { ReactNode } from 'react';

import type { RouteGroup, RouteId } from '@/contracts/routes';
import { cx } from '@/components/ui';

import { DemoBanner } from './demo-banner';
import { MobileNav } from './mobile-nav';
import { OrgSwitcher, type OrgSummary } from './org-switcher';
import { SidebarNav } from './sidebar-nav';
import { ThemeToggle } from './theme-toggle';
import { Wordmark } from './wordmark';

export interface AppShellProps {
  children: ReactNode;

  /** Organization in context. `null` renders the empty identity block. */
  org?: OrgSummary | null;
  /** SLOT — the org-switching control. See `OrgSwitcher`. */
  orgSwitcherAction?: ReactNode;

  /** Trailing content per nav route, keyed by route id (counts, dots). */
  navBadges?: Partial<Record<RouteId, ReactNode>>;
  hiddenRouteIds?: readonly RouteId[];
  hiddenGroups?: readonly RouteGroup[];

  /** Renders the demo banner above everything. */
  demo?: boolean;
  demoBusinessName?: string;

  /** SLOT — right side of the topbar: account menu, help, notifications. */
  topbarEnd?: ReactNode;
  /** SLOT — left of the topbar actions: a search field, breadcrumbs, status. */
  topbarStart?: ReactNode;

  /** Pinned above the page content, inside the scroll area. */
  banner?: ReactNode;

  className?: string;
}

/**
 * The authenticated application frame: a fixed sidebar from `lg` up, a drawer
 * below that, a thin topbar, and a scrolling main region.
 *
 * Everything in the sidebar comes from `src/contracts/routes.ts`. The shell
 * knows nothing about auth, membership, or data — the route-group layout that
 * renders it supplies the organization and the slots.
 *
 * The whole frame is `data-print` hidden, so any page prints as just its
 * content.
 */
export function AppShell({
  children,
  org = null,
  orgSwitcherAction,
  navBadges,
  hiddenRouteIds,
  hiddenGroups,
  demo = false,
  demoBusinessName,
  topbarEnd,
  topbarStart,
  banner,
  className,
}: AppShellProps) {
  const navProps = { badges: navBadges, hiddenRouteIds, hiddenGroups };
  const orgBlock = (
    <OrgSwitcher current={org} action={orgSwitcherAction} />
  );

  return (
    <div className={cx('min-h-dvh bg-canvas', className)}>
      <a
        href="#main"
        className="sr-only-focusable absolute top-2 left-2 z-50 rounded-md border border-line bg-surface px-3 py-2 text-sm"
      >
        Skip to content
      </a>

      {demo ? <DemoBanner businessName={demoBusinessName} /> : null}

      <div className="flex">
        {/* Sidebar — fixed, own scroll, hidden below lg. */}
        <aside
          data-app-shell="sidebar"
          className="sticky top-0 hidden h-dvh w-sidebar shrink-0 flex-col border-r border-line bg-surface lg:flex"
        >
          <div className="flex h-topbar shrink-0 items-center border-b border-line px-4">
            <Wordmark />
          </div>

          <div className="px-3 pt-3">{orgBlock}</div>

          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-4">
            <SidebarNav {...navProps} />
          </div>

          <div className="shrink-0 border-t border-line px-3 py-2.5">
            <ThemeToggle />
          </div>
        </aside>

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header
            data-app-shell="topbar"
            className="sticky top-0 z-30 flex h-topbar shrink-0 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur-none lg:px-8"
          >
            <MobileNav header={orgBlock} {...navProps} />

            <span className="lg:hidden">
              <Wordmark size="sm" />
            </span>

            <div className="min-w-0 flex-1">{topbarStart}</div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden lg:inline-flex">{topbarEnd}</span>
              <span className="lg:hidden">
                <ThemeToggle />
              </span>
            </div>
          </header>

          {banner}

          <main id="main" className="min-w-0 flex-1">
            {children}
          </main>

          <ShellFooter />
        </div>
      </div>
    </div>
  );
}

function ShellFooter() {
  return (
    <footer
      data-print="hide"
      className="border-t border-line px-5 py-5 text-2xs text-ink-faint lg:px-8"
    >
      <p className="measure">
        Handover produces an assessment and working documents from what you tell
        it. It is not an appraisal, a fairness opinion, or legal, tax, or
        accounting advice. Review the figures with your CPA, your attorney, and
        your deal advisor before you rely on them.
      </p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        <Link href="/legal/privacy" className="hover:text-ink-muted">
          Privacy
        </Link>
        <Link href="/legal/terms" className="hover:text-ink-muted">
          Terms
        </Link>
      </p>
    </footer>
  );
}

/**
 * The frame for public pages: same wordmark and theme control, no sidebar.
 */
export function PublicShell({
  children,
  end,
  demo = false,
  demoBusinessName,
  className,
}: {
  children: ReactNode;
  /** SLOT — right side of the header: sign-in, pricing, etc. */
  end?: ReactNode;
  demo?: boolean;
  demoBusinessName?: string;
  className?: string;
}) {
  return (
    <div className={cx('flex min-h-dvh flex-col bg-canvas', className)}>
      <a
        href="#main"
        className="sr-only-focusable absolute top-2 left-2 z-50 rounded-md border border-line bg-surface px-3 py-2 text-sm"
      >
        Skip to content
      </a>

      {demo ? <DemoBanner businessName={demoBusinessName} /> : null}

      <header
        data-app-shell="topbar"
        className="sticky top-0 z-30 flex h-topbar shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-5 lg:px-8"
      >
        <Wordmark />
        <div className="flex items-center gap-3">
          {end}
          <ThemeToggle />
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <ShellFooter />
    </div>
  );
}
