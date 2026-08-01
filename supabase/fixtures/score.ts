/**
 * The readiness scorer, implemented exactly as `docs/score-spec.md` §6 defines
 * it, with the frozen pillar weights from `docs/DECISIONS.md` D3
 * (documentation 12, legal 6 — NOT the 10/8 the fixture narrative used).
 *
 * Why this lives in `supabase/fixtures/` rather than being imported from
 * `src/projections/`: Agent D owns `src/projections/**` and it did not exist
 * when the fixture was generated. This module is the fixture's own, isolated
 * copy of the banding rules. It is deliberately small and free of any
 * dependency on the snapshot machinery so that swapping it out is a one-line
 * change in `generate.ts`.
 *
 * BINDING RULE (DECISIONS.md D3): nothing here may be tuned to reach a
 * headline number. Every metric input is frozen in `cascade.ts` with a written
 * derivation, the bands below are transcribed from the spec, and the composite
 * is whatever falls out.
 */

// Type-only imports: Node's TypeScript stripping erases these, so the `@/`
// path alias never has to resolve at generate time. Anything the generator
// needs at RUNTIME is declared locally and tied back to the contract with
// `satisfies`, so a contract change still breaks the typecheck.
import type { PillarKey } from '@/contracts/projections';
import type { ScoreMetricKey } from '@/contracts/facts';

/** Frozen weights — DECISIONS.md D3. Mirrors `PILLAR_WEIGHT` in the contract. */
export const PILLAR_WEIGHT = {
  owner_dependency: 20,
  financial_hygiene: 15,
  revenue_quality: 15,
  customer_concentration: 12,
  team_succession: 12,
  documentation: 12,
  growth_story: 8,
  legal_cleanup: 6,
} as const satisfies Record<PillarKey, number>;

export type Points = 0 | 25 | 50 | 75 | 100;

/**
 * A band list is read top to bottom: the first predicate that matches wins.
 * Transcribed verbatim from score-spec §6 in 100 → 0 order.
 */
type Band = readonly [Points, (value: number) => boolean];

export interface MetricSpec {
  readonly metricKey: ScoreMetricKey;
  readonly pillarKey: PillarKey;
  readonly weight: number;
  readonly bands: readonly Band[];
  /** Human-readable band description, rendered in the trace UI. */
  readonly bandLabel: string;
}

const gte = (n: number) => (v: number) => v >= n;
const lte = (n: number) => (v: number) => v <= n;
const eq = (n: number) => (v: number) => v === n;
const always = () => true;

