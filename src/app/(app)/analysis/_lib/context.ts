import 'server-only';

import { loadAnalysis, type AnalysisContext } from '@/features/analysis';
import { requireOrgContext } from '@/features/org';

/**
 * Every analysis and financials page starts here.
 *
 * `requireOrgContext` handles the session and the organization; `loadAnalysis`
 * is request-cached, so twelve screens sharing one navigation still read the
 * database once.
 */
export async function analysisContext(returnTo?: string): Promise<
  AnalysisContext & { orgName: string; canWrite: boolean }
> {
  const org = await requireOrgContext(returnTo);
  const analysis = await loadAnalysis(org.org.id);

  return { ...analysis, orgName: org.org.name, canWrite: org.canWrite };
}
