/**
 * `legal.cleanliness` — is there anything in the file that stops a closing,
 * or follows the buyer home afterwards?
 *
 * Two of the five metrics deliberately skip the 75 rung (`docs/score-spec.md`
 * §6): a material dispute or an outstanding lien should produce a visible
 * step-down, not a gentle slope.
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  LegalCleanlinessOutput,
  ProjectionResult,
} from '@/contracts/projections';

import { percentOf, roundOrNull } from '../math';
import {
  assemblePillar,
  type MetricComputation,
  type PillarDetail,
} from '../pillar-kit';
import { businessEntityId, readBusinessBoolean, readBusinessNumber } from '../read';
import { asBoolean, asString } from '../snapshot';

export const LEGAL_CLEANLINESS_VERSION = 1;

/**
 * The coverages an operating business of this size is expected to carry.
 * A missing one counts against `legal.permits_insurance_current_pct`.
 */
export const REQUIRED_COVERAGES = [
  'general_liability',
  'workers_comp',
  'commercial_auto',
] as const;

export type RequiredCoverage = (typeof REQUIRED_COVERAGES)[number];

export const COVERAGE_LABEL: Record<RequiredCoverage, string> = {
  general_liability: 'General liability',
  workers_comp: "Workers' compensation",
  commercial_auto: 'Commercial auto',
};

/** Enum values across the taxonomy that mean "we have not looked". */
const UNKNOWN_ANSWERS = new Set(['unknown', '', 'not_checked']);

export interface AssignabilityRow {
  entityId: string;
  name: string;
  kind: 'customer' | 'supplier' | 'lease' | 'license';
  factKey: string;
  answer: string | null;
  known: boolean;
  factId: string | null;
}

export interface LicenceRow {
  entityId: string;
  name: string;
  expiresOn: string | null;
  expired: boolean | null;
  transferability: string | null;
  factIds: string[];
}

export interface LegalCleanlinessDetail
  extends LegalCleanlinessOutput,
    Omit<PillarDetail, 'pillarKey' | 'metrics'> {
  pillarKey: 'legal_cleanup';
  metrics: PillarDetail['metrics'];
  assignability: AssignabilityRow[];
  licences: LicenceRow[];
  coveragesInForce: string[];
  missingCoverages: RequiredCoverage[];
  employeesWithIpAssignment: number;
  employeeCount: number;
  changeOfControlRevenuePct: number | null;
}

