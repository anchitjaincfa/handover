'use client';

import { useEffect, useState } from 'react';

import { cx } from '@/components/ui';

export type ThemeChoice = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'handover.theme';

/**
 * The inline script that applies the stored theme before first paint, so a
 * dark-mode user never sees a flash of the light palette. Rendered by the root
 * layout inside `<head>`.
 */
export const THEME_INIT_SCRIPT = `
(function(){try{
var t=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}
}catch(e){}})();
`.trim();

function apply(choice: ThemeChoice) {
  const root = document.documentElement;

  if (choice === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', choice);
  }

  try {
    if (choice === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Private browsing. The choice still applies for this page view.
  }
}

/**
 * Three-way theme control: follow the operating system, or pin light or dark.
 * The `data-theme` attribute set here beats `prefers-color-scheme` in
 * `globals.css`, in both directions.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const [choice, setChoice] = useState<ThemeChoice>('system');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'light' || stored === 'dark') setChoice(stored);
    } catch {
      // Ignore — default to following the system.
    }
  }, []);

  const options: { value: ThemeChoice; label: string; glyph: React.ReactNode }[] = [
    { value: 'light', label: 'Light', glyph: <SunGlyph /> },
    { value: 'system', label: 'System', glyph: <SystemGlyph /> },
    { value: 'dark', label: 'Dark', glyph: <MoonGlyph /> },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      data-print="hide"
      className={cx(
        'inline-flex items-center gap-0.5 rounded-md border border-line bg-surface-sunken p-0.5',
        className,
      )}
    >
      {options.map((option) => {
        const active = mounted && choice === option.value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.label}
            title={option.label}
            onClick={() => {
              setChoice(option.value);
              apply(option.value);
            }}
            className={cx(
              'inline-flex h-6 w-6 items-center justify-center rounded-sm transition-colors',
              active
                ? 'bg-surface text-ink-strong shadow-card'
                : 'text-ink-faint hover:text-ink',
            )}
          >
            {option.glyph}
          </button>
        );
      })}
    </div>
  );
}

const GLYPH_PROPS = {
  viewBox: '0 0 14 14',
  'aria-hidden': true,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className: 'h-3.5 w-3.5',
};

function SunGlyph() {
  return (
    <svg {...GLYPH_PROPS}>
      <circle cx="7" cy="7" r="2.6" />
      <path d="M7 1.4v1.3M7 11.3v1.3M1.4 7h1.3M11.3 7h1.3M3.1 3.1l.9.9M10 10l.9.9M10.9 3.1l-.9.9M4 10l-.9.9" />
    </svg>
  );
}

function MoonGlyph() {
  return (
    <svg {...GLYPH_PROPS}>
      <path d="M11.6 8.6A5 5 0 0 1 5.4 2.4a5 5 0 1 0 6.2 6.2Z" />
    </svg>
  );
}

function SystemGlyph() {
  return (
    <svg {...GLYPH_PROPS}>
      <rect x="1.8" y="2.6" width="10.4" height="7.2" rx="1" />
      <path d="M5 11.9h4" />
    </svg>
  );
}
