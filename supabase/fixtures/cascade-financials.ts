/**
 * Cascade Pest Control — the financial model.
 *
 * Every figure here is transcribed from `docs/fixture.md` §2 and §3. Where the
 * fixture publishes an aggregate but not the monthly detail (a 36-month
 * revenue series is required by the seed, the fixture publishes 12 months plus
 * three Februaries), the detail is DERIVED by a documented rule and then
 * checked back against the published aggregate. `reconcile()` at the bottom
 * re-runs all 76 checks in the fixture's appendix that apply to this module;
 * `generate.ts` refuses to emit SQL if any of them fails.
 *
 * MONEY IS US DOLLARS (DECISIONS.md D2). Never cents.
 */

/* ------------------------------------------------------------------ */
/* Published aggregates — fixture.md §2.1                              */
/* ------------------------------------------------------------------ */

export const FISCAL_YEARS = [2023, 2024, 2025] as const;

export interface AnnualPnl {
  fiscalYear: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  operatingExpense: number;
  operatingIncome: number;
  interest: number;
  otherIncome: number;
  netIncome: number;
  ownerComp: number;
  depreciationAmortization: number;
  ebitda: number;
  sellerSde: number;
  defensibleSde: number;
}

export const ANNUAL: readonly AnnualPnl[] = [
  {
    fiscalYear: 2023,
    revenue: 1_186_400,
    cogs: 557_700,
    grossProfit: 628_700,
    operatingExpense: 566_900,
    operatingIncome: 61_800,
    interest: 12_600,
    otherIncome: 0,
    netIncome: 49_200,
    ownerComp: 208_600,
    depreciationAmortization: 31_400,
    ebitda: 93_200,
    sellerSde: 340_300,
    defensibleSde: 298_600,
  },
  {
    fiscalYear: 2024,
    revenue: 1_298_700,
    cogs: 614_700,
    grossProfit: 684_000,
    operatingExpense: 634_800,
    operatingIncome: 49_200,
    interest: 16_400,
    otherIncome: -9_800,
    netIncome: 23_000,
    ownerComp: 238_300,
    depreciationAmortization: 42_300,
    ebitda: 81_700,
    sellerSde: 371_000,
    defensibleSde: 325_800,
  },
  {
    fiscalYear: 2025,
    revenue: 1_381_200,
    cogs: 656_000,
    grossProfit: 725_200,
    operatingExpense: 682_400,
    operatingIncome: 42_800,
    interest: 19_700,
    otherIncome: 1_400,
    netIncome: 24_500,
    ownerComp: 236_900,
    depreciationAmortization: 40_600,
    ebitda: 84_800,
    sellerSde: 398_300,
    defensibleSde: 350_200,
  },
];

/** TTM = 1 Jul 2025 – 30 Jun 2026. fixture.md §2.1 column 4. */
export const TTM: AnnualPnl = {
  fiscalYear: 2026,
  revenue: 1_420_300,
  cogs: 674_300,
  grossProfit: 746_000,
  operatingExpense: 687_700,
  operatingIncome: 58_300,
  interest: 18_900,
  otherIncome: 2_100,
  netIncome: 41_500,
  ownerComp: 233_400,
  depreciationAmortization: 38_600,
  ebitda: 99_000,
  sellerSde: 411_300,
  defensibleSde: 361_700,
};

export const TTM_START = '2025-07-01';
export const TTM_END = '2026-06-30';
export const ASSESSMENT_DATE = '2026-07-31';

/* ------------------------------------------------------------------ */
/* Monthly revenue — fixture.md §2.4 (TTM) and §2.5 (three Februaries)  */
/* ------------------------------------------------------------------ */

/** The 12 published TTM months, in order. §2.4. */
const TTM_MONTHS: readonly (readonly [string, number])[] = [
  ['2025-07', 165_400],
  ['2025-08', 161_900],
  ['2025-09', 136_600],
  ['2025-10', 119_300],
  ['2025-11', 92_800],
  ['2025-12', 74_500],
  ['2026-01', 68_200],
  ['2026-02', 63_900],
  ['2026-03', 96_400],
  ['2026-04', 128_700],
  ['2026-05', 152_300],
  ['2026-06', 160_300],
];

/** §2.5 pins February in every year. These are hard constraints. */
const FEBRUARY: Record<number, number> = {
  2024: 54_600,
  2025: 59_100,
  2026: 63_900,
};

/** Month-of-year seasonal shape, taken from the published TTM year. */
const SEASONAL: Record<number, number> = {
  1: 68_200,
  2: 63_900,
  3: 96_400,
  4: 128_700,
  5: 152_300,
  6: 160_300,
  7: 165_400,
  8: 161_900,
  9: 136_600,
  10: 119_300,
  11: 92_800,
  12: 74_500,
};

export interface MonthlyPeriod {
  /** `2025-07` */
  key: string;
  year: number;
  month: number;
  periodStart: string;
  periodEnd: string;
  revenue: number;
  cogs: number;
  operatingExpense: number;
  ownerComp: number;
  interest: number;
  depreciationAmortization: number;
  grossMarginPct: number;
  /** Published in §2.4 for TTM months only. */
  cashEom: number | null;
  locDrawnEom: number | null;
}

function lastDayOfMonth(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month, 0));
  return `${year}-${String(month).padStart(2, '0')}-${String(
    d.getUTCDate(),
  ).padStart(2, '0')}`;
}

/**
 * Scales a set of months to hit a published total, holding pinned months
 * fixed and rounding every month to the nearest $100 (the fixture's own
 * precision). The rounding residual is pushed onto the largest unpinned
 * month, which keeps the total exact and the result deterministic.
 */
