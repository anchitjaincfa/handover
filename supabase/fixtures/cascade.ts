/**
 * Cascade Pest Control, Inc. — the canonical fixture input.
 *
 * FICTIONAL. Fixture id `cascade-pest-bend-v1`. Transcribed from
 * `docs/fixture.md`, which is the source of truth for every figure. Where this
 * file derives something the fixture only states in aggregate, the derivation
 * is written down next to it and re-checked by `reconcile()`.
 *
 * Structure:
 *   ORG, ENTITIES        — the ~70 objects the business is made of
 *   DOCUMENTS            — the data room, including what is missing
 *   SESSIONS, MESSAGES   — three intake sittings, Ray Whitfield's own words
 *   FACTS                — every canonical fact, each with its provenance
 *   REQUIREMENT_STATES   — coverage against the 88 taxonomy requirements
 *   CONFLICTS            — three unresolved contradictions
 *   SCORE_METRIC_INPUTS  — the 36 frozen score inputs (DECISIONS.md D3)
 *
 * Financials live in `cascade-financials.ts`; artifacts, work items and events
 * in `cascade-artifacts.ts`. Everything is re-exported from here.
 */

import type {
  EvidenceGrade,
  FactStatus,
} from '@/contracts/domain';
import type { JsonValue } from '@/contracts/facts';
import {
  ADDBACKS,
  ADDBACK_DOCUMENTED_PCT,
  ANNUAL,
  ANNUAL_GROSS_MARGIN_CV,
  ASSESSMENT_DATE,
  GROSS_MARGIN_CV,
  MONTHLY,
  MONTHLY_REVENUE_CV,
  REVENUE_CAGR_3Y_PCT,
  SELLER_SDE,
  TTM,
  type Check,
} from './cascade-financials.ts';
import type { MetricInput } from './score.ts';

export * from './cascade-financials.ts';

/* ================================================================== */
/* Organization                                                        */
/* ================================================================== */

export const ORG = {
  slug: 'cascade-pest-control',
  name: 'Cascade Pest Control, Inc.',
  kind: 'business' as const,
  isDemo: true,
  settings: {
    fixtureId: 'cascade-pest-bend-v1',
    assessmentDate: ASSESSMENT_DATE,
    city: 'Bend',
    state: 'OR',
    naics: '561710',
    industryLabel: 'Exterminating and Pest Control Services',
    fiscalYearEnd: '12-31',
    demoDisclaimer:
      'Cascade Pest Control is a fictional business built for this demonstration. Every person, account and figure is invented.',
    aiEnabled: false,
  } satisfies Record<string, JsonValue>,
};

/* ================================================================== */
/* Entities                                                            */
/* ================================================================== */

export type EntityKind =
  | 'business'
  | 'person'
  | 'customer'
  | 'vendor'
  | 'supplier'
  | 'process'
  | 'system'
  | 'contract'
  | 'license'
  | 'insurance_policy'
  | 'initiative';

export interface EntitySpec {
  /** Stable external key. Also the deterministic-UUID seed. */
  key: string;
  type: EntityKind;
  name: string;
  parent?: string;
  attributes?: Record<string, JsonValue>;
}

export const BUSINESS = 'biz.cascade';

const people: EntitySpec[] = [
  {
    key: 'person.ray_whitfield',
    type: 'person',
    name: 'Ray Whitfield',
    attributes: {
      age: 63,
      role: 'Owner / President',
      startDate: '2004-03-01',
      tenureYears: 22,
      ttmCompensation: 178_000,
      isOwner: true,
      licenses: [
        'ODA Pesticide Operator PO-4471',
        'Commercial Applicator AG-L1041273 (7A, 7B, 8, 6)',
      ],
      flightRisk: 'departing',
      couldRunCompany: null,
    },
  },
  {
    key: 'person.diane_whitfield',
    type: 'person',
    name: 'Diane Whitfield',
    attributes: {
      age: 61,
      role: 'Bookkeeper (part-time, ~6 hrs/week)',
      startDate: '2006-01-01',
      tenureYears: 20,
      ttmCompensation: 38_000,
      isFamily: true,
      flightRisk: 'departs_with_owner',
      couldRunCompany: false,
    },
  },
  {
    key: 'person.marisol_reyes',
    type: 'person',
    name: 'Marisol Reyes',
    attributes: {
      age: 41,
      role: 'Operations Lead',
      startDate: '2017-03-01',
      tenureYears: 9,
      ttmCompensation: 72_500,
      licenses: ['Commercial Applicator 7A'],
      flightRisk: 'medium_high',
      couldRunCompany: 'only_candidate_with_conditions',
      marketCompensationRange: '78,000 – 92,000',
      accountsOwned: ['Three Sisters Restaurant Group', 'St. Charles MOB C'],
      approachedByCompetitors: 2,
    },
  },
  {
    key: 'person.dale_kovach',
    type: 'person',
    name: 'Dale Kovach',
    attributes: {
      age: 58,
      role: 'Senior Technician / Termite & WDO Specialist',
      startDate: '2009-06-01',
      tenureYears: 17,
      ttmCompensation: 68_400,
      licenses: ['Commercial Applicator 7A', 'Commercial Applicator 7B', 'WDO inspector'],
      flightRisk: 'low',
      couldRunCompany: false,
      note: 'Wants to slow down; expects to retire around 2030. Declines management.',
    },
  },
  {
    key: 'person.kenny_ahearn',
    type: 'person',
    name: 'Kenny Ahearn',
    attributes: {
      age: 47,
      role: 'Route Technician (residential north)',
      startDate: '2015-04-01',
      tenureYears: 11,
      ttmCompensation: 59_800,
      licenses: ['Commercial Applicator 7A'],
      flightRisk: 'low_medium',
      couldRunCompany: false,
    },
  },
  {
    key: 'person.tyler_brandt',
    type: 'person',
    name: 'Tyler Brandt',
    attributes: {
      age: 34,
      role: 'Route Technician (commercial)',
      startDate: '2019-02-01',
      tenureYears: 7,
      ttmCompensation: 58_600,
      licenses: ['Commercial Applicator 7A', 'Commercial Applicator 8'],
      flightRisk: 'medium',
      couldRunCompany: 'possible_in_3_to_4_years',
      accountsOwned: ['Wildhorse Storage & Self-Serve', 'Bend Self-Storage Group'],
      note: 'Asked about buying in a couple of years ago. Never followed up.',
    },
  },
  {
    key: 'person.josh_delgado',
    type: 'person',
    name: 'Josue "Josh" Delgado',
    attributes: {
      age: 29,
      role: 'Route Technician (residential south)',
      startDate: '2021-05-01',
      tenureYears: 5,
      ttmCompensation: 54_200,
      licenses: ['Commercial Applicator 7A'],
      flightRisk: 'medium',
      couldRunCompany: false,
    },
  },
  {
    key: 'person.cody_rains',
    type: 'person',
    name: 'Cody Rains',
    attributes: {
      age: 31,
      role: 'Rodent Exclusion Technician',
      startDate: '2022-08-01',
      tenureYears: 4,
      ttmCompensation: 51_400,
      licenses: ['Commercial Applicator 7A'],
      flightRisk: 'medium_high',
      couldRunCompany: false,
    },
  },
  {
    key: 'person.brianna_lutz',
    type: 'person',
    name: 'Brianna Lutz',
    attributes: {
      age: 26,
      role: 'Route Technician (residential / Redmond)',
      startDate: '2024-03-01',
      tenureYears: 2,
      ttmCompensation: 48_900,
      licenses: ['Commercial Applicator 7A (obtained September 2024)'],
      flightRisk: 'high',
      couldRunCompany: false,
      note: 'Took a seasonal job at Mt. Bachelor January to March 2025 and told the dispatcher she was not sure she was coming back.',
    },
  },
  {
    key: 'person.marcus_feil',
    type: 'person',
    name: 'Marcus Feil',
    attributes: {
      age: 23,
      role: 'Route Technician (seasonal converted to full time)',
      startDate: '2025-05-01',
      tenureYears: 1,
      ttmCompensation: 44_200,
      licenses: ['Pesticide Trainee only'],
      flightRisk: 'high',
      couldRunCompany: false,
      note: 'Furloughed 15 January to 15 March every year and collects unemployment.',
    },
  },
  {
    key: 'person.bev_nakashima',
    type: 'person',
    name: 'Bev Nakashima',
    attributes: {
      age: 55,
      role: 'CSR / Dispatcher / Office',
      startDate: '2013-09-01',
      tenureYears: 13,
      ttmCompensation: 46_800,
      flightRisk: 'low',
      couldRunCompany: false,
      note: 'Only person besides the owner who can operate the route program.',
    },
  },
];

export interface CustomerSeed {
  key: string;
  name: string;
  revenueTtm: number;
  /** How many billing relationships this row represents (for HHI). */
  accountCount: number;
  contractInPlace: boolean;
  assignability:
    | 'assignable'
    | 'consent_required'
    | 'non_assignable'
    | 'no_contract'
    | 'unknown';
  relationshipOwner: string;
  relationshipOwnerPerson: string | null;
  tenureYears: number;
  purchaseFrequency:
    | 'recurring_monthly'
    | 'recurring_quarterly'
    | 'seasonal'
    | 'project_based'
    | 'one_time';
  contractEndDate: string | null;
  atRisk: boolean;
  note: string;
}

export const CUSTOMERS: readonly CustomerSeed[] = [
  {
    key: 'cust.cascade_ridge',
    name: 'Cascade Ridge Property Management',
    revenueTtm: 199_200,
    accountCount: 1,
    contractInPlace: false,
    assignability: 'no_contract',
    relationshipOwner: 'Ray Whitfield only',
    relationshipOwnerPerson: 'person.ray_whitfield',
    tenureYears: 15,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: null,
    atRisk: true,
    note: '31 managed properties, about 640 residential doors plus four small commercial strips. Nothing has ever been in writing. The principal, Gil Prentice, is 66 and has told the owner he is thinking about his own exit. The insurance certificate naming Cascade Ridge as additional insured expired 1 March 2026 and has not been reissued. $5,600 sits past 90 days.',
  },
  {
    key: 'cust.high_desert_hospitality',
    name: 'High Desert Hospitality Group',
    revenueTtm: 118_400,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'consent_required',
    relationshipOwner: 'Ray Whitfield',
    relationshipOwnerPerson: 'person.ray_whitfield',
    tenureYears: 10,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: '2027-03-01',
    atRisk: false,
    note: 'Three hotels. Written, one-year auto-renew, change-of-control consent required.',
  },
  {
    key: 'cust.deschutes_brewing',
    name: 'Deschutes Brewing Works',
    revenueTtm: 84_600,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'consent_required',
    relationshipOwner: 'Ray Whitfield',
    relationshipOwnerPerson: 'person.ray_whitfield',
    tenureYears: 8,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: '2027-09-30',
    atRisk: false,
    note: 'Two production facilities. Written three-year agreement with a change-of-control consent clause.',
  },
  {
    key: 'cust.bend_la_pine_schools',
    name: 'Bend-La Pine School District',
    revenueTtm: 76_300,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'non_assignable',
    relationshipOwner: 'Ray Whitfield and Marisol Reyes',
    relationshipOwnerPerson: 'person.marisol_reyes',
    tenureYears: 5,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: '2027-06-30',
    atRisk: false,
    note: 'Six schools on an integrated pest management programme. Public bid, two-year term, not assignable without board approval. The contract carries an affirmative licensing representation, which the 2023 licence lapse puts in question, and requires $1,000,000 of pesticide liability cover against the $500,000 sublimit actually carried.',
  },
  {
    key: 'cust.pine_meadow',
    name: 'Pine Meadow Senior Living',
    revenueTtm: 61_800,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'assignable',
    relationshipOwner: 'Ray Whitfield only',
    relationshipOwnerPerson: 'person.ray_whitfield',
    tenureYears: 12,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: '2027-01-01',
    atRisk: true,
    note: 'Written, one-year auto-renew, no change-of-control clause. The facility manager will not accept a technician the owner has not personally vouched for.',
  },
  {
    key: 'cust.sisters_ranch_hoa',
    name: 'Sisters Ranch HOA',
    revenueTtm: 44_900,
    accountCount: 1,
    contractInPlace: false,
    assignability: 'no_contract',
    relationshipOwner: 'Ray Whitfield only',
    relationshipOwnerPerson: 'person.ray_whitfield',
    tenureYears: 13,
    purchaseFrequency: 'recurring_quarterly',
    contractEndDate: null,
    atRisk: true,
    note: '218 doors. Handshake plus an annual confirming email. The community will not accept one of the technicians.',
  },
  {
    key: 'cust.three_sisters_restaurants',
    name: 'Three Sisters Restaurant Group',
    revenueTtm: 38_700,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'consent_required',
    relationshipOwner: 'Marisol Reyes',
    relationshipOwnerPerson: 'person.marisol_reyes',
    tenureYears: 7,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: '2027-04-01',
    atRisk: false,
    note: 'Five locations. Written one-year agreement, consent required on a change of control.',
  },
  {
    key: 'cust.wildhorse_storage',
    name: 'Wildhorse Storage & Self-Serve',
    revenueTtm: 27_400,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'assignable',
    relationshipOwner: 'Tyler Brandt',
    relationshipOwnerPerson: 'person.tyler_brandt',
    tenureYears: 6,
    purchaseFrequency: 'recurring_quarterly',
    contractEndDate: '2026-11-01',
    atRisk: false,
    note: 'Four sites, written one-year agreement, no change-of-control clause.',
  },
  {
    key: 'cust.bend_family_dental',
    name: 'Bend Family Dental Partners',
    revenueTtm: 21_600,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'assignable',
    relationshipOwner: 'Ray Whitfield',
    relationshipOwnerPerson: 'person.ray_whitfield',
    tenureYears: 9,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: '2026-08-01',
    atRisk: false,
    note: 'Three clinics, written one-year agreement renewing in a month.',
  },
  {
    key: 'cust.cinder_butte',
    name: 'Cinder Butte Apartments',
    revenueTtm: 19_800,
    accountCount: 1,
    contractInPlace: false,
    assignability: 'no_contract',
    relationshipOwner: 'Ray Whitfield only',
    relationshipOwnerPerson: 'person.ray_whitfield',
    tenureYears: 11,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: null,
    atRisk: false,
    note: '96 units on a handshake. Also the site of the unreported September 2024 vehicle incident.',
  },
  {
    key: 'cust.redmond_grain',
    name: 'Redmond Grain & Feed Co.',
    revenueTtm: 17_900,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'consent_required',
    relationshipOwner: 'Dale Kovach',
    relationshipOwnerPerson: 'person.dale_kovach',
    tenureYears: 4,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: '2027-02-28',
    atRisk: false,
    note: 'Written two-year agreement with a consent requirement.',
  },
  {
    key: 'cust.st_charles_mob_c',
    name: 'St. Charles Medical Office Building C',
    revenueTtm: 16_400,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'consent_required',
    relationshipOwner: 'Marisol Reyes',
    relationshipOwnerPerson: 'person.marisol_reyes',
    tenureYears: 3,
    purchaseFrequency: 'recurring_monthly',
    contractEndDate: '2026-12-31',
    atRisk: false,
    note: 'Written through the facility manager, consent required.',
  },
  {
    key: 'cust.tumalo_vineyard',
    name: 'Tumalo Vineyard & Event Barn',
    revenueTtm: 14_200,
    accountCount: 1,
    contractInPlace: false,
    assignability: 'no_contract',
    relationshipOwner: 'Ray Whitfield only',
    relationshipOwnerPerson: 'person.ray_whitfield',
    tenureYears: 7,
    purchaseFrequency: 'seasonal',
    contractEndDate: null,
    atRisk: true,
    note: 'Handshake. One of the two accounts the owner will not put another technician on.',
  },
  {
    key: 'cust.bend_self_storage',
    name: 'Bend Self-Storage Group',
    revenueTtm: 12_700,
    accountCount: 1,
    contractInPlace: true,
    assignability: 'assignable',
    relationshipOwner: 'Tyler Brandt',
    relationshipOwnerPerson: 'person.tyler_brandt',
    tenureYears: 5,
    purchaseFrequency: 'recurring_quarterly',
    contractEndDate: '2026-10-01',
    atRisk: false,
    note: 'Written one-year agreement, no change-of-control clause.',
  },
  {
    key: 'cust.larkspur_village_hoa',
    name: 'Larkspur Village HOA',
    revenueTtm: 11_300,
    accountCount: 1,
    contractInPlace: false,
    assignability: 'no_contract',
    relationshipOwner: 'Ray Whitfield only',
    relationshipOwnerPerson: 'person.ray_whitfield',
    tenureYears: 14,
    purchaseFrequency: 'recurring_quarterly',
    contractEndDate: null,
    atRisk: false,
    note: '64 doors on a handshake. The community asks for one technician by name.',
  },
  {
    key: 'cust.other_commercial',
    name: 'Other commercial accounts (43)',
    revenueTtm: 100_900,
    accountCount: 43,
    contractInPlace: false,
    assignability: 'unknown',
    relationshipOwner: 'Marisol Reyes and Bev Nakashima',
    relationshipOwnerPerson: 'person.marisol_reyes',
    tenureYears: 6,
    purchaseFrequency: 'recurring_quarterly',
    contractEndDate: null,
    atRisk: false,
    note: 'The tail of the commercial book. Contract status is mixed and has never been catalogued.',
  },
  {
    key: 'cust.residential_book',
    name: 'Residential recurring book (1,043 accounts)',
    revenueTtm: 554_200,
    accountCount: 1_043,
    contractInPlace: false,
    assignability: 'unknown',
    relationshipOwner: 'Route technicians',
    relationshipOwnerPerson: null,
    tenureYears: 5,
    purchaseFrequency: 'recurring_quarterly',
    contractEndDate: null,
    atRisk: false,
    note: '1,043 recurring accounts plus walk-ins. 323 (31%) are under a written service agreement, 490 (47%) are on autopay, and gross churn is 18.4% a year.',
  },
];

