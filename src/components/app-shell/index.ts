/**
 * Application chrome. Frozen — read, import, never modify.
 *
 * The sidebar is generated from `src/contracts/routes.ts`; adding a route with
 * `nav: true` puts it in the navigation with no change here.
 *
 * The shell is data-free by design. `AppShell` takes an `org` summary and a
 * set of slots (`orgSwitcherAction`, `topbarStart`, `topbarEnd`, `banner`);
 * the authenticated route-group layout is responsible for filling them.
 */

export { AppShell, PublicShell, type AppShellProps } from './app-shell';
export { DemoBanner, DemoNotice, type DemoBannerProps } from './demo-banner';
export { MobileNav, type MobileNavProps } from './mobile-nav';
export { NavIcon, type NavIconProps } from './nav-icon';
export {
  OrgSwitcher,
  type OrgSummary,
  type OrgSwitcherProps,
} from './org-switcher';
export { SidebarNav, type SidebarNavProps } from './sidebar-nav';
export {
  THEME_INIT_SCRIPT,
  ThemeToggle,
  type ThemeChoice,
} from './theme-toggle';
export { Wordmark } from './wordmark';
