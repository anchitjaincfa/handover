import Link from 'next/link';
import type { ReactNode } from 'react';

import { PageContainer, cx } from '@/components/ui';

/**
 * Settings sub-navigation.
 *
 * Plain links rather than a client tab strip: it is one HTTP request per
 * section, it works before JavaScript loads, and the browser's back button
 * behaves the way an owner expects.
 *
 * `/settings/sharing` is in the frozen route manifest and belongs to the
 * sharing feature. The link is here so the section is reachable; the page
 * itself is not mine to write. See INTEGRATION_NOTES.md (agent C).
 */
const SECTIONS = [
  { href: '/settings/organization', label: 'Business' },
  { href: '/settings/members', label: 'People' },
  { href: '/settings/sharing', label: 'Sharing' },
  { href: '/settings/billing', label: 'Plan' },
  { href: '/settings/profile', label: 'Your account' },
  { href: '/settings/data', label: 'Your data' },
] as const;

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <PageContainer>
      <div className="mb-6 border-b border-line">
        <nav aria-label="Settings sections" className="scroll-x">
          <ul className="flex gap-1 pb-px">
            {SECTIONS.map((section) => (
              <li key={section.href}>
                <Link
                  href={section.href}
                  className={cx(
                    'inline-flex items-center rounded-t-md px-3 py-2 text-sm whitespace-nowrap',
                    'text-ink-muted hover:bg-surface-sunken hover:text-ink',
                  )}
                >
                  {section.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {children}
    </PageContainer>
  );
}
