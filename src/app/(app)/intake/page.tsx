import { redirect } from 'next/navigation';

import { loadIntakeState } from '@/features/intake';
import { requireOrgContext } from '@/features/org';

/**
 * `/intake` has no screen of its own. It works out where someone left off and
 * sends them there, so "carry on" is one click from anywhere in the app.
 */
export default async function IntakeIndexPage() {
  const context = await requireOrgContext('/intake');
  const state = await loadIntakeState(context.org.id);

  redirect(state.complete ? '/intake/done' : `/intake/${state.resumeStepId}`);
}
