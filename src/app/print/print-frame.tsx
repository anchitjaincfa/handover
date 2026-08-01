import type { ReactNode } from 'react';

import { cx } from '@/components/ui';

import { PrintButton } from './print-button';

/**
 * The print frame.
 *
 * Handover does not generate a PDF file. It renders a page that prints well
 * and tells the reader, honestly, to use their browser's "Save as PDF". Saying
 * "Download PDF" and then opening a print dialog is a small lie that costs
 * trust with exactly the audience that notices it.
 *
 * `globals.css` already sets a base `@page` and hides the app chrome. This adds
 * what only a document route needs: a running header and footer that repeat on
 * every sheet, orphan and widow control, and a watermark that survives the
 * printer's default of dropping backgrounds.
 */

const PRINT_CSS = `
@media print {
  @page {
    size: letter portrait;
    margin: 22mm 16mm 20mm;
  }

  @page :first {
    margin-top: 16mm;
  }

  html, body {
    font-size: 10.5pt;
  }

  /* A fixed block repeats on every printed sheet in Chrome, Edge and Safari.
     The @page margin above reserves the space it occupies. */
  [data-print-running="header"] {
    position: fixed;
    top: -16mm;
    left: 0;
    right: 0;
    display: flex !important;
    align-items: baseline;
    justify-content: space-between;
    gap: 8mm;
    padding-bottom: 2mm;
    border-bottom: 0.4pt solid #bbbbbb;
    font-size: 7.5pt;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #555555;
  }

  [data-print-running="footer"] {
    position: fixed;
    bottom: -14mm;
    left: 0;
    right: 0;
    display: flex !important;
    align-items: baseline;
    justify-content: space-between;
    gap: 8mm;
    padding-top: 2mm;
    border-top: 0.4pt solid #bbbbbb;
    font-size: 7.5pt;
    color: #555555;
  }

  [data-print-body] {
    orphans: 3;
    widows: 3;
  }

  [data-print-body] h1,
  [data-print-body] h2,
  [data-print-body] h3,
  [data-print-body] h4 {
    break-after: avoid-page;
    page-break-after: avoid;
  }

  [data-print-body] section {
    break-inside: auto;
  }

  [data-print-body] li,
  [data-print-body] blockquote,
  [data-print-body] tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* Provenance is a <details>. On paper it must be open, or the citations
     silently disappear from the printed record. */
  [data-print-body] details {
    display: block !important;
  }

  [data-print-body] details > summary {
    display: none !important;
  }

  [data-print-body] details > div {
    display: block !important;
    margin: 2mm 0;
    padding: 2mm 3mm;
    border-left: 0.8pt solid #888888;
    background: transparent !important;
    font-size: 8.5pt;
  }

  [data-print-watermark] {
    position: fixed;
    inset: 0;
    z-index: 0;
    opacity: 0.07;
    pointer-events: none;
  }

  [data-print-content] {
    position: relative;
    z-index: 1;
  }

  a[href^="/"]::after,
  a[href^="#"]::after {
    content: "";
  }
}

@media screen {
  [data-print-running] {
    display: none;
  }
}
`;

export interface PrintFrameProps {
  /** Left of the running header. Usually the document title. */
  documentTitle: string;
  /** Right of the running header. Usually the business or "Confidential". */
  contextLabel: string;
  /** Left of the running footer. The disclosure stage and version. */
  footerLeft: string;
  /** Right of the running footer. The watermark line, when there is one. */
  footerRight?: string | null;
  /** Advisor or brokerage branding, shown in the on-screen toolbar. */
  preparedBy?: string | null;
  children: ReactNode;
  /** Tiled diagonal stamp, drawn behind the content on every page. */
  watermarkText?: string | null;
  className?: string;
}

export function PrintFrame({
  documentTitle,
  contextLabel,
  footerLeft,
  footerRight,
  preparedBy,
  children,
  watermarkText,
  className,
}: PrintFrameProps) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <div
        data-print="hide"
        className="sticky top-0 z-40 border-b border-line bg-surface"
      >
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 px-5 py-3 lg:px-8">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink-strong">
              {documentTitle}
            </p>
            <p className="text-2xs text-ink-faint">
              {preparedBy
                ? `Prepared by ${preparedBy} · ${contextLabel}`
                : contextLabel}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-2xs text-ink-faint sm:inline">
              Choose &ldquo;Save as PDF&rdquo; as the destination.
            </span>
            <PrintButton />
          </div>
        </div>
      </div>

      {watermarkText ? (
        <div data-print-watermark aria-hidden="true" className="hidden">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern
                id="handover-print-watermark"
                width="420"
                height="240"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(-28)"
              >
                <text x="0" y="40" fontSize="17" fontWeight="600" fill="#000000">
                  {watermarkText.replace(/[<>&]/g, ' ')}
                </text>
                <text
                  x="210"
                  y="150"
                  fontSize="17"
                  fontWeight="600"
                  fill="#000000"
                >
                  {watermarkText.replace(/[<>&]/g, ' ')}
                </text>
              </pattern>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill="url(#handover-print-watermark)"
            />
          </svg>
        </div>
      ) : null}

      <div
        data-print-content
        className={cx('mx-auto w-full max-w-4xl px-5 py-8 lg:px-8', className)}
      >
        <div data-print-running="header" className="hidden">
          <span>{documentTitle}</span>
          <span>{contextLabel}</span>
        </div>

        <div data-print-body>{children}</div>

        <div data-print-running="footer" className="hidden">
          <span>{footerLeft}</span>
          <span>{footerRight ?? 'Confidential'}</span>
        </div>
      </div>
    </>
  );
}
