export const ROUTE_GROUP = {
  PUBLIC: 'public',
  WORKSPACE: 'workspace',
  ANALYSIS: 'analysis',
  FINANCIALS: 'financials',
  ARTIFACTS: 'artifacts',
  WORK: 'work',
  ADVISOR: 'advisor',
  SETTINGS: 'settings',
  OPERATIONS: 'operations',
} as const;

export type RouteGroup =
  (typeof ROUTE_GROUP)[keyof typeof ROUTE_GROUP];

export const ROUTE_ICON = {
  HOME: 'home',
  GAUGE: 'gauge',
  PLAY: 'play',
  BUILDING: 'building',
  MESSAGE: 'message',
  CHECKLIST: 'checklist',
  ALERT: 'alert',
  CHART: 'chart',
  USERS: 'users',
  FILE: 'file',
  BOOK: 'book',
  MONEY: 'money',
  TARGET: 'target',
  SHARE: 'share',
  PRINT: 'print',
  ACTIVITY: 'activity',
  BRIEFCASE: 'briefcase',
  SETTINGS: 'settings',
  SHIELD: 'shield',
  CREDIT_CARD: 'credit-card',
  DATABASE: 'database',
} as const;

export type RouteIcon =
  (typeof ROUTE_ICON)[keyof typeof ROUTE_ICON];

export type RouteAuth =
  | 'public'
  | 'anonymous_rpc'
  | 'authenticated'
  | 'share_token'
  | 'admin';

export interface RouteManifestItem {
  id: string;
  path: string;
  label: string;
  group: RouteGroup;
  icon: RouteIcon;
  auth: RouteAuth;
  nav: boolean;
}

