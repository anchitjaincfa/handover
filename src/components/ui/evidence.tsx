import type { HTMLAttributes, ReactNode } from 'react';

import type { EvidenceGrade } from '@/contracts/domain';
import { formatDate } from '@/lib/format';

import { cx } from './cx';
import {
  EVIDENCE_GRADE_DESCRIPTION,
  EVIDENCE_GRADE_LABEL,
  EVIDENCE_GRADE_ORDER,
} from './tone';
import { Tooltip } from './tooltip';

// ---------------------------------------------------------------------------
// EvidenceBadge
// ---------------------------------------------------------------------------

/** The five states a figure can be in: four grades, plus disputed. */
export type EvidenceState = EvidenceGrade | 'disputed';

const EVIDENCE_VAR: Record<EvidenceState, string> = {
  owner_stated: 'var(--evidence-owner)',
  collaborator_stated: 'var(--evidence-collaborator)',
  document_supported: 'var(--evidence-document)',
  third_party_verified: 'var(--evidence-third-party)',
  disputed: 'var(--evidence-disputed)',
};

const EVIDENCE_STATE_LABEL: Record<EvidenceState, string> = {
  ...EVIDENCE_GRADE_LABEL,
  disputed: 'Disputed',
};

const EVIDENCE_STATE_DESCRIPTION: Record<EvidenceState, string> = {
  ...EVIDENCE_GRADE_DESCRIPTION,
  disputed:
    'Two answers disagree. We will ask about it again before this figure is used.',
};

/**
 * Filled pips, weakest to strongest — one filled for owner-stated, four for
 * third-party verified. The strength is legible at a glance and does not rely
 * on colour alone, which matters on a printed page.
 */
const EVIDENCE_PIPS: Record<EvidenceState, number> = {
  owner_stated: 1,
  collaborator_stated: 2,
  document_supported: 3,
  third_party_verified: 4,
  disputed: 0,
};

export interface EvidenceBadgeProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  grade: EvidenceState;
  /** `pips` for dense tables, `full` when there is room for the words. */
  variant?: 'pips' | 'full';
  /** When the evidence was gathered — ISO date. Rendered when `variant=full`. */
  asOf?: string | null;
  /** Wrap in a tooltip explaining the grade. Default true. */
  explain?: boolean;
}