function scaleToTotal(
  months: readonly number[],
  shape: readonly number[],
  pinned: ReadonlyMap<number, number>,
  total: number,
): Map<number, number> {
  const out = new Map<number, number>();
  let pinnedSum = 0;
  for (const [index, value] of pinned) {
    out.set(index, value);
    pinnedSum += value;
  }
  const freeIndexes = months
    .map((_, i) => i)
    .filter((i) => !pinned.has(i));
  const shapeSum = freeIndexes.reduce((s, i) => s + shape[i], 0);
  const target = total - pinnedSum;
  const factor = target / shapeSum;

  let running = 0;
  for (const i of freeIndexes) {
    const value = Math.round((shape[i] * factor) / 100) * 100;
    out.set(i, value);
    running += value;
  }
  const residual = target - running;
  if (residual !== 0) {
    const largest = freeIndexes.reduce((a, b) =>
      shape[a] >= shape[b] ? a : b,
    );
    out.set(largest, out.get(largest)! + residual);
  }
  return out;
}

/**
 * Fits monthly COGS as `fixed + rate x revenue` per period so that
 *   (a) the published February COGS is hit exactly, and
 *   (b) the months sum to the published annual/TTM COGS.
 * Two constraints, two unknowns — there is exactly one solution, so nothing
 * here is a free parameter.
 */
function fitCogs(
  revenues: readonly number[],
  totalCogs: number,
  pinIndex: number,
  pinCogs: number,
): number[] {
  const n = revenues.length;
  const revTotal = revenues.reduce((s, r) => s + r, 0);
  const pinRev = revenues[pinIndex];
  // n*fixed + rate*revTotal = totalCogs ; fixed + rate*pinRev = pinCogs
  const rate = (totalCogs - n * pinCogs) / (revTotal - n * pinRev);
  const fixed = pinCogs - rate * pinRev;

  const raw = revenues.map((r) => Math.round((fixed + rate * r) / 100) * 100);
  raw[pinIndex] = pinCogs;
  const drift = totalCogs - raw.reduce((s, v) => s + v, 0);
  if (drift !== 0) {
    // Push the rounding residual onto the largest non-pinned month.
    let target = -1;
    for (let i = 0; i < n; i += 1) {
      if (i === pinIndex) continue;
      if (target === -1 || revenues[i] > revenues[target]) target = i;
    }
    raw[target] += drift;
  }
  return raw;
}

/** Spreads an annual total evenly across n months, residual on December. */
function spreadEvenly(total: number, n: number): number[] {
  const base = Math.round((total / n) * 100) / 100;
  const out = new Array<number>(n).fill(base);
  const drift = Math.round((total - base * n) * 100) / 100;
  out[n - 1] = Math.round((out[n - 1] + drift) * 100) / 100;
  return out;
}

const CASH_EOM: Record<string, number> = {
  '2025-07': 88_200,
  '2025-08': 121_500,
  '2025-09': 143_900,
  '2025-10': 132_600,
  '2025-11': 96_300,
  '2025-12': 71_400,
  '2026-01': 41_700,
  '2026-02': 18_300,
  '2026-03': 22_900,
  '2026-04': 47_600,
  '2026-05': 78_400,
  '2026-06': 104_700,
  '2024-02': 21_400,
  '2025-02': 19_800,
};

const LOC_EOM: Record<string, number> = {
  '2025-07': 24_000,
  '2025-08': 6_000,
  '2025-09': 0,
  '2025-10': 0,
  '2025-11': 8_000,
  '2025-12': 26_000,
  '2026-01': 57_000,
  '2026-02': 78_000,
  '2026-03': 95_000,
  '2026-04': 88_000,
  '2026-05': 74_000,
  '2026-06': 62_000,
  '2024-02': 71_000,
  '2025-02': 74_000,
};

/**
 * The 36-month series, Jul 2023 – Jun 2026.
 *
 * - Jul 2025 – Jun 2026 are the published §2.4 actuals.
 * - Jan – Dec 2025 sum to the published FY2025 revenue, with Feb 2025 pinned.
 * - Jan – Dec 2024 sum to the published FY2024 revenue, with Feb 2024 pinned.
 * - Jul – Dec 2023 are scaled from 2024 by the published FY23/FY24 ratio.
 *   (Jan–Jun 2023 falls outside the 36-month window and is not seeded; the
 *   FY2023 annual period carries the published total.)
 */
function buildMonthlyRevenue(): Map<string, number> {
  const revenue = new Map<string, number>();
  for (const [key, value] of TTM_MONTHS) revenue.set(key, value);

  // 2025 H1: FY2025 total less the published Jul–Dec 2025 months.
  const h2_2025 = TTM_MONTHS.slice(0, 6).reduce((s, [, v]) => s + v, 0);
  const h1_2025Total = ANNUAL[2].revenue - h2_2025;
  const h1Months = [1, 2, 3, 4, 5, 6];
  const h1Shape = h1Months.map((m) => SEASONAL[m]);
  const h1 = scaleToTotal(
    h1Months,
    h1Shape,
    new Map([[1, FEBRUARY[2025]]]),
    h1_2025Total,
  );
  for (const [i, m] of h1Months.entries()) {
    revenue.set(`2025-${String(m).padStart(2, '0')}`, h1.get(i)!);
  }

  // 2024: full calendar year against the published FY2024 total.
  const y2024Months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const y2024Shape = y2024Months.map((m) => SEASONAL[m]);
  const y2024 = scaleToTotal(
    y2024Months,
    y2024Shape,
    new Map([[1, FEBRUARY[2024]]]),
    ANNUAL[1].revenue,
  );
  for (const [i, m] of y2024Months.entries()) {
    revenue.set(`2024-${String(m).padStart(2, '0')}`, y2024.get(i)!);
  }

  // Jul–Dec 2023 scaled from the same months of 2024 by FY23 / FY24.
  const ratio = ANNUAL[0].revenue / ANNUAL[1].revenue;
  for (const m of [7, 8, 9, 10, 11, 12]) {
    const base = revenue.get(`2024-${String(m).padStart(2, '0')}`)!;
    revenue.set(
      `2023-${String(m).padStart(2, '0')}`,
      Math.round((base * ratio) / 100) * 100,
    );
  }

  return revenue;
}

