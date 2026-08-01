import Link from 'next/link';

import { buttonClasses, cx } from '@/components/ui';

export interface DemoBannerProps {
  /** The business shown in the demo, e.g. "Cascade Pest Control". */
  businessName?: string;
  /** Where "Start your own" goes. */
  signUpHref?: string;
  className?: string;
}

/**
 * Shown on every screen of the public demo. Two jobs: make absolutely clear
 * that the figures belong to a fictional business, and offer the way out.
 * Never printed.
 */
export function DemoBanner({
  businessName = 'Cascade Pest Control',
  signUpHref = '/login',
  className,
}: DemoBannerProps) {
  return (
    <div
      data-print="hide"
      className={cx(
        'flex flex-wrap items-center justify-between gap-3 border-b border-caution/25 bg-caution-soft px-5 py-2 text-caution-ink lg:px-8',
        className,
      )}
    >
      <p className="text-xs">
        <span className="font-semibold">Demonstration.</span>{' '}
        Every figure below belongs to {businessName}, a fictional business used
        to show what a completed assessment looks like. Nothing here is real,
        and nothing you do here is saved.
      </p>

      <Link
        href={signUpHref}
        className={cx(
          buttonClasses({ variant: 'secondary', size: 'sm' }),
          'shrink-0',
        )}
      >
        Start your own
      </Link>
    </div>
  );
}

/**
 * A narrower variant for placing inside a page rather than above the shell —
 * used on public marketing pages that embed one demo figure.
 */
export function DemoNotice({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      data-print="hide"
      className={cx(
        'rounded-md border border-caution/25 bg-caution-soft px-3 py-2 text-xs text-caution-ink',
        className,
      )}
    >
      {children}
    </p>
  );
}
