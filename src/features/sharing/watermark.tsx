/**
 * Watermarking.
 *
 * A watermark does not stop a determined reader from copying a document. What
 * it does is make an onward copy attributable, which is most of what a seller
 * actually wants: the buyer who forwards the CIM to a competitor should know
 * their name is on every page of it.
 *
 * It is drawn as repeated inline SVG rather than a background image so it
 * survives printing, where a CSS background is dropped by default.
 */

import type { ReactNode } from 'react';

import { cx } from '@/components/ui';
import { formatDate } from '@/lib/format';

export interface WatermarkTextInput {
  /** Whatever the owner typed when creating the link. */
  label: string | null;
  /** The reader's IP, when the proxy gave us one. */
  ipAddress?: string | null;
  viewedAt?: Date;
}

/** The line stamped across the page and printed in the footer. */
export function buildWatermarkText(input: WatermarkTextInput): string {
  const parts = [input.label?.trim() || 'Confidential'];

  if (input.ipAddress) parts.push(input.ipAddress);
  parts.push(formatDate(input.viewedAt ?? new Date(), 'medium'));

  return parts.join(' · ');
}

export interface WatermarkProps {
  text: string;
  /** Behind the content on screen, and on every printed page. */
  children?: ReactNode;
  className?: string;
}

/**
 * The tiled diagonal stamp. `aria-hidden` because a screen-reader user does
 * not need "Confidential" read out forty times; the visible footer carries the
 * same words once.
 */
export function WatermarkOverlay({ text }: { text: string }) {
  const encoded = text.replace(/[<>&]/g, ' ');

  return (
    <div
      aria-hidden="true"
      data-print="keep"
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
    >
      <svg
        className="h-full w-full opacity-[0.055]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="handover-watermark"
            width="420"
            height="240"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-28)"
          >
            <text
              x="0"
              y="40"
              fontSize="17"
              fontWeight="600"
              letterSpacing="1.5"
              fill="currentColor"
            >
              {encoded}
            </text>
            <text
              x="210"
              y="150"
              fontSize="17"
              fontWeight="600"
              letterSpacing="1.5"
              fill="currentColor"
            >
              {encoded}
            </text>
          </pattern>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="url(#handover-watermark)"
        />
      </svg>
    </div>
  );
}

/** Wraps content so the stamp sits behind it and the content stays readable. */
export function Watermarked({ text, children, className }: WatermarkProps) {
  return (
    <div className={cx('relative isolate', className)}>
      <WatermarkOverlay text={text} />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * The single visible attribution line. Always rendered, watermark or not — a
 * reader is entitled to know that their view was logged.
 */
export function DisclosureFooter({
  orgName,
  stageLabel,
  watermarkText,
  expiresAt,
  className,
}: {
  orgName: string;
  stageLabel: string;
  watermarkText: string | null;
  expiresAt: string | null;
  className?: string;
}) {
  return (
    <footer
      className={cx(
        'mt-10 border-t border-line pt-4 text-2xs leading-relaxed text-ink-faint',
        className,
      )}
    >
      <p>
        Confidential information of {orgName}, shared at the{' '}
        {stageLabel.toLowerCase()} stage. This view has been recorded, including
        the time and the network address it came from.
      </p>
      {watermarkText ? <p className="mt-1">{watermarkText}</p> : null}
      {expiresAt ? (
        <p className="mt-1">
          This link stops working on {formatDate(expiresAt, 'long')}.
        </p>
      ) : null}
      <p className="mt-1">
        Prepared with Handover. Figures are the seller&rsquo;s own records and
        are not audited, appraised, or verified by Handover.
      </p>
    </footer>
  );
}