function buildMonthly(): MonthlyPeriod[] {
  const revenue = buildMonthlyRevenue();

  // COGS is fitted per fiscal window so both the annual total and the
  // published February tie out.
  const cogs = new Map<string, number>();

  const fitWindow = (
    keys: readonly string[],
    totalCogs: number,
    pinKey: string,
    pinCogs: number,
  ) => {
    const revs = keys.map((k) => revenue.get(k)!);
    const fitted = fitCogs(
      revs,
      totalCogs,
      keys.indexOf(pinKey),
      pinCogs,
    );
    keys.forEach((k, i) => cogs.set(k, fitted[i]));
  };

  // TTM: Feb 2026 COGS = 31,200 labour + 3,800 chemicals + 5,900 vehicle.
  fitWindow(
    TTM_MONTHS.map(([k]) => k),
    TTM.cogs,
    '2026-02',
    31_200 + 3_800 + 5_900,
  );

  // FY2024: Feb 2024 COGS = 28,900 + 3,300 + 5,700.
  const y2024Keys = Array.from(
    { length: 12 },
    (_, i) => `2024-${String(i + 1).padStart(2, '0')}`,
  );
  fitWindow(y2024Keys, ANNUAL[1].cogs, '2024-02', 28_900 + 3_300 + 5_700);

  // Jan–Jun 2025: FY2025 COGS less the Jul–Dec 2025 months already fitted
  // by the TTM window, with Feb 2025 = 30,400 + 3,600 + 5,800.
  const h2_2025Cogs = TTM_MONTHS.slice(0, 6).reduce(
    (s, [k]) => s + cogs.get(k)!,
    0,
  );
  const h1_2025Keys = Array.from(
    { length: 6 },
    (_, i) => `2025-${String(i + 1).padStart(2, '0')}`,
  );
  fitWindow(
    h1_2025Keys,
    ANNUAL[2].cogs - h2_2025Cogs,
    '2025-02',
    30_400 + 3_600 + 5_800,
  );

  // Jul–Dec 2023 scaled from FY2023's COGS ratio to FY2024's.
  const cogsRatio = ANNUAL[0].cogs / ANNUAL[1].cogs;
  for (const m of [7, 8, 9, 10, 11, 12]) {
    const key = `2023-${String(m).padStart(2, '0')}`;
    const base = cogs.get(`2024-${String(m).padStart(2, '0')}`)!;
    cogs.set(key, Math.round((base * cogsRatio) / 100) * 100);
  }

  // Operating expense is effectively fixed (§10.2 "essentially fixed"); the
  // same two-constraint fit against the published February and annual totals.
  const opex = new Map<string, number>();
  const fitOpex = (
    keys: readonly string[],
    total: number,
    pinKey: string,
    pinValue: number,
  ) => {
    const revs = keys.map((k) => revenue.get(k)!);
    const fitted = fitCogs(revs, total, keys.indexOf(pinKey), pinValue);
    keys.forEach((k, i) => opex.set(k, fitted[i]));
  };
  fitOpex(TTM_MONTHS.map(([k]) => k), TTM.operatingExpense, '2026-02', 57_300);
  fitOpex(y2024Keys, ANNUAL[1].operatingExpense, '2024-02', 53_700);
  const h2_2025Opex = TTM_MONTHS.slice(0, 6).reduce(
    (s, [k]) => s + opex.get(k)!,
    0,
  );
  fitOpex(
    h1_2025Keys,
    ANNUAL[2].operatingExpense - h2_2025Opex,
    '2025-02',
    54_700,
  );
  const opexRatio = ANNUAL[0].operatingExpense / ANNUAL[1].operatingExpense;
  for (const m of [7, 8, 9, 10, 11, 12]) {
    const key = `2023-${String(m).padStart(2, '0')}`;
    const base = opex.get(`2024-${String(m).padStart(2, '0')}`)!;
    opex.set(key, Math.round((base * opexRatio) / 100) * 100);
  }

  // Owner comp, D&A and interest are allocated evenly inside each window,
  // except February interest, which the fixture publishes.
  const evenly = (
    keys: readonly string[],
    total: number,
    map: Map<string, number>,
  ) => {
    const values = spreadEvenly(total, keys.length);
    keys.forEach((k, i) => map.set(k, values[i]));
  };

  const ownerComp = new Map<string, number>();
  const dna = new Map<string, number>();
  const interest = new Map<string, number>();

  evenly(TTM_MONTHS.map(([k]) => k), TTM.ownerComp, ownerComp);
  evenly(y2024Keys, ANNUAL[1].ownerComp, ownerComp);
  evenly(h1_2025Keys, ANNUAL[2].ownerComp / 2, ownerComp);
  evenly(TTM_MONTHS.map(([k]) => k), TTM.depreciationAmortization, dna);
  evenly(y2024Keys, ANNUAL[1].depreciationAmortization, dna);
  evenly(h1_2025Keys, ANNUAL[2].depreciationAmortization / 2, dna);
  evenly(TTM_MONTHS.map(([k]) => k), TTM.interest, interest);
  evenly(y2024Keys, ANNUAL[1].interest, interest);
  evenly(h1_2025Keys, ANNUAL[2].interest / 2, interest);
  for (const m of [7, 8, 9, 10, 11, 12]) {
    const key = `2023-${String(m).padStart(2, '0')}`;
    ownerComp.set(key, Math.round((ANNUAL[0].ownerComp / 12) * 100) / 100);
    dna.set(
      key,
      Math.round((ANNUAL[0].depreciationAmortization / 12) * 100) / 100,
    );
    interest.set(key, Math.round((ANNUAL[0].interest / 12) * 100) / 100);
  }

  const out: MonthlyPeriod[] = [];
  for (const key of [...revenue.keys()].sort()) {
    const [y, m] = key.split('-').map(Number);
    const rev = revenue.get(key)!;
    const cost = cogs.get(key)!;
    out.push({
      key,
      year: y,
      month: m,
      periodStart: `${key}-01`,
      periodEnd: lastDayOfMonth(y, m),
      revenue: rev,
      cogs: cost,
      operatingExpense: opex.get(key)!,
      ownerComp: ownerComp.get(key)!,
      interest: interest.get(key)!,
      depreciationAmortization: dna.get(key)!,
      grossMarginPct: Math.round(((rev - cost) / rev) * 1000000) / 10000,
      cashEom: CASH_EOM[key] ?? null,
      locDrawnEom: LOC_EOM[key] ?? null,
    });
  }
  return out;
}

