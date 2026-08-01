import type { RouteIcon } from '@/contracts/routes';

import { cx } from '@/components/ui';

/**
 * One 16px line-icon per `RouteIcon` in the frozen route manifest. Hand-drawn
 * so the kit stays dependency-free and the stroke weight matches the type.
 * Everything is `currentColor` and `aria-hidden` — the label carries meaning.
 */

const PATHS: Record<RouteIcon, string> = {
  home: 'M2.5 6.8 8 2.5l5.5 4.3V13a.5.5 0 0 1-.5.5h-3v-4h-4v4H3a.5.5 0 0 1-.5-.5V6.8Z',
  gauge: 'M2.4 12a5.6 5.6 0 1 1 11.2 0M8 12 10.6 7.6',
  play: 'M4 3.4v9.2l7.6-4.6L4 3.4Z',
  building: 'M3.5 13.5v-11h6v11M9.5 6.5h3v7M5.5 5h2M5.5 7.6h2M5.5 10.2h2M2 13.5h12',
  message: 'M2.5 4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H6.6L3.6 13.4V11h-.1a1 1 0 0 1-1-1V4Z',
  checklist: 'M6 4.2h7.5M6 8h7.5M6 11.8h7.5M2.6 4.2l1 1 1.6-1.8M2.6 8l1 1 1.6-1.8M2.6 11.8l1 1 1.6-1.8',
  alert: 'M8 2.4 14.6 13.3H1.4L8 2.4ZM8 6.7v3.1M8 11.6h.01',
  chart: 'M2.5 13.5V2.6M2.5 13.5h11M5 11V7.4M8 11V4.6M11 11V8.8',
  users: 'M6 8a2.3 2.3 0 1 0 0-4.6A2.3 2.3 0 0 0 6 8ZM1.8 13.2c0-2.2 1.9-3.6 4.2-3.6s4.2 1.4 4.2 3.6M10.6 3.7a2.2 2.2 0 0 1 0 4.3M11.6 9.8c1.6.4 2.6 1.5 2.6 3.2',
  file: 'M4 2.5h4.6L12 5.9v7.6H4V2.5ZM8.5 2.6v3.4h3.4',
  book: 'M3 3.2c1.8-.7 3.4-.7 5 .3v9.2c-1.6-1-3.2-1-5-.3V3.2ZM13 3.2c-1.8-.7-3.4-.7-5 .3v9.2c1.6-1 3.2-1 5-.3V3.2Z',
  money: 'M8 2.6v10.8M10.3 5.1c-.5-.8-1.4-1.2-2.5-1.2-1.4 0-2.4.7-2.4 1.9 0 2.7 5.2 1.4 5.2 4.2 0 1.3-1.1 2.1-2.6 2.1-1.3 0-2.3-.5-2.8-1.4',
  target: 'M8 13.6A5.6 5.6 0 1 0 8 2.4a5.6 5.6 0 0 0 0 11.2ZM8 10.7a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4ZM8 8h.01',
  share: 'M11.4 5.6a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6ZM4.2 9.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6ZM11.4 14a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6ZM5.8 7.1l4-1.6M5.8 8.9l4 1.6',
  print: 'M4.5 6V2.5h7V6M4.5 11.5H3a.5.5 0 0 1-.5-.5V7a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v4a.5.5 0 0 1-.5.5h-1.5M4.5 9.5h7v4h-7v-4Z',
  activity: 'M1.8 8h2.8l1.7-4.6 2.6 9L11 8h3.2',
  briefcase: 'M2.5 5.5h11v8h-11v-8ZM6 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M2.5 8.8c1.9.7 3.7 1 5.5 1s3.6-.3 5.5-1',
  settings:
    'M8 10.1a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2ZM8 1.8l1 1.6 1.9-.4.5 1.8 1.8.6-.5 1.8L14 8l-1.3 1.4.5 1.8-1.8.6-.5 1.8-1.9-.4-1 1.6-1-1.6-1.9.4-.5-1.8-1.8-.6.5-1.8L2 8l1.3-1.4-.5-1.8 1.8-.6.5-1.8 1.9.4 1-1.6Z',
  shield: 'M8 2.2 13 4v4c0 3-2.2 4.9-5 5.8C5.2 12.9 3 11 3 8V4l5-1.8Z',
  'credit-card': 'M2 5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5ZM2 6.9h12M4.4 9.9h2.2',
  database:
    'M8 5.4c3 0 5.4-.8 5.4-1.7S11 2 8 2 2.6 2.8 2.6 3.7 5 5.4 8 5.4ZM2.6 3.7v8.6c0 1 2.4 1.7 5.4 1.7s5.4-.8 5.4-1.7V3.7M2.6 8c0 1 2.4 1.7 5.4 1.7s5.4-.8 5.4-1.7',
};

export interface NavIconProps {
  icon: RouteIcon;
  className?: string;
}

export function NavIcon({ icon, className }: NavIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx('h-4 w-4 shrink-0', className)}
    >
      <path d={PATHS[icon]} />
    </svg>
  );
}
