/**
 * `team.succession` — is there a team that can run this, and will they stay?
 */

import type { FactSnapshot } from '@/contracts/facts';
import type {
  ProjectionResult,
  TeamSuccessionOutput,
} from '@/contracts/projections';

import { median, percentOf, roundOrNull } from '../math';
import {
  assemblePillar,
  type MetricComputation,
  type PillarDetail,
} from '../pillar-kit';
import {
  businessEntityId,
  ownerEntityId,
  readBusinessNumber,
  readOwnerNumber,
} from '../read';
import { asBoolean, asNumber, asString } from '../snapshot';

export const TEAM_SUCCESSION_VERSION = 1;

export type StayLikelihood = 'likely' | 'uncertain' | 'unlikely' | 'will_retire';

const STAY_VALUES: readonly StayLikelihood[] = [
  'likely',
  'uncertain',
  'unlikely',
  'will_retire',
];

export const STAY_LABEL: Record<StayLikelihood, string> = {
  likely: 'Expected to stay',
  uncertain: 'Uncertain',
  unlikely: 'Unlikely to stay',
  will_retire: 'Retiring',
};

function toStay(value: unknown): StayLikelihood | null {
  const text = asString(value);
  if (!text) return null;
  const normalized = text.trim().toLowerCase();
  return STAY_VALUES.find((option) => option === normalized) ?? null;
}

export interface TeamMember {
  entityId: string;
  name: string;
  role: string | null;
  tenureYears: number | null;
  isKeyPerson: boolean | null;
  expectedToStay: StayLikelihood | null;
  holdsRequiredLicense: boolean | null;
  hasWrittenAgreement: boolean | null;
  ipAssignmentSigned: boolean | null;
  /** Another person on the roster shares this role. */
  hasBackup: boolean | null;
  isOwner: boolean;
  retentionRisk: boolean;
  factIds: string[];
}

export interface TeamSuccessionDetail
  extends TeamSuccessionOutput,
    Omit<PillarDetail, 'pillarKey' | 'metrics'> {
  pillarKey: 'team_succession';
  metrics: PillarDetail['metrics'];
  team: TeamMember[];
  keyPersonCount: number;
  headcount: number;
  rolesWithoutBackup: string[];
}