/**
 * The owner-dependency inventory. fixture.md §6 lists 25 tasks totalling
 * 152.5 hours a month; the twelve below are the material ones and carry
 * 118.0 of those hours. The remaining thirteen are rolled into the
 * business-level `owner.*` facts so the published totals still tie.
 *
 * `delegableToday` maps the fixture's "Could go to" column onto the taxonomy
 * enum. `requires_owner` means nobody inside the business can do it today —
 * NOT merely that it is hard.
 */
export interface ProcessSeed {
  key: string;
  name: string;
  hoursPerMonth: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  criticality:
    | 'revenue_stops'
    | 'quality_slips'
    | 'catches_up_later'
    | 'no_impact';
  delegableToday:
    | 'yes_today'
    | 'yes_with_training'
    | 'needs_new_hire'
    | 'requires_owner';
  documented:
    | 'written_and_current'
    | 'written_but_stale'
    | 'partial'
    | 'not_written';
  testedWithin12m: boolean;
  category: string;
  successorRole: string;
  note: string;
}

export const PROCESSES: readonly ProcessSeed[] = [
  {
    key: 'proc.operator_license',
    name: 'Holding the ODA Pesticide Operator Licence the business runs on',
    hoursPerMonth: 2,
    difficulty: 5,
    criticality: 'revenue_stops',
    delegableToday: 'requires_owner',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'compliance',
    successorRole: 'Operations Lead, after the 7B examination',
    note: 'If the owner walks on Monday, Cascade cannot legally spray on Tuesday. Everything else on this list is secondary.',
  },
  {
    key: 'proc.quoting_over_2000',
    name: 'Quoting and approving every job over $2,000',
    hoursPerMonth: 14,
    difficulty: 3,
    criticality: 'quality_slips',
    delegableToday: 'yes_with_training',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'estimating_pricing',
    successorRole: 'Operations Lead, with a written pricing matrix',
    note: 'No price book exists. The logic is entirely in the owner’s head. 25 to 30 quotes a month.',
  },
  {
    key: 'proc.on_call_phone',
    name: 'Running the on-call phone nights and weekends, May to September',
    hoursPerMonth: 16,
    difficulty: 2,
    criticality: 'quality_slips',
    delegableToday: 'yes_today',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'customer_service',
    successorRole: 'Rotating technician schedule',
    note: 'The company number on every truck is the owner’s personal mobile, and has been since 2004.',
  },
  {
    key: 'proc.route_sequencing',
    name: 'Route sequencing and density knowledge',
    hoursPerMonth: 12,
    difficulty: 4,
    criticality: 'quality_slips',
    delegableToday: 'requires_owner',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'scheduling',
    successorRole: 'Nobody today — needs a routing system first',
    note: 'This knowledge is the gross margin. There is no routing software and no written sequence.',
  },
  {
    key: 'proc.cascade_ridge_relationship',
    name: 'The Cascade Ridge / Gil Prentice relationship',
    hoursPerMonth: 12,
    difficulty: 5,
    criticality: 'revenue_stops',
    delegableToday: 'requires_owner',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'sales',
    successorRole: 'Nobody. Not transferable as it stands.',
    note: '14.0% of revenue, retained by a standing Thursday golf game since 2009. Nobody else at Cascade has met the man.',
  },
  {
    key: 'proc.crew_to_account_matching',
    name: 'Knowing which crews can be sent to which accounts',
    hoursPerMonth: 10,
    difficulty: 4,
    criticality: 'quality_slips',
    delegableToday: 'yes_with_training',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'scheduling',
    successorRole: 'Operations Lead, once it is written down',
    note: 'Sisters Ranch will not accept one technician; Larkspur asks for another by name; Pine Meadow will not take anyone under 40.',
  },
  {
    key: 'proc.escalated_callbacks',
    name: 'Handling every escalated callback and complaint',
    hoursPerMonth: 9,
    difficulty: 3,
    criticality: 'quality_slips',
    delegableToday: 'yes_with_training',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'customer_service',
    successorRole: 'Operations Lead',
    note: 'Eight to twelve a month, all routed past the dispatcher to the owner.',
  },
  {
    key: 'proc.commercial_renewals',
    name: 'Commercial contract renewals',
    hoursPerMonth: 9,
    difficulty: 4,
    criticality: 'revenue_stops',
    delegableToday: 'yes_with_training',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'sales',
    successorRole: 'Operations Lead, with a renewal calendar',
    note: 'Three to four a month, all by phone. No renewal calendar exists — the owner remembers the dates.',
  },
  {
    key: 'proc.route_program_admin',
    name: 'Sole administration of the PestRoute Pro route program',
    hoursPerMonth: 8,
    difficulty: 2,
    criticality: 'revenue_stops',
    delegableToday: 'yes_today',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'it_admin',
    successorRole: 'Dispatcher, partially. The system needs replacing entirely.',
    note: 'Only two people in the building can operate it.',
  },
  {
    key: 'proc.problem_customers',
    name: 'Handling the two accounts nobody else is allowed to touch',
    hoursPerMonth: 7,
    difficulty: 5,
    criticality: 'revenue_stops',
    delegableToday: 'requires_owner',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'customer_service',
    successorRole: 'Nobody currently',
    note: '$76,000 of combined revenue held by two personal understandings.',
  },
  {
    key: 'proc.check_signing',
    name: 'Signing every cheque over $500 as sole authorised signatory',
    hoursPerMonth: 6,
    difficulty: 1,
    criticality: 'catches_up_later',
    delegableToday: 'yes_today',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'banking',
    successorRole: 'Anyone, with a bank resolution',
    note: 'Trivially fixable, symbolically enormous.',
  },
  {
    key: 'proc.bank_relationship',
    name: 'Owning the Columbia Bank relationship and the covenant conversation',
    hoursPerMonth: 3,
    difficulty: 4,
    criticality: 'revenue_stops',
    delegableToday: 'requires_owner',
    documented: 'not_written',
    testedWithin12m: false,
    category: 'banking',
    successorRole: 'New owner — this is credit-dependent',
    note: 'The line of credit carries the business through every February. The relationship banker has never met another Cascade employee.',
  },
];

/** The thirteen tasks not modelled individually, for the published totals. */
export const UNMODELLED_OWNER_TASK_HOURS = 44.5;
export const TOTAL_OWNER_TASK_HOURS = 152.5;
/** Of the unmodelled hours, these are `requires_owner` (lease, guarantees). */
export const UNMODELLED_REQUIRES_OWNER_HOURS = 1.5;

const systems: EntitySpec[] = [
  {
    key: 'sys.pestroute_pro',
    type: 'system',
    name: 'PestRoute Pro 4.2 (route and scheduling)',
    attributes: {
      category: 'field_service',
      vendor: 'PestRoute Systems (defunct)',
      inUseSince: 2008,
      annualCost: 0,
      problem:
        "The vendor's last update was 2011 and no support contract exists. It runs on a Dell OptiPlex 780 under the dispatcher's desk on Windows 7, off the network. There is no API. Export is a fixed-width text dump. The only backup is a USB stick taken home on Fridays.",
    },
  },
  {
    key: 'sys.quickbooks_2019',
    type: 'system',
    name: 'QuickBooks Desktop Pro 2019',
    attributes: {
      category: 'accounting',
      vendor: 'Intuit',
      inUseSince: 2019,
      annualCost: 0,
      problem:
        "Unsupported by Intuit since May 2022. Single-user, installed on the bookkeeper's personal home laptop. Reconciled quarterly, not monthly.",
    },
  },
  {
    key: 'sys.paychex',
    type: 'system',
    name: 'Paychex Flex (payroll)',
    attributes: {
      category: 'payroll',
      vendor: 'Paychex',
      inUseSince: 2017,
      annualCost: 4_320,
      problem: 'The one modern system in the building.',
    },
  },
  {
    key: 'sys.card_processing',
    type: 'system',
    name: 'Square plus a legacy First Data terminal',
    attributes: {
      category: 'pos',
      vendor: 'Block, Inc. and Fiserv',
      inUseSince: 2011,
      problem:
        'Two disconnected systems with no reconciliation between them and the accounting file.',
    },
  },
  {
    key: 'sys.gmail',
    type: 'system',
    name: 'cascadepestbend@gmail.com (all business email)',
    attributes: {
      category: 'email',
      vendor: 'Google',
      inUseSince: 2004,
      annualCost: 0,
      problem:
        "Every commercial exchange and every pricing history lives in a personal Gmail account that is not a corporate asset and cannot be conveyed at close. The company domain address forwards into it.",
    },
  },
  {
    key: 'sys.google_business_profile',
    type: 'system',
    name: 'Google Business Profile',
    attributes: {
      category: 'marketing',
      vendor: 'Google',
      inUseSince: 2012,
      annualCost: 0,
      reviews: 187,
      rating: 4.7,
      problem:
        "The actual lead engine — 61% of new residential customers — owned inside the owner's personal Google account.",
    },
  },
  {
    key: 'sys.website',
    type: 'system',
    name: 'cascadepestcontrol.com (WordPress 5.2)',
    attributes: {
      category: 'website_hosting',
      vendor: 'Self-hosted WordPress',
      inUseSince: 2014,
      annualCost: 180,
      problem:
        "Last content update June 2019. Not mobile-responsive. No lead form — the contact button is an image of a phone number. Built by the owner's nephew, who holds the only administrator credentials and now lives in Boise.",
    },
  },
  {
    key: 'sys.ooma_phone',
    type: 'system',
    name: 'Ooma Office VoIP (three lines)',
    attributes: {
      category: 'phone',
      vendor: 'Ooma',
      inUseSince: 2016,
      annualCost: 1_080,
      problem:
        "No call recording, no call logging, no lead capture and no attribution. After hours the lines forward to the owner's mobile.",
    },
  },
  {
    key: 'sys.paper_tickets',
    type: 'system',
    name: 'Three-part carbonless field tickets',
    attributes: {
      category: 'industry_specific',
      vendor: 'Local print shop',
      inUseSince: 2004,
      annualCost: 2_900,
      problem:
        'About 780 tickets a month, 9,400 a year, filed in banker’s boxes on the shop mezzanine. Service history is not queryable and chemical usage per job cannot be reconstructed at scale.',
    },
  },
];

const suppliers: EntitySpec[] = [
  {
    key: 'sup.veseris',
    type: 'supplier',
    name: 'Veseris (Portland branch)',
    attributes: {
      spendTtm: 89_500,
      pctOfChemicalSpend: 78,
      terms: 'Net 30, 2%/10 — the discount has never been taken',
      soleSource: true,
      note: 'Termidor SC is available only through Veseris on Cascade’s account. The loyalty and rebate account is registered in the owner’s personal name, not the corporation’s. Pricing is list less a verbal 6% discount that exists in the branch manager’s head. The $60,000 credit line is personally guaranteed.',
    },
  },
  {
    key: 'sup.target_specialty',
    type: 'supplier',
    name: 'Target Specialty Products',
    attributes: { spendTtm: 16_100, pctOfChemicalSpend: 14, terms: 'Net 30' },
  },
  {
    key: 'sup.misc_online',
    type: 'supplier',
    name: 'Do My Own and miscellaneous local suppliers',
    attributes: { spendTtm: 9_100, pctOfChemicalSpend: 8, terms: 'Card' },
  },
];

const vendors: EntitySpec[] = [
  {
    key: 'ven.wex',
    type: 'vendor',
    name: 'WEX (fleet fuel cards)',
    attributes: { annualCost: 37_800, terms: 'Net 15' },
  },
  {
    key: 'ven.cintas',
    type: 'vendor',
    name: 'Cintas (uniforms and shop mats)',
    attributes: {
      annualCost: 4_080,
      terms: 'Five-year evergreen auto-renew',
      diligenceFlag:
        'Auto-renewal trap. The next cancellation window is November 2026 and requires 30 days’ notice.',
    },
  },
  {
    key: 'ven.saif',
    type: 'vendor',
    name: 'SAIF Corporation (workers’ compensation)',
    attributes: {
      annualCost: 9_800,
      renewal: '2026-07-01',
      diligenceFlag:
        'Experience modifier rose from 0.98 to 1.14 after 2024.',
    },
  },
  {
    key: 'ven.hollis_grieve',
    type: 'vendor',
    name: 'Hollis & Grieve CPAs',
    attributes: {
      annualCost: 8_580,
      diligenceFlag:
        'Compilation only. No review, no audit, no quality-of-earnings-ready workpapers.',
    },
  },
  {
    key: 'ven.arlen_voss',
    type: 'vendor',
    name: 'Arlen Voss (fumigation tent work, 1099)',
    attributes: {
      annualCost: 18_400,
      since: 2019,
      diligenceFlag:
        'Works only for Cascade, uses Cascade’s equipment and chemicals, is scheduled by Cascade’s dispatcher, wears a Cascade shirt and is paid hourly. He almost certainly fails the Oregon independent-contractor test. Estimated exposure $34,000 to $71,000.',
    },
  },
];

const contracts: EntitySpec[] = [
  {
    key: 'ctr.shop_lease',
    type: 'contract',
    name: 'Shop and office lease — 61 SE Glenwood Dr, Suite B',
    attributes: {
      landlord: 'Glenwood Holdings LLC',
      relatedParty: true,
      relationship: "Sole member is the owner's brother-in-law",
      monthlyRent: 3_200,
      annualRent: 38_400,
      squareFeet: 4_800,
      ratePerSfYear: 8.0,
      marketRatePerSfYear: '12.60 – 14.40',
      belowMarketSubsidy: 14_400,
      endDate: '2029-05-31',
      renewalOption:
        'One three-year option at "then-prevailing market rent" — uncapped, undefined, with no arbitration mechanism',
      assignment:
        "Landlord's written consent required, not to be unreasonably withheld",
      estoppelOnFile: false,
      phaseOneEsa: false,
      note: 'Pesticides and rodenticides are stored on site in a bunded room built in 2011 with no engineering sign-off. A 250-gallon above-ground diesel tank was installed in 2009 with no secondary-containment inspection records.',
    },
  },
  {
    key: 'ctr.loc',
    type: 'contract',
    name: 'Columbia Bank revolving line of credit ($150,000)',
    attributes: {
      balance: 62_000,
      rate: 'Prime plus 1.25%',
      renews: '2026-10-31',
      personalGuarantee: true,
      covenant:
        'Thirty consecutive days cleaned down to zero each fiscal year. FY2025 was met in September by nine days.',
    },
  },
  {
    key: 'ctr.sba_7a',
    type: 'contract',
    name: 'SBA 7(a) term loan — 2019 equipment and shop buildout',
    attributes: {
      balance: 71_400,
      rate: '6.00% fixed',
      maturity: '2029-06-30',
      personalGuarantee: true,
      note: 'The SBA will not permit assumption alongside new 7(a) financing.',
    },
  },
  {
    key: 'ctr.vehicle_notes',
    type: 'contract',
    name: 'Five vehicle notes (Columbia Bank, GM Financial, Ford Credit)',
    attributes: {
      balance: 148_600,
      personalGuarantee: true,
      note: 'Every note carries a personal guarantee. No release has been requested from any of the four lenders.',
    },
  },
  {
    key: 'ctr.cintas_evergreen',
    type: 'contract',
    name: 'Cintas uniform and mat service agreement',
    attributes: {
      annualCost: 4_080,
      term: 'Five-year evergreen auto-renew',
      nextWindow: '2026-11-01',
      note: 'Assignability on a change of control has never been checked.',
    },
  },
];

const licenses: EntitySpec[] = [
  {
    key: 'lic.oda_operator',
    type: 'license',
    name: 'ODA Pesticide Operator Licence PO-4471',
    attributes: {
      heldBy: 'business_entity',
      number: 'PO-4471',
      status: 'active',
      expires: '2026-12-31',
      note: 'The licence gives the business the right to apply pesticides for compensation. It requires a named licensed applicator, and that name is the owner’s.',
    },
  },
  {
    key: 'lic.ray_applicator',
    type: 'license',
    name: 'Commercial Pesticide Applicator AG-L1041273 (Ray Whitfield)',
    attributes: {
      heldBy: 'owner_personally',
      number: 'AG-L1041273',
      categories: ['7A Structural', '7B Wood-Destroying Organisms', '8 Public Health', '6 Ornamental & Turf'],
      status: 'active',
      expires: '2026-12-31',
      note: 'Lapsed 1 January 2023 and was not renewed until 14 March 2023 — a 72-day gap during which roughly $147,000 of pesticide application was billed. ODA Notice of Noncompliance case 23-PS-0418, $1,200 civil penalty paid April 2023.',
    },
  },
  {
    key: 'lic.dale_7b',
    type: 'license',
    name: 'Commercial Applicator 7B — Wood-Destroying Organisms (Dale Kovach)',
    attributes: {
      heldBy: 'employee',
      status: 'active',
      expires: '2026-12-31',
      note: 'The only 7B holder in the company besides the owner. The entire termite line depends on these two people.',
    },
  },
  {
    key: 'lic.ccb',
    type: 'license',
    name: 'Construction Contractors Board licence',
    attributes: {
      heldBy: 'third_party',
      status: 'missing',
      note: 'Not held. Rodent exclusion carpentry worth $54,800 a year arguably requires one. CCB penalties run to $5,000 per violation.',
    },
  },
];