export const METRIC_SPECS: readonly MetricSpec[] = [
  /* ---------------- owner dependency — 20 ---------------- */
  {
    metricKey: 'owner.hours_per_week',
    pillarKey: 'owner_dependency',
    weight: 25,
    bandLabel: '≤10 / ≤20 / ≤35 / ≤50 / >50',
    bands: [
      [100, lte(10)],
      [75, lte(20)],
      [50, lte(35)],
      [25, lte(50)],
      [0, always],
    ],
  },
  {
    metricKey: 'owner.exclusive_critical_process_count',
    pillarKey: 'owner_dependency',
    weight: 30,
    bandLabel: '0 / 1 / 2–3 / 4–5 / ≥6',
    bands: [
      [100, eq(0)],
      [75, eq(1)],
      [50, lte(3)],
      [25, lte(5)],
      [0, always],
    ],
  },
  {
    metricKey: 'owner.owner_only_decision_pct',
    pillarKey: 'owner_dependency',
    weight: 20,
    bandLabel: '≤10 / ≤25 / ≤50 / ≤75 / >75',
    bands: [
      [100, lte(10)],
      [75, lte(25)],
      [50, lte(50)],
      [25, lte(75)],
      [0, always],
    ],
  },
  {
    metricKey: 'owner.relationship_owned_revenue_pct',
    pillarKey: 'owner_dependency',
    weight: 25,
    bandLabel: '≤10 / ≤25 / ≤50 / ≤75 / >75',
    bands: [
      [100, lte(10)],
      [75, lte(25)],
      [50, lte(50)],
      [25, lte(75)],
      [0, always],
    ],
  },

  /* ---------------- financial hygiene — 15 ---------------- */
  {
    metricKey: 'financial.monthly_close_days',
    pillarKey: 'financial_hygiene',
    weight: 20,
    bandLabel: '≤10 / ≤20 / ≤30 / ≤45 / >45',
    bands: [
      [100, lte(10)],
      [75, lte(20)],
      [50, lte(30)],
      [25, lte(45)],
      [0, always],
    ],
  },
  {
    metricKey: 'financial.statement_completeness_pct',
    pillarKey: 'financial_hygiene',
    weight: 20,
    bandLabel: '100 / ≥90 / ≥75 / ≥50 / <50',
    bands: [
      [100, gte(100)],
      [75, gte(90)],
      [50, gte(75)],
      [25, gte(50)],
      [0, always],
    ],
  },
  {
    metricKey: 'financial.clean_reconciled_years',
    pillarKey: 'financial_hygiene',
    weight: 20,
    bandLabel: '≥3 / 2 / 1 / partial current year / 0',
    bands: [
      [100, gte(3)],
      [75, gte(2)],
      [50, gte(1)],
      [25, (v) => v > 0],
      [0, always],
    ],
  },
  {
    metricKey: 'financial.addback_documented_pct',
    pillarKey: 'financial_hygiene',
    weight: 20,
    bandLabel: '≥90 / ≥70 / ≥50 / ≥25 / <25',
    bands: [
      [100, gte(90)],
      [75, gte(70)],
      [50, gte(50)],
      [25, gte(25)],
      [0, always],
    ],
  },
  {
    metricKey: 'financial.book_tax_variance_pct',
    pillarKey: 'financial_hygiene',
    weight: 20,
    bandLabel: '≤1 / ≤3 / ≤5 / ≤10 / >10',
    bands: [
      [100, lte(1)],
      [75, lte(3)],
      [50, lte(5)],
      [25, lte(10)],
      [0, always],
    ],
  },

  /* ---------------- revenue quality — 15 ---------------- */
  {
    metricKey: 'revenue.recurring_pct',
    pillarKey: 'revenue_quality',
    weight: 25,
    bandLabel: '≥70 / ≥50 / ≥30 / ≥10 / <10',
    bands: [
      [100, gte(70)],
      [75, gte(50)],
      [50, gte(30)],
      [25, gte(10)],
      [0, always],
    ],
  },
  {
    metricKey: 'revenue.contracted_pct',
    pillarKey: 'revenue_quality',
    weight: 20,
    bandLabel: '≥80 / ≥60 / ≥40 / ≥20 / <20',
    bands: [
      [100, gte(80)],
      [75, gte(60)],
      [50, gte(40)],
      [25, gte(20)],
      [0, always],
    ],
  },
  {
    metricKey: 'revenue.gross_retention_pct',
    pillarKey: 'revenue_quality',
    weight: 20,
    bandLabel: '≥95 / ≥90 / ≥80 / ≥70 / <70',
    bands: [
      [100, gte(95)],
      [75, gte(90)],
      [50, gte(80)],
      [25, gte(70)],
      [0, always],
    ],
  },
  {
    metricKey: 'revenue.monthly_cv',
    pillarKey: 'revenue_quality',
    weight: 20,
    bandLabel: '≤0.10 / ≤0.20 / ≤0.35 / ≤0.50 / >0.50',
    bands: [
      [100, lte(0.1)],
      [75, lte(0.2)],
      [50, lte(0.35)],
      [25, lte(0.5)],
      [0, always],
    ],
  },
  {
    metricKey: 'revenue.gross_margin_cv',
    pillarKey: 'revenue_quality',
    weight: 15,
    bandLabel: '≤0.03 / ≤0.06 / ≤0.10 / ≤0.15 / >0.15',
    bands: [
      [100, lte(0.03)],
      [75, lte(0.06)],
      [50, lte(0.1)],
      [25, lte(0.15)],
      [0, always],
    ],
  },

  /* ---------------- customer concentration — 12 ---------------- */
  {
    metricKey: 'customer.top1_revenue_pct',
    pillarKey: 'customer_concentration',
    weight: 40,
    bandLabel: '≤10 / ≤15 / ≤25 / ≤35 / >35',
    bands: [
      [100, lte(10)],
      [75, lte(15)],
      [50, lte(25)],
      [25, lte(35)],
      [0, always],
    ],
  },
  {
    metricKey: 'customer.top3_revenue_pct',
    pillarKey: 'customer_concentration',
    weight: 30,
    bandLabel: '≤25 / ≤40 / ≤55 / ≤70 / >70',
    bands: [
      [100, lte(25)],
      [75, lte(40)],
      [50, lte(55)],
      [25, lte(70)],
      [0, always],
    ],
  },
  {
    metricKey: 'customer.revenue_hhi',
    pillarKey: 'customer_concentration',
    weight: 20,
    bandLabel: '≤1000 / ≤1500 / ≤2500 / ≤3500 / >3500',
    bands: [
      [100, lte(1000)],
      [75, lte(1500)],
      [50, lte(2500)],
      [25, lte(3500)],
      [0, always],
    ],
  },
  {
    metricKey: 'customer.transferable_contract_revenue_pct',
    pillarKey: 'customer_concentration',
    weight: 10,
    bandLabel: '≥90 / ≥75 / ≥50 / ≥25 / <25',
    bands: [
      [100, gte(90)],
      [75, gte(75)],
      [50, gte(50)],
      [25, gte(25)],
      [0, always],
    ],
  },

  /* ---------------- team and succession — 12 ---------------- */
  {
    metricKey: 'team.key_roles_with_backup_pct',
    pillarKey: 'team_succession',
    weight: 30,
    bandLabel: '≥90 / ≥75 / ≥50 / ≥25 / <25',
    bands: [
      [100, gte(90)],
      [75, gte(75)],
      [50, gte(50)],
      [25, gte(25)],
      [0, always],
    ],
  },
  {
    metricKey: 'team.manager_unattended_days',
    pillarKey: 'team_succession',
    weight: 25,
    bandLabel: '≥30 / ≥14 / ≥7 / ≥2 / <2',
    bands: [
      [100, gte(30)],
      [75, gte(14)],
      [50, gte(7)],
      [25, gte(2)],
      [0, always],
    ],
  },
  {
    metricKey: 'team.high_retention_risk_count',
    pillarKey: 'team_succession',
    weight: 20,
    bandLabel: '0 / 1 / 2 / 3 / ≥4',
    bands: [
      [100, eq(0)],
      [75, eq(1)],
      [50, eq(2)],
      [25, eq(3)],
      [0, always],
    ],
  },
  {
    metricKey: 'team.voluntary_turnover_pct',
    pillarKey: 'team_succession',
    weight: 15,
    bandLabel: '≤10 / ≤15 / ≤25 / ≤35 / >35',
    bands: [
      [100, lte(10)],
      [75, lte(15)],
      [50, lte(25)],
      [25, lte(35)],
      [0, always],
    ],
  },
  {
    metricKey: 'team.median_tenure_years',
    pillarKey: 'team_succession',
    weight: 10,
    bandLabel: '≥5 / ≥3 / ≥2 / ≥1 / <1',
    bands: [
      [100, gte(5)],
      [75, gte(3)],
      [50, gte(2)],
      [25, gte(1)],
      [0, always],
    ],
  },

  /* ---------------- documentation — 12 ---------------- */
  {
    metricKey: 'documentation.critical_sop_coverage_pct',
    pillarKey: 'documentation',
    weight: 40,
    bandLabel: '≥90 / ≥75 / ≥50 / ≥25 / <25',
    bands: [
      [100, gte(90)],
      [75, gte(75)],
      [50, gte(50)],
      [25, gte(25)],
      [0, always],
    ],
  },
  {
    metricKey: 'documentation.tested_sop_pct',
    pillarKey: 'documentation',
    weight: 25,
    bandLabel: '≥80 / ≥60 / ≥40 / ≥20 / <20',
    bands: [
      [100, gte(80)],
      [75, gte(60)],
      [50, gte(40)],
      [25, gte(20)],
      [0, always],
    ],
  },
  {
    metricKey: 'documentation.system_transfer_plan_pct',
    pillarKey: 'documentation',
    weight: 20,
    bandLabel: '100 / ≥80 / ≥60 / ≥30 / <30',
    bands: [
      [100, gte(100)],
      [75, gte(80)],
      [50, gte(60)],
      [25, gte(30)],
      [0, always],
    ],
  },
  {
    metricKey: 'documentation.current_within_12m_pct',
    pillarKey: 'documentation',
    weight: 15,
    bandLabel: '≥90 / ≥75 / ≥50 / ≥25 / <25',
    bands: [
      [100, gte(90)],
      [75, gte(75)],
      [50, gte(50)],
      [25, gte(25)],
      [0, always],
    ],
  },

  /* ---------------- growth story — 8 ---------------- */
  {
    metricKey: 'growth.revenue_cagr_3y_pct',
    pillarKey: 'growth_story',
    weight: 30,
    bandLabel: '≥15 / ≥8 / ≥3 / ≥0 / <0',
    bands: [
      [100, gte(15)],
      [75, gte(8)],
      [50, gte(3)],
      [25, gte(0)],
      [0, always],
    ],
  },
  {
    metricKey: 'growth.qualified_pipeline_to_revenue_pct',
    pillarKey: 'growth_story',
    weight: 25,
    bandLabel: '≥50 / ≥35 / ≥20 / ≥10 / <10',
    bands: [
      [100, gte(50)],
      [75, gte(35)],
      [50, gte(20)],
      [25, gte(10)],
      [0, always],
    ],
  },
  {
    metricKey: 'growth.lead_source_hhi',
    pillarKey: 'growth_story',
    weight: 20,
    bandLabel: '≤1500 / ≤2500 / ≤3500 / ≤5000 / >5000',
    bands: [
      [100, lte(1500)],
      [75, lte(2500)],
      [50, lte(3500)],
      [25, lte(5000)],
      [0, always],
    ],
  },
  {
    metricKey: 'growth.validated_initiative_pct',
    pillarKey: 'growth_story',
    weight: 25,
    bandLabel: '≥80 / ≥60 / ≥40 / ≥20 / <20',
    bands: [
      [100, gte(80)],
      [75, gte(60)],
      [50, gte(40)],
      [25, gte(20)],
      [0, always],
    ],
  },

  /* ---------------- legal and clean-up — 6 ---------------- */
  {
    metricKey: 'legal.assignability_known_pct',
    pillarKey: 'legal_cleanup',
    weight: 25,
    bandLabel: '100 / ≥80 / ≥60 / ≥30 / <30',
    bands: [
      [100, gte(100)],
      [75, gte(80)],
      [50, gte(60)],
      [25, gte(30)],
      [0, always],
    ],
  },
  {
    metricKey: 'legal.permits_insurance_current_pct',
    pillarKey: 'legal_cleanup',
    weight: 25,
    bandLabel: '100 / ≥90 / ≥75 / ≥50 / <50',
    bands: [
      [100, gte(100)],
      [75, gte(90)],
      [50, gte(75)],
      [25, gte(50)],
      [0, always],
    ],
  },
  {
    // The 75 band is intentionally unused: any open material matter is a
    // visible step-down. See score-spec §6.
    metricKey: 'legal.open_material_matter_count',
    pillarKey: 'legal_cleanup',
    weight: 25,
    bandLabel: '0 / — / 1 / 2 / ≥3',
    bands: [
      [100, eq(0)],
      [50, eq(1)],
      [25, eq(2)],
      [0, always],
    ],
  },
  {
    metricKey: 'legal.unresolved_lien_count',
    pillarKey: 'legal_cleanup',
    weight: 15,
    bandLabel: '0 / — / 1 / 2 / ≥3',
    bands: [
      [100, eq(0)],
      [50, eq(1)],
      [25, eq(2)],
      [0, always],
    ],
  },
  {
    metricKey: 'legal.ip_employee_assignment_pct',
    pillarKey: 'legal_cleanup',
    weight: 10,
    bandLabel: '100 / ≥90 / ≥75 / ≥50 / <50',
    bands: [
      [100, gte(100)],
      [75, gte(90)],
      [50, gte(75)],
      [25, gte(50)],
      [0, always],
    ],
  },
];