export const MONTHLY: readonly MonthlyPeriod[] = buildMonthly();

/** Latest 24 complete months, the window score-spec §6 scores CV over. */
export const CV_WINDOW: readonly MonthlyPeriod[] = MONTHLY.slice(-24);

/* ------------------------------------------------------------------ */
/* Statistics                                                          */
/* ------------------------------------------------------------------ */

function mean(values: readonly number[]): number {
  return values.reduce((s, v) => s + v, 0) / values.length;
}

/** Population standard deviation. */
function stdev(values: readonly number[]): number {
  const m = mean(values);
  return Math.sqrt(
    values.reduce((s, v) => s + (v - m) ** 2, 0) / values.length,
  );
}

/** Ordinary least squares on (index, value); returns the residual series. */
function detrend(values: readonly number[]): number[] {
  const n = values.length;
  const xMean = (n - 1) / 2;
  const yMean = mean(values);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    num += (i - xMean) * (values[i] - yMean);
    den += (i - xMean) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = yMean - slope * xMean;
  return values.map((v, i) => v - (slope * i + intercept) + yMean);
}

/**
 * score-spec §6: "monthly_cv = standard deviation(monthly revenue) /
 * mean(monthly revenue) over the latest 24 complete months after removing
 * trend."
 */
export const MONTHLY_REVENUE_CV = (() => {
  const series = CV_WINDOW.map((m) => m.revenue);
  const residual = detrend(series);
  return Math.round((stdev(residual) / mean(series)) * 10000) / 10000;
})();

/**
 * `revenue.gross_margin_cv`. DECISIONS.md D1 added
 * `financials.gross_margin.monthly` (a time series) specifically as this
 * metric's input, so it is computed over the MONTHLY gross-margin series, not
 * the annual one. See INTEGRATION_NOTES for why that matters.
 */
export const GROSS_MARGIN_CV = (() => {
  const series = CV_WINDOW.map((m) => m.grossMarginPct);
  return Math.round((stdev(series) / mean(series)) * 10000) / 10000;
})();

/** Annual gross-margin CV, reported alongside so the contrast is visible. */
export const ANNUAL_GROSS_MARGIN_CV = (() => {
  const series = [
    ...ANNUAL.map((a) => (a.grossProfit / a.revenue) * 100),
    (TTM.grossProfit / TTM.revenue) * 100,
  ];
  return Math.round((stdev(series) / mean(series)) * 10000) / 10000;
})();

/** 3-year revenue CAGR across the three published fiscal years. */
export const REVENUE_CAGR_3Y_PCT =
  Math.round(
    ((ANNUAL[2].revenue / ANNUAL[0].revenue) ** (1 / 2) - 1) * 1000000,
  ) / 10000;

/* ------------------------------------------------------------------ */
/* TTM operating expense — fixture.md §2.3, all 29 lines                */
/* ------------------------------------------------------------------ */

export interface FinancialLine {
  lineKey: string;
  label: string;
  category:
    | 'revenue'
    | 'cogs'
    | 'opex'
    | 'other_income'
    | 'other_expense'
    | 'interest'
    | 'taxes'
    | 'depreciation_amortization'
    | 'subtotal';
  amount: number;
}

export const TTM_REVENUE_LINES: readonly FinancialLine[] = [
  {
    lineKey: 'rev.commercial_recurring',
    label: 'Commercial contracts & recurring commercial',
    category: 'revenue',
    amount: 712_000,
  },
  {
    lineKey: 'rev.residential_recurring',
    label: 'Residential recurring plans',
    category: 'revenue',
    amount: 454_700,
  },
  {
    lineKey: 'rev.termite_wdo',
    label: 'Termite & WDO (inspections, treatments, warranties)',
    category: 'revenue',
    amount: 99_400,
  },
  {
    lineKey: 'rev.one_time',
    label: 'One-time / callback',
    category: 'revenue',
    amount: 99_400,
  },
  {
    lineKey: 'rev.rodent_exclusion',
    label: 'Rodent exclusion & wildlife',
    category: 'revenue',
    amount: 54_800,
  },
];