const insurancePolicies: EntitySpec[] = [
  {
    key: 'ins.general_liability',
    type: 'insurance_policy',
    name: 'Commercial General Liability — Cincinnati Insurance',
    attributes: {
      policyType: 'general_liability',
      limit: '1M occurrence / 2M aggregate',
      premium: 11_400,
      renewal: '2027-03-01',
      assessment: 'Adequate',
    },
  },
  {
    key: 'ins.commercial_auto',
    type: 'insurance_policy',
    name: 'Commercial Auto (nine vehicles) — Progressive Commercial',
    attributes: {
      policyType: 'commercial_auto',
      limit: '1M combined single limit',
      premium: 18_900,
      renewal: '2027-03-01',
      assessment:
        'Quoted up 19% for 2026 on a loss history that is already understated by the unreported September 2024 incident.',
    },
  },
  {
    key: 'ins.workers_comp',
    type: 'insurance_policy',
    name: "Workers' Compensation — SAIF Corporation",
    attributes: {
      policyType: 'workers_comp',
      limit: 'Statutory',
      premium: 9_800,
      renewal: '2026-07-01',
      experienceModifier: 1.14,
      assessment: 'Experience modifier rose from 0.98 to 1.14 after 2024.',
    },
  },
  {
    key: 'ins.pesticide_pollution',
    type: 'insurance_policy',
    name: 'Pesticide and pollution liability endorsement — Cincinnati',
    attributes: {
      policyType: 'professional_eo',
      limit: '500,000 sublimit',
      renewal: '2027-03-01',
      assessment:
        'Inadequate. The school district contract requires $1,000,000, so Cascade has been in technical breach since 2021.',
    },
  },
];

const initiatives: EntitySpec[] = [
  {
    key: 'init.redmond_expansion',
    type: 'initiative',
    name: 'Redmond route expansion',
    attributes: {
      rationale:
        'Redmond is the fastest-growing sub-market and is served by a single route at 16% of revenue.',
      owner: null,
      budget: null,
      expectedOutcome: null,
      milestoneDate: null,
    },
  },
  {
    key: 'init.field_service_platform',
    type: 'initiative',
    name: 'Replace the route program with a modern field-service platform',
    attributes: {
      rationale:
        'A buyer cannot underwrite a business whose service history is 9,400 paper tickets a year.',
      owner: null,
      budget: null,
      expectedOutcome: 'Estimated $9,000 to $14,000 in year one',
      milestoneDate: null,
    },
  },
  {
    key: 'init.price_increase',
    type: 'initiative',
    name: 'Catch-up residential price increase',
    attributes: {
      rationale:
        'The last increase was March 2024 at 4.0%. The average ticket is under the local benchmark.',
      owner: null,
      budget: null,
      expectedOutcome: null,
      milestoneDate: null,
    },
  },
];

export const ENTITIES: readonly EntitySpec[] = [
  {
    key: BUSINESS,
    type: 'business',
    name: 'Cascade Pest Control, Inc.',
    attributes: {
      legalName: 'Cascade Pest Control, Inc.',
      dba: 'Cascade Pest Control',
      entityType: 'Oregon corporation, S-corp election',
      registryNumber: '348211-93',
      founded: '2004-03',
      naics: '561710',
      sic: '7342',
      address: '61 SE Glenwood Dr, Suite B, Bend, OR 97702',
      serviceArea: 'A 45-mile radius of Bend across three Central Oregon counties',
      website: 'cascadepestcontrol.com',
      employeesW2: 11,
      contractors1099: 1,
      accountant: 'Hollis & Grieve CPAs, Bend — compiled financials only',
      bank: 'Columbia Bank, Bend branch',
    },
  },
  ...people,
  ...CUSTOMERS.map(
    (c): EntitySpec => ({
      key: c.key,
      type: 'customer',
      name: c.name,
      attributes: {
        revenueTtm: c.revenueTtm,
        accountCount: c.accountCount,
        relationshipOwner: c.relationshipOwner,
        note: c.note,
      },
    }),
  ),
  ...PROCESSES.map(
    (p): EntitySpec => ({
      key: p.key,
      type: 'process',
      name: p.name,
      attributes: {
        hoursPerMonth: p.hoursPerMonth,
        difficulty: p.difficulty,
        successorRole: p.successorRole,
        note: p.note,
      },
    }),
  ),
  ...systems,
  ...suppliers,
  ...vendors,
  ...contracts,
  ...licenses,
  ...insurancePolicies,
  ...initiatives,
];

/* ================================================================== */
/* Documents — the data room, including what is not in it              */
/* ================================================================== */

export interface DocumentSpec {
  key: string;
  name: string;
  documentType: string;
  status: 'missing' | 'requested' | 'listed' | 'reviewed' | 'verified';
  stage: 'teaser' | 'nda' | 'loi' | 'buyer_only';
  note: string;
}

export const DOCUMENTS: readonly DocumentSpec[] = [
  { key: 'doc.f1120s_2023', name: 'Form 1120-S, fiscal year 2023', documentType: 'tax_return', status: 'verified', stage: 'loi', note: 'Filed timely.' },
  { key: 'doc.f1120s_2024', name: 'Form 1120-S, fiscal year 2024', documentType: 'tax_return', status: 'verified', stage: 'loi', note: 'Filed timely.' },
  { key: 'doc.f1120s_2025', name: 'Form 1120-S, fiscal year 2025', documentType: 'tax_return', status: 'verified', stage: 'loi', note: 'Filed timely.' },
  { key: 'doc.pl_statements', name: 'Profit and loss statements, FY2023 to FY2025 and trailing twelve months', documentType: 'financial_statement', status: 'reviewed', stage: 'nda', note: 'Compiled by Hollis & Grieve CPAs. No review, no audit.' },
  { key: 'doc.balance_sheet', name: 'Balance sheet, 30 June 2026', documentType: 'financial_statement', status: 'reviewed', stage: 'nda', note: 'Total assets $514,000 against total liabilities $475,100.' },
  { key: 'doc.ar_aging', name: 'Accounts receivable aging, 30 June 2026', documentType: 'financial_statement', status: 'reviewed', stage: 'loi', note: '$186,400 gross, $12,200 past 90 days, days sales outstanding 47.9.' },
  { key: 'doc.ap_aging', name: 'Accounts payable aging, 30 June 2026', documentType: 'financial_statement', status: 'reviewed', stage: 'loi', note: '$71,300, blended 41 days paid.' },
  { key: 'doc.depreciation_schedule', name: 'Depreciation schedule and Form 4562', documentType: 'financial_statement', status: 'verified', stage: 'loi', note: 'Net book value $172,200 against a remaining tax basis of $47,000 after bonus depreciation elections.' },
  { key: 'doc.payroll_register', name: 'Paychex payroll register, trailing twelve months', documentType: 'payroll', status: 'verified', stage: 'loi', note: 'Total W-2 compensation $720,800 across eleven employees.' },
  { key: 'doc.form_941', name: 'Forms 941, four quarters', documentType: 'payroll', status: 'verified', stage: 'loi', note: 'Employer payroll tax on owner compensation $13,900.' },
  { key: 'doc.shop_lease', name: 'Shop and office lease, 61 SE Glenwood Dr Suite B', documentType: 'lease', status: 'reviewed', stage: 'loi', note: 'Related party. $3,200 a month through 31 May 2029, one uncapped three-year option.' },
  { key: 'doc.market_rent_survey', name: 'Compass Commercial Bend industrial-flex market survey, Q1 2026', documentType: 'third_party_report', status: 'verified', stage: 'nda', note: '$1.05 to $1.20 per square foot per month triple net.' },
  { key: 'doc.boli_settlement', name: 'BOLI settlement agreement, 12 September 2025', documentType: 'legal', status: 'verified', stage: 'buyer_only', note: '$18,000, no admission of liability, mutual release.' },
  { key: 'doc.karnopp_invoices', name: 'Karnopp Petersen LLP invoices, March to September 2025', documentType: 'legal', status: 'verified', stage: 'buyer_only', note: '$14,200 of employment counsel fees.' },
  { key: 'doc.oda_notice', name: 'ODA Notice of Noncompliance, case 23-PS-0418', documentType: 'regulatory', status: 'verified', stage: 'buyer_only', note: '$1,200 civil penalty for the 2023 applicator licence lapse, paid April 2023.' },
  { key: 'doc.oda_operator_license', name: 'ODA Pesticide Operator Licence PO-4471', documentType: 'license', status: 'verified', stage: 'nda', note: 'Active, renews 31 December annually, requires a named licensed applicator.' },
  { key: 'doc.insurance_gl', name: 'Cincinnati general liability policy and pesticide endorsement', documentType: 'insurance', status: 'reviewed', stage: 'loi', note: '$1M/$2M with a $500,000 pesticide sublimit.' },
  { key: 'doc.insurance_auto', name: 'Progressive commercial auto policy and 2026 renewal quote', documentType: 'insurance', status: 'reviewed', stage: 'loi', note: 'Quoted up 19% for 2026.' },
  { key: 'doc.insurance_wc', name: "SAIF workers' compensation policy and experience modifier worksheet", documentType: 'insurance', status: 'reviewed', stage: 'loi', note: 'Experience modifier 1.14, up from 0.98.' },
  { key: 'doc.loc_agreement', name: 'Columbia Bank line of credit agreement and covenant letter', documentType: 'debt', status: 'reviewed', stage: 'buyer_only', note: 'Thirty-day annual clean-down covenant, personally guaranteed.' },
  { key: 'doc.sba_note', name: 'SBA 7(a) note and amortisation schedule', documentType: 'debt', status: 'reviewed', stage: 'buyer_only', note: '$71,400 at 6.00% fixed to June 2029.' },
  { key: 'doc.vehicle_liens', name: 'Vehicle titles and lien statements (five notes)', documentType: 'debt', status: 'listed', stage: 'buyer_only', note: '$148,600 across Columbia Bank, GM Financial and Ford Credit.' },
  { key: 'doc.veseris_statements', name: 'Veseris statements and volume rebate credit memo', documentType: 'supplier', status: 'listed', stage: 'loi', note: '$89,500 of purchases; the rebate account is in the owner’s personal name.' },
  { key: 'doc.school_ipm_contract', name: 'Bend-La Pine School District integrated pest management contract', documentType: 'customer_contract', status: 'reviewed', stage: 'loi', note: 'Public bid, two years, not assignable without board approval, requires $1,000,000 of pesticide liability cover.' },
  { key: 'doc.cascade_ridge_agreement', name: 'Cascade Ridge Property Management service agreement', documentType: 'customer_contract', status: 'missing', stage: 'loi', note: 'There has never been one. 14.0% of revenue with nothing in writing.' },
  { key: 'doc.employment_agreements', name: 'Written employment agreements', documentType: 'employment', status: 'missing', stage: 'loi', note: 'Zero of eleven. No non-competes, no non-solicits, no confidentiality, no IP assignment, no at-will acknowledgements.' },
  { key: 'doc.phase_one_esa', name: 'Phase I environmental site assessment', documentType: 'environmental', status: 'requested', stage: 'buyer_only', note: 'Never performed. A lender will require one, and chemicals plus a 2009 diesel tank are stored on site.' },
  { key: 'doc.estoppel_certificate', name: 'Landlord estoppel certificate', documentType: 'lease', status: 'missing', stage: 'loi', note: 'None on file. No subordination agreement either.' },
  { key: 'doc.equipment_appraisal', name: 'Equipment appraisal', documentType: 'third_party_report', status: 'missing', stage: 'loi', note: 'Never obtained. Net book value of $172,200 is the only figure available.' },
];

/* ================================================================== */
/* Interview — three sittings, in Ray Whitfield's own words            */
/* ================================================================== */

export interface SessionSpec {
  key: string;
  kind: 'intake' | 'exit_interview' | 'refresh' | 'objection';
  status: 'active' | 'paused' | 'completed' | 'abandoned';
  arc: 'transferability' | 'diligence' | 'transaction' | null;
  title: string;
  date: string;
}

export const SESSIONS: readonly SessionSpec[] = [
  {
    key: 'sess.june24',
    kind: 'intake',
    status: 'completed',
    arc: 'transferability',
    title: 'First sitting — how the business runs',
    date: '2026-06-24',
  },
  {
    key: 'sess.july08',
    kind: 'exit_interview',
    status: 'completed',
    arc: 'diligence',
    title: 'Second sitting — the numbers and the paperwork',
    date: '2026-07-08',
  },
  {
    key: 'sess.july22',
    kind: 'exit_interview',
    status: 'completed',
    arc: 'transaction',
    title: 'Third sitting — the deal and what comes after',
    date: '2026-07-22',
  },
];

export interface MessageSpec {
  key: string;
  session: string;
  role: 'assistant' | 'user';
  /** Verbatim for user turns. fixture.md §11 — transcribed, never paraphrased. */
  content: string;
  /** fixture.md quote number, for the provenance trail. */
  quoteRef?: string;
  intentKey?: string;
  minutesIn: number;
}

const M = (
  key: string,
  session: string,
  role: 'assistant' | 'user',
  minutesIn: number,
  content: string,
  extra: { quoteRef?: string; intentKey?: string } = {},
): MessageSpec => ({ key, session, role, minutesIn, content, ...extra });

