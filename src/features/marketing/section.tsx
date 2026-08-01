import type { HTMLAttributes, ReactNode } from 'react';

import { cx } from '@/components/ui';

/**
 * Shared section primitives for the public pages.
 *
 * Everything here is a Server Component. The public surface has no interactive
 * chrome beyond the theme control and the scorecard, so nothing in this file
 * needs to ship JavaScript.
 */

export interface SectionProps extends HTMLAttributes<HTMLElement> {
  /** `sunken` alternates the background so long pages keep their rhythm. */
  tone?: 'canvas' | 'sunken' | 'surface';
  /** Vertical breathing room. `tight` for short interstitials. */
  space?: 'tight' | 'default' | 'roomy';
  /** Draw the hairline that separates this section from the next. */
  divided?: boolean;
  /** Width of the inner column. */
  width?: 'default' | 'narrow';
}

const SECTION_TONE = {
  canvas: '',
  sunken: 'bg-surface-sunken',
  surface: 'bg-surface',
} as const;

const SECTION_SPACE = {
  tight: 'py-10 sm:py-12',
  default: 'py-12 sm:py-16',
  roomy: 'py-16 sm:py-24',
} as const;

export function Section({
  tone = 'canvas',
  space = 'default',
  divided = true,
  width = 'default',
  className,
  children,
  ...rest
}: SectionProps) {
  return (
    <section
      {...rest}
      className={cx(
        SECTION_TONE[tone],
        SECTION_SPACE[space],
        divided && 'border-b border-line',
        className,
      )}
    >
      <div
        className={cx(
          'mx-auto w-full px-5 lg:px-8',
          width === 'narrow' ? 'max-w-3xl' : 'max-w-6xl',
        )}
      >
        {children}
      </div>
    </section>
  );
}

/** Small uppercase label above a heading. Never the only thing that names a section. */
export function Eyebrow({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      {...rest}
      className={cx(
        'text-2xs font-semibold tracking-[0.09em] text-ink-faint uppercase',
        className,
      )}
    >
      {children}
    </p>
  );
}

export interface SectionIntroProps {
  /** Required: the section heading needs a stable id for `aria-labelledby`. */
  id: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  /** One or two sentences. Written for the owner, not for a marketer. */
  lede?: ReactNode;
  level?: 2 | 3;
  className?: string;
}

export function SectionIntro({
  id,
  eyebrow,
  title,
  lede,
  level = 2,
  className,
}: SectionIntroProps) {
  const Heading = level === 2 ? 'h2' : 'h3';

  return (
    <div className={cx('measure', className)}>
      {eyebrow ? <Eyebrow className="mb-2.5">{eyebrow}</Eyebrow> : null}

      <Heading
        id={id}
        className={cx(
          'text-balance',
          level === 2 ? 'text-2xl sm:text-3xl' : 'text-xl',
        )}
      >
        {title}
      </Heading>

      {lede ? (
        <p className="mt-3 text-base leading-relaxed text-ink-muted">{lede}</p>
      ) : null}
    </div>
  );
}

/**
 * Long-form body copy — legal pages, FAQ answers, disclaimers.
 *
 * Tailwind v4 here ships without the typography plugin, so element rules are
 * declared explicitly. Element selectors outbid the `[&>*+*]` sibling rule, so
 * headings keep their larger top margin.
 */
export function Prose({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cx(
        'text-sm leading-relaxed text-ink',
        '[&>*+*]:mt-4',
        '[&>h2]:mt-10 [&>h2]:text-lg',
        '[&>h3]:mt-8 [&>h3]:text-base',
        '[&>h2+p]:mt-3 [&>h3+p]:mt-3',
        '[&_ul]:list-disc [&_ul]:pl-5 [&_ul>li+li]:mt-2',
        '[&_ol]:list-decimal [&_ol]:pl-5 [&_ol>li+li]:mt-2',
        '[&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2',
        '[&_strong]:font-medium [&_strong]:text-ink-strong',
        '[&_dt]:font-medium [&_dt]:text-ink-strong [&_dd]:mt-1 [&_dd+dt]:mt-4',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** An evenly spaced responsive grid of cards. */
export function CardGrid({
  columns = 3,
  className,
  children,
  ...rest
}: { columns?: 2 | 3 | 4 } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cx(
        'grid grid-cols-1 gap-4',
        columns === 2 && 'sm:grid-cols-2',
        columns === 3 && 'sm:grid-cols-2 lg:grid-cols-3',
        columns === 4 && 'sm:grid-cols-2 lg:grid-cols-4',
        className,
      )}
    >
      {children}
    </div>
  );
}
