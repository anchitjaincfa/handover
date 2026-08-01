/**
 * Evidence completeness — the second number, never merged with the score.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  computeEvidenceCompleteness,
  coverageFactor,
  emptySnapshot,
  freshnessFactor,
  requirementsByDomain,
} from '@/projections';

import { businessSnapshot, fact, requirement, requirementState } from './helpers';

describe('coverage factors', () => {
  it('matches docs/score-spec.md §6', () => {
    assert.equal(coverageFactor('satisfied', 1), 1);
    assert.equal(coverageFactor('satisfied', 0.2), 1);
    // Partial is the stored coverage, capped at 0.75.
    assert.equal(coverageFactor('partial', 0.5), 0.5);
    assert.equal(coverageFactor('partial', 0.9), 0.75);
    // Disputed is coverage × 0.25.
    assert.equal(coverageFactor('disputed', 1), 0.25);
    assert.equal(coverageFactor('disputed', 0.4), 0.1);
    assert.equal(coverageFactor('missing', 1), 0);
    assert.equal(coverageFactor('not_applicable', 1), 0);
  });
});

describe('freshness factors', () => {
  it('matches docs/score-spec.md §6', () => {
    assert.equal(freshnessFactor(0), 1);
    assert.equal(freshnessFactor(12), 1);
    assert.equal(freshnessFactor(13), 0.75);
    assert.equal(freshnessFactor(24), 0.75);
    assert.equal(freshnessFactor(25), 0.5);
    assert.equal(freshnessFactor(null), 0.5);
  });
});

describe('evidence.completeness', () => {
  it('returns zero over an empty snapshot without dividing by zero', () => {
    const result = computeEvidenceCompleteness(emptySnapshot());

    assert.equal(result.value.percentage, 0);
    assert.equal(result.value.denominator, 0);
    assert.equal(result.value.hasRequirements, false);
    assert.equal(result.value.applicableRequirementCount, 0);
  });

  it('weights each requirement by its importance', () => {
    const heavy = requirement({ importance: 5, id: 'r-heavy' });
    const light = requirement({ importance: 1, id: 'r-light' });

    const result = computeEvidenceCompleteness(
      businessSnapshot([], {
        ledger: {
          requirements: [heavy, light],
          requirementStates: [
            // Third-party verified is a factor of 1.00.
            requirementState('r-heavy'),
            requirementState('r-light', { status: 'missing', coverage: 0 }),
          ],
        },
      }),
    );

    // (5 × 1 × 1 × 1) / (5 + 1) = 83.3%
    assert.equal(result.value.percentage, 83.3);
    assert.equal(result.value.denominator, 6);
  });

  it('applies the evidence grade factor', () => {
    const result = computeEvidenceCompleteness(
      businessSnapshot([], {
        ledger: {
          requirements: [requirement({ importance: 4, id: 'r1' })],
          requirementStates: [
            requirementState('r1', { bestEvidenceGrade: 'owner_stated' }),
          ],
        },
      }),
    );

    // owner_stated is 0.40.
    assert.equal(result.value.percentage, 40);
  });

  it('removes not_applicable requirements from the denominator', () => {
    const result = computeEvidenceCompleteness(
      businessSnapshot([], {
        ledger: {
          requirements: [
            requirement({ importance: 5, id: 'r1' }),
            requirement({ importance: 5, id: 'r2' }),
          ],
          requirementStates: [
            requirementState('r1'),
            requirementState('r2', { status: 'not_applicable' }),
          ],
        },
      }),
    );

    assert.equal(result.value.denominator, 5);
    assert.equal(result.value.percentage, 100);
    assert.equal(result.value.applicableRequirementCount, 1);
  });

  it('caps a disputed supporting fact at 0.25', () => {
    const result = computeEvidenceCompleteness(
      businessSnapshot(
        [
          fact('biz', 'business.revenue.ttm', 1_000_000, {
            id: 'f-disputed',
            status: 'disputed',
            evidenceGrade: 'third_party_verified',
          }),
        ],
        {
          ledger: {
            requirements: [
              requirement({
                importance: 4,
                id: 'r1',
                factKey: 'business.revenue.ttm',
              }),
            ],
            requirementStates: [
              requirementState('r1', {
                bestEvidenceGrade: 'third_party_verified',
              }),
            ],
          },
        },
      ),
    );

    // Verified would be 1.00; a disputed supporting fact caps it at 0.25.
    assert.equal(result.value.percentage, 25);
  });

  it('ages a requirement only when its facts carry a date', () => {
    const undated = computeEvidenceCompleteness(
      businessSnapshot([fact('biz', 'business.revenue.ttm', 1)], {
        ledger: {
          requirements: [
            requirement({ importance: 5, id: 'r1', factKey: 'business.revenue.ttm' }),
          ],
          requirementStates: [requirementState('r1')],
        },
      }),
    );

    const stale = computeEvidenceCompleteness(
      businessSnapshot(
        [fact('biz', 'business.revenue.ttm', 1, { asOfDate: '2023-01-01' })],
        {
          ledger: {
            requirements: [
              requirement({
                importance: 5,
                id: 'r1',
                factKey: 'business.revenue.ttm',
              }),
            ],
            requirementStates: [requirementState('r1')],
          },
        },
      ),
    );

    assert.equal(undated.value.percentage, 100);
    // More than 24 months before the 2026-07-31 cutoff → 0.50.
    assert.equal(stale.value.percentage, 50);
  });

  it('keeps the strongest state when several entities answer one requirement', () => {
    const result = computeEvidenceCompleteness(
      businessSnapshot([], {
        ledger: {
          requirements: [requirement({ importance: 4, id: 'r1' })],
          requirementStates: [
            requirementState('r1', { status: 'missing', coverage: 0, entityId: 'a' }),
            requirementState('r1', { status: 'satisfied', entityId: 'b' }),
          ],
        },
      }),
    );

    assert.equal(result.value.percentage, 100);
  });

  it('ignores inactive requirements', () => {
    const result = computeEvidenceCompleteness(
      businessSnapshot([], {
        ledger: {
          requirements: [
            requirement({ importance: 5, id: 'r1' }),
            requirement({ importance: 5, id: 'r2', active: false }),
          ],
          requirementStates: [requirementState('r1')],
        },
      }),
    );

    assert.equal(result.value.denominator, 5);
  });

  it('ranks the weakest requirements by the weight being left on the table', () => {
    const result = computeEvidenceCompleteness(
      businessSnapshot([], {
        ledger: {
          requirements: [
            requirement({ importance: 5, id: 'big', label: 'Big gap' }),
            requirement({ importance: 1, id: 'small', label: 'Small gap' }),
          ],
          requirementStates: [
            requirementState('big', { status: 'missing', coverage: 0 }),
            requirementState('small', { status: 'missing', coverage: 0 }),
          ],
        },
      }),
    );

    assert.equal(result.value.weakRequirements[0].label, 'Big gap');
    assert.equal(result.value.percentage, 0);
  });

  it('groups by domain, weakest domain first', () => {
    const result = computeEvidenceCompleteness(
      businessSnapshot([], {
        ledger: {
          requirements: [
            requirement({ importance: 5, id: 'a', domain: 'financials' }),
            requirement({ importance: 5, id: 'b', domain: 'customers' }),
          ],
          requirementStates: [
            requirementState('a'),
            requirementState('b', { status: 'missing', coverage: 0 }),
          ],
        },
      }),
    );

    const groups = requirementsByDomain(result.value.requirements);
    assert.equal(groups[0].domain, 'customers');
    assert.equal(groups[0].percentage, 0);
    assert.equal(groups[1].percentage, 100);
  });
});
