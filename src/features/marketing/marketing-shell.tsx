import Link from 'next/link';
import type { ReactNode } from 'react';

import { ThemeToggle, Wordmark } from '@/components/app-shell';
import { buttonClasses, cx } from '@/components/ui';

/**
 * The frame for the public marketing pages.
 *
 * Deliberately not `AppShell`: nothing out here knows about an organization, a
 * membership, or a disclosure stage, and the authenticated sidebar would be a
 * lie on a page a stranger can read. It reuses only two shell primitives —
 * `Wordmark` and `ThemeToggle` — which are chrome, not application state.
 *
 * Server Component. The single interactive control is the theme toggle, which
 * carries its own `'use client'` boundary.
 */

export interface MarketingNavItem {
  href: string;
  label: string;
  /** Set on the page's own entry so the current location is announced. */
  current?: boolean;
}

export const MARKETING_NAV: readonly MarketingNavItem[] = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/scorecard', label: 'Free scorecard' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/demo', label: 'See a finished example' },
];

const FOOTER_GROUPS: readonly {
  heading: string;
  links: readonly { href: string; label: string }[];
}[] = [
  {
    heading: 'Product',
    links: [
      { href: '/#deal-killers', label: 'Why businesses do not sell' },
      { href: '/#how-it-works', label: 'How it works' },
      { href: '/#deliverables', label: 'What you get' },
      { href: '/demo', label: 'See a finished example' },
    ],
  },
  {
    heading: 'Get started',
    links: [
      { href: '/scorecard', label: 'Free readiness scorecard' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/#faq', label: 'Common questions' },
      { href: '/login', label: 'Sign in' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { href: '/legal/disclaimer', label: 'What this is not' },
      { href: '/legal/terms', label: 'Terms of service' },
      { href: '/legal/privacy', label: 'Privacy' },
    ],
  },
];

export function MarketingHeader({
  activeHref,
}: {
  activeHref?: string;
}) {
  return (
    <header
      data-print="hide"
      className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm"
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3 lg:px-8">
        <Wordmark />

        <nav
          aria-label="Main"
          className="hidden items-center gap-1 md:flex"
        >
          {MARKETING_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.href === activeHref ? 'page' : undefined}
              className={cx(
                'rounded-sm px-2.5 py-1.5 text-sm text-ink-muted transition-colors hover:text-ink-strong',
                item.href === activeHref && 'text-ink-strong',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/login"
            className="hidden rounded-sm px-2 py-1.5 text-sm text-ink-muted hover:text-ink-strong sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            href="/scorecard"
            className={buttonClasses({ variant: 'primary', size: 'sm' })}
          >
            Get your score
          </Link>
          <ThemeToggle className="hidden sm:inline-flex" />
        </div>
      </div>

      {/*
        Below `md` the nav becomes a second row that scrolls sideways rather
        than collapsing behind a button. Four links do not justify a menu, and
        a visible row is one fewer thing to discover. Works at 360px.
      */}
      <nav
        aria-label="Main, compact"
        className="scroll-x border-t border-line md:hidden"
      >
        <ul className="flex w-max items-center gap-1 px-4 py-2">
          {MARKETING_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={item.href === activeHref ? 'page' : undefined}
                className={cx(
                  'inline-block rounded-sm px-2 py-1 text-sm whitespace-nowrap text-ink-muted',
                  item.href === activeHref && 'text-ink-strong',
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer
      data-print="hide"
      className="border-t border-line bg-surface-sunken"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Wordmark />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-ink-muted">
              An exit interview for people who built something worth handing
              over.
            </p>
            <ThemeToggle className="mt-4" />
          </div>

          {FOOTER_GROUPS.map((group) => (
            <nav key={group.heading} aria-label={group.heading}>
              <h2 className="text-2xs font-semibold tracking-[0.09em] text-ink-faint uppercase">
                {group.heading}
              </h2>
              <ul className="mt-3 space-y-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-ink-muted hover:text-ink-strong"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 border-t border-line pt-6">
          <h2 className="text-2xs font-semibold tracking-[0.09em] text-ink-faint uppercase">
            Important
          </h2>
          <p className="measure mt-2 text-xs leading-relaxed text-ink-muted">
            Handover produces education and preparation material. It is not
            investment, legal, tax, accounting or valuation advice, and it is
            not an appraisal, a fairness opinion, or a quality-of-earnings
            report. Indicative value ranges are illustrative scenarios built
            from what you tell us, not a determination of what your business is
            worth. Review every figure with your own CPA, attorney and deal
            advisor before you rely on it or show it to a buyer.{' '}
            <Link
              href="/legal/disclaimer"
              className="text-accent underline underline-offset-2"
            >
              Read the full disclaimer
            </Link>
            .
          </p>

          <p className="mt-4 text-2xs text-ink-faint">
            Handover. Built for owners of established US small businesses.
          </p>
        </div>
      </div>
    </footer>
  );
}

export interface MarketingShellProps {
  children: ReactNode;
  /** The nav entry matching this page, so it can be announced as current. */
  activeHref?: string;
}

export function MarketingShell({ children, activeHref }: MarketingShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <a
        href="#main"
        className="sr-only-focusable absolute top-2 left-2 z-50 rounded-md border border-line bg-surface px-3 py-2 text-sm"
      >
        Skip to content
      </a>

      <MarketingHeader activeHref={activeHref} />

      <main id="main" className="flex-1">
        {children}
      </main>

      <MarketingFooter />
    </div>
  );
}