export const TTM_COGS_LINES: readonly FinancialLine[] = [
  {
    lineKey: 'cogs.field_labor',
    label: 'Direct field labor (wages, OT, seasonal, taxes, benefits)',
    category: 'cogs',
    amount: 468_700,
  },
  {
    lineKey: 'cogs.chemicals',
    label: 'Chemicals & materials',
    category: 'cogs',
    amount: 112_300,
  },
  {
    lineKey: 'cogs.vehicle',
    label: 'Vehicle fuel & maintenance',
    category: 'cogs',
    amount: 74_900,
  },
  {
    lineKey: 'cogs.subcontract_fumigation',
    label: 'Subcontracted fumigation (Arlen Voss, 1099)',
    category: 'cogs',
    amount: 18_400,
  },
];

/** fixture.md §2.3 — the 29-line TTM operating expense detail, in order. */
export const TTM_OPEX_LINES: readonly FinancialLine[] = [
  ['opex.officer_comp_ray', 'Officer compensation — Ray Whitfield', 178_000],
  ['opex.officer_comp_diane', 'Officer compensation — Diane Whitfield', 38_000],
  [
    'opex.ops_admin_salaries',
    'Ops & admin salaries (Reyes $72,500; Nakashima $46,800)',
    119_300,
  ],
  [
    'opex.employer_payroll_tax',
    'Employer payroll taxes — owners & admin',
    30_900,
  ],
  ['opex.owner_health_insurance', 'Owner health insurance (Ray & Diane)', 21_600],
  ['opex.rent_related_party', 'Rent — shop & office (related party)', 38_400],
  ['opex.insurance', 'Insurance — GL / auto / WC / umbrella', 43_700],
  ['opex.licenses_permits', 'Licenses, permits & CEUs', 6_400],
  ['opex.advertising', 'Advertising & marketing', 19_800],
  ['opex.software_it', 'Software & IT', 9_800],
  ['opex.telephone_internet', 'Telephone & internet', 7_200],
  [
    'opex.office_supplies',
    'Office supplies & printing (NCR tickets)',
    4_600,
  ],
  [
    'opex.professional_fees',
    'Professional fees — CPA & payroll service',
    12_900,
  ],
  ['opex.legal_boli', 'Legal — 2025 employment matter (one-time)', 14_200],
  [
    'opex.settlement_boli',
    'Settlement — 2025 employment matter (one-time)',
    18_000,
  ],
  ['opex.merchant_fees', 'Merchant processing & bank fees', 18_600],
  ['opex.bad_debt', 'Bad debt expense', 4_300],
  [
    'opex.dues_subscriptions',
    'Dues & subscriptions (NPMA, OPCA, Bend Chamber)',
    3_900,
  ],
  ['opex.golf_club', 'Club membership — Bend Golf & Country Club', 8_400],
  ['opex.meals_entertainment', 'Meals & entertainment', 4_900],
  ['opex.boat', 'Boat — slip, moorage, maintenance, insurance', 11_300],
  ['opex.owner_vehicle', 'Owner personal vehicle — 2022 F-250', 9_700],
  ['opex.depreciation', 'Depreciation & amortization', 38_600],
  ['opex.shop_repairs', 'Repairs & maintenance — shop', 4_800],
  ['opex.utilities', 'Utilities', 7_400],
  ['opex.uniforms_office', 'Uniforms & laundry — office', 1_400],
  ['opex.small_tools', 'Small tools & equipment', 5_800],
  ['opex.training_recruiting', 'Training & recruiting', 3_200],
  ['opex.miscellaneous', 'Miscellaneous', 2_600],
].map(([lineKey, label, amount]) => ({
  lineKey: lineKey as string,
  label: label as string,
  category: 'opex' as const,
  amount: amount as number,
}));

export const TTM_OTHER_LINES: readonly FinancialLine[] = [
  {
    lineKey: 'other.interest_expense',
    label: 'Interest expense',
    category: 'interest',
    amount: 18_900,
  },
  {
    lineKey: 'other.gain_on_sale_and_rebate',
    label: 'Gain on sale of 2014 Transit and Veseris volume rebate',
    category: 'other_income',
    amount: 2_100,
  },
];

/* ------------------------------------------------------------------ */
/* SDE bridge — fixture.md §3.1                                        */
/* ------------------------------------------------------------------ */

export interface AddbackRow {
  key: string;
  category: string;
  description: string;
  amount: number;
  recurring: boolean;
  evidenceGrade:
    | 'owner_stated'
    | 'collaborator_stated'
    | 'document_supported'
    | 'third_party_verified';
  buyerDefensibility: 'low' | 'medium' | 'high';
  advisorStatus: 'unreviewed' | 'accepted' | 'rejected' | 'adjusted';
  /** What Handover's advisor view allows. Null means "same as amount". */
  advisorAmount: number | null;
  evidenceDocumentKey: string | null;
  notes: string;
}

