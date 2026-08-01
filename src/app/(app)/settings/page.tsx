import { redirect } from 'next/navigation';

/** `/settings` is not a screen. Send people to the first real section. */
export default function SettingsIndexPage() {
  redirect('/settings/organization');
}