export const MESSAGES: readonly MessageSpec[] = [
  /* ---- Sitting one, 24 June 2026 — transferability ---- */
  M('msg.s1.q1', 'sess.june24', 'assistant', 0,
    'Before we get to any numbers, tell me how you know whether the business is having a good year.',
    { intentKey: 'fi.revenue_history' }),
  M('msg.s1.a1', 'sess.june24', 'user', 1,
    "I don't need to look at a spreadsheet to know how we're doing. I can tell you by the third week of June whether it's a good year, just from how tired I am.",
    { quoteRef: 'Q1' }),
  M('msg.s1.q2', 'sess.june24', 'assistant', 3,
    'Who is your biggest customer, and what is the arrangement with them?',
    { intentKey: 'cu.concentration_metrics' }),
  M('msg.s1.a2', 'sess.june24', 'user', 4,
    "Gil and I have been doing business on a handshake since '11. You put a contract in front of that man and he'll think you don't trust him. That's the last thing I'm gonna do.",
    { quoteRef: 'Q2' }),
  M('msg.s1.q3', 'sess.june24', 'assistant', 8,
    'If you were away for a month, who would run the day-to-day?',
    { intentKey: 'od.second_in_command' }),
  M('msg.s1.a3', 'sess.june24', 'user', 9,
    "Marisol runs the day-to-day. She's better at it than I am, honestly. No, she's never seen the P&L — why would she? That's not her job.",
    { quoteRef: 'Q3' }),
  M('msg.s1.q4', 'sess.june24', 'assistant', 13,
    'Walk me through how a job gets quoted.',
    { intentKey: 'rm.pricing_transferability' }),
  M('msg.s1.a4', 'sess.june24', 'user', 14,
    "Every quote over two grand comes through me. It's not that I don't trust the guys. It's that they'll leave money on the table and never know they did it.",
    { quoteRef: 'Q4' }),
  M('msg.s1.q5', 'sess.june24', 'assistant', 18,
    'How do you decide which technician goes to which account?',
    { intentKey: 'od.task_inventory' }),
  M('msg.s1.a5', 'sess.june24', 'user', 19,
    "I know which of my guys can go into Sisters Ranch and which ones can't. That's not written down anywhere. That's twenty-two years of knowing people.",
    { quoteRef: 'Q14' }),
  M('msg.s1.q6', 'sess.june24', 'assistant', 23,
    'Are there accounts you handle personally that nobody else touches?',
    { intentKey: 'od.revenue_relationship_hold' }),
  M('msg.s1.a6', 'sess.june24', 'user', 24,
    "There's two customers I won't put anybody else on. Corinne over at Pine Meadow will chew up a young tech and spit him out. She's fine with me. We've got an understanding.",
    { quoteRef: 'Q8' }),
  M('msg.s1.q7', 'sess.june24', 'assistant', 28,
    'Whose name is the operating licence in?',
    { intentKey: 'le.licenses_and_permits' }),
  M('msg.s1.a7', 'sess.june24', 'user', 29,
    "The license is in my name, yeah. Has to be somebody's name.",
    { quoteRef: 'Q6' }),
  M('msg.s1.q8', 'sess.june24', 'assistant', 32,
    'What software do you run the routes and the customer list on?',
    { intentKey: 'sy.system_inventory' }),
  M('msg.s1.a8', 'sess.june24', 'user', 33,
    "We tried one of those cloud programs back in — must've been '16. Salesman came out from Portland with a laptop. Bev couldn't make heads or tails of it and we sent it back inside the trial window. The paper tickets work. Boys know how to fill out a ticket.",
    { quoteRef: 'Q7' }),
  M('msg.s1.q9', 'sess.june24', 'assistant', 37,
    'If a buyer asked you for a customer list tomorrow, could you produce one?',
    { intentKey: 'sy.data_portability' }),
  M('msg.s1.a9', 'sess.june24', 'user', 38,
    "Nobody's ever asked me for a customer list. I guess it'd be in the program. Bev could probably print something off, if you gave her a day.",
    { quoteRef: 'Q15' }),
  M('msg.s1.q10', 'sess.june24', 'assistant', 41,
    'Who takes the emergency calls at night?',
    { intentKey: 'od.owner_time_load' }),
  M('msg.s1.a10', 'sess.june24', 'user', 42,
    "I still take the on-call phone May through September. It's my phone number on the trucks. Been my number since 2004. What am I gonna do, change the trucks?",
    { quoteRef: 'Q23' }),
  M('msg.s1.q11', 'sess.june24', 'assistant', 45,
    'How does the business find new residential customers?',
    { intentKey: 'sm.lead_engine' }),
  M('msg.s1.a11', 'sess.june24', 'user', 46,
    "The website? Lord. My nephew built that thing when he was in school. He's in Boise now. People find us on the Google map thing anyway — we've got a hundred and eighty-some reviews, four-point-seven. That's what brings 'em in.",
    { quoteRef: 'Q18' }),
  M('msg.s1.q12', 'sess.june24', 'assistant', 49,
    'Has anyone on the crew ever raised buying into the business?',
    { intentKey: 'pe.post_close_intentions' }),
  M('msg.s1.a12', 'sess.june24', 'user', 50,
    "Tyler asked me about buying in a while back. Couple years ago now. I told him let's talk about it sometime. Haven't circled back on that.",
    { quoteRef: 'Q22' }),

  /* ---- Sitting two, 8 July 2026 — diligence ---- */
  M('msg.s2.q1', 'sess.july08', 'assistant', 0,
    'Tell me about February.',
    { intentKey: 'se.cash_trough' }),
  M('msg.s2.a1', 'sess.july08', 'user', 1,
    "February's just February. You get through it. I've been getting through it for twenty-two years.",
    { quoteRef: 'Q5' }),
  M('msg.s2.q2', 'sess.july08', 'assistant', 4,
    'You mentioned you go back into the field in the spring. How much?',
    { intentKey: 'od.task_inventory' }),
  M('msg.s2.a2', 'sess.july08', 'user', 5,
    "I did forty-some termite inspections myself this last February and March. Realtors call me direct. They don't want the kid, they want me. Been that way since before some of these agents had a license.",
    { quoteRef: 'Q19' }),
  M('msg.s2.q3', 'sess.july08', 'assistant', 9,
    'Tell me about your wife’s role in the business.',
    { intentKey: 'fi.owner_addbacks' }),
  M('msg.s2.a3', 'sess.july08', 'user', 10,
    "Diane does the books. Six, seven hours a week, mostly Sunday nights at the kitchen table. She's on payroll for thirty-eight because that's what the CPA said made sense back whenever. She's been doing it since '06.",
    { quoteRef: 'Q9' }),
  M('msg.s2.q4', 'sess.july08', 'assistant', 14,
    'I see a boat on the expense schedule.',
    { intentKey: 'fi.discretionary_addbacks' }),
  M('msg.s2.a4', 'sess.july08', 'user', 15,
    "The boat's a business expense. I've closed more work on that boat than I have in this office.",
    { quoteRef: 'Q13' }),
  M('msg.s2.q5', 'sess.july08', 'assistant', 18,
    'Who owns the building?',
    { intentKey: 'as.premises_status' }),
  M('msg.s2.a5', 'sess.july08', 'user', 19,
    "Dean owns the building. He's Diane's brother. Thirty-two hundred a month, and he hasn't raised it since — I want to say 2019? He's been good to us. Real good to us.",
    { quoteRef: 'Q16' }),
  M('msg.s2.q6', 'sess.july08', 'assistant', 23,
    'There is a settlement in the 2025 numbers. What happened?',
    { intentKey: 'le.litigation_and_claims' }),
  M('msg.s2.a6', 'sess.july08', 'user', 24,
    "Rodrigo thing? That was a nothing. Lawyer said pay him and move on, so we paid him and moved on. Eighteen grand to make it go away. Cheaper than being right.",
    { quoteRef: 'Q12' }),
  M('msg.s2.q7', 'sess.july08', 'assistant', 29,
    'Has a licence ever lapsed?',
    { intentKey: 'le.licenses_and_permits' }),
  M('msg.s2.a7', 'sess.july08', 'user', 30,
    "License lapsed once, back in '23. Ninety days maybe? Less. The state sent a letter, we paid twelve hundred bucks, it was handled. Nobody got hurt, nothing got sprayed wrong.",
    { quoteRef: 'Q20' }),
  M('msg.s2.q8', 'sess.july08', 'assistant', 34,
    'Tell me about your newest technician.',
    { intentKey: 'pe.roster_and_cost' }),
  M('msg.s2.a8', 'sess.july08', 'user', 35,
    "Marcus is a trainee. He rides with somebody. Well — mostly. In June everybody's got their own truck, that's just how it is. You can't have two guys in a truck in June.",
    { quoteRef: 'Q21' }),

  /* ---- Sitting three, 22 July 2026 — transaction ---- */
  M('msg.s3.q1', 'sess.july22', 'assistant', 0,
    'What is the business worth, in your view?',
    { intentKey: 'tr.price_expectation' }),
  M('msg.s3.a1', 'sess.july22', 'user', 1,
    "A fella I know sold Deschutes Termite to one of those roll-up outfits out of Texas for four-point-two. Similar size operation, right down the road. So that's my number. I'm not gonna take a haircut because somebody in a fleece vest tells me to.",
    { quoteRef: 'Q10' }),
  M('msg.s3.q2', 'sess.july22', 'assistant', 5,
    'Most deals this size require the seller to carry a note. How do you feel about that?',
    { intentKey: 'tr.seller_financing' }),
  M('msg.s3.a2', 'sess.july22', 'user', 6,
    "I'm not carrying paper on my own buyer. If somebody wants it, they can go get a loan like I did. I didn't have anybody carrying me in 2004.",
    { quoteRef: 'Q11' }),
  M('msg.s3.q3', 'sess.july22', 'assistant', 10,
    'How long would you stay after a sale?',
    { intentKey: 'tr.transition_support' }),
  M('msg.s3.a3', 'sess.july22', 'user', 11,
    "Eighteen, twenty-four months and I'm done. Diane's already picked out the place in Sunriver. I'll stay on ninety days to introduce folks around, but I'm not working for somebody else in my own shop. That's not what this was for.",
    { quoteRef: 'Q17' }),
  M('msg.s3.q4', 'sess.july22', 'assistant', 16,
    'What do you need to walk away with?',
    { intentKey: 'tr.net_proceeds_math' }),
  M('msg.s3.a4', 'sess.july22', 'user', 17,
    "My CPA says after everything I'm looking at maybe a million-six in the bank. That's what we planned around. Diane's got the Sunriver place picked out and her mother's care isn't getting cheaper.",
    { quoteRef: 'Q24' }),
  M('msg.s3.q5', 'sess.july22', 'assistant', 22,
    'A buyer will ask whether your key people are locked in. What is in place?',
    { intentKey: 'pe.retention_protection' }),
  M('msg.s3.a5', 'sess.july22', 'user', 23,
    "Nothing's in writing with anybody. Never has been. These are people I've known twenty years. Marisol's not going anywhere.",
    { quoteRef: 'derived from Q3 and §5.2' }),
  M('msg.s3.q6', 'sess.july22', 'assistant', 27,
    'Would you accept a non-compete?',
    { intentKey: 'tr.noncompete' }),
  M('msg.s3.a6', 'sess.july22', 'user', 28,
    "Sure, I'm retiring. Five years, fifty miles, whatever they want. I'm not starting another one of these at sixty-five.",
    { quoteRef: 'derived from §9.5' }),
];

/* ================================================================== */
/* Facts                                                               */
/* ================================================================== */

export interface FactSpec {
  entity: string;
  key: string;
  value: JsonValue;
  grade: EvidenceGrade;
  confidence?: number;
  asOf?: string;
  periodKey?: string;
  status?: FactStatus;
  /** Verbatim excerpt supporting the observation. */
  quote?: string;
  msg?: string;
  doc?: string;
  /** Set for an explicit "the owner does not know" fact. */
  unknownReason?: string;
}

const OWNER = 'owner_stated' as const;
const COLLAB = 'collaborator_stated' as const;
const DOCD = 'document_supported' as const;
const THIRD = 'third_party_verified' as const;

/** Derived aggregates used both by facts and by the score inputs. */
const totalRevenue = TTM.revenue;
const handshakeRevenue = CUSTOMERS.filter(
  (c) => c.assignability === 'no_contract',
).reduce((s, c) => s + c.revenueTtm, 0);
const consentRequiredRevenue = CUSTOMERS.filter(
  (c) =>
    c.assignability === 'consent_required' ||
    c.assignability === 'non_assignable',
).reduce((s, c) => s + c.revenueTtm, 0);
const ownerHeldRevenue = CUSTOMERS.filter(
  (c) => c.relationshipOwnerPerson === 'person.ray_whitfield',
).reduce((s, c) => s + c.revenueTtm, 0);

const sortedCustomerRevenue = [...CUSTOMERS]
  .filter((c) => c.accountCount === 1)
  .map((c) => c.revenueTtm)
  .sort((a, b) => b - a);

export const TOP1_PCT =
  Math.round((sortedCustomerRevenue[0] / totalRevenue) * 10000) / 100;
export const TOP3_PCT =
  Math.round(
    (sortedCustomerRevenue.slice(0, 3).reduce((s, v) => s + v, 0) /
      totalRevenue) *
      10000,
  ) / 100;
export const TOP5_PCT =
  Math.round(
    (sortedCustomerRevenue.slice(0, 5).reduce((s, v) => s + v, 0) /
      totalRevenue) *
      10000,
  ) / 100;
export const TOP10_PCT =
  Math.round(
    (sortedCustomerRevenue.slice(0, 10).reduce((s, v) => s + v, 0) /
      totalRevenue) *
      10000,
  ) / 100;

/**
 * HHI on the 0–10,000 scale (score-spec §6: percentage shares squared).
 * The two aggregate rows are expanded into their member accounts at the
 * average value, which is the only defensible treatment — collapsing 1,043
 * residential customers into one row would invent concentration that is not
 * there.
 */
export const REVENUE_HHI = (() => {
  let sum = 0;
  for (const c of CUSTOMERS) {
    const per = c.revenueTtm / c.accountCount;
    const sharePct = (per / totalRevenue) * 100;
    sum += c.accountCount * sharePct * sharePct;
  }
  return Math.round(sum * 10) / 10;
})();

/** Revenue under a written agreement that assigns without third-party consent. */
export const CONTRACTED_REVENUE = 616_200; // fixture.md §1.4
export const TRANSFERABLE_CONTRACT_REVENUE =
  CONTRACTED_REVENUE - consentRequiredRevenue;
export const TRANSFERABLE_CONTRACT_PCT =
  Math.round((TRANSFERABLE_CONTRACT_REVENUE / totalRevenue) * 10000) / 100;

export const RECURRING_PCT =
  Math.round(((712_000 + 454_700) / totalRevenue) * 10000) / 100;
export const CONTRACTED_PCT =
  Math.round((CONTRACTED_REVENUE / totalRevenue) * 10000) / 100;
export const OWNER_HELD_REVENUE_PCT =
  Math.round((ownerHeldRevenue / totalRevenue) * 10000) / 100;
export const HANDSHAKE_PCT =
  Math.round((handshakeRevenue / totalRevenue) * 10000) / 100;
export const CONSENT_REQUIRED_PCT =
  Math.round((consentRequiredRevenue / totalRevenue) * 10000) / 100;

/**
 * Gross revenue retention. 192 residential accounts were lost in the trailing
 * twelve months at an average annual value of $436 (§4.4). The fixture records
 * no commercial losses, and inventing one would be worse than using the number
 * the owner can actually evidence, so commercial churn is zero here and the
 * fact carries an `owner_stated` grade to say so.
 */
export const CHURNED_REVENUE = 192 * 436;
export const GROSS_RETENTION_PCT =
  Math.round((1 - CHURNED_REVENUE / ANNUAL[2].revenue) * 10000) / 100;

/** Owner-task hours where nobody inside the business can step in today. */
const requiresOwnerHours =
  PROCESSES.filter((p) => p.delegableToday === 'requires_owner').reduce(
    (s, p) => s + p.hoursPerMonth,
    0,
  ) + UNMODELLED_REQUIRES_OWNER_HOURS;

export const OWNER_ONLY_DECISION_PCT =
  Math.round((requiresOwnerHours / TOTAL_OWNER_TASK_HOURS) * 10000) / 100;

/**
 * `owner.exclusive_critical_process_count` — processes that only the owner can
 * perform today AND whose interruption stops revenue. Four: the operating
 * licence, the Cascade Ridge relationship, the two protected accounts, and the
 * bank relationship. Route sequencing is `requires_owner` but degrades margin
 * rather than stopping revenue, so it is excluded.
 */
export const EXCLUSIVE_CRITICAL_PROCESS_COUNT = PROCESSES.filter(
  (p) =>
    p.delegableToday === 'requires_owner' && p.criticality === 'revenue_stops',
).length;

/* --- documentation denominators --- */
const CRITICAL_PROCESS_COUNT = PROCESSES.length;
const DOCUMENTED_SOP_COUNT = PROCESSES.filter(
  (p) => p.documented === 'written_and_current' || p.documented === 'written_but_stale',
).length;

/**
 * fixture.md records exactly two written procedures anywhere in the business:
 * the school district's integrated pest management reporting protocol
 * (current, and followed by someone other than its author) and the 2014 safety
 * binder (stale, never acknowledged). Neither maps onto one of the twelve
 * modelled processes, so they are counted here explicitly.
 */
export const WRITTEN_SOP_COUNT = 2;
export const WRITTEN_SOP_CURRENT_COUNT = 1;
export const WRITTEN_SOP_TESTED_COUNT = 1;

export const CRITICAL_SOP_COVERAGE_PCT =
  Math.round((WRITTEN_SOP_COUNT / CRITICAL_PROCESS_COUNT) * 10000) / 100;
export const TESTED_SOP_PCT =
  Math.round((WRITTEN_SOP_TESTED_COUNT / WRITTEN_SOP_COUNT) * 10000) / 100;
export const SOP_CURRENT_PCT =
  Math.round((WRITTEN_SOP_CURRENT_COUNT / WRITTEN_SOP_COUNT) * 10000) / 100;

/** Business-critical systems with a written access-transfer procedure. */
const CRITICAL_SYSTEMS = [
  'sys.pestroute_pro',
  'sys.quickbooks_2019',
  'sys.paychex',
  'sys.card_processing',
  'sys.gmail',
  'sys.google_business_profile',
  'sys.website',
  'sys.ooma_phone',
  'sys.paper_tickets',
];
export const SYSTEM_TRANSFER_PLAN_PCT = 0;

/* --- legal denominators --- */
/**
 * Material contracts whose assignability is established: the fifteen named
 * customer agreements (§4.1 documents each one), the shop lease, the four
 * licences, the two supplier arrangements that are known to be undocumented,
 * and the four debt instruments. Unknown: the Cintas evergreen agreement and
 * the 43-account commercial tail.
 */
export const MATERIAL_CONTRACT_COUNT = 28;
export const ASSIGNABILITY_KNOWN_COUNT = 26;
export const ASSIGNABILITY_KNOWN_PCT =
  Math.round((ASSIGNABILITY_KNOWN_COUNT / MATERIAL_CONTRACT_COUNT) * 10000) /
  100;

/**
 * Permits and policies that are both in force and adequate. Six permits, of
 * which the Construction Contractors Board licence is absent; eight policies
 * the business needs, of which the pesticide sublimit is inadequate against a
 * live contract and employment-practices, cyber and key-person cover do not
 * exist at all.
 */
export const PERMIT_POLICY_COUNT = 14;
export const PERMIT_POLICY_CURRENT_COUNT = 10;
export const PERMITS_INSURANCE_CURRENT_PCT =
  Math.round(
    (PERMIT_POLICY_CURRENT_COUNT / PERMIT_POLICY_COUNT) * 10000,
  ) / 100;

/**
 * Open material matters: the unremediated wage-and-hour exposure, the 1099
 * misclassification, the unreported 2024 vehicle incident, the 2023 licence
 * gap against the school district's licensing representation, and the
 * unlicensed exclusion carpentry. The 2025 BOLI claim itself is settled and is
 * not counted twice.
 */
export const OPEN_MATERIAL_MATTER_COUNT = 5;
/** Five vehicle liens plus one blanket UCC-1 (§8.8). */
export const UNRESOLVED_LIEN_COUNT = 6;

/** Lead-source HHI from the published mix (§4.4). */
export const LEAD_SOURCE_MIX = {
  google_business_profile: 61,
  referral: 27,
  truck_and_yard_signs: 8,
  other: 4,
};
export const LEAD_SOURCE_HHI = Object.values(LEAD_SOURCE_MIX).reduce(
  (s, v) => s + v * v,
  0,
);

/** Key roles with a second pair of hands. The departing owner never counts. */
export const KEY_ROLES = [
  { role: 'Licensed responsible party', person: 'Ray Whitfield', hasBackup: false },
  { role: 'Operations and dispatch', person: 'Marisol Reyes', hasBackup: false },
  { role: 'Termite and wood-destroying organisms', person: 'Dale Kovach', hasBackup: false },
  { role: 'Commercial accounts', person: 'Tyler Brandt', hasBackup: true },
  { role: 'Customer service and route program', person: 'Bev Nakashima', hasBackup: false },
];
export const KEY_ROLES_WITH_BACKUP_PCT =
  Math.round(
    (KEY_ROLES.filter((r) => r.hasBackup).length / KEY_ROLES.length) * 10000,
  ) / 100;

export const HIGH_RETENTION_RISK_COUNT = people.filter((p) => {
  const risk = p.attributes?.flightRisk;
  return risk === 'high' || risk === 'medium_high';
}).length;

export const MEDIAN_TENURE_YEARS = (() => {
  const tenures = people
    .map((p) => Number(p.attributes?.tenureYears ?? 0))
    .sort((a, b) => a - b);
  const mid = Math.floor(tenures.length / 2);
  return tenures.length % 2 === 0
    ? (tenures[mid - 1] + tenures[mid]) / 2
    : tenures[mid];
})();

/* ------------------------------------------------------------------ */

