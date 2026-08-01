/**
 * Public marketing surface — the barrel other packages import from.
 *
 * Cross-feature imports go through this file only (AGENTS.md rule 11). Nothing
 * here reads Supabase, auth, or an organization: these pages are readable by a
 * stranger with no account and must render with `AI_ENABLED=false`.
 */

export {
  MARKETING_NAV,
  MarketingFooter,
  MarketingHeader,
  MarketingShell,
  type MarketingNavItem,
  type MarketingShellProps,
} from './marketing-shell';

export {
  CardGrid,
  Eyebrow,
  Prose,
  Section,
  SectionIntro,
  type SectionIntroProps,
  type SectionProps,
} from './section';

export {
  BenchmarkFigure,
  BenchmarkPair,
  BenchmarkStatement,
  benchmarkAttribution,
  benchmarkPeriodLine,
  benchmarkValue,
  type BenchmarkFigureProps,
} from './benchmark-figure';

export { LiquidityGapChart } from './liquidity-gap-chart';

export {
  DELIVERABLES,
  DEMO_OWNER_DEPENDENCY_ITEM,
  DEMO_PEEK,
  DEMO_PROVENANCE_QUOTE,
  type Deliverable,
  type DemoFinding,
  type DemoPeek,
  type DemoQuote,
} from './demo-peek';

export {
  AUDIENCES,
  DEAL_KILLERS,
  HOW_IT_WORKS,
  LANDING_FAQ,
  type Audience,
  type DealKiller,
  type HowItWorksStep,
  type LandingFaq,
} from './content';

export {
  BILLING_DISCLOSURE,
  COMPARISON_ROWS,
  PLANS,
  PRICING_FAQ,
  type BillingPeriod,
  type ComparisonRow,
  type Plan,
  type PlanKey,
  type PricingFaq,
} from './pricing';