export function EvidenceBadge({
  grade,
  variant = 'pips',
  asOf,
  explain = true,
  className,
  ...rest
}: EvidenceBadgeProps) {
  const color = EVIDENCE_VAR[grade];
  const filled = EVIDENCE_PIPS[grade];
  const label = EVIDENCE_STATE_LABEL[grade];

  const body = (
    <span
      {...rest}
      className={cx(
        'inline-flex items-center gap-1.5 align-middle whitespace-nowrap',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="inline-flex items-center gap-[2px]"
      >
        {grade === 'disputed' ? (
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
            <path
              d="M6 1.6 11 10.4H1L6 1.6Z"
              stroke={color}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path d="M6 5v2.1" stroke={color} strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="6" cy="8.9" r="0.65" fill={color} />
          </svg>
        ) : (
          EVIDENCE_GRADE_ORDER.map((_, index) => (
            <span
              key={index}
              className="h-2 w-[3px] rounded-[1px]"
              style={{
                backgroundColor: index < filled ? color : 'var(--viz-track)',
              }}
            />
          ))
        )}
      </span>

      {variant === 'full' ? (
        <span className="text-2xs text-ink-muted">
          {label}
          {asOf ? (
            <span className="text-ink-faint">
              {' · '}
              {formatDate(asOf, 'medium')}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="sr-only">Evidence: {label}</span>
      )}
    </span>
  );

  if (!explain) return body;

  return (
    <Tooltip
      content={
        <>
          <span className="block font-medium text-ink-strong">{label}</span>
          <span className="mt-0.5 block text-ink-muted">
            {EVIDENCE_STATE_DESCRIPTION[grade]}
          </span>
        </>
      }
    >
      {body}
    </Tooltip>
  );
}

/**
 * The legend. Show it once per page that uses evidence badges — a reader must
 * never have to guess what three pips mean.
 */
export function EvidenceLegend({
  includeDisputed = true,
  orientation = 'horizontal',
  className,
  ...rest
}: {
  includeDisputed?: boolean;
  orientation?: 'horizontal' | 'vertical';
} & HTMLAttributes<HTMLDListElement>) {
  const states: EvidenceState[] = includeDisputed
    ? [...EVIDENCE_GRADE_ORDER, 'disputed']
    : [...EVIDENCE_GRADE_ORDER];

  return (
    <dl
      {...rest}
      className={cx(
        'text-2xs text-ink-muted',
        orientation === 'horizontal'
          ? 'flex flex-wrap items-center gap-x-5 gap-y-2'
          : 'space-y-2',
        className,
      )}
    >
      <dt className="sr-only">Evidence strength</dt>
      {states.map((state) => (
        <dd key={state} className="flex items-center gap-1.5">
          <EvidenceBadge grade={state} explain={false} />
          <span>{EVIDENCE_STATE_LABEL[state]}</span>
        </dd>
      ))}
    </dl>
  );
}

// ---------------------------------------------------------------------------
// ProvenanceQuote
// ---------------------------------------------------------------------------

export interface ProvenanceQuoteProps {
  /** The owner's words, verbatim. Never paraphrase into this slot. */
  quote: string;
  /** Where it came from: "Exit interview, turn 14" or a document name. */
  source: string;
  /** ISO date the statement was made or the document is dated. */
  sourceDate?: string | null;
  /** Who said it, when it was not the owner. */
  speaker?: string | null;
  grade?: EvidenceState;
  /** The figure this quote supports, for context in the expanded state. */
  supports?: ReactNode;
  /** Trigger content. Defaults to a small quotation glyph. */
  children?: ReactNode;
  className?: string;
}

/**
 * The provenance affordance: hover or focus to see the exact sentence the
 * owner said, plus where it came from. This is the component that makes
 * "every number is traceable" real in the interface.
 *
 * Uses `<details>` so it also expands on click, works without JavaScript, and
 * prints open when the printed page needs the citation.
 */
export function ProvenanceQuote({
  quote,
  source,
  sourceDate,
  speaker,
  grade,
  supports,
  children,
  className,
}: ProvenanceQuoteProps) {
  const attribution = [
    speaker ?? 'Owner',
    source,
    sourceDate ? formatDate(sourceDate, 'medium') : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <details className={cx('group/pq inline-block align-middle', className)}>
      <summary
        className={cx(
          'inline-flex cursor-pointer list-none items-center gap-1 rounded-xs text-ink-faint',
          'marker:hidden hover:text-accent [&::-webkit-details-marker]:hidden',
        )}
        aria-label="Show the source quote"
      >
        {children ?? (
          <svg viewBox="0 0 12 12" aria-hidden="true" className="h-3 w-3" fill="none">
            <path
              d="M4.6 2.4c-1.6.8-2.6 2.2-2.6 4v3.2h3.4V6.2H3.7c.1-1 .6-1.7 1.6-2.3l-.7-1.5ZM10 2.4c-1.6.8-2.6 2.2-2.6 4v3.2h3.4V6.2H9.1c.1-1 .6-1.7 1.6-2.3L10 2.4Z"
              fill="currentColor"
            />
          </svg>
        )}
      </summary>

      <div
        data-print="block"
        className="mt-2 max-w-prose rounded-md border-l-2 border-accent/40 bg-surface-sunken px-3 py-2.5"
      >
        <blockquote className="text-sm leading-relaxed text-ink italic">
          &ldquo;{quote}&rdquo;
        </blockquote>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-2xs text-ink-faint not-italic">
          <cite className="not-italic">{attribution}</cite>
          {grade ? <EvidenceBadge grade={grade} explain={false} /> : null}
        </div>

        {supports ? (
          <p className="mt-2 border-t border-line pt-2 text-2xs text-ink-muted">
            Supports: {supports}
          </p>
        ) : null}
      </div>
    </details>
  );
}

/**
 * A figure and its provenance, side by side. The default way to render any
 * number that came from a fact.
 */
export function TracedValue({
  value,
  grade,
  quote,
  source,
  sourceDate,
  className,
}: {
  value: ReactNode;
  grade?: EvidenceState;
  quote?: string | null;
  source?: string | null;
  sourceDate?: string | null;
  className?: string;
}) {
  return (
    <span className={cx('inline-flex items-center gap-1.5', className)}>
      <span data-numeric="" className="font-medium text-ink-strong">
        {value}
      </span>
      {grade ? <EvidenceBadge grade={grade} /> : null}
      {quote && source ? (
        <ProvenanceQuote
          quote={quote}
          source={source}
          sourceDate={sourceDate}
          grade={grade}
        />
      ) : null}
    </span>
  );
}
