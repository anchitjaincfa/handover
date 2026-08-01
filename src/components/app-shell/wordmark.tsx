import Link from 'next/link';

import { cx } from '@/components/ui';

/**
 * The wordmark. A rule, a name, and nothing else — this is a document company,
 * not a startup with a mascot.
 */
export function Wordmark({
  href = '/',
  size = 'md',
  className,
}: {
  href?: string | null;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const inner = (
    <span
      className={cx(
        'inline-flex items-baseline gap-2 font-medium tracking-tight text-ink-strong',
        size === 'sm' ? 'text-sm' : 'text-base',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="inline-block h-3.5 w-[3px] shrink-0 translate-y-[2px] rounded-[1px] bg-accent"
      />
      Handover
    </span>
  );

  if (!href) return inner;

  return (
    <Link href={href} className="rounded-xs">
      {inner}
    </Link>
  );
}
