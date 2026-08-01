import Link from 'next/link';

import { cx } from '@/components/ui';

import { INTAKE_STEPS } from '../steps';
import type { IntakeStepProgress } from '../types';

export interface StepRailProps {
  currentStepId: string;
  progress: Record<string, IntakeStepProgress>;
}

/**
 * The six steps down the side, with where you are and what is left.
 *
 * Every step is reachable at any time. Locking someone out of step four
 * because step two is unfinished is how forms get abandoned; an owner who
 * wants to do the money first should be allowed to.
 */
export function StepRail({ currentStepId, progress }: StepRailProps) {
  return (
    <nav aria-label="Business profile steps">
      <ol className="space-y-1">
        {INTAKE_STEPS.map((step, index) => {
          const entry = progress[step.id];
          const current = step.id === currentStepId;
          const done = entry?.visited ?? false;

          return (
            <li key={step.id}>
              <Link
                href={`/intake/${step.id}`}
                aria-current={current ? 'step' : undefined}
                className={cx(
                  'flex items-start gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                  current
                    ? 'bg-accent-soft text-accent-ink'
                    : 'text-ink-muted hover:bg-surface-sunken hover:text-ink',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    'mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-2xs font-semibold',
                    done
                      ? 'border-accent bg-accent text-surface'
                      : current
                        ? 'border-accent text-accent'
                        : 'border-line-strong text-ink-faint',
                  )}
                >
                  {done ? '✓' : index + 1}
                </span>

                <span className="min-w-0">
                  <span className="block font-medium">{step.title}</span>
                  <span className="block text-2xs text-ink-faint">
                    {entry?.visited
                      ? `${entry.answered} answered${entry.unknown > 0 ? `, ${entry.unknown} to find out` : ''}`
                      : `About ${step.minutes} minutes`}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** A one-line summary of how far through the whole profile someone is. */
export function overallProgress(
  progress: Record<string, IntakeStepProgress>,
): { visited: number; total: number; answered: number; unknown: number } {
  let visited = 0;
  let answered = 0;
  let unknown = 0;

  for (const step of INTAKE_STEPS) {
    const entry = progress[step.id];
    if (!entry) continue;

    if (entry.visited) visited += 1;
    answered += entry.answered;
    unknown += entry.unknown;
  }

  return { visited, total: INTAKE_STEPS.length, answered, unknown };
}
