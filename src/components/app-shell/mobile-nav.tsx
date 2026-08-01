'use client';

import { useState, type ReactNode } from 'react';

import { Button, Drawer } from '@/components/ui';

import { SidebarNav, type SidebarNavProps } from './sidebar-nav';
import { Wordmark } from './wordmark';

export interface MobileNavProps extends SidebarNavProps {
  /** Rendered above the nav inside the drawer — usually the OrgSwitcher. */
  header?: ReactNode;
}

/** The hamburger and its drawer. Hidden from `lg` up, where the sidebar shows. */
export function MobileNav({ header, ...navProps }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        iconOnly
        aria-label="Open navigation"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="lg:hidden"
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        >
          <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
        </svg>
      </Button>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        side="left"
        width="sm"
        title={<Wordmark href={null} />}
      >
        {header ? <div className="mb-5">{header}</div> : null}
        <SidebarNav {...navProps} onNavigate={() => setOpen(false)} />
      </Drawer>
    </>
  );
}
