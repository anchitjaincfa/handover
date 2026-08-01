/**
 * External benchmark figures.
 *
 * RULE (BUILD_RULES.md, "Style"): never invent a statistic. Every number a
 * user sees that did not come from their own facts must come from this file,
 * and must render with its source and date. `BenchmarkRecord` makes that
 * structurally unavoidable — there is no way to store a figure here without
 * saying where it came from and when.
 *
 * Adding a record:
 *   - `value` is the bare number. `unit` says how to read it.
 *   - Percentages are on the 0–100 scale, matching the taxonomy.
 *   - Money is in CENTS, matching the taxonomy.
 *   - `asOf` is the date the underlying data describes, not the day you read
 *     the article. `publishedAt` is when the source was published.
 *   - `sampleSize` is `null` when the source does not state one. Do not guess.
 *   - `caveat` is where you record what the figure does NOT prove.
 */

export type BenchmarkUnit =
  | 'count'
  | 'percent'
  | 'money_cents'
  | 'multiple'
  | 'days'
  | 'months'
  | 'years';

export interface BenchmarkRecord {
  /** Stable key. Never reuse or repurpose. */
  key: string;
  /** Short label for a chart axis or a table row. */
  label: string;
  /** One sentence a 63-year-old owner would understand. */
  statement: string;
  value: number;
  unit: BenchmarkUnit;
  /** Publication or dataset name. Rendered verbatim next to the figure. */
  source: string;
  /** Where it can be checked. */
  sourceUrl?: string;
  /** The period the figure describes, `YYYY-MM-DD` or `YYYY-MM` or `YYYY`. */
  asOf: string;
  /** When the source published it. */
  publishedAt: string;
  /** Population size behind the figure, or `null` when unstated. */
  sampleSize: number | null;
  /** Population the figure describes. */
  population: string;
  /** What this figure does not establish. Rendered wherever there is room. */
  caveat?: string;
  /** Loose grouping for the UI. */
  topic:
    | 'market'
    | 'liquidity'
    | 'preparation'
    | 'financing'
    | 'valuation';
}

/**
 * Seed set. Everything here is transcribed from the source material for this
 * build; nothing is estimated, rounded, or blended.
 */
export const BENCHMARKS = {
  boomer_businesses_needing_transfer_annual: {
    key: 'boomer_businesses_needing_transfer_annual',
    label: 'Businesses needing to change hands each year',
    statement:
      'About 230,000 baby-boomer-owned businesses need to change hands every year.',
    value: 230_000,
    unit: 'count',
    source: 'Project Equity, reported by Forbes',
    sourceUrl: 'https://www.forbes.com',
    asOf: '2026',
    publishedAt: '2026-01',
    sampleSize: null,
    population:
      'US businesses owned by baby boomers approaching retirement',
    caveat:
      'An estimate of need, not of completed transactions. It counts owners who must exit, not owners who found a buyer.',
    topic: 'market',
  },

  bizbuysell_small_business_sales_2025: {
    key: 'bizbuysell_small_business_sales_2025',
    label: 'Small businesses sold on BizBuySell in 2025',
    statement:
      'BizBuySell recorded 9,586 small-business sales across all of 2025.',
    value: 9_586,
    unit: 'count',
    source: 'BizBuySell Insight Report',
    sourceUrl: 'https://www.bizbuysell.com/insight-report/',
    asOf: '2025',
    publishedAt: '2026-01',
    sampleSize: 9_586,
    population:
      'Closed small-business transactions reported to BizBuySell by participating brokers',
    caveat:
      'One marketplace only. It undercounts the total US market, and it is not a random sample of all sales.',
    topic: 'liquidity',
  },

  listed_businesses_never_sell_pct: {
    key: 'listed_businesses_never_sell_pct',
    label: 'Listed small businesses that never sell',
    statement:
      'More than 70% of small businesses that go up for sale never find a buyer.',
    value: 70,
    unit: 'percent',
    source: 'Forbes',
    sourceUrl: 'https://www.forbes.com',
    asOf: '2025-04',
    publishedAt: '2025-04',
    sampleSize: null,
    population: 'US small businesses listed for sale',
    caveat:
      'Reported as a floor ("more than 70%"). Definitions of "listed" vary between sources.',
    topic: 'liquidity',
  },

  owners_with_professional_valuation_pct: {
    key: 'owners_with_professional_valuation_pct',
    label: 'Owners who have had a professional valuation',
    statement:
      'Only 14% of small-business owners have ever had a professional valuation done.',
    value: 14,
    unit: 'percent',
    source: 'BizBuySell Insight Report Q2 2026',
    sourceUrl: 'https://www.bizbuysell.com/insight-report/',
    asOf: '2026-Q2',
    publishedAt: '2026-07',
    sampleSize: null,
    population: 'Surveyed US small-business owners',
    caveat:
      'Self-reported. A survey of owners who engage with a listings marketplace is not a random sample of all owners.',
    topic: 'preparation',
  },

  owners_claiming_exit_plan_pct: {
    key: 'owners_claiming_exit_plan_pct',
    label: 'Owners who say they have an exit plan',
    statement:
      '52% of owners say they have an exit plan — far more than have had their business valued.',
    value: 52,
    unit: 'percent',
    source: 'BizBuySell Insight Report Q2 2026',
    sourceUrl: 'https://www.bizbuysell.com/insight-report/',
    asOf: '2026-Q2',
    publishedAt: '2026-07',
    sampleSize: null,
    population: 'Surveyed US small-business owners',
    caveat:
      'Self-reported, and "exit plan" is undefined in the survey. Compare it with the 14% valuation figure before drawing a conclusion.',
    topic: 'preparation',
  },

  sellers_offering_seller_financing_pct: {
    key: 'sellers_offering_seller_financing_pct',
    label: 'Sellers willing to offer seller financing',
    statement:
      '29% of sellers say they will offer seller financing.',
    value: 29,
    unit: 'percent',
    source: 'BizBuySell Insight Report Q2 2026',
    sourceUrl: 'https://www.bizbuysell.com/insight-report/',
    asOf: '2026-Q2',
    publishedAt: '2026-07',
    sampleSize: null,
    population: 'Surveyed US small-business sellers',
    caveat: 'Self-reported intention, not observed deal terms.',
    topic: 'financing',
  },

  buyers_expecting_seller_financing_pct: {
    key: 'buyers_expecting_seller_financing_pct',
    label: 'Buyers who expect seller financing',
    statement:
      '90% of buyers expect the seller to finance part of the purchase price.',
    value: 90,
    unit: 'percent',
    source: 'BizBuySell Insight Report Q2 2026',
    sourceUrl: 'https://www.bizbuysell.com/insight-report/',
    asOf: '2026-Q2',
    publishedAt: '2026-07',
    sampleSize: null,
    population: 'Surveyed US small-business buyers',
    caveat:
      'Self-reported expectation. Read it alongside the 29% seller figure — the gap is the point.',
    topic: 'financing',
  },
} as const satisfies Record<string, BenchmarkRecord>;