function normalizeRole(role: string | null): string | null {
  if (!role) return null;
  return role.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function computeTeamSuccession(
  snapshot: FactSnapshot,
): ProjectionResult<TeamSuccessionDetail> {
  const businessId = businessEntityId(snapshot);
  const ownerId = ownerEntityId(snapshot);

  const people = snapshot.entities('person');

  const roleCounts = new Map<string, number>();

  for (const person of people) {
    const role = normalizeRole(
      asString(snapshot.fact(person.id, 'employee.role')?.value) ?? null,
    );
    if (role) roleCounts.set(role, (roleCounts.get(role) ?? 0) + 1);
  }

  const licenceHolders = people.filter(
    (person) =>
      asBoolean(
        snapshot.fact(person.id, 'employee.holds_required_license')?.value,
      ) === true,
  ).length;

  const team: TeamMember[] = people.map((person) => {
    const roleFact = snapshot.fact(person.id, 'employee.role');
    const tenureFact = snapshot.fact(person.id, 'employee.tenure_years');
    const keyFact = snapshot.fact(person.id, 'employee.is_key_person');
    const stayFact = snapshot.fact(
      person.id,
      'employee.expected_to_stay_post_close',
    );
    const licenseFact = snapshot.fact(
      person.id,
      'employee.holds_required_license',
    );
    const agreementFact = snapshot.fact(
      person.id,
      'employee.has_written_agreement',
    );
    const ipFact = snapshot.fact(person.id, 'employee.ip_assignment_signed');

    const role = asString(roleFact?.value) ?? null;
    const normalized = normalizeRole(role);
    const holdsLicense = asBoolean(licenseFact?.value) ?? null;
    const stay = toStay(stayFact?.value);
    const isKey = asBoolean(keyFact?.value) ?? null;

    /**
     * A role has a backup when someone else on the roster holds the same
     * role, or — for a role that exists because of a licence — when at least
     * two people hold that licence.
     */
    let hasBackup: boolean | null = null;
    if (normalized !== null) {
      hasBackup = (roleCounts.get(normalized) ?? 0) > 1;
      if (!hasBackup && holdsLicense === true) {
        hasBackup = licenceHolders > 1;
      }
    }

    return {
      entityId: person.id,
      name: person.name,
      role,
      tenureYears: asNumber(tenureFact?.value) ?? null,
      isKeyPerson: isKey,
      expectedToStay: stay,
      holdsRequiredLicense: holdsLicense,
      hasWrittenAgreement: asBoolean(agreementFact?.value) ?? null,
      ipAssignmentSigned: asBoolean(ipFact?.value) ?? null,
      hasBackup,
      isOwner: ownerId !== null && person.id === ownerId,
      retentionRisk:
        isKey === true &&
        (stay === 'uncertain' || stay === 'unlikely' || stay === 'will_retire'),
      factIds: [
        roleFact?.id,
        tenureFact?.id,
        keyFact?.id,
        stayFact?.id,
        licenseFact?.id,
        agreementFact?.id,
        ipFact?.id,
      ].filter((id): id is string => Boolean(id)),
    } satisfies TeamMember;
  });

  const teamFactIds = team.flatMap((member) => member.factIds);

  // -- Key roles with a backup ------------------------------------------
  const keyPeople = team.filter((member) => member.isKeyPerson === true);
  const keyWithKnownBackup = keyPeople.filter(
    (member) => member.hasBackup !== null,
  );

  const keyRolesWithBackupPct =
    keyWithKnownBackup.length > 0
      ? roundOrNull(
          percentOf(
            keyWithKnownBackup.filter((member) => member.hasBackup === true)
              .length,
            keyWithKnownBackup.length,
          ),
          1,
        )
      : null;

  // -- Longest unattended stretch ----------------------------------------
  const daysAway = readOwnerNumber(
    snapshot,
    'owner.longest_consecutive_days_away_12m',
  );

  // -- Retention risk -----------------------------------------------------
  const stayAnswered = keyPeople.some(
    (member) => member.expectedToStay !== null,
  );

  const retentionRiskCount = stayAnswered
    ? team.filter((member) => member.retentionRisk).length
    : null;

  // -- Turnover -----------------------------------------------------------
  const turnover = readBusinessNumber(snapshot, 'people.turnover_rate_annual');

  // -- Median tenure ------------------------------------------------------
  const tenures = team
    .filter((member) => !member.isOwner && member.tenureYears !== null)
    .map((member) => member.tenureYears as number);

  const medianTenure = tenures.length > 0 ? roundOrNull(median(tenures), 1) : null;

  const rolesWithoutBackup = [
    ...new Set(
      keyPeople
        .filter((member) => member.hasBackup === false && member.role)
        .map((member) => member.role as string),
    ),
  ];

  const metrics: MetricComputation[] = [
    {
      key: 'team.key_roles_with_backup_pct',
      value: keyRolesWithBackupPct,
      factIds: keyPeople.flatMap((member) => member.factIds),
      missingInputs: ['employee.is_key_person', 'employee.role'],
      note:
        keyRolesWithBackupPct === null
          ? undefined
          : `${keyWithKnownBackup.filter((member) => member.hasBackup === true).length} of ${keyWithKnownBackup.length} hard-to-replace people have someone else who could cover the role.${
              rolesWithoutBackup.length > 0
                ? ` No cover for: ${rolesWithoutBackup.join(', ')}.`
                : ''
            }`,
    },
    {
      key: 'team.manager_unattended_days',
      value: roundOrNull(daysAway.value, 0),
      factIds: daysAway.factId ? [daysAway.factId] : [],
      missingInputs: ['owner.longest_consecutive_days_away_12m'],
    },
    {
      key: 'team.high_retention_risk_count',
      value: retentionRiskCount,
      factIds: keyPeople.flatMap((member) => member.factIds),
      missingInputs: [
        'employee.is_key_person',
        'employee.expected_to_stay_post_close',
      ],
    },
    {
      key: 'team.voluntary_turnover_pct',
      value: roundOrNull(turnover.value, 1),
      factIds: turnover.factId ? [turnover.factId] : [],
      missingInputs: ['people.turnover_rate_annual'],
    },
    {
      key: 'team.median_tenure_years',
      value: medianTenure,
      factIds: team
        .filter((member) => !member.isOwner && member.tenureYears !== null)
        .flatMap((member) => member.factIds),
      missingInputs: ['employee.tenure_years'],
      note:
        medianTenure === null
          ? undefined
          : `Half the team has been here longer than ${medianTenure} years, across ${tenures.length} ${tenures.length === 1 ? 'person' : 'people'} excluding you.`,
    },
  ];

  const pillar = assemblePillar('team_succession', metrics);

  const value: TeamSuccessionDetail = {
    ...pillar,
    pillarKey: 'team_succession',
    keyRolesWithBackupPct,
    managerUnattendedDays: roundOrNull(daysAway.value, 0),
    highRetentionRiskCount: retentionRiskCount,
    voluntaryTurnoverPct: roundOrNull(turnover.value, 1),
    medianTenureYears: medianTenure,
    keyPeople: keyPeople.map((member) => ({
      entityId: member.entityId,
      name: member.name,
      tenureYears: member.tenureYears,
      expectedToStay: member.expectedToStay,
      hasBackup: member.hasBackup,
    })),
    team,
    keyPersonCount: keyPeople.length,
    headcount: team.length,
    rolesWithoutBackup,
  };

  return {
    value,
    usedFactIds: [...new Set([...pillar.usedFactIds, ...teamFactIds])],
    missingFactKeys: pillar.missingFactKeys,
  };
}