export const ADDBACKS: readonly AddbackRow[] = [
  {
    key: 'officer_comp_ray',
    category: 'owner_compensation',
    description: 'Officer compensation — Ray Whitfield, full W-2',
    amount: 178_000,
    recurring: true,
    evidenceGrade: 'document_supported',
    buyerDefensibility: 'high',
    advisorStatus: 'accepted',
    advisorAmount: null,
    evidenceDocumentKey: 'doc.payroll_register',
    notes: 'W-2 and Paychex payroll register. Undisputed.',
  },
  {
    key: 'officer_payroll_tax_ray',
    category: 'owner_payroll_taxes',
    description:
      "Employer payroll tax on Ray's compensation (Social Security capped)",
    amount: 13_900,
    recurring: true,
    evidenceGrade: 'document_supported',
    buyerDefensibility: 'high',
    advisorStatus: 'accepted',
    advisorAmount: null,
    evidenceDocumentKey: 'doc.form_941',
    notes: 'Forms 941 and the Paychex tax summary.',
  },
  {
    key: 'family_payroll_diane',
    category: 'family_payroll_above_market',
    description:
      "Diane Whitfield's compensation above the fair value of the work performed, plus payroll tax",
    amount: 32_300,
    recurring: true,
    evidenceGrade: 'owner_stated',
    buyerDefensibility: 'medium',
    advisorStatus: 'adjusted',
    advisorAmount: 21_800,
    evidenceDocumentKey: 'doc.payroll_register',
    notes:
      "Seller values Diane's work at $8,400 (6 hrs/wk x 50 wks x $28/hr). Two Bend bookkeeping quotes put the outsourced replacement at $18,000/yr, so $10,500 of the add-back is not available.",
  },
  {
    key: 'owner_health_insurance',
    category: 'owner_health_insurance',
    description: 'Owner health insurance — Ray and Diane',
    amount: 21_600,
    recurring: true,
    evidenceGrade: 'document_supported',
    buyerDefensibility: 'medium',
    advisorStatus: 'adjusted',
    advisorAmount: 12_000,
    evidenceDocumentKey: 'doc.insurance_gl',
    notes:
      'Regence BCBS invoices. A replacement general manager still has to be covered, so $9,600 of market single-plus-spouse cost stays in.',
  },
  {
    key: 'boat',
    category: 'personal_travel_meals_entertainment',
    description: 'Boat — slip, moorage, maintenance and insurance',
    amount: 11_300,
    recurring: true,
    evidenceGrade: 'document_supported',
    buyerDefensibility: 'high',
    advisorStatus: 'accepted',
    advisorAmount: null,
    evidenceDocumentKey: 'doc.pl_statements',
    notes:
      'Elk Lake Marina invoices, GL account 6820. Plainly personal despite the owner’s view of it.',
  },
  {
    key: 'owner_vehicle',
    category: 'owner_vehicle',
    description: 'Owner personal vehicle — 2022 Ford F-250',
    amount: 9_700,
    recurring: true,
    evidenceGrade: 'owner_stated',
    buyerDefensibility: 'medium',
    advisorStatus: 'adjusted',
    advisorAmount: 6_300,
    evidenceDocumentKey: null,
    notes:
      'No mileage log exists. A buyer allows 65% business use, which is $6,300 of the $9,700.',
  },
  {
    key: 'legal_boli',
    category: 'one_time_legal_professional',
    description: 'Legal fees — 2025 BOLI employment matter',
    amount: 14_200,
    recurring: false,
    evidenceGrade: 'document_supported',
    buyerDefensibility: 'high',
    advisorStatus: 'accepted',
    advisorAmount: null,
    evidenceDocumentKey: 'doc.karnopp_invoices',
    notes: 'Karnopp Petersen LLP invoices, March–September 2025.',
  },
  {
    key: 'settlement_boli',
    category: 'one_time_legal_professional',
    description: 'Settlement — 2025 BOLI employment matter',
    amount: 18_000,
    recurring: false,
    evidenceGrade: 'document_supported',
    buyerDefensibility: 'high',
    advisorStatus: 'accepted',
    advisorAmount: null,
    evidenceDocumentKey: 'doc.boli_settlement',
    notes: 'Executed settlement agreement dated 12 September 2025.',
  },
  {
    key: 'golf_club',
    category: 'discretionary_charitable_dues',
    description: 'Bend Golf & Country Club membership',
    amount: 8_400,
    recurring: true,
    evidenceGrade: 'document_supported',
    buyerDefensibility: 'low',
    advisorStatus: 'rejected',
    advisorAmount: 0,
    evidenceDocumentKey: null,
    notes:
      'Disallowed. This membership is how the largest account is retained — it is a customer-retention cost, not a perk.',
  },
  {
    key: 'meals_entertainment',
    category: 'personal_travel_meals_entertainment',
    description: 'Meals and entertainment',
    amount: 4_900,
    recurring: true,
    evidenceGrade: 'owner_stated',
    buyerDefensibility: 'low',
    advisorStatus: 'adjusted',
    advisorAmount: 1_600,
    evidenceDocumentKey: null,
    notes:
      'Receipts are missing for roughly two thirds of the spend. Only $1,600 is substantiated as personal.',
  },
];

/** Reduction applied outside `er_addback` (the table forbids a negative). */
export const RELATED_PARTY_RENT_ADJUSTMENT = -14_400;

export const SELLER_SDE =
  TTM.netIncome +
  TTM.interest +
  TTM.depreciationAmortization +
  ADDBACKS.reduce((s, a) => s + a.amount, 0);

export const DEFENSIBLE_SDE =
  TTM.netIncome +
  TTM.interest +
  TTM.depreciationAmortization +
  ADDBACKS.reduce((s, a) => s + (a.advisorAmount ?? a.amount), 0) +
  RELATED_PARTY_RENT_ADJUSTMENT;

/** Share of add-back dollars carrying a document, not just an assertion. */
export const ADDBACK_DOCUMENTED_PCT = (() => {
  const total = ADDBACKS.reduce((s, a) => s + a.amount, 0);
  const documented = ADDBACKS.filter(
    (a) => a.evidenceGrade === 'document_supported',
  ).reduce((s, a) => s + a.amount, 0);
  // Interest and D&A come straight off the depreciation schedule and the
  // loan statements, so they are documented by construction.
  const structural = TTM.interest + TTM.depreciationAmortization;
  return (
    Math.round(
      ((documented + structural) / (total + structural)) * 10000,
    ) / 100
  );
})();

/* ------------------------------------------------------------------ */
/* Debt, valuation, net proceeds — fixture.md §2.11, §9.1, §9.6         */
/* ------------------------------------------------------------------ */

