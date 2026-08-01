/**
 * The public Cascade Pest Control demonstration.
 *
 * Three rules this feature never breaks:
 *   1. Everything is read through the `er_demo_read` RPC. `anon` has no table
 *      grants, so a direct table query would silently return nothing.
 *   2. No model is ever called. The demo works with `AI_ENABLED=false`.
 *   3. The business is fictional and the whole surface is read-only. Write
 *      controls stay visible and disabled with an explanation.
 */

export {
  DEMO_ORG_SLUG,
  readDemoOrg,
  type DemoReadOutcome,
} from './demo-read';
export {
  DEMO_LINKS,
  DEMO_READ_ONLY_REASON,
  toDemoDashboardModel,
} from './adapt';
export {
  buildDemoContext,
  factGrade,
  formatFactValue,
  type DemoContext,
} from './context';
export {
  ARC_DOMAINS,
  DOMAIN_LABEL,
  arcForDomain,
  domainForFactKey,
} from './domains';
export {
  DEMO_QUOTES,
  demoQuote,
  quoteForFactKey,
  type DemoQuote,
} from './quotes';
export {
  TOUR_ANCHOR_CUSTOMER,
  TOUR_STEP_COUNT,
  buildTourSteps,
  normaliseStep,
  type ResolvedTourStep,
  type TourMeasure,
  type TourObjection,
  type TourPlaybookExtract,
} from './tour';

export {
  DemoHeaderActions,
  DemoNav,
  DemoPreamble,
  DemoUnavailable,
  TourInvitation,
  type DemoSection,
} from './components/demo-chrome';
export { TourView } from './components/tour-view';
