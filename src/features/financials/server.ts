import 'server-only';

import { loadAnalysis, type AnalysisContext } from '@/features/analysis';
import { requireOrgContext } from '@/features/org';

export interface FinancialContext extends AnalysisContext {
  orgName: string;
  canWrite: boolean;
}

/**
 * Authenticated, request-cached context shared by all five money screens.
 * The numbers are projection outputs over the same resolved fact snapshot.
 */
export async function financialContext(
  returnTo: string,
): Promise<FinancialContext> {
  const org = await requireOrgContext(returnTo);
  const analysis = await loadAnalysis(org.org.id);

  return {
    ...analysis,
    orgName: org.org.name,
    canWrite: org.canWrite,
  };
}