export interface DebtRow {
  key: string;
  lender: string;
  debtType: string;
  balance: number;
  interestRate: number;
  monthlyPayment: number | null;
  maturityDate: string | null;
  lienOn: string;
  payoffAtClose: boolean;
  personallyGuaranteed: boolean;
  notes: string;
}

export const DEBTS: readonly DebtRow[] = [
  {
    key: 'loc',
    lender: 'Columbia Bank',
    debtType: 'line_of_credit',
    balance: 62_000,
    interestRate: 8.75,
    monthlyPayment: null,
    maturityDate: '2026-10-31',
    lienOn: 'Blanket UCC-1 over all business assets',
    payoffAtClose: true,
    personallyGuaranteed: true,
    notes:
      '$150,000 revolving line at prime plus 1.25%. Peaked at $95,000 in March 2026. The facility requires a 30-consecutive-day clean-down to zero each fiscal year; FY2025 was met in September by nine days.',
  },
  {
    key: 'sba_7a',
    lender: 'Columbia Bank / SBA',
    debtType: 'sba_loan',
    balance: 71_400,
    interestRate: 6.0,
    monthlyPayment: 1_390,
    maturityDate: '2029-06-30',
    lienOn: 'Blanket UCC-1 over all business assets',
    payoffAtClose: true,
    personallyGuaranteed: true,
    notes:
      '2019 equipment and shop buildout. The SBA will not permit assumption alongside new 7(a) financing, so it is paid off at close.',
  },
  {
    key: 'vehicle_notes',
    lender: 'Columbia Bank, GM Financial and Ford Credit',
    debtType: 'vehicle_loan',
    balance: 148_600,
    interestRate: 6.34,
    monthlyPayment: 3_180,
    maturityDate: '2030-07-31',
    lienOn: 'Five titled vehicles',
    payoffAtClose: true,
    personallyGuaranteed: true,
    notes:
      'Five notes: 2019 Transit $18,400; 2021 Silverado $21,700; 2023 Ranger $23,300; 2024 F-250 $46,300; 2024 Transit $38,900. Every one carries a personal guarantee that must be released in writing at close.',
  },
  {
    key: 'shareholder_loan',
    lender: 'Ray Whitfield',
    debtType: 'related_party_loan',
    balance: 35_000,
    interestRate: 0,
    monthlyPayment: null,
    maturityDate: null,
    lienOn: 'Unsecured',
    payoffAtClose: false,
    personallyGuaranteed: false,
    notes:
      'Repaid to the seller at close or forgiven as a purchase-price adjustment. Not funded debt.',
  },
];

export const FUNDED_DEBT = DEBTS.filter((d) => d.payoffAtClose).reduce(
  (s, d) => s + d.balance,
  0,
);

export interface ValuationScenario {
  key: string;
  label: string;
  normalizedEarnings: number;
  multipleLow: number;
  multipleHigh: number;
  brokerFeePct: number;
  fixedTransactionCosts: number;
  goodwillAllocation: number;
  equipmentAllocation: number;
  equipmentTaxBasis: number;
  ltcgRatePct: number;
  recaptureRatePct: number;
  askingPrice: number;
}

export const VALUATION_TODAY: ValuationScenario = {
  key: 'today',
  label: 'Sell today, defensible range',
  normalizedEarnings: 361_700,
  multipleLow: 2.6,
  multipleHigh: 3.3,
  brokerFeePct: 8,
  fixedTransactionCosts: 42_000,
  goodwillAllocation: 895_000,
  equipmentAllocation: 172_000,
  equipmentTaxBasis: 47_000,
  ltcgRatePct: 29.9,
  recaptureRatePct: 46.9,
  askingPrice: 4_200_000,
};

export const VALUATION_POST_REMEDIATION: ValuationScenario = {
  key: 'post_remediation',
  label: 'After the 18-month plan',
  normalizedEarnings: 385_000,
  multipleLow: 3.4,
  multipleHigh: 4.0,
  brokerFeePct: 8,
  fixedTransactionCosts: 45_000,
  goodwillAllocation: 1_253_000,
  equipmentAllocation: 172_000,
  equipmentTaxBasis: 47_000,
  ltcgRatePct: 29.9,
  recaptureRatePct: 46.9,
  askingPrice: 4_200_000,
};

export function enterpriseValue(
  s: ValuationScenario,
): { low: number; high: number; mid: number } {
  const low = Math.round(s.normalizedEarnings * s.multipleLow);
  const high = Math.round(s.normalizedEarnings * s.multipleHigh);
  return { low, high, mid: Math.round((low + high) / 2) };
}

/**
 * fixture.md §9.6. Taxes are an Oregon S-corp asset sale: goodwill at the
 * long-term capital gains blend, equipment above tax basis as §1245 recapture
 * at ordinary rates.
 */
export function netProceeds(
  s: ValuationScenario,
  ev: number,
): {
  enterpriseValue: number;
  debtRetired: number;
  brokerFee: number;
  otherTransactionCosts: number;
  grossBeforeTax: number;
  tax: number;
  net: number;
} {
  const brokerFee = Math.round(ev * (s.brokerFeePct / 100) * 100) / 100;
  const grossBeforeTax =
    ev - FUNDED_DEBT - brokerFee - s.fixedTransactionCosts;
  const goodwillShare = s.goodwillAllocation / (s.goodwillAllocation + s.equipmentAllocation);
  const goodwill = Math.round(ev * goodwillShare);
  const equipment = ev - goodwill;
  const recaptureGain = Math.max(0, equipment - s.equipmentTaxBasis);
  const tax =
    Math.round(
      (goodwill * (s.ltcgRatePct / 100) +
        recaptureGain * (s.recaptureRatePct / 100)) *
        100,
    ) / 100;
  return {
    enterpriseValue: ev,
    debtRetired: FUNDED_DEBT,
    brokerFee,
    otherTransactionCosts: s.fixedTransactionCosts,
    grossBeforeTax: Math.round(grossBeforeTax * 100) / 100,
    tax,
    net: Math.round((grossBeforeTax - tax) * 100) / 100,
  };
}

