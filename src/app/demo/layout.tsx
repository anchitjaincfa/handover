import Link from 'next/link';
import type { ReactNode } from 'react';

import { PublicShell } from '@/components/app-shell';
import { buttonClasses } from '@/components/ui';

/**
 * The demo frame.
 *
 * `PublicShell` with `demo` set renders the standing banner above everything:
 * this business is fictional, it is read-only, and here is how to start your
 * own. It is on every screen of the demo, not just the first one.
 */
export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <PublicShell
      demo
      demoBusinessName="Cascade Pest Control"
      end={
        <>
          <Link
            href="/pricing"
            className="text-sm text-ink-muted hover:text-ink"
          >
            Pricing
          </Link>
          <Link
            href="/login"
            className={buttonClasses({ variant: 'primary', size: 'sm' })}
          >
            Start your own
          </Link>
        </>
      }
    >
      {children}
    </PublicShell>
  );
}