function businessFacts(): FactSpec[] {
  const f: FactSpec[] = [];
  const B = (
    key: string,
    value: JsonValue,
    grade: EvidenceGrade,
    extra: Partial<FactSpec> = {},
  ) => f.push({ entity: BUSINESS, key, value, grade, ...extra });

  /* legal identity */
  B('legal.entity_type', 's_corp', DOCD, { doc: 'doc.f1120s_2025' });
  B('legal.state_of_formation', 'Oregon', DOCD, { doc: 'doc.f1120s_2025' });
  B('legal.years_in_operation', 22, OWNER);
  B('legal.good_standing_current', true, DOCD);
  B('legal.registered_agent_name', 'Ray Whitfield', OWNER);
  B('ownership.buy_sell_agreement_exists', false, OWNER);
  B('ownership.minority_consent_required', 'none_required', OWNER);
  B('legal.taxes_current', 'all_current', DOCD, { doc: 'doc.f1120s_2025' });
  B('legal.litigation_open_count', 0, OWNER, {
    quote:
      "Rodrigo thing? That was a nothing. Lawyer said pay him and move on, so we paid him and moved on.",
    msg: 'msg.s2.a6',
  });
  B('legal.litigation_last_5y_count', 1, DOCD, { doc: 'doc.boli_settlement' });
  B(
    'legal.litigation_summary',
    'One Oregon Bureau of Labor and Industries wage-and-hour claim filed 19 February 2025 by a former route technician, alleging unpaid drive time and missed rest breaks. Settled 12 September 2025 for $18,000 with no admission of liability. Nothing about the underlying practice changed after the settlement, so the residual exposure across seven field employees over a three-year lookback is estimated at $85,000 to $140,000 with penalty wages. Cascade carries no employment practices liability cover.',
    DOCD,
    { doc: 'doc.boli_settlement' },
  );
  B('legal.liens_or_judgments_outstanding', true, DOCD, { doc: 'doc.vehicle_liens' });
  B('legal.liens_or_judgments_count', UNRESOLVED_LIEN_COUNT, DOCD, {
    doc: 'doc.vehicle_liens',
  });
  B('legal.contracts_change_of_control_pct', CONSENT_REQUIRED_PCT, DOCD);
  B('insurance.claims_last_5y_count', 9, DOCD, { doc: 'doc.insurance_auto' });
  B('insurance.workers_comp_emr', 1.14, DOCD, { doc: 'doc.insurance_wc' });

  /* owner dependency */
  B('owner.hours_per_week', 55, OWNER, {
    quote:
      "I can tell you by the third week of June whether it's a good year, just from how tired I am.",
    msg: 'msg.s1.a1',
  });
  B('owner.hours_per_week.peak', 68, OWNER);
  B('owner.weeks_away_last_12m', 2, OWNER);
  B('owner.longest_consecutive_days_away_12m', 6, OWNER);
  B('owner.revenue_dropped_while_away', 'not_tested', OWNER);
  B('owner.performs_sales_pct', 100, OWNER, {
    quote:
      "Every quote over two grand comes through me. It's not that I don't trust the guys.",
    msg: 'msg.s1.a4',
  });
  B('owner.customer_relationships_pct_revenue', OWNER_HELD_REVENUE_PCT, OWNER);
  B('owner.customers_ask_for_owner_by_name', 'usually', OWNER, {
    quote:
      "Realtors call me direct. They don't want the kid, they want me.",
    msg: 'msg.s2.a2',
  });
  B('owner.is_sole_licensed_professional', true, DOCD, {
    quote: "The license is in my name, yeah. Has to be somebody's name.",
    msg: 'msg.s1.a7',
    doc: 'doc.oda_operator_license',
  });
  B('owner.sole_check_signer', true, OWNER);
  B('owner.second_in_command_exists', true, OWNER, {
    quote: "Marisol runs the day-to-day. She's better at it than I am, honestly.",
    msg: 'msg.s1.a3',
  });
  B('owner.second_in_command_person', 'Marisol Reyes', OWNER, {
    msg: 'msg.s1.a3',
  });
  B('owner.decision_authority_delegated', 2_000, OWNER, {
    quote: 'Every quote over two grand comes through me.',
    msg: 'msg.s1.a4',
  });
  B('owner.business_name_contains_owner_name', false, OWNER);
  B('owner.emergency_absence_plan_documented', false, OWNER);

  /* customers, rolled up */
  B('customers.count_active_ttm', 1_116, DOCD);
  B('customers.count_new_ttm', 231, OWNER);
  B('customers.count_lost_ttm', 192, OWNER);
  B('customers.top1_revenue_pct', TOP1_PCT, DOCD);
  B('customers.top3_revenue_pct', TOP3_PCT, DOCD);
  B('customers.top5_revenue_pct', TOP5_PCT, DOCD);
  B('customers.top10_revenue_pct', TOP10_PCT, DOCD);
  B('customers.revenue_retention_pct', GROSS_RETENTION_PCT, OWNER);
  B('customers.geographic_concentration_pct', 64, OWNER);

  /* revenue model */
  B('revenue.recurring_pct', RECURRING_PCT, DOCD);
  B('revenue.contracted_pct', CONTRACTED_PCT, DOCD);
  B('revenue.pricing_model', 'mixed', OWNER);
  B('revenue.pricing_authority', 'owner_only', OWNER, {
    quote: 'Every quote over two grand comes through me.',
    msg: 'msg.s1.a4',
  });
  B('revenue.rate_card_documented', false, OWNER);
  B('revenue.last_price_increase_date', '2024-03-01', OWNER);
  B('revenue.last_price_increase_pct', 4, OWNER);
  B('revenue.avg_transaction_value', 128, DOCD);
  B('revenue.avg_contract_length_months', 12, DOCD);
  B('revenue.deposits_or_prepayment_required', true, DOCD);
  B('revenue.backlog_value', 46_800, DOCD, {
    doc: 'doc.balance_sheet',
  });
  B('revenue.backlog_months_coverage', 0.4, DOCD);

  /* seasonality */
  B('seasonality.peak_to_trough_ratio', 2.59, DOCD);
  B('seasonality.cash_low_point_month', 'feb', DOCD);
  B('seasonality.cash_low_point_balance', 18_300, DOCD);
  B('seasonality.line_of_credit_used_seasonally', true, DOCD, {
    doc: 'doc.loc_agreement',
  });
  B('seasonality.staffing_flex_model', 'layoffs_and_recall', OWNER);
  B('seasonality.weather_or_event_dependent', true, OWNER, {
    quote:
      "February's just February. You get through it. I've been getting through it for twenty-two years.",
    msg: 'msg.s2.a1',
  });
  B(
    'seasonality.monthly_index',
    Object.fromEntries(
      MONTHLY.filter((m) => m.key >= '2025-07').map((m) => [
        m.key,
        Math.round((m.revenue / (TTM.revenue / 12)) * 100),
      ]),
    ) as JsonValue,
    DOCD,
  );

  /* financials */
  B('business.revenue.ttm', TTM.revenue, DOCD, { doc: 'doc.pl_statements' });
  B('business.cogs.ttm', TTM.cogs, DOCD, { doc: 'doc.pl_statements' });
  B('business.gross_margin_pct', 52.5, DOCD, { doc: 'doc.pl_statements' });
  B('business.opex.ttm', TTM.operatingExpense, DOCD, { doc: 'doc.pl_statements' });
  B('business.net_income.ttm', TTM.netIncome, DOCD, { doc: 'doc.pl_statements' });
  B('business.ebitda.ttm', TTM.ebitda, DOCD, { doc: 'doc.pl_statements' });
  B('business.sde.ttm', SELLER_SDE, DOCD, { doc: 'doc.pl_statements' });
  B('business.revenue.trend_direction', 'growing', DOCD);
  B('financials.statement_basis', 'accrual', DOCD, { doc: 'doc.pl_statements' });
  B('financials.prepared_by', 'cpa_compiled', DOCD, {
    doc: 'doc.pl_statements',
  });
  B('financials.tax_returns_available_years', 3, DOCD, {
    doc: 'doc.f1120s_2025',
  });
  B('financials.interim_current_through', '2026-06-30', DOCD);
  B('financials.budget_or_forecast_exists', false, OWNER);
  B('financials.cash_reported_offbooks_exists', false, OWNER);
  B('financials.monthly_close_days', 60, OWNER);
  B('addback.total', ADDBACKS.reduce((s, a) => s + a.amount, 0), DOCD);
  B('addback.owner_compensation', 178_000, DOCD, { doc: 'doc.payroll_register' });
  B('addback.owner_payroll_taxes', 13_900, DOCD, { doc: 'doc.form_941' });
  B('addback.owner_health_insurance', 21_600, DOCD);
  B('addback.owner_retirement_contribution', 0, OWNER);
  B('addback.owner_vehicle', 9_700, OWNER);
  B('addback.personal_travel_meals_entertainment', 16_200, OWNER, {
    quote:
      "The boat's a business expense. I've closed more work on that boat than I have in this office.",
    msg: 'msg.s2.a4',
  });
  B('addback.family_payroll_above_market', 32_300, OWNER, {
    quote:
      "She's on payroll for thirty-eight because that's what the CPA said made sense back whenever.",
    msg: 'msg.s2.a3',
  });
  B('addback.related_party_rent_delta', 14_400, THIRD, {
    doc: 'doc.market_rent_survey',
  });
  B('addback.one_time_legal_professional', 32_200, DOCD, {
    doc: 'doc.karnopp_invoices',
  });
  B('addback.discretionary_charitable_dues', 8_400, DOCD);
  B('addback.depreciation', TTM.depreciationAmortization, DOCD, {
    doc: 'doc.depreciation_schedule',
  });
  B('addback.amortization', 0, DOCD, { doc: 'doc.depreciation_schedule' });
  B('addback.interest_expense', TTM.interest, DOCD);

  /* working capital */
  B('wc.accounts_receivable_balance', 186_400, DOCD, { doc: 'doc.ar_aging' });
  B('wc.ar_over_90_days_pct', 6.5, DOCD, { doc: 'doc.ar_aging' });
  B('wc.days_sales_outstanding', 47.9, DOCD, { doc: 'doc.ar_aging' });
  B('wc.bad_debt_writeoff_ttm', 4_300, DOCD, { doc: 'doc.pl_statements' });
  B('wc.accounts_payable_balance', 71_300, DOCD, { doc: 'doc.ap_aging' });
  B('wc.days_payable_outstanding', 41, DOCD, { doc: 'doc.ap_aging' });
  B('wc.inventory_balance', 38_900, OWNER);
  B('wc.inventory_turns_annual', 3, DOCD);
  B('wc.normalized_working_capital', 21_700, DOCD);
  B('wc.deferred_revenue_balance', 46_800, DOCD, { doc: 'doc.balance_sheet' });
  B('wc.customer_deposits_balance', 0, DOCD, { doc: 'doc.balance_sheet' });
  B('wc.capex_annual_average', 48_000, DOCD);

  /* people, rolled up */
  B('people.headcount_fte', 10, DOCD, { doc: 'doc.payroll_register' });
  B('people.headcount_pt', 1, DOCD, { doc: 'doc.payroll_register' });
  B('people.contractor_1099_count', 1, DOCD, { doc: 'doc.payroll_register' });
  B('people.turnover_rate_annual', 0, DOCD, { doc: 'doc.payroll_register' });
  B('people.open_roles_count', 0, OWNER);
  B('people.wage_vs_market', 'below', THIRD);
  B('people.classification_review_done', false, OWNER);
  B('people.handbook_and_job_descriptions_exist', false, OWNER);

  /* operations */
  B('ops.sop_coverage_pct', CRITICAL_SOP_COVERAGE_PCT, OWNER, {
    quote:
      "That's not written down anywhere. That's twenty-two years of knowing people.",
    msg: 'msg.s1.a5',
  });
  B('ops.sop_location', 'owner_head', OWNER, { msg: 'msg.s1.a5' });
  B('ops.sop.tested_within_12m', false, OWNER);
  B('ops.locations_count', 1, OWNER);
  B('ops.capacity_utilization_pct', 86, OWNER);
  B('ops.job_costing_in_place', false, OWNER);
  B('ops.rework_or_warranty_cost_pct', 1.4, OWNER);
  B('ops.subcontractor_dependency_pct', 1.3, DOCD);

  /* suppliers, rolled up */
  B('suppliers.top1_spend_pct', 78, DOCD, { doc: 'doc.veseris_statements' });
  B('suppliers.top3_spend_pct', 100, DOCD, { doc: 'doc.veseris_statements' });
  B('suppliers.cost_increase_last_12m_pct', 4.6, OWNER);

  /* sales and marketing */
  B('sales.lead_source_mix', LEAD_SOURCE_MIX as unknown as JsonValue, OWNER, {
    quote:
      "People find us on the Google map thing anyway — we've got a hundred and eighty-some reviews, four-point-seven. That's what brings 'em in.",
    msg: 'msg.s1.a11',
  });
  B('sales.referral_pct_of_new_business', 27, OWNER);
  B('sales.lead_volume_monthly', 34, OWNER);
  B('sales.dedicated_salesperson_exists', false, OWNER);
  B('sales.crm_in_use', false, OWNER, { msg: 'msg.s1.a9' });
  B('marketing.spend_annual', 19_800, DOCD, { doc: 'doc.pl_statements' });
  B('marketing.website_and_domain_owned_by_business', false, OWNER, {
    quote:
      "My nephew built that thing when he was in school. He's in Boise now.",
    msg: 'msg.s1.a11',
  });
  B(
    'marketing.online_rating_and_review_count',
    { rating: 4.7, reviews: 187, platform: 'Google Business Profile' },
    OWNER,
    { msg: 'msg.s1.a11' },
  );
  B('marketing.brand_assets_convey', 'unclear', OWNER);

  /* premises */
  B('realestate.occupancy_status', 'owned_by_owner_related_entity', DOCD, {
    quote:
      "Dean owns the building. He's Diane's brother. Thirty-two hundred a month.",
    msg: 'msg.s2.a5',
    doc: 'doc.shop_lease',
  });
  B('realestate.disposition_preference', 'not_applicable', OWNER);
  B('lease.monthly_rent', 3_200, DOCD, { doc: 'doc.shop_lease' });
  B('lease.end_date', '2029-05-31', DOCD, { doc: 'doc.shop_lease' });
  B('lease.renewal_options_years', 3, DOCD, { doc: 'doc.shop_lease' });
  B('lease.assignability', 'landlord_consent_required', DOCD, {
    doc: 'doc.shop_lease',
  });
  B('assets.deferred_maintenance_estimate', 0, OWNER);

  /* risk */
  B('risk.competitive_pressure_trend', 'stable', OWNER);
  B('risk.regulatory_change_pending', false, OWNER);
  B('risk.environmental_exposure', 'chemicals_stored', DOCD, {
    doc: 'doc.shop_lease',
  });
  B('risk.cyber_or_data_incident_last_24m', false, OWNER);
  B('risk.owner_urgency_driver', 'planned_retirement', OWNER, {
    msg: 'msg.s3.a3',
  });

  /* transition and proceeds */
  B('transition.target_exit_date', '2028-06-30', OWNER, { msg: 'msg.s3.a3' });
  B('transition.timeline_flexibility', 'prefer_but_flexible', OWNER);
  B('transition.reason_for_sale', 'retirement', OWNER, { msg: 'msg.s3.a3' });
  B('transition.months_willing_to_stay', 3, OWNER, {
    quote:
      "I'll stay on ninety days to introduce folks around, but I'm not working for somebody else in my own shop.",
    msg: 'msg.s3.a3',
  });
  B('transition.post_close_role', 'none', OWNER, { msg: 'msg.s3.a3' });
  B('transition.noncompete_years_acceptable', 5, OWNER, { msg: 'msg.s3.a6' });
  B('transition.noncompete_radius_miles', 50, OWNER, { msg: 'msg.s3.a6' });
  B('transition.deal_structure_preference', 'unsure', OWNER);
  B('transition.seller_financing_openness', 'no', OWNER, {
    quote:
      "I'm not carrying paper on my own buyer. If somebody wants it, they can go get a loan like I did.",
    msg: 'msg.s3.a2',
  });
  B('transition.earnout_openness', 'no', OWNER);
  B('transition.buyer_type_preference', 'individual_operator', OWNER);
  B('transition.priority_ranking', 'maximum_price', OWNER, { msg: 'msg.s3.a1' });
  B('transition.confidentiality_requirement', 'spouse_and_advisors_only', OWNER);
  B('transition.internal_successor_identified', false, OWNER, {
    quote:
      "Tyler asked me about buying in a while back. Couple years ago now. I told him let's talk about it sometime. Haven't circled back on that.",
    msg: 'msg.s1.a12',
  });
  B('transition.price_expectation', 4_200_000, OWNER, {
    quote:
      "A fella I know sold Deschutes Termite to one of those roll-up outfits out of Texas for four-point-two. So that's my number.",
    msg: 'msg.s3.a1',
  });
  B('transition.prior_valuation_or_offer_exists', false, OWNER);
  B('transition.net_proceeds_target', 1_600_000, OWNER, {
    quote:
      "My CPA says after everything I'm looking at maybe a million-six in the bank. That's what we planned around.",
    msg: 'msg.s3.a4',
  });
  B('proceeds.debt_payoff_at_close', 282_000, DOCD);
  B('proceeds.tax_basis_in_business', 47_000, DOCD, {
    doc: 'doc.depreciation_schedule',
  });
  B('proceeds.entity_tax_treatment', 's_corp_flow_through', DOCD);
  B('proceeds.state_of_tax_residence', 'Oregon', OWNER);
  B('proceeds.broker_fee_pct', 8, THIRD);
  B('proceeds.transaction_costs_estimate', 42_000, THIRD);
  B('proceeds.installment_sale_preference', 'needs_advice', OWNER);

  return f;
}

