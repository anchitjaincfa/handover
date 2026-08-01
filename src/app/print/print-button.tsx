'use client';

import { Button } from '@/components/ui';

/**
 * Labelled for what it actually does.
 *
 * Handover has no PDF renderer and does not pretend to. The browser's print
 * dialog produces a better-typeset file than anything we would ship, and every
 * platform an owner might be on already has "Save as PDF" in it.
 */
export function PrintButton({ label = 'Print / Save as PDF' }: { label?: string }) {
  return (
    <Button
      type="button"
      size="sm"
      data-print="hide"
      onClick={() => window.print()}
    >
      {label}
    </Button>
  );
}