/* ------------------------------------------------------------------ */

/**
 * One frozen score-metric input. `value: null` means the business genuinely
 * does not know — score-spec §6: "Never substitute zero for missing input."
 * An unknown metric is dropped from its pillar's denominator instead.
 */
export interface MetricInput {
  readonly metricKey: ScoreMetricKey;
  readonly value: number | null;
  /** How the value was derived from `docs/fixture.md`. Shown in the trace UI. */
  readonly derivation: string;
  /** Fact external keys that feed it, resolved to fact ids by the generator. */
  readonly sourceFactKeys: readonly string[];
  /** Present only when `value` is null. */
  readonly unknownReason?: string;
}

export interface ScoredMetric {
  metricKey: ScoreMetricKey;
  pillarKey: PillarKey;
  value: number | null;
  points: Points | null;
  weight: number;
  bandLabel: string;
  derivation: string;
  sourceFactKeys: readonly string[];
  unknownReason: string | null;
}

export interface ScoredPillar {
  pillarKey: PillarKey;
  publishedWeight: number;
  points: number | null;
  available: boolean;
  /** Known metric weight as a percentage of the pillar's total metric weight. */
  inputCoverage: number;
  metrics: ScoredMetric[];
}

export interface ScoreRunResult {
  readinessScore: number | null;
  availableWeight: number;
  provisional: boolean;
  pillars: ScoredPillar[];
}