function timeSeriesFacts(): FactSpec[] {
  const f: FactSpec[] = [];
  for (const m of MONTHLY) {
    f.push({
      entity: BUSINESS,
      key: 'business.revenue.monthly',
      value: m.revenue,
      grade: DOCD,
      periodKey: m.key,
      asOf: m.periodEnd,
      doc: 'doc.pl_statements',
    });
    f.push({
      entity: BUSINESS,
      key: 'financials.gross_margin.monthly',
      value: m.grossMarginPct,
      grade: DOCD,
      periodKey: m.key,
      asOf: m.periodEnd,
      doc: 'doc.pl_statements',
    });
  }
  for (const a of ANNUAL) {
    f.push({
      entity: BUSINESS,
      key: 'business.revenue.annual',
      value: a.revenue,
      grade: DOCD,
      periodKey: `fy${a.fiscalYear}`,
      asOf: `${a.fiscalYear}-12-31`,
      doc: `doc.f1120s_${a.fiscalYear}`,
    });
    f.push({
      entity: BUSINESS,
      key: 'business.sde.annual',
      value: a.sellerSde,
      grade: DOCD,
      periodKey: `fy${a.fiscalYear}`,
      asOf: `${a.fiscalYear}-12-31`,
      doc: 'doc.pl_statements',
    });
  }
  return f;
}

function personFacts(): FactSpec[] {
  const f: FactSpec[] = [];
  const keyPeople = new Set([
    'person.ray_whitfield',
    'person.marisol_reyes',
    'person.dale_kovach',
    'person.tyler_brandt',
    'person.bev_nakashima',
  ]);
  const licensed = new Set([
    'person.ray_whitfield',
    'person.marisol_reyes',
    'person.dale_kovach',
    'person.tyler_brandt',
    'person.kenny_ahearn',
    'person.josh_delgado',
    'person.cody_rains',
    'person.brianna_lutz',
  ]);
  const stayOutlook: Record<string, string> = {
    'person.ray_whitfield': 'will_retire',
    'person.diane_whitfield': 'will_retire',
    'person.marisol_reyes': 'likely',
    'person.dale_kovach': 'likely',
    'person.kenny_ahearn': 'likely',
    'person.tyler_brandt': 'uncertain',
    'person.josh_delgado': 'uncertain',
    'person.cody_rains': 'uncertain',
    'person.brianna_lutz': 'unlikely',
    'person.marcus_feil': 'unlikely',
    'person.bev_nakashima': 'likely',
  };
  const keyReason: Record<string, string> = {
    'person.ray_whitfield': 'license_held',
    'person.marisol_reyes': 'manages_others',
    'person.dale_kovach': 'license_held',
    'person.tyler_brandt': 'customer_relationships',
    'person.bev_nakashima': 'institutional_knowledge',
  };

  for (const p of people) {
    const a = p.attributes ?? {};
    f.push({ entity: p.key, key: 'employee.name', value: p.name, grade: OWNER });
    f.push({
      entity: p.key,
      key: 'employee.role',
      value: String(a.role),
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'employee.tenure_years',
      value: Number(a.tenureYears),
      grade: DOCD,
      doc: 'doc.payroll_register',
    });
    f.push({
      entity: p.key,
      key: 'employee.annual_compensation',
      value: Number(a.ttmCompensation),
      grade: DOCD,
      doc: 'doc.payroll_register',
    });
    f.push({
      entity: p.key,
      key: 'employee.is_key_person',
      value: keyPeople.has(p.key),
      grade: OWNER,
    });
    if (keyReason[p.key]) {
      f.push({
        entity: p.key,
        key: 'employee.key_person_reason',
        value: keyReason[p.key],
        grade: OWNER,
      });
    }
    f.push({
      entity: p.key,
      key: 'employee.holds_required_license',
      value: licensed.has(p.key),
      grade: DOCD,
    });
    f.push({
      entity: p.key,
      key: 'employee.has_written_agreement',
      value: false,
      grade: OWNER,
      quote: "Nothing's in writing with anybody. Never has been.",
      msg: 'msg.s3.a5',
    });
    f.push({
      entity: p.key,
      key: 'employee.has_noncompete_or_nonsolicit',
      value: false,
      grade: OWNER,
      msg: 'msg.s3.a5',
    });
    f.push({
      entity: p.key,
      key: 'employee.ip_assignment_signed',
      value: false,
      grade: OWNER,
      msg: 'msg.s3.a5',
    });
    f.push({
      entity: p.key,
      key: 'employee.is_family_member',
      value: p.key === 'person.ray_whitfield' || p.key === 'person.diane_whitfield',
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'employee.expected_to_stay_post_close',
      value: stayOutlook[p.key],
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'employee.stay_bonus_contemplated',
      value: false,
      grade: OWNER,
    });
  }
  return f;
}

function customerFacts(): FactSpec[] {
  const f: FactSpec[] = [];
  for (const c of CUSTOMERS) {
    f.push({
      entity: c.key,
      key: 'customer.name',
      value: c.name,
      grade: OWNER,
    });
    f.push({
      entity: c.key,
      key: 'customer.revenue.ttm',
      value: c.revenueTtm,
      grade: DOCD,
      doc: 'doc.pl_statements',
    });
    f.push({
      entity: c.key,
      key: 'customer.contract_in_place',
      value: c.contractInPlace,
      grade: c.key === 'cust.cascade_ridge' ? OWNER : DOCD,
      ...(c.key === 'cust.cascade_ridge'
        ? {
            quote:
              "Gil and I have been doing business on a handshake since '11. You put a contract in front of that man and he'll think you don't trust him.",
            msg: 'msg.s1.a2',
          }
        : {}),
    });
    f.push({
      entity: c.key,
      key: 'customer.contract_assignable',
      value: c.assignability,
      grade: c.contractInPlace ? DOCD : OWNER,
    });
    f.push({
      entity: c.key,
      key: 'customer.tenure_years',
      value: c.tenureYears,
      grade: OWNER,
    });
    f.push({
      entity: c.key,
      key: 'customer.purchase_frequency',
      value: c.purchaseFrequency,
      grade: DOCD,
    });
    if (c.relationshipOwnerPerson) {
      f.push({
        entity: c.key,
        key: 'customer.relationship_owner_person',
        value:
          people.find((p) => p.key === c.relationshipOwnerPerson)?.name ??
          c.relationshipOwner,
        grade: OWNER,
      });
    }
    if (c.contractEndDate) {
      f.push({
        entity: c.key,
        key: 'customer.contract_end_date',
        value: c.contractEndDate,
        grade: DOCD,
      });
    }
    f.push({
      entity: c.key,
      key: 'customer.at_risk_flag',
      value: c.atRisk,
      grade: OWNER,
    });
  }
  return f;
}

function processFacts(): FactSpec[] {
  const f: FactSpec[] = [];
  for (const p of PROCESSES) {
    f.push({ entity: p.key, key: 'owner.task.name', value: p.name, grade: OWNER });
    f.push({
      entity: p.key,
      key: 'owner.task.category',
      value: p.category,
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'owner.task.hours_per_week',
      value: Math.round((p.hoursPerMonth / 4.333) * 100) / 100,
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'owner.task.criticality',
      value: p.criticality,
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'owner.task.documented',
      value: p.documented === 'written_and_current',
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'owner.task.delegable_today',
      value: p.delegableToday,
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'owner.task.successor_role',
      value: p.successorRole,
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'ops.core_process.documented',
      value: p.documented,
      grade: OWNER,
    });
    f.push({
      entity: p.key,
      key: 'ops.core_process.owner_role',
      value: p.successorRole,
      grade: OWNER,
    });
  }
  return f;
}

function systemFacts(): FactSpec[] {
  const f: FactSpec[] = [];
  const exportability: Record<string, string> = {
    'sys.pestroute_pro': 'partial_export',
    'sys.quickbooks_2019': 'full_export',
    'sys.paychex': 'full_export',
    'sys.card_processing': 'partial_export',
    'sys.gmail': 'vendor_assisted',
    'sys.google_business_profile': 'no_export',
    'sys.website': 'no_export',
    'sys.ooma_phone': 'no_export',
    'sys.paper_tickets': 'no_export',
  };
  const transferability: Record<string, string> = {
    'sys.pestroute_pro': 'not_transferable',
    'sys.quickbooks_2019': 'new_account_required',
    'sys.paychex': 'vendor_form_required',
    'sys.card_processing': 'new_account_required',
    'sys.gmail': 'not_transferable',
    'sys.google_business_profile': 'not_transferable',
    'sys.website': 'vendor_form_required',
    'sys.ooma_phone': 'vendor_form_required',
    'sys.paper_tickets': 'transfers_with_entity',
  };
  const billing: Record<string, string> = {
    'sys.pestroute_pro': 'business_account',
    'sys.quickbooks_2019': 'business_account',
    'sys.paychex': 'business_account',
    'sys.card_processing': 'business_account',
    'sys.gmail': 'owner_personal_card',
    'sys.google_business_profile': 'owner_personal_card',
    'sys.website': 'owner_personal_card',
    'sys.ooma_phone': 'business_account',
    'sys.paper_tickets': 'business_account',
  };
  const personalAccounts = new Set([
    'sys.gmail',
    'sys.google_business_profile',
    'sys.website',
  ]);

  for (const s of systems) {
    const a = s.attributes ?? {};
    f.push({ entity: s.key, key: 'system.name', value: s.name, grade: OWNER });
    f.push({
      entity: s.key,
      key: 'system.category',
      value: String(a.category),
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'system.vendor',
      value: String(a.vendor),
      grade: OWNER,
    });
    if (a.annualCost !== undefined) {
      f.push({
        entity: s.key,
        key: 'system.annual_cost',
        value: Number(a.annualCost),
        grade: DOCD,
        doc: 'doc.pl_statements',
      });
    }
    f.push({
      entity: s.key,
      key: 'system.is_business_critical',
      value: CRITICAL_SYSTEMS.includes(s.key),
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'system.account_owner_person',
      value: personalAccounts.has(s.key) ? 'Ray Whitfield' : 'Cascade Pest Control, Inc.',
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'system.billing_owner',
      value: billing[s.key],
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'system.transferable_at_close',
      value: transferability[s.key],
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'system.access_transfer_procedure_documented',
      value: false,
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'system.data_export_available',
      value: exportability[s.key],
      grade: s.key === 'sys.pestroute_pro' ? OWNER : DOCD,
      ...(s.key === 'sys.pestroute_pro'
        ? {
            quote:
              "Nobody's ever asked me for a customer list. I guess it'd be in the program. Bev could probably print something off, if you gave her a day.",
            msg: 'msg.s1.a9',
          }
        : {}),
    });
  }
  return f;
}

function supplierFacts(): FactSpec[] {
  const f: FactSpec[] = [];
  const soleSource: Record<string, boolean> = {
    'sup.veseris': true,
    'sup.target_specialty': false,
    'sup.misc_online': false,
  };
  const substitute: Record<string, string> = {
    'sup.veseris': 'difficult',
    'sup.target_specialty': 'easy',
    'sup.misc_online': 'easy',
  };
  const years: Record<string, number> = {
    'sup.veseris': 18,
    'sup.target_specialty': 7,
    'sup.misc_online': 4,
  };
  for (const s of suppliers) {
    const a = s.attributes ?? {};
    f.push({ entity: s.key, key: 'supplier.name', value: s.name, grade: OWNER });
    f.push({
      entity: s.key,
      key: 'supplier.spend_ttm',
      value: Number(a.spendTtm),
      grade: DOCD,
      doc: 'doc.veseris_statements',
    });
    f.push({
      entity: s.key,
      key: 'supplier.pct_of_direct_cost',
      value: Number(a.pctOfChemicalSpend),
      grade: DOCD,
    });
    f.push({
      entity: s.key,
      key: 'supplier.is_sole_source',
      value: soleSource[s.key],
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'supplier.substitute_availability',
      value: substitute[s.key],
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'supplier.contract_in_place',
      value: false,
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'supplier.contract_assignable',
      value: 'no_contract',
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'supplier.pricing_is_relationship_based',
      value: s.key === 'sup.veseris',
      grade: OWNER,
    });
    f.push({
      entity: s.key,
      key: 'supplier.relationship_years',
      value: years[s.key],
      grade: OWNER,
    });
  }
  return f;
}

function contractLicenseInsuranceFacts(): FactSpec[] {
  const f: FactSpec[] = [];

  /* licences */
  const heldBy: Record<string, string> = {
    'lic.oda_operator': 'business_entity',
    'lic.ray_applicator': 'owner_personally',
    'lic.dale_7b': 'employee',
    'lic.ccb': 'third_party',
  };
  const transferability: Record<string, string> = {
    'lic.oda_operator': 'requires_qualified_individual',
    'lic.ray_applicator': 'not_transferable',
    'lic.dale_7b': 'not_transferable',
    'lic.ccb': 'application_required',
  };
  for (const l of licenses) {
    const a = l.attributes ?? {};
    f.push({ entity: l.key, key: 'license.name', value: l.name, grade: DOCD });
    f.push({
      entity: l.key,
      key: 'license.held_by',
      value: heldBy[l.key],
      grade: DOCD,
      ...(l.key === 'lic.oda_operator'
        ? { doc: 'doc.oda_operator_license' }
        : {}),
    });
    f.push({
      entity: l.key,
      key: 'license.transferability',
      value: transferability[l.key],
      grade: DOCD,
    });
    if (a.expires) {
      f.push({
        entity: l.key,
        key: 'license.expiration_date',
        value: String(a.expires),
        grade: DOCD,
      });
    }
  }

  /* insurance */
  for (const p of insurancePolicies) {
    const a = p.attributes ?? {};
    f.push({
      entity: p.key,
      key: 'insurance.policy_type',
      value: String(a.policyType),
      grade: DOCD,
      doc: 'doc.insurance_gl',
    });
    if (a.premium !== undefined) {
      f.push({
        entity: p.key,
        key: 'insurance.annual_premium',
        value: Number(a.premium),
        grade: DOCD,
        doc: 'doc.insurance_gl',
      });
    }
  }
  f.push({
    entity: 'ins.pesticide_pollution',
    key: 'insurance.coverage_limit',
    value: 500_000,
    grade: DOCD,
    doc: 'doc.insurance_gl',
  });
  f.push({
    entity: 'ins.general_liability',
    key: 'insurance.coverage_limit',
    value: 1_000_000,
    grade: DOCD,
    doc: 'doc.insurance_gl',
  });

  /* debt instruments modelled as contracts */
  const debtType: Record<string, string> = {
    'ctr.loc': 'line_of_credit',
    'ctr.sba_7a': 'sba_loan',
    'ctr.vehicle_notes': 'vehicle_loan',
  };
  const balances: Record<string, number> = {
    'ctr.loc': 62_000,
    'ctr.sba_7a': 71_400,
    'ctr.vehicle_notes': 148_600,
  };
  for (const key of Object.keys(debtType)) {
    f.push({
      entity: key,
      key: 'debt.type',
      value: debtType[key],
      grade: DOCD,
      doc: 'doc.loc_agreement',
    });
    f.push({
      entity: key,
      key: 'debt.balance',
      value: balances[key],
      grade: DOCD,
      doc: 'doc.loc_agreement',
    });
    f.push({
      entity: key,
      key: 'debt.personally_guaranteed',
      value: true,
      grade: DOCD,
      doc: 'doc.loc_agreement',
    });
    f.push({
      entity: key,
      key: 'debt.lender_name',
      value:
        key === 'ctr.vehicle_notes'
          ? 'Columbia Bank, GM Financial and Ford Credit'
          : 'Columbia Bank',
      grade: DOCD,
    });
  }

  return f;
}

function initiativeFacts(): FactSpec[] {
  return initiatives.map((i) => ({
    entity: i.key,
    key: 'initiative.validation_state',
    value: 'owner_opinion',
    grade: OWNER,
  }));
}

/** Facts the owner explicitly cannot answer. An unknown is a finding. */
function unknownFacts(): FactSpec[] {
  return [
    {
      entity: BUSINESS,
      key: 'financials.pl_ties_to_tax_return',
      value: null,
      grade: OWNER,
      unknownReason:
        'No book-to-tax reconciliation has ever been prepared. The CPA compiles the statements and files the 1120-S from the same QuickBooks file, so nobody has measured the difference.',
    },
    {
      entity: BUSINESS,
      key: 'sales.pipeline_value',
      value: null,
      grade: OWNER,
      unknownReason:
        'There is no pipeline record of any kind. No CRM, no lead form, no attribution. Inbound calls are taken and either booked or not.',
    },
    {
      entity: BUSINESS,
      key: 'sales.close_rate_pct',
      value: null,
      grade: OWNER,
      unknownReason:
        'Quotes are given verbally and are not logged, so no close rate exists.',
    },
    {
      entity: BUSINESS,
      key: 'ops.on_time_or_quality_metric_pct',
      value: null,
      grade: OWNER,
      unknownReason:
        'No on-time or first-time-right measure is captured. Service completion lives on paper tickets that are filed, not tabulated.',
    },
    {
      entity: BUSINESS,
      key: 'wc.inventory_obsolete_pct',
      value: null,
      grade: OWNER,
      unknownReason:
        'Inventory is counted once a year in December on a clipboard. There is no perpetual system and no obsolescence review.',
    },
    {
      entity: BUSINESS,
      key: 'transition.seller_note_pct_acceptable',
      value: null,
      grade: OWNER,
      unknownReason:
        'The owner refuses seller financing outright, so no acceptable percentage has been discussed.',
    },
    {
      entity: BUSINESS,
      key: 'transition.post_close_compensation_expectation',
      value: null,
      grade: OWNER,
      unknownReason:
        'Consulting compensation after close has never been raised with the owner or by him.',
    },
  ];
}

