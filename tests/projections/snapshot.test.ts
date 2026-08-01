/**
 * The snapshot itself: value coercion, superseded facts, and the ledger.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  asBoolean,
  asNumber,
  asString,
  asTimeSeries,
  buildAnalysis,
  createFactSnapshot,
  emptySnapshot,
  ledger,
} from '@/projections';

import { entity, fact, fullSnapshot, snapshot } from './helpers';

describe('value coercion', () => {
  it('accepts a bare numeric literal and nothing else', () => {
    assert.equal(asNumber(48), 48);
    assert.equal(asNumber('48'), 48);
    assert.equal(asNumber('48.5'), 48.5);
    assert.equal(asNumber('-3'), -3);
    // Anything with units, symbols or separators is refused, not guessed at.
    assert.equal(asNumber('22.5%'), undefined);
    assert.equal(asNumber('$1,420,300'), undefined);
    assert.equal(asNumber('1,420'), undefined);
    assert.equal(asNumber('about 50'), undefined);
    assert.equal(asNumber(''), undefined);
    assert.equal(asNumber(null), undefined);
    assert.equal(asNumber(Number.NaN), undefined);
  });

  it('unwraps a `{ value: … }` envelope', () => {
    assert.equal(asNumber({ value: 42 }), 42);
    assert.equal(asString({ value: 'yes' }), 'yes');
    assert.equal(asBoolean({ value: true }), true);
  });

  it('reads booleans written as words', () => {
    assert.equal(asBoolean(true), true);
    assert.equal(asBoolean('true'), true);
    assert.equal(asBoolean('Yes'), true);
    assert.equal(asBoolean('no'), false);
    assert.equal(asBoolean('maybe'), undefined);
    assert.equal(asBoolean(1), undefined);
  });

  it('reads a time series in either accepted shape', () => {
    const fromArray = asTimeSeries([
      { period: '2026-02', value: 63_900 },
      { period: '2026-01', value: 68_200 },
    ]);

    const fromObject = asTimeSeries({
      '2026-02': 63_900,
      '2026-01': 68_200,
    });

    assert.deepEqual(fromArray, fromObject);
    // Always sorted oldest first.
    assert.equal(fromArray[0].period, '2026-01');
  });

  it('returns an empty series for nonsense rather than throwing', () => {
    assert.deepEqual(asTimeSeries(null), []);
    assert.deepEqual(asTimeSeries('nope'), []);
    assert.deepEqual(asTimeSeries([1, 2, 3]), []);
  });
});

describe('createFactSnapshot', () => {
  it('keeps superseded facts out of every accessor', () => {
    const snap = createFactSnapshot({
      snapshotId: 's',
      orgId: 'o',
      cutoff: '2026-07-31',
      entities: [entity('biz', 'business', 'Business')],
      facts: [
        fact('biz', 'owner.hours_per_week', 70, {
          id: 'old',
          status: 'superseded',
          effectiveAt: '2025-01-01T00:00:00Z',
        }),
        fact('biz', 'owner.hours_per_week', 55, { id: 'new' }),
      ],
    });

    assert.equal(snap.fact('biz', 'owner.hours_per_week')?.id, 'new');
    assert.equal(snap.facts('biz', 'owner.hours_per_week').length, 1);
    assert.equal(snap.all('owner.hours_per_week').length, 1);
  });

  it('keeps disputed facts, because a dispute is a finding', () => {
    const snap = createFactSnapshot({
      snapshotId: 's',
      orgId: 'o',
      cutoff: '2026-07-31',
      entities: [entity('biz', 'business', 'Business')],
      facts: [
        fact('biz', 'business.revenue.ttm', 1_000_000, {
          id: 'd',
          status: 'disputed',
        }),
      ],
    });

    assert.equal(snap.fact('biz', 'business.revenue.ttm')?.status, 'disputed');
  });

  it('returns the newest effective fact first', () => {
    const snap = createFactSnapshot({
      snapshotId: 's',
      orgId: 'o',
      cutoff: '2026-07-31',
      entities: [entity('biz', 'business', 'Business')],
      facts: [
        fact('biz', 'business.revenue.ttm', 1, {
          id: 'older',
          effectiveAt: '2025-01-01T00:00:00Z',
        }),
        fact('biz', 'business.revenue.ttm', 2, {
          id: 'newer',
          effectiveAt: '2026-01-01T00:00:00Z',
        }),
      ],
    });

    assert.equal(snap.fact('biz', 'business.revenue.ttm')?.id, 'newer');
    assert.equal(snap.number('biz', 'business.revenue.ttm'), 2);
  });

  it('filters entities by type and finds them by id', () => {
    const snap = snapshot({
      entities: [
        entity('biz', 'business', 'Business'),
        entity('p1', 'person', 'Someone'),
        entity('p2', 'person', 'Someone else'),
      ],
    });

    assert.equal(snap.entities().length, 3);
    assert.equal(snap.entities('person').length, 2);
    assert.equal(snap.entity('p1')?.name, 'Someone');
    assert.equal(snap.entity('missing'), undefined);
  });

  it('returns undefined for anything it does not have', () => {
    const snap = emptySnapshot();

    assert.equal(snap.fact('nobody', 'anything'), undefined);
    assert.equal(snap.number('nobody', 'anything'), undefined);
    assert.deepEqual(snap.facts('nobody', 'anything'), []);
    assert.deepEqual(snap.all('anything'), []);
  });

  it('infers the business entity when the loader did not name one', () => {
    const snap = snapshot({
      entities: [entity('b', 'business', 'Inferred')],
    });

    assert.equal(ledger(snap).businessEntityId, 'b');
  });
});

describe('ledger()', () => {
  it('gives empty collections for a snapshot with no ledger tables', () => {
    const tables = ledger(emptySnapshot());

    assert.deepEqual(tables.addbacks, []);
    assert.deepEqual(tables.financialPeriods, []);
    assert.deepEqual(tables.debtItems, []);
    assert.deepEqual(tables.workItems, []);
    assert.equal(tables.valuationRun, null);
    assert.equal(tables.deal.askingPrice, null);
  });
});

describe('buildAnalysis', () => {
  it('builds the whole bundle from an empty snapshot without throwing', () => {
    const bundle = buildAnalysis(emptySnapshot());

    assert.equal(bundle.hasAnyData, false);
    assert.equal(bundle.score.readinessScore, null);
    assert.equal(bundle.evidence.percentage, 0);
    assert.equal(bundle.monthlyPnl.rows.length, 0);
    assert.equal(bundle.valuation.hasMultipleBand, false);
    assert.equal(bundle.netProceeds.netProceedsLow, null);
    assert.equal(bundle.priceGap.verdict, 'not_established');
    assert.equal(bundle.seasonality.monthsAnalyzed, 0);
    assert.deepEqual(bundle.relationships.relationships, []);
  });

  it('builds a full bundle and keeps the score consistent across it', () => {
    const bundle = buildAnalysis(fullSnapshot());

    assert.equal(bundle.hasAnyData, true);
    assert.ok(bundle.score.readinessScore !== null);
    assert.ok(bundle.lifts.length > 0);
    assert.ok(bundle.gaps.gaps.length > 0);

    // The gap register must be built from the same score object, not a
    // second run that could disagree with the headline.
    const topLift = bundle.lifts[0];
    const matching = bundle.gaps.gaps.find(
      (gap) => gap.metricKey === topLift.metricKey,
    );
    assert.equal(matching?.scoreLift, topLift.overallDelta);
  });
});