export type BenchmarkKey = keyof typeof BENCHMARKS;

export const BENCHMARK_LIST: readonly BenchmarkRecord[] =
  Object.values(BENCHMARKS);

export function benchmark(key: BenchmarkKey): BenchmarkRecord {
  return BENCHMARKS[key];
}

export function benchmarksByTopic(
  topic: BenchmarkRecord['topic'],
): readonly BenchmarkRecord[] {
  return BENCHMARK_LIST.filter((record) => record.topic === topic);
}

/**
 * The attribution line that must accompany any rendered benchmark.
 * `formatBenchmarkSource(benchmark('listed_businesses_never_sell_pct'))`
 *   → "Forbes, April 2025"
 */
export function formatBenchmarkSource(record: BenchmarkRecord): string {
  const parts = [record.source, formatBenchmarkPeriod(record.publishedAt)];

  if (record.sampleSize !== null) {
    parts.push(`n = ${record.sampleSize.toLocaleString('en-US')}`);
  }

  return parts.filter(Boolean).join(', ');
}

/** Renders `2026-Q2` / `2026-07` / `2025` / `2025-04-18` as readable text. */
export function formatBenchmarkPeriod(period: string): string {
  const quarter = /^(\d{4})-Q([1-4])$/.exec(period);
  if (quarter) return `Q${quarter[2]} ${quarter[1]}`;

  const month = /^(\d{4})-(\d{2})$/.exec(period);
  if (month) {
    const date = new Date(Number(month[1]), Number(month[2]) - 1, 1);
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
    }).format(date);
  }

  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(period);
  if (day) {
    const date = new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  }

  return period;
}

/**
 * The two figures that, side by side, are the reason this product exists:
 * roughly 230,000 businesses a year need a buyer, and fewer than ten thousand
 * changed hands on the largest marketplace. Different sources, different
 * methodologies — render both attributions, never subtract one from the other.
 */
export const LIQUIDITY_GAP_PAIR = [
  BENCHMARKS.boomer_businesses_needing_transfer_annual,
  BENCHMARKS.bizbuysell_small_business_sales_2025,
] as const;

/** The preparation gap: 52% claim a plan, 14% have had a valuation. */
export const PREPARATION_GAP_PAIR = [
  BENCHMARKS.owners_claiming_exit_plan_pct,
  BENCHMARKS.owners_with_professional_valuation_pct,
] as const;

/** The financing gap: 90% of buyers expect it, 29% of sellers will offer it. */
export const FINANCING_GAP_PAIR = [
  BENCHMARKS.buyers_expecting_seller_financing_pct,
  BENCHMARKS.sellers_offering_seller_financing_pct,
] as const;