export function computeLegalCleanliness(
  snapshot: FactSnapshot,
): ProjectionResult<LegalCleanlinessDetail> {
  const businessId = businessEntityId(snapshot);

  // -- Assignability -----------------------------------------------------
  const assignability: AssignabilityRow[] = [];

  const pushAssignability = (
    kind: AssignabilityRow['kind'],
    entityType: 'customer' | 'vendor' | 'contract',
    factKey: string,
    requiresContract: boolean,
  ) => {
    for (const entity of snapshot.entities(entityType)) {
      const fact = snapshot.fact(entity.id, factKey);

      if (requiresContract) {
        const contractKey =
          kind === 'customer'
            ? 'customer.contract_in_place'
            : 'supplier.contract_in_place';
        const hasContract = asBoolean(
          snapshot.fact(entity.id, contractKey)?.value,
        );
        // Only agreements that exist can be assignable or not.
        if (hasContract !== true && fact === undefined) continue;
      } else if (fact === undefined) {
        continue;
      }

      const answer = asString(fact?.value)?.trim().toLowerCase() ?? null;

      assignability.push({
        entityId: entity.id,
        name: entity.name,
        kind,
        factKey,
        answer,
        known: answer !== null && !UNKNOWN_ANSWERS.has(answer),
        factId: fact?.id ?? null,
      });
    }
  };

  pushAssignability('customer', 'customer', 'customer.contract_assignable', true);
  pushAssignability('supplier', 'vendor', 'supplier.contract_assignable', true);
  pushAssignability('lease', 'contract', 'lease.assignability', false);
  pushAssignability('license', 'contract', 'license.transferability', false);

  const assignabilityKnownPct =
    assignability.length > 0
      ? roundOrNull(
          percentOf(
            assignability.filter((row) => row.known).length,
            assignability.length,
          ),
          1,
        )
      : null;

  const changeOfControl = readBusinessNumber(
    snapshot,
    'legal.contracts_change_of_control_pct',
  );

  // -- Licences and insurance --------------------------------------------
  const licences: LicenceRow[] = snapshot
    .entities('contract')
    .map((entity) => {
      const expiryFact = snapshot.fact(entity.id, 'license.expiration_date');
      const transferFact = snapshot.fact(entity.id, 'license.transferability');

      if (expiryFact === undefined && transferFact === undefined) return null;

      const expiresOn = asString(expiryFact?.value) ?? null;
      const cutoff = snapshot.cutoff.slice(0, 10);

      return {
        entityId: entity.id,
        name: entity.name,
        expiresOn,
        expired: expiresOn === null ? null : expiresOn.slice(0, 10) < cutoff,
        transferability: asString(transferFact?.value) ?? null,
        factIds: [expiryFact?.id, transferFact?.id].filter(
          (id): id is string => Boolean(id),
        ),
      } satisfies LicenceRow;
    })
    .filter((licence): licence is LicenceRow => licence !== null);

  const coverageFacts = snapshot.all('insurance.policy_type');
  const coveragesInForce = [
    ...new Set(
      coverageFacts
        .map((fact) => asString(fact.value)?.trim().toLowerCase())
        .filter((value): value is string => Boolean(value)),
    ),
  ];

  const missingCoverages = REQUIRED_COVERAGES.filter(
    (coverage) => !coveragesInForce.includes(coverage),
  );

  const licencesWithDate = licences.filter((licence) => licence.expired !== null);

  const permitsDenominator = licencesWithDate.length + REQUIRED_COVERAGES.length;

  const permitsNumerator =
    licencesWithDate.filter((licence) => licence.expired === false).length +
    (REQUIRED_COVERAGES.length - missingCoverages.length);

  const permitsInsuranceCurrentPct =
    licencesWithDate.length > 0 || coverageFacts.length > 0
      ? roundOrNull(percentOf(permitsNumerator, permitsDenominator), 1)
      : null;

  // -- Open matters and liens ---------------------------------------------
  const openMatters = readBusinessNumber(snapshot, 'legal.litigation_open_count');

  const lienCount = readBusinessNumber(
    snapshot,
    'legal.liens_or_judgments_count',
  );
  const lienFlag = readBusinessBoolean(
    snapshot,
    'legal.liens_or_judgments_outstanding',
  );

  /**
   * The count is preferred. When only the yes/no flag exists, `false` is a
   * real answer meaning zero; `true` without a count is not enough to band,
   * so it stays unavailable rather than being guessed at "one".
   */
  let liens: number | null = lienCount.value;
  let lienNote: string | undefined;
  let lienFactIds = lienCount.factId ? [lienCount.factId] : [];

  if (liens === null && lienFlag.value === false) {
    liens = 0;
    lienNote = 'No outstanding liens or judgments reported.';
    lienFactIds = lienFlag.factId ? [lienFlag.factId] : [];
  } else if (liens === null && lienFlag.value === true) {
    lienNote =
      'Liens or judgments are outstanding, but how many has not been established. The metric stays unscored rather than guessing a number.';
  }

  // -- Employee IP assignment ---------------------------------------------
  const people = snapshot.entities('person');
  const ipAnswers = people
    .map((person) => ({
      person,
      fact: snapshot.fact(person.id, 'employee.ip_assignment_signed'),
    }))
    .filter((row) => row.fact !== undefined);

  const ipSigned = ipAnswers.filter(
    (row) => asBoolean(row.fact?.value) === true,
  ).length;

  const ipAssignmentPct =
    ipAnswers.length > 0
      ? roundOrNull(percentOf(ipSigned, ipAnswers.length), 1)
      : null;

  const metrics: MetricComputation[] = [
    {
      key: 'legal.assignability_known_pct',
      value: assignabilityKnownPct,
      factIds: assignability
        .map((row) => row.factId)
        .filter((id): id is string => Boolean(id)),
      missingInputs: [
        'customer.contract_assignable',
        'supplier.contract_assignable',
        'lease.assignability',
        'license.transferability',
      ],
      note:
        assignabilityKnownPct === null
          ? undefined
          : `${assignability.filter((row) => row.known).length} of ${assignability.length} agreements have a recorded answer on whether they survive a change of owner.`,
    },
    {
      key: 'legal.permits_insurance_current_pct',
      value: permitsInsuranceCurrentPct,
      factIds: [
        ...licences.flatMap((licence) => licence.factIds),
        ...coverageFacts.map((fact) => fact.id),
      ],
      missingInputs: ['license.expiration_date', 'insurance.policy_type'],
      note:
        permitsInsuranceCurrentPct === null
          ? undefined
          : `${permitsNumerator} of ${permitsDenominator} items are current: ${licencesWithDate.filter((licence) => licence.expired === false).length} of ${licencesWithDate.length} licences unexpired, and ${REQUIRED_COVERAGES.length - missingCoverages.length} of ${REQUIRED_COVERAGES.length} expected insurance coverages in force${
              missingCoverages.length > 0
                ? ` (missing: ${missingCoverages.map((coverage) => COVERAGE_LABEL[coverage].toLowerCase()).join(', ')})`
                : ''
            }.`,
    },
    {
      key: 'legal.open_material_matter_count',
      value: roundOrNull(openMatters.value, 0),
      factIds: openMatters.factId ? [openMatters.factId] : [],
      missingInputs: ['legal.litigation_open_count'],
    },
    {
      key: 'legal.unresolved_lien_count',
      value: roundOrNull(liens, 0),
      factIds: lienFactIds,
      missingInputs: [
        'legal.liens_or_judgments_count',
        'legal.liens_or_judgments_outstanding',
      ],
      note: lienNote,
    },
    {
      key: 'legal.ip_employee_assignment_pct',
      value: ipAssignmentPct,
      factIds: ipAnswers
        .map((row) => row.fact?.id)
        .filter((id): id is string => Boolean(id)),
      missingInputs: ['employee.ip_assignment_signed'],
      note:
        ipAssignmentPct === null
          ? undefined
          : `${ipSigned} of ${ipAnswers.length} people have signed an assignment agreement.`,
    },
  ];

  const pillar = assemblePillar('legal_cleanup', metrics);

  const openMatterRows: LegalCleanlinessDetail['openMatters'] = [];

  if ((openMatters.value ?? 0) > 0) {
    openMatterRows.push({
      entityId: businessId ?? 'business',
      name: `${openMatters.value} open ${openMatters.value === 1 ? 'matter' : 'matters'}`,
      category: 'litigation',
      severity: (openMatters.value ?? 0) >= 2 ? 'high' : 'medium',
    });
  }

  if ((liens ?? 0) > 0) {
    openMatterRows.push({
      entityId: businessId ?? 'business',
      name: `${liens} outstanding ${liens === 1 ? 'lien or judgment' : 'liens or judgments'}`,
      category: 'lien',
      severity: (liens ?? 0) >= 3 ? 'high' : 'medium',
    });
  }

  for (const licence of licences.filter((row) => row.expired === true)) {
    openMatterRows.push({
      entityId: licence.entityId,
      name: `${licence.name} expired on ${licence.expiresOn}`,
      category: 'licence',
      severity: 'high',
    });
  }

  for (const coverage of missingCoverages) {
    openMatterRows.push({
      entityId: businessId ?? 'business',
      name: `No ${COVERAGE_LABEL[coverage].toLowerCase()} coverage recorded`,
      category: 'insurance',
      severity: 'medium',
    });
  }

  const value: LegalCleanlinessDetail = {
    ...pillar,
    pillarKey: 'legal_cleanup',
    assignabilityKnownPct,
    permitsInsuranceCurrentPct,
    openMaterialMatterCount: roundOrNull(openMatters.value, 0),
    unresolvedLienCount: roundOrNull(liens, 0),
    ipEmployeeAssignmentPct: ipAssignmentPct,
    openMatters: openMatterRows,
    assignability,
    licences,
    coveragesInForce,
    missingCoverages: [...missingCoverages],
    employeesWithIpAssignment: ipSigned,
    employeeCount: people.length,
    changeOfControlRevenuePct: roundOrNull(changeOfControl.value, 1),
  };

  return {
    value,
    usedFactIds: [
      ...new Set([
        ...pillar.usedFactIds,
        ...(changeOfControl.factId ? [changeOfControl.factId] : []),
      ]),
    ],
    missingFactKeys: pillar.missingFactKeys,
  };
}
