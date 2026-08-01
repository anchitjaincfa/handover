import Link from 'next/link';
import type { ReactNode } from 'react';

import { ORG_KIND } from '@/contracts/domain';
import type { RouteGroup } from '@/contracts/routes';
import { AppShell } from '@/components/app-shell';
import { Badge, buttonClasses, cx } from '@/components/ui';
import { SignOutButton } from '@/features/auth';
import {
  OrgSwitcherMenu,
  ProfileGate,
  ROLE_DESCRIPTORS,
  requireOrgContext,
} from '@/features/org';

/**
 * The authenticated application frame.
 *
 * This layout is where access control lives. It is **not** in `proxy.ts`: the
 * root proxy refreshes session cookies for every request, including the public
 * demo, share links, print routes and the legal pages, and a redirect in there
 * would eventually catch one of them by accident.
 *
 * Three things happen here and nowhere else:
 *   1. No session → `/login`, with the current path to come back to.
 *   2. No organization → `/onboarding`. Both destinations sit outside this
 *      route group, so neither redirect can loop.
 *   3. The organization, the membership and the seat are loaded once and
 *      handed to the shell.
 *
 * The "no business profile yet → intake" nudge is a client gate rather than a
 * server redirect, because `/intake` is a child of this layout and a server
 * redirect to a child of yourself never terminates. See `ProfileGate`.
 */
export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const context = await requireOrgContext();
  const descriptor = ROLE_DESCRIPTORS[context.org.role];
  const isAdvisorOrg = context.org.kind === ORG_KIND.ADVISOR;

  // An advisor practice has no business of its own to analyse; a business has
  // no client portfolio. Hiding the wrong half keeps the sidebar honest.
  const hiddenGroups: RouteGroup[] = isAdvisorOrg
    ? ['workspace', 'analysis', 'financials', 'artifacts', 'work']
    : ['advisor'];

  return (
    <AppShell
      org={{
        id: context.org.id,
        slug: context.org.slug,
        name: context.org.name,
        caption: context.org.isDemo ? 'Demonstration' : descriptor.label,
      }}
      orgSwitcherAction={
        <OrgSwitcherMenu
          current={context.org}
          memberships={context.memberships}
        />
      }
      hiddenGroups={hiddenGroups}
      demo={context.org.isDemo}
      demoBusinessName={context.org.name}
      topbarStart={
        <div className="flex min-w-0 items-center gap-2">
          <Badge tone={descriptor.isAdmin ? 'info' : 'neutral'}>
            {descriptor.label}
          </Badge>
          <span className="hidden truncate text-xs text-ink-faint sm:inline">
            {descriptor.summary}
          </span>
        </div>
      }
      topbarEnd={
        <div className="flex items-center gap-1">
          <span className="hidden max-w-56 truncate text-xs text-ink-muted xl:inline">
            {context.user.email}
          </span>
          <Link
            href="/settings/profile"
            className={buttonClasses({ variant: 'ghost', size: 'sm' })}
          >
            Account
          </Link>
          <SignOutButton />
        </div>
      }
      banner={
        context.hasBusinessProfile ? null : <FinishProfileBanner />
      }
    >
      <ProfileGate hasProfile={context.hasBusinessProfile}>
        {children}
      </ProfileGate>
    </AppShell>
  );
}

function FinishProfileBanner() {
  return (
    <div
      data-print="hide"
      className={cx(
        'flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-sunken px-5 py-2.5 lg:px-8',
      )}
    >
      <p className="text-xs text-ink-muted">
        Your business profile is not finished. Until it is, most of Handover has
        nothing to work with.
      </p>
      <Link
        href="/intake"
        className={cx(buttonClasses({ variant: 'secondary', size: 'sm' }), 'shrink-0')}
      >
        Finish the profile
      </Link>
    </div>
  );
}