function band(spec: MetricSpec, value: number): Points {
  for (const [points, test] of spec.bands) {
    if (test(value)) return points;
  }
  return 0;
}

/** Round half-up to `places` decimals, avoiding float drift in the SQL. */
export function round(value: number, places = 2): number {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function runScore(
  inputs: readonly MetricInput[],
): ScoreRunResult {
  const byKey = new Map(inputs.map((i) => [i.metricKey, i]));

  const pillars: ScoredPillar[] = [];

  for (const pillarKey of Object.keys(PILLAR_WEIGHT) as PillarKey[]) {
    const specs = METRIC_SPECS.filter((s) => s.pillarKey === pillarKey);
    const totalWeight = specs.reduce((sum, s) => sum + s.weight, 0);

    const metrics: ScoredMetric[] = specs.map((spec) => {
      const input = byKey.get(spec.metricKey);
      if (!input) {
        throw new Error(
          `score: no frozen input for metric ${spec.metricKey}`,
        );
      }
      const value = input.value;
      return {
        metricKey: spec.metricKey,
        pillarKey,
        value,
        points: value === null ? null : band(spec, value),
        weight: spec.weight,
        bandLabel: spec.bandLabel,
        derivation: input.derivation,
        sourceFactKeys: input.sourceFactKeys,
        unknownReason: input.unknownReason ?? null,
      };
    });

    const knownWeight = metrics
      .filter((m) => m.points !== null)
      .reduce((sum, m) => sum + m.weight, 0);
    const inputCoverage = round((knownWeight / totalWeight) * 100);
    const available = inputCoverage >= 60;

    const points = available
      ? round(
          metrics
            .filter((m) => m.points !== null)
            .reduce((sum, m) => sum + m.points! * m.weight, 0) /
            knownWeight,
        )
      : null;

    pillars.push({
      pillarKey,
      publishedWeight: PILLAR_WEIGHT[pillarKey],
      points,
      available,
      inputCoverage,
      metrics,
    });
  }

  const availableWeight = round(
    pillars
      .filter((p) => p.available)
      .reduce((sum, p) => sum + p.publishedWeight, 0),
  );

  const readinessScore =
    availableWeight >= 70
      ? round(
          pillars
            .filter((p) => p.available)
            .reduce((sum, p) => sum + p.points! * p.publishedWeight, 0) /
            availableWeight,
        )
      : null;

  return {
    readinessScore,
    availableWeight,
    provisional: availableWeight < 100,
    pillars,
  };
}

/** score-spec §6 interpretation bands, used for the headline sentence. */
export function scoreBandLabel(score: number): string {
  if (score >= 80) return 'Ready to go to market';
  if (score >= 65) return 'Sellable on reasonable terms';
  if (score >= 50) return 'Sellable, but not on your terms';
  if (score >= 35) return 'Not yet sellable without work';
  return 'A job, not a business — yet';
}
