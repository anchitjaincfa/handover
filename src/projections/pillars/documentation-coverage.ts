/**
 * `documentation.coverage` — could a competent stranger run the operation
 * from what is written down?
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  DocumentationCoverageOutput,
  ProjectionResult,
} from '@/contracts/projections';

import { percentOf, roundOrNull } from '../math';
import {
  assemblePillar,
  type MetricComputation,
  type PillarDetail,
} from '../pillar-kit';
import { businessEntityId, readBusinessNumber } from '../read';
import { asBoolean, asString } from '../snapshot';

export const DOCUMENTATION_COVERAGE_VERSION = 1;

export type ProcessDocumentation =
  | 'written_and_current'
  | 'written_but_stale'
  | 'partial'
  | 'not_written';

const DOCUMENTATION_VALUES: readonly ProcessDocumentation[] = [
  'written_and_current',
  'written_but_stale',
  'partial',
  'not_written',
];

export const DOCUMENTATION_LABEL: Record<ProcessDocumentation, string> = {
  written_and_current: 'Written and current',
  written_but_stale: 'Written but out of date',
  partial: 'Partly written',
  not_written: 'Not written down',
};

export type SystemTransferability =
  | 'transfers_with_entity'
  | 'vendor_form_required'
  | 'new_account_required'
  | 'not_transferable'
  | 'unknown';

function toDocumentation(value: unknown): ProcessDocumentation | null {
  const text = asString(value);
  if (!text) return null;
  const normalized = text.trim().toLowerCase();
  return DOCUMENTATION_VALUES.find((option) => option === normalized) ?? null;
}

export interface DocumentedProcess {
  entityId: string;
  name: string;
  documentation: ProcessDocumentation | null;
  tested: boolean | null;
  ownerRole: string | null;
  factIds: string[];
}

export interface CriticalSystem {
  entityId: string;
  name: string;
  transferPlanDocumented: boolean | null;
  transferability: SystemTransferability | null;
  dataExport: string | null;
  factIds: string[];
}

export interface DocumentationCoverageDetail
  extends DocumentationCoverageOutput,
    Omit<PillarDetail, 'pillarKey' | 'metrics'> {
  pillarKey: 'documentation';
  metrics: PillarDetail['metrics'];
  coreProcesses: DocumentedProcess[];
  criticalSystems: CriticalSystem[];
  writtenProcessCount: number;
  testedProcessCount: number;
}

export function computeDocumentationCoverage(
  snapshot: FactSnapshot,
): ProjectionResult<DocumentationCoverageDetail> {
  const businessId = businessEntityId(snapshot);

  // -- Core processes ----------------------------------------------------
  const coreProcesses: DocumentedProcess[] = snapshot
    .entities('process')
    .map((entity) => {
      const documentedFact = snapshot.fact(
        entity.id,
        'ops.core_process.documented',
      );
      const testedFact = snapshot.fact(entity.id, 'ops.sop.tested_within_12m');
      const ownerRoleFact = snapshot.fact(
        entity.id,
        'ops.core_process.owner_role',
      );

      if (documentedFact === undefined && testedFact === undefined) return null;

      return {
        entityId: entity.id,
        name: entity.name,
        documentation: toDocumentation(documentedFact?.value),
        tested: asBoolean(testedFact?.value) ?? null,
        ownerRole: asString(ownerRoleFact?.value) ?? null,
        factIds: [documentedFact?.id, testedFact?.id, ownerRoleFact?.id].filter(
          (id): id is string => Boolean(id),
        ),
      } satisfies DocumentedProcess;
    })
    .filter((process): process is DocumentedProcess => process !== null);

  const processFactIds = coreProcesses.flatMap((process) => process.factIds);

  const withDocumentation = coreProcesses.filter(
    (process) => process.documentation !== null,
  );

  const currentlyWritten = withDocumentation.filter(
    (process) => process.documentation === 'written_and_current',
  );

  const writtenAtAll = withDocumentation.filter(
    (process) =>
      process.documentation === 'written_and_current' ||
      process.documentation === 'written_but_stale' ||
      process.documentation === 'partial',
  );

  const statedCoverage = readBusinessNumber(snapshot, 'ops.sop_coverage_pct');

  const criticalSopCoveragePct =
    withDocumentation.length > 0
      ? roundOrNull(
          percentOf(currentlyWritten.length, withDocumentation.length),
          1,
        )
      : roundOrNull(statedCoverage.value, 1);

  // -- Tested procedures --------------------------------------------------
  /**
   * A tested SOP has been followed by someone other than its author in the
   * last twelve months (`docs/score-spec.md` §6). The denominator is the
   * procedures that exist: you cannot test one that was never written.
   */
  const testedProcesses = writtenAtAll.filter(
    (process) => process.tested === true,
  );

  const testedPct =
    withDocumentation.length === 0
      ? null
      : writtenAtAll.length === 0
        ? 0
        : roundOrNull(percentOf(testedProcesses.length, writtenAtAll.length), 1);

  // -- Critical systems ---------------------------------------------------
  const criticalSystems: CriticalSystem[] = snapshot
    .entities('system')
    .map((entity) => {
      const criticalFact = snapshot.fact(entity.id, 'system.is_business_critical');
      if (asBoolean(criticalFact?.value) !== true) return null;

      const planFact = snapshot.fact(
        entity.id,
        'system.access_transfer_procedure_documented',
      );
      const transferFact = snapshot.fact(entity.id, 'system.transferable_at_close');
      const exportFact = snapshot.fact(entity.id, 'system.data_export_available');

      return {
        entityId: entity.id,
        name: entity.name,
        transferPlanDocumented: asBoolean(planFact?.value) ?? null,
        transferability:
          (asString(transferFact?.value) as SystemTransferability | undefined) ??
          null,
        dataExport: asString(exportFact?.value) ?? null,
        factIds: [
          criticalFact?.id,
          planFact?.id,
          transferFact?.id,
          exportFact?.id,
        ].filter((id): id is string => Boolean(id)),
      } satisfies CriticalSystem;
    })
    .filter((system): system is CriticalSystem => system !== null);

  const systemsWithAnswer = criticalSystems.filter(
    (system) => system.transferPlanDocumented !== null,
  );

  const systemTransferPlanPct =
    systemsWithAnswer.length > 0
      ? roundOrNull(
          percentOf(
            systemsWithAnswer.filter(
              (system) => system.transferPlanDocumented === true,
            ).length,
            systemsWithAnswer.length,
          ),
          1,
        )
      : null;

  // -- Currency of what is written ----------------------------------------
  /**
   * The taxonomy has no "last reviewed" date on a procedure. The enum carries
   * the answer instead: `written_and_current` vs `written_but_stale`, against
   * everything that has been written at all.
   */
  const currentWithin12mPct =
    writtenAtAll.length > 0
      ? roundOrNull(percentOf(currentlyWritten.length, writtenAtAll.length), 1)
      : null;

  const metrics: MetricComputation[] = [
    {
      key: 'documentation.critical_sop_coverage_pct',
      value: criticalSopCoveragePct,
      factIds:
        withDocumentation.length > 0
          ? withDocumentation.flatMap((process) => process.factIds)
          : statedCoverage.factId
            ? [statedCoverage.factId]
            : [],
      missingInputs: ['ops.core_process.documented', 'ops.sop_coverage_pct'],
      note:
        criticalSopCoveragePct === null
          ? undefined
          : withDocumentation.length > 0
            ? `${currentlyWritten.length} of ${withDocumentation.length} core processes have a written procedure that is still current.`
            : `Taken from the stated coverage figure; no process-by-process list has been built yet.`,
    },
    {
      key: 'documentation.tested_sop_pct',
      value: testedPct,
      factIds: processFactIds,
      missingInputs: ['ops.sop.tested_within_12m'],
      note:
        testedPct === null
          ? undefined
          : writtenAtAll.length === 0
            ? 'Nothing is written down, so nothing has been tested.'
            : `${testedProcesses.length} of ${writtenAtAll.length} written procedures have been followed by someone other than the author in the last year.`,
    },
    {
      key: 'documentation.system_transfer_plan_pct',
      value: systemTransferPlanPct,
      factIds: criticalSystems.flatMap((system) => system.factIds),
      missingInputs: [
        'system.is_business_critical',
        'system.access_transfer_procedure_documented',
      ],
      note:
        systemTransferPlanPct === null
          ? undefined
          : `${systemsWithAnswer.filter((system) => system.transferPlanDocumented === true).length} of ${systemsWithAnswer.length} business-critical systems have a written handover procedure. The procedure, never the password.`,
    },
    {
      key: 'documentation.current_within_12m_pct',
      value: currentWithin12mPct,
      factIds: writtenAtAll.flatMap((process) => process.factIds),
      missingInputs: ['ops.core_process.documented'],
      note:
        currentWithin12mPct === null
          ? undefined
          : `${currentlyWritten.length} of ${writtenAtAll.length} written procedures are marked current rather than out of date.`,
    },
  ];

  const pillar = assemblePillar('documentation', metrics);

  const value: DocumentationCoverageDetail = {
    ...pillar,
    pillarKey: 'documentation',
    criticalSopCoveragePct,
    testedSopPct: testedPct,
    systemTransferPlanPct,
    currentWithin12MonthsPct: currentWithin12mPct,
    processes: coreProcesses.map((process) => ({
      entityId: process.entityId,
      name: process.name,
      critical: true,
      documented: process.documentation === 'written_and_current',
      tested: process.tested === true,
      lastUpdated: null,
    })),
    coreProcesses,
    criticalSystems,
    writtenProcessCount: writtenAtAll.length,
    testedProcessCount: testedProcesses.length,
  };

  return {
    value,
    usedFactIds: pillar.usedFactIds,
    missingFactKeys: pillar.missingFactKeys,
  };
}
