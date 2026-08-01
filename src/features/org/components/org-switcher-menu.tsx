'use client';

import Link from 'next/link';
import { useId, useRef } from 'react';

import { Label, Select, buttonClasses, cx } from '@/components/ui';

import { switchOrgAction } from '../actions';
import type { OrgSummary } from '../types';

export interface OrgSwitcherMenuProps {
  current: OrgSummary;
  memberships: readonly OrgSummary[];
  className?: string;
}

/**
 * The switching control that plugs into `AppShell`'s `orgSwitcherAction` slot.
 *
 * A labelled `<select>` inside a form rather than a pop-up menu: it is one tab
 * stop, it works with a screen reader and a keyboard with no extra code, and
 * on a phone it opens the native picker. With one organization it collapses to
 * a link, because a chooser with one choice is just noise.
 */
export function OrgSwitcherMenu({
  current,
  memberships,
  className,
}: OrgSwitcherMenuProps) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);

  if (memberships.length < 2) {
    return (
      <Link
        href="/settings/organization"
        className={cx(
          buttonClasses({ variant: 'ghost', size: 'sm' }),
          className,
        )}
      >
        Manage
      </Link>
    );
  }

  return (
    <form ref={formRef} action={switchOrgAction} className={cx('contents', className)}>
      <Label htmlFor={id} className="sr-only">
        Choose which business to work on
      </Label>

      <Select
        id={id}
        name="orgId"
        size="sm"
        defaultValue={current.id}
        onChange={() => formRef.current?.requestSubmit()}
        options={memberships.map((membership) => ({
          value: membership.id,
          label: membership.name,
        }))}
        className="max-w-40"
      />

      <noscript>
        <button type="submit" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
          Switch
        </button>
      </noscript>
    </form>
  );
}
