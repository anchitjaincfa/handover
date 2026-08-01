/**
 * Analysis — the readiness score, the eight pillars, and the views that make
 * each number traceable back to the facts behind it.
 *
 * Nothing in this feature computes a business metric. Every figure comes out
 * of `@/projections`, which is the only place business math lives.
 */

export { loadAnalysis, loadSnapshot, type AnalysisContext } from './load';

export {
  PILLAR_DEEP_LINK,
  PILLAR_SLUG,
  PILLAR_SLUGS,
  pillarFromSlug,
  pillarHref,
} from './pillar-routes';

export { BandLadderStrip, MetricRow, type MetricRowProps } from './metric-row';
export { GapTable } from './gap-table';
export { ReadinessView } from './readiness-view';
export { PillarView } from './pillar-view';
export { OwnerDependencyView } from './owner-dependency-view';
export { ConcentrationView } from './concentration-view';
export { SeasonalityView } from './seasonality-view';
export { RelationshipsView } from './relationships-view';
export { GrowthView } from './growth-view';