export const ROUTES = [
  { id: 'home', path: '/', label: 'Home', group: 'public', icon: 'home', auth: 'public', nav: false },
  { id: 'scorecard', path: '/scorecard', label: 'Free scorecard', group: 'public', icon: 'gauge', auth: 'public', nav: false },
  { id: 'pricing', path: '/pricing', label: 'Pricing', group: 'public', icon: 'credit-card', auth: 'public', nav: false },
  { id: 'demo', path: '/demo', label: 'Cascade demo', group: 'public', icon: 'play', auth: 'anonymous_rpc', nav: false },
  { id: 'login', path: '/login', label: 'Sign in', group: 'public', icon: 'shield', auth: 'public', nav: false },
  { id: 'auth-callback', path: '/auth/callback', label: 'Authentication callback', group: 'public', icon: 'shield', auth: 'public', nav: false },
  { id: 'invite', path: '/invite/[token]', label: 'Accept invitation', group: 'public', icon: 'users', auth: 'authenticated', nav: false },
  { id: 'privacy', path: '/legal/privacy', label: 'Privacy', group: 'public', icon: 'file', auth: 'public', nav: false },
  { id: 'terms', path: '/legal/terms', label: 'Terms', group: 'public', icon: 'file', auth: 'public', nav: false },

  { id: 'dashboard', path: '/dashboard', label: 'Dashboard', group: 'workspace', icon: 'home', auth: 'authenticated', nav: true },
  { id: 'intake', path: '/intake', label: 'Business intake', group: 'workspace', icon: 'building', auth: 'authenticated', nav: true },
  { id: 'interview', path: '/interview', label: 'Exit interview', group: 'workspace', icon: 'message', auth: 'authenticated', nav: true },
  { id: 'interview-session', path: '/interview/[sessionId]', label: 'Interview session', group: 'workspace', icon: 'message', auth: 'authenticated', nav: false },
  { id: 'coverage', path: '/interview/coverage', label: 'Interview coverage', group: 'workspace', icon: 'checklist', auth: 'authenticated', nav: true },
  { id: 'conflicts', path: '/interview/conflicts', label: 'Conflicts', group: 'workspace', icon: 'alert', auth: 'authenticated', nav: true },

  { id: 'readiness', path: '/analysis/readiness', label: 'Readiness score', group: 'analysis', icon: 'gauge', auth: 'authenticated', nav: true },
  { id: 'pillar', path: '/analysis/pillars/[pillar]', label: 'Score pillar', group: 'analysis', icon: 'chart', auth: 'authenticated', nav: false },
  { id: 'concentration', path: '/analysis/concentration', label: 'Customer concentration', group: 'analysis', icon: 'chart', auth: 'authenticated', nav: true },
  { id: 'seasonality', path: '/analysis/seasonality', label: 'Seasonality', group: 'analysis', icon: 'chart', auth: 'authenticated', nav: true },
  { id: 'owner-dependency', path: '/analysis/owner-dependency', label: 'Owner dependency', group: 'analysis', icon: 'users', auth: 'authenticated', nav: true },
  { id: 'relationships', path: '/analysis/relationships', label: 'Relationship transferability', group: 'analysis', icon: 'users', auth: 'authenticated', nav: true },
  { id: 'growth', path: '/analysis/growth', label: 'Growth story', group: 'analysis', icon: 'target', auth: 'authenticated', nav: true },

  { id: 'financials', path: '/financials', label: 'Financials', group: 'financials', icon: 'money', auth: 'authenticated', nav: true },
  { id: 'sde', path: '/financials/sde', label: 'SDE and add-backs', group: 'financials', icon: 'money', auth: 'authenticated', nav: true },
  { id: 'valuation', path: '/financials/valuation', label: 'Valuation range', group: 'financials', icon: 'chart', auth: 'authenticated', nav: true },
  { id: 'net-proceeds', path: '/financials/net-proceeds', label: 'Net proceeds', group: 'financials', icon: 'money', auth: 'authenticated', nav: true },
  { id: 'price-gap', path: '/financials/price-gap', label: 'Price expectation gap', group: 'financials', icon: 'target', auth: 'authenticated', nav: true },

  { id: 'artifacts', path: '/artifacts', label: 'Artifact library', group: 'artifacts', icon: 'book', auth: 'authenticated', nav: true },
  { id: 'artifact', path: '/artifacts/[artifactId]', label: 'Artifact', group: 'artifacts', icon: 'file', auth: 'authenticated', nav: false },
  { id: 'artifact-version', path: '/artifacts/[artifactId]/versions/[versionId]', label: 'Artifact version', group: 'artifacts', icon: 'file', auth: 'authenticated', nav: false },
  { id: 'sops', path: '/artifacts/sops', label: 'SOP library', group: 'artifacts', icon: 'checklist', auth: 'authenticated', nav: true },
  { id: 'objections', path: '/artifacts/objections', label: 'Objection simulator', group: 'artifacts', icon: 'alert', auth: 'authenticated', nav: true },
  { id: 'diligence', path: '/artifacts/diligence', label: 'Diligence Q&A', group: 'artifacts', icon: 'file', auth: 'authenticated', nav: true },
  { id: 'refresh', path: '/artifacts/refresh', label: 'Refresh and changelog', group: 'artifacts', icon: 'activity', auth: 'authenticated', nav: true },

  { id: 'action-plan', path: '/work/action-plan', label: 'Action plan', group: 'work', icon: 'target', auth: 'authenticated', nav: true },
  { id: 'work-items', path: '/work', label: 'Work items', group: 'work', icon: 'checklist', auth: 'authenticated', nav: true },
  { id: 'data-room', path: '/work/data-room', label: 'Data room checklist', group: 'work', icon: 'database', auth: 'authenticated', nav: true },
  { id: 'activity', path: '/activity', label: 'Activity', group: 'work', icon: 'activity', auth: 'authenticated', nav: true },

  { id: 'advisor-portfolio', path: '/advisor', label: 'Advisor portfolio', group: 'advisor', icon: 'briefcase', auth: 'authenticated', nav: true },
  { id: 'advisor-client', path: '/advisor/[orgId]', label: 'Advisor client', group: 'advisor', icon: 'building', auth: 'authenticated', nav: false },

  { id: 'organization-settings', path: '/settings/organization', label: 'Organization', group: 'settings', icon: 'settings', auth: 'authenticated', nav: true },
  { id: 'members', path: '/settings/members', label: 'Members and invites', group: 'settings', icon: 'users', auth: 'authenticated', nav: true },
  { id: 'sharing', path: '/settings/sharing', label: 'Sharing and access log', group: 'settings', icon: 'share', auth: 'authenticated', nav: true },
  { id: 'billing', path: '/settings/billing', label: 'Billing', group: 'settings', icon: 'credit-card', auth: 'authenticated', nav: true },

  { id: 'share', path: '/share/[token]', label: 'Shared artifact', group: 'public', icon: 'share', auth: 'share_token', nav: false },
  { id: 'print-artifact', path: '/print/artifacts/[artifactId]', label: 'Print artifact', group: 'public', icon: 'print', auth: 'authenticated', nav: false },
  { id: 'print-share', path: '/print/share/[token]', label: 'Print shared artifact', group: 'public', icon: 'print', auth: 'share_token', nav: false },

  { id: 'admin-metrics', path: '/admin/metrics', label: 'Admin metrics', group: 'operations', icon: 'chart', auth: 'admin', nav: false },
  { id: 'admin-ai', path: '/admin/ai', label: 'AI cost ledger', group: 'operations', icon: 'database', auth: 'admin', nav: false },
] as const satisfies readonly RouteManifestItem[];

export type RouteId = (typeof ROUTES)[number]['id'];

export const NAV_ROUTES = ROUTES.filter((route) => route.nav);

/**
 * Integration addition (not in the frozen spec block): ordered nav groups and
 * their display labels, so the app shell does not have to hard-code them.
 * Read-only helpers; the ROUTES manifest above remains the single source.
 */
export const NAV_GROUP_ORDER: readonly RouteGroup[] = [
  'workspace',
  'analysis',
  'financials',
  'artifacts',
  'work',
  'advisor',
  'settings',
];

export const ROUTE_GROUP_LABEL: Record<RouteGroup, string> = {
  public: 'Public',
  workspace: 'Workspace',
  analysis: 'Analysis',
  financials: 'Financials',
  artifacts: 'Documents',
  work: 'Work',
  advisor: 'Advisors',
  settings: 'Settings',
  operations: 'Operations',
};

export function routeById(id: RouteId): RouteManifestItem {
  const match = ROUTES.find((route) => route.id === id);

  if (!match) {
    throw new Error(`Unknown route id: ${id}`);
  }

  return match;
}

export function navRoutesByGroup(
  group: RouteGroup,
): readonly RouteManifestItem[] {
  return NAV_ROUTES.filter((route) => route.group === group);
}

/** True when `pathname` is the route itself or a descendant of it. */
export function isRouteActive(pathname: string, path: string): boolean {
  if (path === '/') return pathname === '/';
  return pathname === path || pathname.startsWith(`${path}/`);
}