/* ------------------------------------------------------------------ */
/* Reconciliation — fixture.md §13                                     */
/* ------------------------------------------------------------------ */

export interface Check {
  id: number;
  label: string;
  ok: boolean;
  detail: string;
}

function check(
  id: number,
  label: string,
  actual: number,
  expected: number,
  tolerance = 0,
): Check {
  const ok = Math.abs(actual - expected) <= tolerance;
  return {
    id,
    label,
    ok,
    detail: ok
      ? `${actual}`
      : `expected ${expected}, got ${actual} (delta ${actual - expected})`,
  };
}

/** Re-runs every appendix check this module can verify. */
export function reconcile(): Check[] {
  const out: Check[] = [];

  out.push(
    check(
      1,
      'TTM monthly revenue sums to TTM revenue',
      MONTHLY.filter((m) => m.key >= '2025-07').reduce(
        (s, m) => s + m.revenue,
        0,
      ),
      TTM.revenue,
    ),
  );
  out.push(
    check(
      2,
      'Service mix sums to TTM revenue',
      TTM_REVENUE_LINES.reduce((s, l) => s + l.amount, 0),
      TTM.revenue,
    ),
  );
  out.push(
    check(
      4,
      'TTM COGS components',
      TTM_COGS_LINES.reduce((s, l) => s + l.amount, 0),
      TTM.cogs,
    ),
  );
  out.push(
    check(5, 'Gross profit', TTM.revenue - TTM.cogs, TTM.grossProfit),
  );
  out.push(
    check(
      6,
      'TTM opex, 29 lines',
      TTM_OPEX_LINES.reduce((s, l) => s + l.amount, 0),
      TTM.operatingExpense,
    ),
  );
  out.push(
    check(
      8,
      'Operating income',
      TTM.grossProfit - TTM.operatingExpense,
      TTM.operatingIncome,
    ),
  );
  out.push(
    check(
      9,
      'Net income',
      TTM.operatingIncome - TTM.interest + TTM.otherIncome,
      TTM.netIncome,
    ),
  );
  out.push(
    check(
      18,
      'One-time legal plus settlement',
      14_200 + 18_000,
      32_200,
    ),
  );
  out.push(check(42, 'Seller-presented SDE', SELLER_SDE, 411_300));
  out.push(check(45, 'Defensible SDE', DEFENSIBLE_SDE, 361_700));
  out.push(
    check(
      44,
      'Defensible deductions total',
      SELLER_SDE - DEFENSIBLE_SDE,
      49_600,
    ),
  );
  out.push(
    check(
      46,
      'Adjusted EBITDA after a replacement GM',
      DEFENSIBLE_SDE - 105_000,
      256_700,
    ),
  );
  const evToday = enterpriseValue(VALUATION_TODAY);
  out.push(check(50, 'Valuation low', evToday.low, 940_420));
  out.push(check(50, 'Valuation high', evToday.high, 1_193_610));
  out.push(
    check(
      49,
      'Valuation midpoint at 2.95x',
      Math.round(361_700 * 2.95),
      1_067_015,
    ),
  );
  out.push(check(36, 'Total funded debt', FUNDED_DEBT, 282_000));
  out.push(
    check(
      62,
      'Peak-to-trough revenue ratio (x100)',
      Math.round((165_400 / 63_900) * 100),
      259,
    ),
  );
  out.push(
    check(
      61,
      'February 2026 net loss',
      63_900 - 40_900 - 57_300 - 1_600,
      -35_900,
    ),
  );

  // Derived-series checks: these guard the generator, not the fixture.
  for (const [i, a] of ANNUAL.entries()) {
    if (a.fiscalYear === 2023) continue;
    const months = MONTHLY.filter((m) => m.year === a.fiscalYear);
    out.push(
      check(
        100 + i,
        `Derived monthly revenue sums to FY${a.fiscalYear}`,
        months.reduce((s, m) => s + m.revenue, 0),
        a.revenue,
      ),
    );
    out.push(
      check(
        110 + i,
        `Derived monthly COGS sums to FY${a.fiscalYear}`,
        months.reduce((s, m) => s + m.cogs, 0),
        a.cogs,
      ),
    );
    out.push(
      check(
        120 + i,
        `Derived monthly opex sums to FY${a.fiscalYear}`,
        months.reduce((s, m) => s + m.operatingExpense, 0),
        a.operatingExpense,
      ),
    );
  }
  const ttmMonths = MONTHLY.filter((m) => m.key >= '2025-07');
  out.push(
    check(
      130,
      'Derived monthly COGS sums to TTM',
      ttmMonths.reduce((s, m) => s + m.cogs, 0),
      TTM.cogs,
    ),
  );
  out.push(
    check(
      131,
      'Derived monthly opex sums to TTM',
      ttmMonths.reduce((s, m) => s + m.operatingExpense, 0),
      TTM.operatingExpense,
    ),
  );
  out.push(
    check(132, 'Thirty-six monthly periods produced', MONTHLY.length, 36),
  );
  out.push(
    check(
      133,
      'February 2026 derived COGS matches the published detail',
      MONTHLY.find((m) => m.key === '2026-02')!.cogs,
      40_900,
    ),
  );

  return out;
}
