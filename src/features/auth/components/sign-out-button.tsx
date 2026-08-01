import { Button, buttonClasses } from '@/components/ui';

import { signOutAction } from '../actions';

/**
 * Sign out. A form POST rather than a link, so a prefetcher, a scanner or a
 * mistyped URL can never end someone's session for them.
 */
export function SignOutButton({
  size = 'sm',
  label = 'Sign out',
}: {
  size?: 'sm' | 'md';
  label?: string;
}) {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="ghost" size={size}>
        {label}
      </Button>
    </form>
  );
}

/** The same thing as a plain link-styled control, for dense footers. */
export function SignOutLink() {
  return (
    <form action={signOutAction} className="inline">
      <button
        type="submit"
        className={buttonClasses({ variant: 'ghost', size: 'sm' })}
      >
        Sign out
      </button>
    </form>
  );
}