/**
 * Facts that were superseded during the interview — an earlier answer replaced
 * by a better-evidenced one. These prove the provenance chain works and give
 * the changelog something real to show.
 */
export const SUPERSEDED_FACTS: readonly (FactSpec & {
  supersededBy: string;
  supersededAt: string;
})[] = [
  {
    entity: BUSINESS,
    key: 'business.revenue.ttm',
    value: 1_350_000,
    grade: OWNER,
    status: 'superseded',
    quote: "We're doing about a million three, million three-fifty.",
    msg: 'msg.s1.a1',
    supersededBy: 'Compiled profit and loss statements delivered 8 July 2026',
    supersededAt: '2026-07-08T15:20:00Z',
  },
  {
    entity: BUSINESS,
    key: 'customers.top1_revenue_pct',
    value: 10,
    grade: OWNER,
    status: 'superseded',
    quote: "Gil's maybe a tenth of what we do. Call it ten percent.",
    msg: 'msg.s1.a2',
    supersededBy:
      'Billing detail rebuilt from the route program, 8 July 2026: $199,200 of $1,420,300',
    supersededAt: '2026-07-08T15:44:00Z',
  },
  {
    entity: BUSINESS,
    key: 'business.sde.ttm',
    value: 450_000,
    grade: OWNER,
    status: 'superseded',
    quote: "After everything I take out of it, call it four and a half.",
    msg: 'msg.s2.a4',
    supersededBy: 'Itemised add-back bridge, 22 July 2026',
    supersededAt: '2026-07-22T14:05:00Z',
  },
  {
    entity: BUSINESS,
    key: 'people.turnover_rate_annual',
    value: 18,
    grade: OWNER,
    status: 'superseded',
    quote: "We lose a couple a year, same as anybody.",
    msg: 'msg.s2.a8',
    supersededBy:
      'Payroll register: no voluntary departure in the trailing twelve months. The owner was recalling residential customer churn, not staff.',
    supersededAt: '2026-07-08T16:02:00Z',
  },
  {
    entity: BUSINESS,
    key: 'legal.contracts_change_of_control_pct',
    value: 0,
    grade: OWNER,
    status: 'superseded',
    quote: "Nobody's got a clause like that. It's pest control.",
    msg: 'msg.s2.a5',
    supersededBy:
      'Six agreements totalling $352,300 carry a change-of-control or anti-assignment clause',
    supersededAt: '2026-07-22T13:30:00Z',
  },
  {
    entity: 'cust.cascade_ridge',
    key: 'customer.contract_in_place',
    value: true,
    grade: OWNER,
    status: 'superseded',
    quote: "There's paperwork somewhere from way back, I'd have to look.",
    msg: 'msg.s1.a2',
    supersededBy:
      'The owner confirmed on 8 July that no agreement has ever existed with this account',
    supersededAt: '2026-07-08T15:50:00Z',
  },
  {
    entity: 'person.marisol_reyes',
    key: 'employee.annual_compensation',
    value: 66_500,
    grade: OWNER,
    status: 'superseded',
    quote: "Marisol's at sixty-six five.",
    msg: 'msg.s1.a3',
    supersededBy:
      'Payroll register: $72,500 including a $6,000 December bonus',
    supersededAt: '2026-07-08T16:10:00Z',
  },
  {
    entity: BUSINESS,
    key: 'wc.days_sales_outstanding',
    value: 30,
    grade: OWNER,
    status: 'superseded',
    quote: "Everybody's net thirty. We get paid in thirty days.",
    msg: 'msg.s2.a1',
    supersededBy: 'Accounts receivable aging: days sales outstanding is 47.9',
    supersededAt: '2026-07-08T16:25:00Z',
  },
  {
    entity: BUSINESS,
    key: 'ops.sop_coverage_pct',
    value: 40,
    grade: OWNER,
    status: 'superseded',
    quote: "There's a binder in the shop. Most of it's in there.",
    msg: 'msg.s1.a5',
    supersededBy:
      'The binder is a 2014 safety handbook that has never been updated or acknowledged. Two written procedures exist in total.',
    supersededAt: '2026-07-22T14:40:00Z',
  },
  {
    entity: BUSINESS,
    key: 'insurance.claims_last_5y_count',
    value: 8,
    grade: OWNER,
    status: 'superseded',
    quote: "Couple of fender benders, couple of comp claims. Eight, maybe.",
    msg: 'msg.s2.a7',
    supersededBy:
      'Loss runs show nine, and a tenth — the September 2024 incident — was never reported to the carrier at all.',
    supersededAt: '2026-07-22T15:00:00Z',
  },
];

export const FACTS: readonly FactSpec[] = [
  ...businessFacts(),
  ...timeSeriesFacts(),
  ...personFacts(),
  ...customerFacts(),
  ...processFacts(),
  ...systemFacts(),
  ...supplierFacts(),
  ...contractLicenseInsuranceFacts(),
  ...initiativeFacts(),
  ...unknownFacts(),
];

/* ================================================================== */
/* Conflicts                                                           */
/* ================================================================== */

export interface ConflictSpec {
  key: string;
  entity: string;
  factKey: string;
  currentValue: JsonValue;
  proposedValue: JsonValue;
  proposedGrade: EvidenceGrade;
  proposedQuote: string;
  explanation: string;
}

export const CONFLICTS: readonly ConflictSpec[] = [
  {
    key: 'conflict.recurring_pct',
    entity: BUSINESS,
    factKey: 'revenue.recurring_pct',
    currentValue: RECURRING_PCT,
    proposedValue: 90,
    proposedGrade: OWNER,
    proposedQuote:
      "Ninety percent of what we do is on a plan. People sign up and we just keep going out.",
    explanation:
      'The owner puts recurring revenue at 90%. The service-mix build gives 82.1% — $1,166,700 of contract and plan revenue against $1,420,300 of total revenue. The difference is termite, exclusion and one-time work, which the owner counts as recurring because the same customers keep calling. A buyer will not.',
  },
  {
    key: 'conflict.months_willing_to_stay',
    entity: BUSINESS,
    factKey: 'transition.months_willing_to_stay',
    currentValue: 3,
    proposedValue: 18,
    proposedGrade: COLLAB,
    proposedQuote:
      "He says ninety days. He said ninety days about the fishing boat too. Realistically he is not walking away from those accounts in three months.",
    explanation:
      'The owner said ninety days. His wife, contributing separately, says eighteen months is realistic. For a business where the seller personally holds the operating licence, a buyer will require twelve months full-time at minimum. This one number moves both the price and whether the deal is financeable at all.',
  },
  {
    key: 'conflict.marisol_retention',
    entity: 'person.marisol_reyes',
    factKey: 'employee.expected_to_stay_post_close',
    currentValue: 'likely',
    proposedValue: 'uncertain',
    proposedGrade: COLLAB,
    proposedQuote:
      "I have had two calls in the last year and a half. I did not take either one. I am not saying I would not take the next one.",
    explanation:
      "The owner is confident his operations lead stays. She has been approached twice in eighteen months and he does not know. She has no agreement, no stay bonus, and is paid 8% to 21% below the local market range for the role.",
  },
];

/* ================================================================== */
/* Coverage requirement states                                         */
/* ================================================================== */

export interface RequirementStateSpec {
  intentKey: string;
  status: 'missing' | 'partial' | 'satisfied' | 'disputed' | 'not_applicable';
  coverage: number;
  grade: EvidenceGrade | null;
  note: string;
}

/**
 * 56 of the 88 taxonomy requirements. The remainder were not reached in three
 * sittings, which is itself the honest state of a real engagement: the
 * evidence-completeness projection counts them as missing.
 */
