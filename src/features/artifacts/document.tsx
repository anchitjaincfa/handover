/**
 * The document renderer.
 *
 * The same component draws an artifact in the app, behind a share link, and on
 * a printed page. One renderer means a buyer cannot be shown something
 * subtly different from what the owner approved.
 */

import type { ReactNode } from 'react';

import type { DisclosureStage } from '@/contracts/domain';
import {
  Alert,
  Badge,
  Divider,
  EvidenceLegend,
  PageBreak,
  PrintOnly,
  cx,
} from '@/components/ui';
import { formatDate } from '@/lib/format';

import { Markdown } from './markdown';
import { summarizeProvenance, unplacedCitations } from './provenance';
import type { ArtifactSectionRecord, ProvenanceCitation } from './types';

export interface DocumentSection {
  key: string;
  title: string;
  position: number;
  markdown: string;
  provenance: ProvenanceCitation[];
  /** Screen-only chrome — approval state, regenerate, edit. */
  actions?: ReactNode;
  /** Screen-only note under the heading. */
  note?: ReactNode;
}

export function toDocumentSections(
  sections: readonly ArtifactSectionRecord[],
): DocumentSection[] {
  return [...sections]
    .sort((a, b) => a.position - b.position)
    .map((section) => ({
      key: section.sectionKey,
      title: section.title,
      position: section.position,
      markdown: section.markdown,
      provenance: section.provenance,
    }));
}

export interface ArtifactDocumentProps {
  sections: readonly DocumentSection[];
  /** Hide the provenance affordances — a buyer-facing teaser stays clean. */
  showProvenance?: boolean;
  /** Force a page break before every section. Used by the print routes. */
  pageBreakBetweenSections?: boolean;
  /** Rendered where a section has no text yet. */
  emptySectionMessage?: string;
  className?: string;
}

export function ArtifactDocument({
  sections,
  showProvenance = true,
  pageBreakBetweenSections = false,
  emptySectionMessage = 'Not written yet.',
  className,
}: ArtifactDocumentProps) {
  return (
    <div className={cx('space-y-10', className)}>
      {sections.map((section, index) => {
        const summary = summarizeProvenance(section.provenance);
        const orphans = unplacedCitations(
          section.markdown,
          section.provenance,
        );

        return (
          <section
            key={section.key}
            id={`section-${section.key}`}
            className="scroll-mt-24"
          >
            {pageBreakBetweenSections && index > 0 ? <PageBreak /> : null}

            <header className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight text-ink-strong">
                {section.title}
              </h2>
              {section.actions ? (
                <div data-print="hide">{section.actions}</div>
              ) : null}
            </header>

            {section.note ? (
              <div data-print="hide" className="mt-2">
                {section.note}
              </div>
            ) : null}

            {section.markdown.trim() === '' ? (
              <p className="mt-3 text-sm text-ink-faint italic">
                {emptySectionMessage}
              </p>
            ) : (
              <>
                <Markdown
                  className="mt-4"
                  markdown={section.markdown}
                  provenance={section.provenance}
                  showProvenance={showProvenance}
                />

                {summary.assumptions > 0 ? (
                  <p
                    data-print="keep"
                    className="mt-4 border-l-2 border-caution/50 pl-3 text-2xs text-ink-muted"
                  >
                    {summary.assumptions} statement
                    {summary.assumptions === 1 ? ' in' : 's in'} this section
                    {summary.assumptions === 1 ? ' is' : ' are'} marked as an
                    assumption. Nothing in the interview supports
                    {summary.assumptions === 1 ? ' it' : ' them'} yet.
                  </p>
                ) : null}

                {orphans.length > 0 ? (
                  <PrintOnly className="mt-4 text-2xs text-ink-muted">
                    <p className="font-medium">Further sources</p>
                    <ul className="mt-1 space-y-1">
                      {orphans.map((citation) => (
                        <li key={citation.id}>
                          {citation.claim}
                          {citation.quote ? ` — “${citation.quote}”` : null}
                        </li>
                      ))}
                    </ul>
                  </PrintOnly>
                ) : null}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cover material
// ---------------------------------------------------------------------------

export interface DocumentCoverProps {
  title: string;
  orgName: string;
  stage: DisclosureStage;
  stageLabel: string;
  version: number;
  versionDate: string;
  /** Advisor or brokerage branding, when the deployment has any. */
  preparedBy?: string | null;
  watermarkText?: string | null;
}

/**
 * The first page of a printed document. On screen it collapses to a compact
 * header — a cover page in a browser window is a waste of a screen.
 */
export function DocumentCover({
  title,
  orgName,
  stage,
  stageLabel,
  version,
  versionDate,
  preparedBy,
  watermarkText,
}: DocumentCoverProps) {
  return (
    <>
      <header data-print="hide" className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={stage === 'teaser' ? 'neutral' : 'info'} size="sm">
            {stageLabel}
          </Badge>
          <span className="text-2xs text-ink-faint">
            Version {version} · {formatDate(versionDate, 'medium')}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-strong">
          {title}
        </h1>
        <p className="text-sm text-ink-muted">{orgName}</p>
      </header>

      <PrintOnly>
        <div className="flex min-h-[70vh] flex-col justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase">
              {stageLabel}
            </p>
            <h1 className="mt-6 text-3xl font-semibold tracking-tight">
              {title}
            </h1>
            <p className="mt-3 text-lg">{orgName}</p>
            <p className="mt-8 text-xs">
              Version {version} · Prepared {formatDate(versionDate, 'long')}
            </p>
            {preparedBy ? (
              <p className="mt-1 text-xs">Prepared by {preparedBy}</p>
            ) : null}
            {watermarkText ? (
              <p className="mt-1 text-xs">{watermarkText}</p>
            ) : null}
          </div>

          <div className="text-2xs leading-relaxed">
            <p className="font-medium">Important</p>
            <p className="mt-1">
              This document was compiled from statements made by the owner of
              the business and from records the owner supplied. It has not been
              audited, appraised, or independently verified. It is not an offer
              to sell, a valuation, a fairness opinion, or tax, legal, or
              investment advice. Any figure described as illustrative is a
              scenario, not a prediction. Consult a certified public accountant,
              an attorney, and a licensed deal advisor before acting on it.
            </p>
          </div>
        </div>
        <PageBreak />
      </PrintOnly>

      <Divider className="mt-6" />
    </>
  );
}

/** The provenance key, shown once wherever evidence badges appear. */
export function DocumentEvidenceKey({ className }: { className?: string }) {
  return (
    <div className={cx('space-y-2', className)}>
      <p className="text-2xs font-medium text-ink-muted">
        How strongly each statement is supported
      </p>
      <EvidenceLegend />
    </div>
  );
}

/** The standing caveat that belongs on anything a buyer reads. */
export function DocumentDisclaimer({ className }: { className?: string }) {
  return (
    <Alert tone="neutral" className={cx('text-2xs', className)}>
      Compiled from the owner&rsquo;s own statements and records. Not audited,
      appraised, or independently verified. Not an offer, a valuation, or tax,
      legal, or investment advice.
    </Alert>
  );
}
