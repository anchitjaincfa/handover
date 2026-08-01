/**
 * The eight pillar projections: derivation, empty snapshots, missing inputs,
 * and the division-by-zero paths.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  computeCustomerConcentration,
  computeDocumentationCoverage,
  computeFinancialHygiene,
  computeGrowthStory,
  computeLegalCleanliness,
  computeOwnerDependency,
  computeRevenuePredictability,
  computeTeamSuccession,
  emptySnapshot,
  transferDifficulty,
} from '@/projections';

import {
  businessSnapshot,
  entity,
  fact,
  fullSnapshot,
  monthPeriod,
  snapshot,
} from './helpers';

describe('every pillar survives an empty snapshot', () => {
  const empty = emptySnapshot();

  const cases = [
    ['customer concentration', computeCustomerConcentration],
    ['owner dependency', computeOwnerDependency],
    ['revenue predictability', computeRevenuePredictability],
    ['financial hygiene', computeFinancialHygiene],
    ['team succession', computeTeamSuccession],
    ['documentation coverage', computeDocumentationCoverage],
    ['legal cleanliness', computeLegalCleanliness],
    ['growth story', computeGrowthStory],
  ] as const;

  for (const [name, compute] of cases) {
    it(`${name} returns an unscored pillar, not a zero`, () => {
      const result = compute(empty);

      assert.equal(result.value.points, null, `${name} scored something`);
      assert.equal(result.value.available, false);
      assert.equal(result.value.inputCoverage, 0);
      assert.ok(result.value.rationale.length > 0);
      assert.ok(result.value.missingFactKeys.length > 0);
      assert.deepEqual(result.usedFactIds, []);
    });
  }
});

describe('customer.concentration', () => {
  it('derives top 1 / 3 / 5 and HHI from the roster', () => {
    const result = computeCustomerConcentration(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('c1', 'customer', 'One'),
          entity('c2', 'customer', 'Two'),
          entity('c3', 'customer', 'Three'),
          entity('c4', 'customer', 'Four'),
        ],
        facts: [
          fact('biz', 'business.revenue.ttm', 1_000_000),
          fact('c1', 'customer.revenue.ttm', 200_000),
          fact('c2', 'customer.revenue.ttm', 100_000),
          fact('c3', 'customer.revenue.ttm', 100_000),
          fact('c4', 'customer.revenue.ttm', 100_000),
        ],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    assert.equal(result.value.top1RevenuePct, 20);
    assert.equal(result.value.top3RevenuePct, 40);
    assert.equal(result.value.top5RevenuePct, 50);
    // 20² + 10² + 10² + 10² = 400 + 300 = 700
    assert.equal(result.value.revenueHhi, 700);
    assert.equal(result.value.customerCount, 4);
    assert.equal(result.value.derivedFromRoster, true);
  });

  it('falls back to the stated roll-up when there is no roster', () => {
    const result = computeCustomerConcentration(
      businessSnapshot([
        fact('biz', 'customers.top1_revenue_pct', 14),
        fact('biz', 'customers.top3_revenue_pct', 28.3),
      ]),
    );

    assert.equal(result.value.top1RevenuePct, 14);
    assert.equal(result.value.top3RevenuePct, 28.3);
    assert.equal(result.value.derivedFromRoster, false);
    // HHI needs the roster, so it stays unavailable rather than being faked.
    assert.equal(result.value.revenueHhi, null);
  });

  it('does not divide by zero when total revenue is zero', () => {
    const result = computeCustomerConcentration(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('c1', 'customer', 'One'),
        ],
        facts: [
          fact('biz', 'business.revenue.ttm', 0),
          fact('c1', 'customer.revenue.ttm', 50_000),
        ],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    assert.equal(result.value.top1RevenuePct, null);
    assert.equal(result.value.revenueHhi, null);
    assert.equal(result.value.available, false);
  });

  it('counts only assignable contracts as transferable', () => {
    const result = computeCustomerConcentration(fullSnapshot());

    // Only cust3 (60k of 1M) is written AND assignable.
    assert.equal(result.value.transferableContractRevenuePct, 6);
    // cust1 is a handshake at 140k.
    assert.equal(result.value.handshakeRevenuePct, 14);
    // cust2 needs consent at 90k.
    assert.equal(result.value.consentRequiredRevenuePct, 9);
  });

  it('reports the revenue no named customer accounts for', () => {
    const result = computeCustomerConcentration(fullSnapshot());
    assert.equal(result.value.namedRevenueTtm, 290_000);
    assert.equal(result.value.unnamedRevenueTtm, 710_000);
  });
});

describe('owner.dependency', () => {
  it('counts a job as owner-exclusive only when it is critical AND undelegable', () => {
    const result = computeOwnerDependency(fullSnapshot());

    // task1 is revenue_stops + requires_owner. task2 is not.
    assert.equal(result.value.exclusiveCriticalProcessCount, 1);
  });

  it('measures owner-only decisions as a share of inventoried hours', () => {
    const result = computeOwnerDependency(fullSnapshot());

    // task1 12h requires_owner, task2 8h yes_with_training → 12/20 = 60%.
    assert.equal(result.value.ownerOnlyDecisionPct, 60);
  });

  it('derives relationship-held revenue from the customer roster', () => {
    const result = computeOwnerDependency(fullSnapshot());

    // cust1 140k + cust2 90k held by the owner, of 1M.
    assert.equal(result.value.relationshipOwnedRevenuePct, 23);
  });

  it('falls back to the stated percentage when no roster names an owner', () => {
    const result = computeOwnerDependency(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('owner', 'person', 'Owner'),
        ],
        facts: [
          fact('owner', 'owner.hours_per_week', 55),
          fact('owner', 'owner.customer_relationships_pct_revenue', 40.5),
        ],
        ledger: { businessEntityId: 'biz', ownerEntityId: 'owner' },
      }),
    );

    assert.equal(result.value.relationshipOwnedRevenuePct, 40.5);
  });

  it('grades transfer difficulty from criticality and delegability', () => {
    assert.equal(transferDifficulty('revenue_stops', 'requires_owner', false), 5);
    assert.equal(transferDifficulty('quality_slips', 'requires_owner', false), 4);
    assert.equal(transferDifficulty(null, 'needs_new_hire', false), 4);
    assert.equal(transferDifficulty(null, 'yes_with_training', false), 3);
    assert.equal(transferDifficulty(null, 'yes_today', false), 2);
    assert.equal(transferDifficulty(null, 'yes_today', true), 1);
    assert.equal(transferDifficulty('revenue_stops', null, true), null);
  });

  it('does not divide by zero when no task carries hours', () => {
    const result = computeOwnerDependency(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('t1', 'process', 'A task'),
        ],
        facts: [fact('t1', 'owner.task.criticality', 'revenue_stops')],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    assert.equal(result.value.ownerOnlyDecisionPct, null);
    assert.equal(result.value.totalTaskHoursPerWeek, null);
  });

  it('reports the task inventory with hours and difficulty', () => {
    const result = computeOwnerDependency(fullSnapshot());

    assert.equal(result.value.tasks.length, 2);
    assert.equal(result.value.totalTaskHoursPerWeek, 20);
    assert.equal(result.value.hoursByDifficulty[5], 12);
    assert.equal(result.value.hoursByDifficulty[3], 8);
  });
});

describe('revenue.predictability', () => {
  it('measures volatility over the latest 24 months with the trend removed', () => {
    const result = computeRevenuePredictability(fullSnapshot());

    assert.equal(result.value.monthsAnalyzed, 24);
    assert.equal(result.value.trendAdjusted, true);
    assert.ok(
      (result.value.monthlyRevenueCv ?? 0) > 0,
      'a seasonal business is not perfectly flat',
    );
  });

  it('refuses a coefficient of variation on fewer than 12 months', () => {
    const result = computeRevenuePredictability(
      businessSnapshot([
        fact('biz', 'business.revenue.monthly', [
          { period: '2026-01', value: 100 },
          { period: '2026-02', value: 200 },
        ]),
      ]),
    );

    assert.equal(result.value.monthlyRevenueCv, null);
    assert.equal(result.value.trendAdjusted, false);
    const metric = result.value.metrics.find(
      (entry) => entry.metricKey === 'revenue.monthly_cv',
    );
    assert.match(metric?.rationale ?? '', /at least 12 months/i);
  });

  it('derives gross margin volatility from monthly periods when no series exists', () => {
    const periods = Array.from({ length: 14 }, (_, index) => {
      const month = String((index % 12) + 1).padStart(2, '0');
      const year = 2025 + Math.floor(index / 12);
      return monthPeriod(`${year}-${month}`, 100_000, { cogs: 47_500 });
    });

    const result = computeRevenuePredictability(
      businessSnapshot([], { ledger: { financialPeriods: periods } }),
    );

    // A perfectly flat margin has zero variation.
    assert.equal(result.value.grossMarginCv, 0);
  });

  it('skips a month with zero revenue instead of dividing by it', () => {
    const periods = [
      ...Array.from({ length: 12 }, (_, index) =>
        monthPeriod(
          `2025-${String(index + 1).padStart(2, '0')}`,
          100_000,
          { cogs: 50_000 },
        ),
      ),
      monthPeriod('2026-01', 0, { cogs: 0 }),
    ];

    const result = computeRevenuePredictability(
      businessSnapshot([], { ledger: { financialPeriods: periods } }),
    );

    assert.ok(Number.isFinite(result.value.grossMarginCv ?? 0));
    assert.equal(result.value.grossMarginCv, 0);
  });

  it('derives contracted revenue from the roster when the roll-up is missing', () => {
    const result = computeRevenuePredictability(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('c1', 'customer', 'One'),
          entity('c2', 'customer', 'Two'),
        ],
        facts: [
          fact('biz', 'business.revenue.ttm', 1_000_000),
          fact('c1', 'customer.revenue.ttm', 400_000),
          fact('c1', 'customer.contract_in_place', true),
          fact('c2', 'customer.revenue.ttm', 100_000),
          fact('c2', 'customer.contract_in_place', false),
        ],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    assert.equal(result.value.contractedRevenuePct, 40);
  });
});

describe('financial.hygiene', () => {
  it('bands the book-to-tax gap from the reconciliation enum', () => {
    const checked = computeFinancialHygiene(
      businessSnapshot([
        fact('biz', 'financials.pl_ties_to_tax_return', 'yes'),
        fact('biz', 'financials.tax_returns_available_years', 3),
      ]),
    );

    const notChecked = computeFinancialHygiene(
      businessSnapshot([
        fact('biz', 'financials.pl_ties_to_tax_return', 'not_checked'),
        fact('biz', 'financials.tax_returns_available_years', 3),
      ]),
    );

    const tiedMetric = checked.value.metrics.find(
      (metric) => metric.metricKey === 'financial.book_tax_variance_pct',
    );
    const untiedMetric = notChecked.value.metrics.find(
      (metric) => metric.metricKey === 'financial.book_tax_variance_pct',
    );

    assert.equal(tiedMetric?.points, 100);
    assert.equal(untiedMetric?.points, 0);
    assert.equal(checked.value.cleanReconciledYears, 3);
    assert.equal(notChecked.value.cleanReconciledYears, 0);
  });

  it('treats an unanswered reconciliation as missing, not as a zero', () => {
    const result = computeFinancialHygiene(
      businessSnapshot([fact('biz', 'financials.monthly_close_days', 10)]),
    );

    const metric = result.value.metrics.find(
      (entry) => entry.metricKey === 'financial.book_tax_variance_pct',
    );

    assert.equal(metric?.points, null);
    assert.equal(metric?.unavailable, true);
  });

  it('scores add-back documentation by dollars, not by line count', () => {
    const result = computeFinancialHygiene(
      businessSnapshot([], {
        ledger: {
          addbacks: [
            {
              id: 'a1',
              category: 'owner_compensation',
              description: 'Salary',
              amount: 180_000,
              advisorAmount: null,
              advisorStatus: 'unreviewed',
              buyerDefensibility: 'high',
              recurring: false,
              evidenceGrade: 'document_supported',
              evidenceDocumentId: 'doc',
              evidenceDocumentName: 'Payroll',
              financialPeriodId: null,
              periodLabel: null,
              notes: null,
            },
            {
              id: 'a2',
              category: 'vehicle',
              description: 'Truck',
              amount: 20_000,
              advisorAmount: null,
              advisorStatus: 'unreviewed',
              buyerDefensibility: 'low',
              recurring: true,
              evidenceGrade: 'owner_stated',
              evidenceDocumentId: null,
              evidenceDocumentName: null,
              financialPeriodId: null,
              periodLabel: null,
              notes: null,
            },
          ],
        },
      }),
    );

    // 180k of 200k documented = 90%, not 1 of 2 = 50%.
    assert.equal(result.value.addbackDocumentedPct, 90);
  });

  it('does not divide by zero when every add-back is zero', () => {
    const result = computeFinancialHygiene(
      businessSnapshot([], {
        ledger: {
          addbacks: [
            {
              id: 'a1',
              category: 'other',
              description: 'Nothing',
              amount: 0,
              advisorAmount: null,
              advisorStatus: 'unreviewed',
              buyerDefensibility: 'high',
              recurring: false,
              evidenceGrade: 'owner_stated',
              evidenceDocumentId: null,
              evidenceDocumentName: null,
              financialPeriodId: null,
              periodLabel: null,
              notes: null,
            },
          ],
        },
      }),
    );

    assert.equal(result.value.addbackDocumentedPct, null);
  });

  it('scores statement completeness out of five named components', () => {
    const result = computeFinancialHygiene(fullSnapshot());

    assert.equal(result.value.completenessComponents.length, 5);
    // Three years of returns, current interim, basis, preparer — but no
    // 36-month series in the ledger, so four of five.
    assert.equal(result.value.statementCompletenessPct, 80);
  });
});

describe('team.succession', () => {
  it('counts a role as covered only when someone else holds it', () => {
    const result = computeTeamSuccession(fullSnapshot());

    // The only key person is the sole Operations manager.
    assert.equal(result.value.keyRolesWithBackupPct, 0);
    assert.deepEqual(result.value.rolesWithoutBackup, ['Operations manager']);
  });

  it('counts retention risk only among key people', () => {
    const result = computeTeamSuccession(fullSnapshot());
    assert.equal(result.value.highRetentionRiskCount, 1);
  });

  it('excludes the owner from median tenure', () => {
    const result = computeTeamSuccession(fullSnapshot());
    // Employees are 9, 5, 3 → median 5. The owner has no tenure fact anyway.
    assert.equal(result.value.medianTenureYears, 5);
  });

  it('leaves backup coverage unscored when nobody is marked key', () => {
    const result = computeTeamSuccession(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('p1', 'person', 'Someone'),
        ],
        facts: [fact('p1', 'employee.tenure_years', 4)],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    assert.equal(result.value.keyRolesWithBackupPct, null);
    assert.equal(result.value.highRetentionRiskCount, null);
    assert.equal(result.value.medianTenureYears, 4);
  });
});

describe('documentation.coverage', () => {
  it('counts only current written procedures as covered', () => {
    const result = computeDocumentationCoverage(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('p1', 'process', 'Quote'),
          entity('p2', 'process', 'Schedule'),
          entity('p3', 'process', 'Invoice'),
          entity('p4', 'process', 'Collect'),
        ],
        facts: [
          fact('p1', 'ops.core_process.documented', 'written_and_current'),
          fact('p2', 'ops.core_process.documented', 'written_but_stale'),
          fact('p3', 'ops.core_process.documented', 'partial'),
          fact('p4', 'ops.core_process.documented', 'not_written'),
        ],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    assert.equal(result.value.criticalSopCoveragePct, 25);
    // Current out of everything written at all: 1 of 3.
    assert.equal(result.value.currentWithin12MonthsPct, 33.3);
  });

  it('reports zero tested procedures rather than dividing by zero', () => {
    const result = computeDocumentationCoverage(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('p1', 'process', 'Quote'),
        ],
        facts: [fact('p1', 'ops.core_process.documented', 'not_written')],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    assert.equal(result.value.testedSopPct, 0);
    assert.equal(result.value.currentWithin12MonthsPct, null);
  });

  it('falls back to the stated coverage percentage with no process list', () => {
    const result = computeDocumentationCoverage(
      businessSnapshot([fact('biz', 'ops.sop_coverage_pct', 40)]),
    );

    assert.equal(result.value.criticalSopCoveragePct, 40);
  });

  it('measures system transfer plans over business-critical systems only', () => {
    const result = computeDocumentationCoverage(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('s1', 'system', 'Accounting'),
          entity('s2', 'system', 'Marketing tool'),
        ],
        facts: [
          fact('s1', 'system.is_business_critical', true),
          fact('s1', 'system.access_transfer_procedure_documented', true),
          fact('s2', 'system.is_business_critical', false),
          fact('s2', 'system.access_transfer_procedure_documented', false),
        ],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    assert.equal(result.value.criticalSystems.length, 1);
    assert.equal(result.value.systemTransferPlanPct, 100);
  });
});

describe('legal.cleanliness', () => {
  it('treats a false lien flag as a real zero and a true flag as unscored', () => {
    const none = computeLegalCleanliness(
      businessSnapshot([
        fact('biz', 'legal.liens_or_judgments_outstanding', false),
      ]),
    );

    const some = computeLegalCleanliness(
      businessSnapshot([
        fact('biz', 'legal.liens_or_judgments_outstanding', true),
      ]),
    );

    assert.equal(none.value.unresolvedLienCount, 0);
    assert.equal(some.value.unresolvedLienCount, null);

    const metric = some.value.metrics.find(
      (entry) => entry.metricKey === 'legal.unresolved_lien_count',
    );
    assert.equal(metric?.points, null);
    assert.match(metric?.rationale ?? '', /rather than guessing/i);
  });

  it('prefers an explicit count over the flag', () => {
    const result = computeLegalCleanliness(
      businessSnapshot([
        fact('biz', 'legal.liens_or_judgments_outstanding', true),
        fact('biz', 'legal.liens_or_judgments_count', 6),
      ]),
    );

    assert.equal(result.value.unresolvedLienCount, 6);
  });

  it('counts "unknown" assignability as unanswered', () => {
    const result = computeLegalCleanliness(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('c1', 'customer', 'One'),
          entity('c2', 'customer', 'Two'),
        ],
        facts: [
          fact('c1', 'customer.contract_in_place', true),
          fact('c1', 'customer.contract_assignable', 'assignable'),
          fact('c2', 'customer.contract_in_place', true),
          fact('c2', 'customer.contract_assignable', 'unknown'),
        ],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    assert.equal(result.value.assignabilityKnownPct, 50);
  });

  it('flags expired licences and missing required coverage', () => {
    const result = computeLegalCleanliness(
      snapshot({
        entities: [
          entity('biz', 'business', 'Business'),
          entity('l1', 'contract', 'Operating licence'),
        ],
        facts: [
          fact('l1', 'license.expiration_date', '2025-12-31'),
          fact('biz', 'insurance.policy_type', 'general_liability'),
        ],
        ledger: { businessEntityId: 'biz' },
      }),
    );

    // 0 of 1 licence current, 1 of 3 coverages → 1 of 4.
    assert.equal(result.value.permitsInsuranceCurrentPct, 25);
    assert.deepEqual(result.value.missingCoverages, [
      'workers_comp',
      'commercial_auto',
    ]);
    assert.ok(
      result.value.openMatters.some((matter) => matter.category === 'licence'),
    );
  });
});

describe('growth.story', () => {
  it('compounds three years of revenue', () => {
    const result = computeGrowthStory(fullSnapshot());

    // 800k → 1M over two periods = 11.8%.
    assert.equal(result.value.revenueCagr3yPct, 11.8);
    assert.equal(result.value.cagrFromStatedTrend, false);
  });

  it('falls back to the stated trend and says it did', () => {
    const result = computeGrowthStory(
      businessSnapshot([
        fact('biz', 'business.revenue.trend_direction', 'growing'),
      ]),
    );

    assert.equal(result.value.cagrFromStatedTrend, true);
    const metric = result.value.metrics.find(
      (entry) => entry.metricKey === 'growth.revenue_cagr_3y_pct',
    );
    assert.match(metric?.rationale ?? '', /banded from the stated trend/i);
  });

  it('normalises the lead source mix before squaring the shares', () => {
    const result = computeGrowthStory(
      businessSnapshot([
        // Sums to 50, not 100 — should still land on the 0–10,000 scale.
        fact('biz', 'sales.lead_source_mix', { google: 25, referral: 25 }),
      ]),
    );

    assert.equal(result.value.leadSourceHhi, 5000);
  });

  it('does not divide by zero when the mix is empty', () => {
    const result = computeGrowthStory(
      businessSnapshot([fact('biz', 'sales.lead_source_mix', {})]),
    );

    assert.equal(result.value.leadSourceHhi, null);
  });

  it('does not divide by zero when revenue is zero for the pipeline ratio', () => {
    const result = computeGrowthStory(
      businessSnapshot([
        fact('biz', 'sales.pipeline_value', 250_000),
        fact('biz', 'business.revenue.ttm', 0),
      ]),
    );

    assert.equal(result.value.qualifiedPipelineToRevenuePct, null);
  });

  it('leaves validated initiatives unscored when none are recorded', () => {
    const result = computeGrowthStory(businessSnapshot([]));
    assert.equal(result.value.validatedInitiativePct, null);
  });
});