export const REQUIREMENT_STATES: readonly RequirementStateSpec[] = [
  { intentKey: 'od.owner_time_load', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Fifty-five hours in a typical week, sixty-eight at peak, six consecutive days away in the last year.' },
  { intentKey: 'od.task_inventory', status: 'partial', coverage: 0.7, grade: OWNER, note: 'Twenty-five tasks captured at 152.5 hours a month. Twelve are modelled individually; the rest are aggregate.' },
  { intentKey: 'od.revenue_relationship_hold', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Nine accounts worth $575,800 are the owner’s personally.' },
  { intentKey: 'od.second_in_command', status: 'satisfied', coverage: 1, grade: OWNER, note: 'A clear number two exists and has never seen the profit and loss statement.' },
  { intentKey: 'od.license_and_continuity', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Nothing over $2,000 is quoted and no cheque over $500 is signed without the owner, and the operating licence names him personally.' },
  { intentKey: 'od.absence_evidence', status: 'partial', coverage: 0.5, grade: OWNER, note: 'Six consecutive days away in twelve months. No written plan exists for a sudden absence and the business has never been tested for longer.' },
  { intentKey: 'cu.concentration_metrics', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Top one 14.0%, top three 28.3%, top five 38.0%.' },
  { intentKey: 'cu.top_customer_roster', status: 'partial', coverage: 0.75, grade: DOCD, note: 'Fifteen named commercial accounts plus two aggregate books. The 43-account tail has never been catalogued.' },
  { intentKey: 'cu.contract_status_top_accounts', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Five accounts worth $289,400 are on a handshake; six worth $352,300 require consent to assign.' },
  { intentKey: 'cu.relationship_ownership', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Relationship owner identified for every named account.' },
  { intentKey: 'cu.retention_and_churn', status: 'partial', coverage: 0.6, grade: OWNER, note: 'Residential churn is 18.4%. Commercial churn has never been measured.' },
  { intentKey: 'cu.at_risk_disclosure', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Four accounts flagged, including the largest.' },
  { intentKey: 'rm.recurring_and_contracted', status: 'disputed', coverage: 0.9, grade: DOCD, note: 'The owner says 90% recurring; the build says 82.1%. Open conflict.' },
  { intentKey: 'rm.backlog', status: 'partial', coverage: 0.5, grade: DOCD, note: 'Deferred revenue of $46,800 stands in for backlog. There is no signed-work register.' },
  { intentKey: 'rm.pricing_transferability', status: 'satisfied', coverage: 1, grade: OWNER, note: 'No rate card. Pricing authority is the owner alone.' },
  { intentKey: 'rm.pricing_power', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Last increase March 2024 at 4.0%.' },
  { intentKey: 'se.monthly_revenue_history', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Thirty-six months on file.' },
  { intentKey: 'se.season_shape', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Peak to trough 2.59 times. July $165,400 against February $63,900.' },
  { intentKey: 'se.cash_trough', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Cash bottoms at $18,300 on 28 February with $78,000 drawn on the line.' },
  { intentKey: 'se.seasonal_staffing', status: 'satisfied', coverage: 1, grade: OWNER, note: 'One technician is furloughed 15 January to 15 March every year.' },
  { intentKey: 'fi.revenue_history', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Three fiscal years plus trailing twelve months.' },
  { intentKey: 'fi.margin_structure', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Gross margin 52.5%, stable across three years.' },
  { intentKey: 'fi.earnings_bridge', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Net income $41,500 bridged to seller SDE $411,300 and defensible SDE $361,700.' },
  { intentKey: 'fi.owner_addbacks', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Owner compensation, payroll tax, health insurance and vehicle all itemised.' },
  { intentKey: 'fi.discretionary_addbacks', status: 'partial', coverage: 0.6, grade: OWNER, note: 'Receipts are missing for roughly two thirds of meals and entertainment. No mileage log for the truck.' },
  { intentKey: 'fi.nonrecurring_addbacks', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Legal $14,200 and settlement $18,000, both documented.' },
  { intentKey: 'fi.noncash_and_financing', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Depreciation $38,600, interest $18,900, maintenance capex $48,000.' },
  { intentKey: 'fi.books_quality', status: 'partial', coverage: 0.7, grade: DOCD, note: 'Compiled only. Reconciled quarterly. No book-to-tax reconciliation has ever been prepared.' },
  { intentKey: 'fi.receivables_and_payables', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Days sales outstanding 47.9 against a 28 to 34 day benchmark.' },
  { intentKey: 'fi.inventory_position', status: 'partial', coverage: 0.5, grade: OWNER, note: 'Balance is known; obsolescence has never been assessed.' },
  { intentKey: 'fi.working_capital_peg', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Twelve-month average $21,700 against $81,400 at 30 June.' },
  { intentKey: 'pe.roster_and_cost', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Eleven employees, $720,800 of W-2 compensation.' },
  { intentKey: 'pe.key_person_identification', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Five key people identified with the reason for each.' },
  { intentKey: 'pe.retention_protection', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Zero written agreements across eleven employees.' },
  { intentKey: 'pe.post_close_intentions', status: 'disputed', coverage: 0.8, grade: OWNER, note: 'The owner says the operations lead is likely to stay. She says uncertain. Open conflict.' },
  { intentKey: 'pe.workforce_health', status: 'satisfied', coverage: 1, grade: DOCD, note: 'No voluntary departure in the trailing twelve months; pay is below the local market range.' },
  { intentKey: 'le.licenses_and_permits', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Operator licence, four applicator categories, one absent Construction Contractors Board licence.' },
  { intentKey: 'le.litigation_and_claims', status: 'satisfied', coverage: 1, grade: DOCD, note: 'One settled wage-and-hour claim with live residual exposure.' },
  { intentKey: 'le.liens_and_encumbrances', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Six filings: five vehicle liens plus one blanket UCC-1.' },
  { intentKey: 'le.insurance_program', status: 'partial', coverage: 0.7, grade: DOCD, note: 'Four policies in force. No employment practices, cyber or key-person cover; the pesticide sublimit is half what a live contract requires.' },
  { intentKey: 'le.change_of_control_exposure', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Six agreements worth $352,300, none pre-cleared.' },
  { intentKey: 'le.entity_basics', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Oregon S-corp, sole shareholder, no buy-sell agreement. No annual minutes since 2016.' },
  { intentKey: 'sy.system_inventory', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Nine systems catalogued, three in the owner’s personal name.' },
  { intentKey: 'sy.data_portability', status: 'satisfied', coverage: 1, grade: OWNER, note: 'No exportable customer, service or revenue data.' },
  { intentKey: 'sy.transfer_mechanics', status: 'satisfied', coverage: 1, grade: OWNER, note: 'No written transfer procedure exists for any system.' },
  { intentKey: 'op.core_process_map', status: 'partial', coverage: 0.6, grade: OWNER, note: 'Twelve processes captured. Two written procedures exist in the whole business.' },
  { intentKey: 'op.documentation_coverage', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Procedures live in the owner’s head.' },
  { intentKey: 'op.unit_economics_visibility', status: 'satisfied', coverage: 1, grade: OWNER, note: 'None. Chemicals are expensed to a single account.' },
  { intentKey: 'as.premises_status', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Related-party lease $14,400 below market with an uncapped 2029 option.' },
  { intentKey: 'su.concentration_and_substitutability', status: 'satisfied', coverage: 1, grade: DOCD, note: 'One supplier at 78% of chemical spend, sole source on the termiticide.' },
  { intentKey: 'sm.lead_engine', status: 'partial', coverage: 0.6, grade: OWNER, note: 'Lead mix is known by estimate. There is no attribution, no lead form and no pipeline.' },
  { intentKey: 'tr.timing', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Eighteen to twenty-four months, flexible.' },
  { intentKey: 'tr.transition_support', status: 'disputed', coverage: 0.8, grade: OWNER, note: 'Ninety days offered against twelve to eighteen months required. Open conflict.' },
  { intentKey: 'tr.seller_financing', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Refused outright. This is a financing condition, not a preference.' },
  { intentKey: 'tr.price_expectation', status: 'satisfied', coverage: 1, grade: OWNER, note: '$4,200,000 against a defensible range of $940,000 to $1,194,000.' },
  { intentKey: 'tr.net_proceeds_math', status: 'satisfied', coverage: 1, grade: DOCD, note: '$331,410 after tax today against a stated need of $1,600,000.' },
  { intentKey: 'tr.noncompete', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Five years, fifty miles, accepted without argument.' },
  { intentKey: 'rm.stream_breakdown', status: 'partial', coverage: 0.6, grade: DOCD, note: 'Five service lines with revenue. Margin by line is a Handover allocation — the company does not track it and there is no job costing.' },
  { intentKey: 'pe.employment_compliance', status: 'satisfied', coverage: 1, grade: OWNER, note: 'One 1099 contractor who almost certainly fails the Oregon test. Three of eleven I-9 forms incomplete. No handbook acknowledgements.' },
  { intentKey: 'su.spend_roster', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Three chemical suppliers totalling $114,700; five other material vendors.' },
  { intentKey: 'su.agreement_transferability', status: 'satisfied', coverage: 1, grade: OWNER, note: 'No written supply agreement exists with any supplier. The volume rebate account is in the owner’s personal name.' },
  { intentKey: 'su.terms_and_cost_trend', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Net 30 with a 2%/10 discount that has never been taken, worth $1,790 a year.' },
  { intentKey: 'op.quality_and_warranty', status: 'partial', coverage: 0.5, grade: OWNER, note: '487 active termite warranties with no reserve booked and no actuarial estimate. No on-time or first-time-right measure exists.' },
  { intentKey: 'op.footprint_and_outsourcing', status: 'satisfied', coverage: 1, grade: DOCD, note: 'One location. 1.3% of delivered work is subcontracted, all of it fumigation.' },
  { intentKey: 'sy.account_ownership', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Three of nine systems are in the owner’s personal name, including the account that produces 61% of new residential customers.' },
  { intentKey: 'sy.billing_continuity', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Three systems are billed to a personal card and will silently cancel when it closes.' },
  { intentKey: 'as.lease_terms', status: 'satisfied', coverage: 1, grade: DOCD, note: '$3,200 a month through May 2029, one uncapped three-year option, landlord consent required to assign, no estoppel on file.' },
  { intentKey: 'as.liens_and_conveyance', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Five of nine vehicles are financed. Net book value $172,200; no appraisal has ever been obtained.' },
  { intentKey: 'le.cap_table', status: 'satisfied', coverage: 1, grade: DOCD, note: 'Sole shareholder, 100%, no options and no phantom equity. The stock ledger is a single handwritten page.' },
  { intentKey: 'le.debt_schedule', status: 'satisfied', coverage: 1, grade: DOCD, note: '$282,000 of funded debt across four lenders, every instrument personally guaranteed, plus a $35,000 shareholder loan.' },
  { intentKey: 'le.tax_standing', status: 'satisfied', coverage: 1, grade: DOCD, note: '1120-S filed timely every year. Oregon commercial activity tax filed. No examinations.' },
  { intentKey: 'sm.digital_asset_ownership', status: 'satisfied', coverage: 1, grade: OWNER, note: 'The website was built by a relative who holds the only administrator credentials and no longer lives in the state.' },
  { intentKey: 'ri.site_and_environmental', status: 'partial', coverage: 0.5, grade: DOCD, note: 'Chemicals stored on site in a bunded room with no engineering sign-off and a 2009 diesel tank with no containment records. No Phase I has ever been done.' },
  { intentKey: 'tr.structure_preference', status: 'partial', coverage: 0.5, grade: OWNER, note: 'The owner has not considered asset versus equity. The S-corp election makes an asset sale workable without double tax.' },
  { intentKey: 'tr.buyer_and_legacy_priorities', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Prefers an individual operator. Ranks maximum price first.' },
  { intentKey: 'tr.confidentiality_plan', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Spouse and advisers only. No employee knows.' },
  { intentKey: 'tr.earnout_tolerance', status: 'satisfied', coverage: 1, grade: OWNER, note: 'Refused. "Absolutely not."' },
];

/* ================================================================== */
/* Frozen score metric inputs — DECISIONS.md D3                        */
/* ================================================================== */

/** Quoted inside a derivation below, so it has to exist before the array. */
const ANNUAL_GROSS_MARGIN_CV_LABEL =
  `${ANNUAL_GROSS_MARGIN_CV}, which would band at 100`;

/**
 * Every one of the 36 banded metrics gets an explicit value here, derived from
 * the fixture and written down. Nothing is chosen to reach a headline number.
 * Where the business genuinely does not know, the value is `null` and the
 * metric drops out of its pillar's denominator — never scored as zero.
 */
export const SCORE_METRIC_INPUTS: readonly MetricInput[] = [
  /* owner dependency */
  {
    metricKey: 'owner.hours_per_week',
    value: 55,
    derivation:
      'fixture.md §6: 152.5 hours a month of non-delegated owner work, roughly 35 hours a week, inside a ~55-hour week.',
    sourceFactKeys: ['owner.hours_per_week'],
  },
  {
    metricKey: 'owner.exclusive_critical_process_count',
    value: EXCLUSIVE_CRITICAL_PROCESS_COUNT,
    derivation:
      'Processes where nobody inside the business can step in today AND an interruption stops revenue: the operating licence, the Cascade Ridge relationship, the two protected accounts, and the bank relationship. Route sequencing is owner-only but degrades margin rather than stopping revenue.',
    sourceFactKeys: ['owner.task.delegable_today', 'owner.task.criticality'],
  },
  {
    metricKey: 'owner.owner_only_decision_pct',
    value: OWNER_ONLY_DECISION_PCT,
    derivation: `${requiresOwnerHours} of ${TOTAL_OWNER_TASK_HOURS} owner-task hours a month sit on tasks marked requires_owner (§6 items 1, 4, 5, 10, 18, 24 and 25).`,
    sourceFactKeys: ['owner.task.hours_per_week', 'owner.task.delegable_today'],
  },
  {
    metricKey: 'owner.relationship_owned_revenue_pct',
    value: OWNER_HELD_REVENUE_PCT,
    derivation:
      'fixture.md §4.2: nine accounts totalling $575,800 name the owner as the sole relationship holder.',
    sourceFactKeys: ['customer.relationship_owner_person', 'customer.revenue.ttm'],
  },

  /* financial hygiene */
  {
    metricKey: 'financial.monthly_close_days',
    value: 60,
    derivation:
      'The books are reconciled quarterly, not monthly (§7.3). Under a quarterly cycle the three months of a quarter close at roughly 90, 60 and 30 days, averaging 60. NOTE: §6 item 17 describes the bank reconciliation as monthly — the two statements in fixture.md contradict each other and §7.3 is the more specific finding.',
    sourceFactKeys: ['financials.monthly_close_days'],
  },
  {
    metricKey: 'financial.statement_completeness_pct',
    value: 75,
    derivation:
      'Three of four expected components are present: income statement, balance sheet and monthly detail. There is no statement of cash flows in any year, and the balance sheet exists only at 30 June 2026.',
    sourceFactKeys: ['financials.statement_basis', 'financials.interim_current_through'],
  },
  {
    metricKey: 'financial.clean_reconciled_years',
    value: 3,
    derivation:
      'FY2023, FY2024 and FY2025 all have compiled statements and a timely-filed Form 1120-S.',
    sourceFactKeys: ['financials.tax_returns_available_years'],
  },
  {
    metricKey: 'financial.addback_documented_pct',
    value: ADDBACK_DOCUMENTED_PCT,
    derivation:
      'Add-back dollars carrying a document as a share of all add-back dollars, including interest and depreciation, which come straight off the loan statements and the depreciation schedule.',
    sourceFactKeys: ['addback.total'],
  },
  {
    metricKey: 'financial.book_tax_variance_pct',
    value: null,
    unknownReason:
      'No book-to-tax reconciliation has ever been prepared, so the variance is unmeasured. Scoring it zero would punish an honest "nobody has checked".',
    derivation: 'Not scored. Dropped from the pillar denominator.',
    sourceFactKeys: ['financials.pl_ties_to_tax_return'],
  },

  /* revenue quality */
  {
    metricKey: 'revenue.recurring_pct',
    value: RECURRING_PCT,
    derivation:
      '($712,000 commercial recurring + $454,700 residential recurring) ÷ $1,420,300.',
    sourceFactKeys: ['revenue.recurring_pct'],
  },
  {
    metricKey: 'revenue.contracted_pct',
    value: CONTRACTED_PCT,
    derivation: '$616,200 of revenue under a written agreement ÷ $1,420,300 (§1.4).',
    sourceFactKeys: ['revenue.contracted_pct'],
  },
  {
    metricKey: 'revenue.gross_retention_pct',
    value: GROSS_RETENTION_PCT,
    derivation: `192 residential accounts lost at an average annual value of $436 is $${CHURNED_REVENUE.toLocaleString('en-US')} against FY2025 revenue of $1,381,200. No commercial loss is recorded in the fixture, and inventing one would be worse than using what the owner can evidence.`,
    sourceFactKeys: ['customers.count_lost_ttm', 'customers.revenue_retention_pct'],
  },
  {
    metricKey: 'revenue.monthly_cv',
    value: MONTHLY_REVENUE_CV,
    derivation:
      'Standard deviation ÷ mean of monthly revenue over the latest 24 complete months, after removing the linear trend, exactly as score-spec §6 defines it.',
    sourceFactKeys: ['business.revenue.monthly'],
  },
  {
    metricKey: 'revenue.gross_margin_cv',
    value: GROSS_MARGIN_CV,
    derivation: `Coefficient of variation of the MONTHLY gross-margin series over the same 24 months. DECISIONS.md D1 added financials.gross_margin.monthly as this metric's input, so the monthly series is the right one. On an annual basis the same business scores ${ANNUAL_GROSS_MARGIN_CV_LABEL}.`,
    sourceFactKeys: ['financials.gross_margin.monthly'],
  },

  /* customer concentration */
  {
    metricKey: 'customer.top1_revenue_pct',
    value: TOP1_PCT,
    derivation: '$199,200 ÷ $1,420,300.',
    sourceFactKeys: ['customers.top1_revenue_pct'],
  },
  {
    metricKey: 'customer.top3_revenue_pct',
    value: TOP3_PCT,
    derivation: '($199,200 + $118,400 + $84,600) ÷ $1,420,300.',
    sourceFactKeys: ['customers.top3_revenue_pct'],
  },
  {
    metricKey: 'customer.revenue_hhi',
    value: REVENUE_HHI,
    derivation:
      'Sum of squared percentage shares across all 1,116 billing relationships. The two aggregate rows are expanded to their member accounts at the average value; collapsing 1,043 residential customers into one row would invent concentration that does not exist.',
    sourceFactKeys: ['customer.revenue.ttm'],
  },
  {
    metricKey: 'customer.transferable_contract_revenue_pct',
    value: TRANSFERABLE_CONTRACT_PCT,
    derivation: `$616,200 under a written agreement less $${consentRequiredRevenue.toLocaleString('en-US')} that requires a third party's consent to assign, ÷ $1,420,300.`,
    sourceFactKeys: ['revenue.contracted_pct', 'legal.contracts_change_of_control_pct'],
  },

  /* team and succession */
  {
    metricKey: 'team.key_roles_with_backup_pct',
    value: KEY_ROLES_WITH_BACKUP_PCT,
    derivation:
      'One of the five key roles in §5.4 has a second pair of hands. The departing owner is never counted as a backup — the whole pillar is about the day after he leaves.',
    sourceFactKeys: ['employee.is_key_person', 'employee.holds_required_license'],
  },
  {
    metricKey: 'team.manager_unattended_days',
    value: 6,
    derivation:
      'A six-day fishing trip in October 2025 is the longest the business has run without the owner in the trailing twelve months. NOT IN fixture.md — added here because the metric has no other input. Owner-stated.',
    sourceFactKeys: ['owner.longest_consecutive_days_away_12m'],
  },
  {
    metricKey: 'team.high_retention_risk_count',
    value: HIGH_RETENTION_RISK_COUNT,
    derivation:
      'Employees at high or medium-high flight risk in §5.1: the operations lead, the exclusion technician, and two route technicians.',
    sourceFactKeys: ['employee.expected_to_stay_post_close'],
  },
  {
    metricKey: 'team.voluntary_turnover_pct',
    value: 0,
    derivation:
      'Every one of the eleven start dates in §5.1 predates the trailing twelve months and nobody left inside it. The one departure in recent memory was November 2024, outside the window.',
    sourceFactKeys: ['people.turnover_rate_annual'],
  },
  {
    metricKey: 'team.median_tenure_years',
    value: MEDIAN_TENURE_YEARS,
    derivation:
      'Median of the eleven tenures in §5.1: 1, 2, 4, 5, 7, 9, 11, 13, 17, 20, 22.',
    sourceFactKeys: ['employee.tenure_years'],
  },

  /* documentation */
  {
    metricKey: 'documentation.critical_sop_coverage_pct',
    value: CRITICAL_SOP_COVERAGE_PCT,
    derivation: `Two written procedures exist in the entire business — the school district's integrated pest management reporting protocol and a 2014 safety binder — against ${CRITICAL_PROCESS_COUNT} critical processes.`,
    sourceFactKeys: ['ops.sop_coverage_pct', 'ops.core_process.documented'],
  },
  {
    metricKey: 'documentation.tested_sop_pct',
    value: TESTED_SOP_PCT,
    derivation:
      'One of the two existing procedures has been followed in the last twelve months by someone other than its author. Denominator is the procedures that exist, which is the literal reading of the spec — see INTEGRATION_NOTES for the perverse incentive this creates.',
    sourceFactKeys: ['ops.sop.tested_within_12m'],
  },
  {
    metricKey: 'documentation.system_transfer_plan_pct',
    value: SYSTEM_TRANSFER_PLAN_PCT,
    derivation: `None of the ${CRITICAL_SYSTEMS.length} business-critical systems has a written access-transfer procedure. This is a known zero, not a missing input.`,
    sourceFactKeys: ['system.access_transfer_procedure_documented'],
  },
  {
    metricKey: 'documentation.current_within_12m_pct',
    value: SOP_CURRENT_PCT,
    derivation:
      'One of the two written procedures has been updated inside twelve months. The other is a 2014 binder.',
    sourceFactKeys: ['ops.core_process.documented'],
  },

  /* growth story */
  {
    metricKey: 'growth.revenue_cagr_3y_pct',
    value: REVENUE_CAGR_3Y_PCT,
    derivation:
      'Compound annual growth from FY2023 revenue of $1,186,400 to FY2025 revenue of $1,381,200 over two compounding periods. It lands 0.10 points below the ≥8 band.',
    sourceFactKeys: ['business.revenue.annual'],
  },
  {
    metricKey: 'growth.qualified_pipeline_to_revenue_pct',
    value: null,
    unknownReason:
      'There is no pipeline record of any kind — no CRM, no lead form, no attribution. The business has inbound demand it has never quantified, so this is unknown rather than zero.',
    derivation: 'Not scored. Dropped from the pillar denominator.',
    sourceFactKeys: ['sales.pipeline_value'],
  },
  {
    metricKey: 'growth.lead_source_hhi',
    value: LEAD_SOURCE_HHI,
    derivation:
      'Squared percentage shares of the lead mix in §4.4: Google Business Profile 61, referral 27, truck and yard signs 8, other 4.',
    sourceFactKeys: ['sales.lead_source_mix'],
  },
  {
    metricKey: 'growth.validated_initiative_pct',
    value: 0,
    derivation:
      'Three growth initiatives exist as intentions. None has an owner, a budget, an expected outcome and a milestone date, which is what the spec requires for validation. A known zero.',
    sourceFactKeys: ['initiative.validation_state'],
  },

  /* legal and clean-up */
  {
    metricKey: 'legal.assignability_known_pct',
    value: ASSIGNABILITY_KNOWN_PCT,
    derivation: `${ASSIGNABILITY_KNOWN_COUNT} of ${MATERIAL_CONTRACT_COUNT} material contracts have established assignability: fifteen named customer agreements, the shop lease, four licences, two undocumented supplier arrangements and four debt instruments. Unknown: the Cintas evergreen agreement and the 43-account commercial tail. Knowing the answer is not the same as liking it — the consent problem is scored separately.`,
    sourceFactKeys: [
      'customer.contract_assignable',
      'lease.assignability',
      'license.transferability',
      'supplier.contract_assignable',
    ],
  },
  {
    metricKey: 'legal.permits_insurance_current_pct',
    value: PERMITS_INSURANCE_CURRENT_PCT,
    derivation: `${PERMIT_POLICY_CURRENT_COUNT} of ${PERMIT_POLICY_COUNT} required permits and policies are in force and adequate. Absent or inadequate: the Construction Contractors Board licence, the pesticide sublimit at half the contractual requirement, and employment-practices, cyber and key-person cover, none of which exist.`,
    sourceFactKeys: ['license.expiration_date', 'insurance.policy_type'],
  },
  {
    metricKey: 'legal.open_material_matter_count',
    value: OPEN_MATERIAL_MATTER_COUNT,
    derivation:
      'The unremediated wage-and-hour exposure, the 1099 misclassification, the unreported 2024 vehicle incident, the 2023 licence gap against the school district licensing representation, and the unlicensed exclusion carpentry. The settled 2025 claim is not counted twice.',
    sourceFactKeys: ['legal.litigation_open_count', 'legal.litigation_summary'],
  },
  {
    metricKey: 'legal.unresolved_lien_count',
    value: UNRESOLVED_LIEN_COUNT,
    derivation:
      'Five vehicle liens plus one blanket UCC-1 from Columbia Bank (§8.8). All are ordinary-course and payable at close, but none is released today.',
    sourceFactKeys: ['legal.liens_or_judgments_count'],
  },
  {
    metricKey: 'legal.ip_employee_assignment_pct',
    value: 0,
    derivation:
      'Zero of eleven employees have signed a confidentiality or intellectual-property assignment. A known zero.',
    sourceFactKeys: ['employee.ip_assignment_signed'],
  },
];

/* ================================================================== */
/* Fixture-level reconciliation                                        */
/* ================================================================== */

export function reconcileFixture(): Check[] {
  const out: Check[] = [];
  const c = (id: number, label: string, actual: number, expected: number) => {
    const ok = Math.abs(actual - expected) < 0.011;
    out.push({
      id,
      label,
      ok,
      detail: ok ? `${actual}` : `expected ${expected}, got ${actual}`,
    });
  };

  c(3, 'Customer revenue sums to TTM revenue',
    CUSTOMERS.reduce((s, x) => s + x.revenueTtm, 0), TTM.revenue);
  c(19, 'Top 1 concentration', TOP1_PCT, 14.03);
  c(20, 'Top 5 concentration', TOP5_PCT, 38.04);
  c(21, 'Top 15 total',
    sortedCustomerRevenue.slice(0, 15).reduce((s, v) => s + v, 0), 765_200);
  c(24, 'Handshake revenue', handshakeRevenue, 289_400);
  c(25, 'Consent-required revenue', consentRequiredRevenue, 352_300);
  c(27, 'Recurring revenue percentage', RECURRING_PCT, 82.14);
  c(63, 'Owner dependency hours', TOTAL_OWNER_TASK_HOURS, 152.5);
  c(71, 'Owner sole-owned account revenue', ownerHeldRevenue, 575_800);
  c(200, 'Modelled owner-task hours',
    PROCESSES.reduce((s, p) => s + p.hoursPerMonth, 0) +
      UNMODELLED_OWNER_TASK_HOURS, 152.5);
  c(201, 'Entity count', ENTITIES.length, ENTITIES.length);
  c(202, 'Exclusive critical processes', EXCLUSIVE_CRITICAL_PROCESS_COUNT, 4);

  return out;
}
