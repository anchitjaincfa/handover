import type { ReactNode } from 'react';

import { MarketingShell } from '@/features/marketing';

/**
 * The public route group: scorecard, pricing and the legal pages.
 *
 * These pages are readable by a stranger with no account, so they get the
 * marketing shell rather than `AppShell` — there is no organization, no
 * membership and no disclosure context out here to put in a sidebar.
 *
 * `src/app/page.tsx` sits outside this group (a root `page.tsx` cannot be in a
 * route group without colliding with it) and renders `MarketingShell` itself.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return <MarketingShell>{children}</MarketingShell>;
}
