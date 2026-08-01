# Handover Demo Fixture — Cascade Pest Control, Inc.

> **FICTIONAL.** Every person, account, and figure in this document is invented for the Handover
> public demo. Any resemblance to a real Bend, Oregon business is coincidental.
>
> **Fixture ID:** `cascade-pest-bend-v1`
> **Assessment date:** July 31, 2026
> **Fiscal year:** Calendar
> **TTM period:** July 1, 2025 – June 30, 2026
> **Headline exit-readiness score:** **58 / 100**
> **One-line thesis:** A genuinely good route-density pest control business with 82% recurring
> revenue, wrapped around a 63-year-old man who is the license, the sales team, the pricing
> engine, and the #1 customer relationship. The business works. It does not transfer.

---

## Table of contents

1. [Business profile](#1-business-profile)
2. [Financials](#2-financials)
3. [SDE normalization](#3-sde-normalization)
4. [Customers](#4-customers)
5. [People](#5-people)
6. [Owner dependency inventory](#6-owner-dependency-inventory)
7. [Suppliers, vendors and systems](#7-suppliers-vendors-and-systems)
8. [Legal and risk](#8-legal-and-risk)
9. [Deal context](#9-deal-context)
10. [The February story](#10-the-february-story)
11. [Interview quotes — Ray Whitfield](#11-interview-quotes--ray-whitfield)
12. [Expected analysis output](#12-expected-analysis-output)
13. [Reconciliation appendix](#13-reconciliation-appendix)

---

## 1. Business profile

| Field | Value |
|---|---|
| Legal name | Cascade Pest Control, Inc. |
| DBA | Cascade Pest Control |
| Entity type | Oregon corporation, S-corp election (converted from Cascade Pest Control LLC, Jan 2009) |
| OR Secretary of State registry # | 348211-93 |
| Founded | March 2004 (Ray Whitfield, sole founder; 100% owner, no other equity holders, no options, no phantom) |
| NAICS | 561710 — Exterminating and Pest Control Services |
| SIC | 7342 |
| Address | 61 SE Glenwood Dr, Suite B, Bend, OR 97702 (4,800 sq ft shop/office, leased) |
| Website | cascadepestcontrol.com (WordPress 5.2, last content update June 2019) |
| Phone | Ooma Office VoIP, 3 lines; after-hours forwards to Ray's cell |
| TTM revenue | $1,420,300 |
| Employees | 11 W-2 (incl. Ray and Diane); 1 misclassified 1099 subcontractor |
| Fiscal year end | December 31 |
| Accountant | Hollis & Grieve CPAs, Bend — compiled financials only, **no review, no audit** |
| Bank | Columbia Bank, Bend branch (relationship banker: Anna Petrosyan) |

### 1.1 Service area

Roughly a 45-mile radius of Bend across three Central Oregon counties.

| Territory | Counties | Share of TTM revenue | Notes |
|---|---|---:|---|
| Bend / Tumalo | Deschutes | 64% | Core density; 6 of 8 routes |
| Redmond | Deschutes | 16% | Fastest-growing sub-market, 1 route, under-served |
| Sisters / Camp Sherman | Deschutes | 8% | Sisters Ranch HOA drives it |
| Sunriver / La Pine | Deschutes | 7% | Seasonal, second-home heavy |
| Prineville / Madras | Crook, Jefferson | 5% | Reached only when a truck is already east |

### 1.2 Headcount breakdown

| Function | Count | Notes |
|---|---:|---|
| Owner / President | 1 | Ray Whitfield |
| Bookkeeping (part-time) | 1 | Diane Whitfield, ~6 hrs/week |
| Operations lead | 1 | Marisol Reyes (also carries ~40% of a route) |
| Route technicians | 6 | Residential + commercial routes |
| Termite / WDO specialist | 1 | Dale Kovach |
| CSR / dispatcher | 1 | Bev Nakashima |
| **Total W-2** | **11** | |
| 1099 "subcontractor" | 1 | Arlen Voss, fumigation tent work — **misclassification risk** |

### 1.3 Service mix — TTM

| Service line | TTM revenue | % of total | Est. gross margin | Delivery |
|---|---:|---:|---:|---|
| Commercial contracts & recurring commercial | $712,000 | 50.1% | ~54% | Monthly or bi-monthly scheduled service |
| Residential recurring plans | $454,700 | 32.0% | ~50% | Quarterly / bi-monthly / annual plans |
| Termite & WDO (inspections, treatments, warranties) | $99,400 | 7.0% | ~61% | Seasonal Feb–May peak |
| One-time / callback (residential + commercial) | $99,400 | 7.0% | ~46% | Inbound phone and Google Business Profile |
| Rodent exclusion & wildlife | $54,800 | 3.9% | ~42% | Crawlspace, attic, exclusion carpentry |
| **Total** | **$1,420,300** | **100.0%** | **52.5%** | |

> **Finding:** Margins by line above are Handover's allocation. The company **does not track gross
> margin by service line at all** — there is no job costing, and chemicals are expensed to a single
> account. A buyer's QoE provider will have to rebuild this from paper tickets.

### 1.4 Revenue split — commercial vs residential

| Segment | Recurring/contract | Termite | Rodent | One-time | **Total** | % of revenue |
|---|---:|---:|---:|---:|---:|---:|
| Commercial (58 accounts) | $712,000 | $77,400 | $39,300 | $37,400 | **$866,100** | 61.0% |
| Residential (1,043 recurring accounts + walk-ins) | $454,700 | $22,000 | $15,500 | $62,000 | **$554,200** | 39.0% |
| **Total** | **$1,166,700** | **$99,400** | **$54,800** | **$99,400** | **$1,420,300** | 100.0% |

| Quality metric | Value | Comment |
|---|---:|---|
| Recurring revenue % of total | **82.1%** | $1,166,700 / $1,420,300 — genuinely strong |
| Revenue under a **written** agreement | **43.4%** | $616,200 — the gap between these two lines is the deal |
| Revenue on handshake with no document at all | **20.4%** | $289,400 |
| Revenue requiring third-party consent to assign | **24.8%** | $352,300 |

### 1.5 Licensing

| License | Held by | Number | Status | Renewal | Note |
|---|---|---|---|---|---|
| ODA Pesticide **Operator** License (the business's right to apply for compensation) | Cascade Pest Control, Inc. | PO-4471 | Active | Dec 31 annually | Requires a named licensed applicator — that name is **Ray Whitfield** |
| Commercial Pesticide Applicator — cat. 7A Structural | Ray Whitfield | AG-L1041273 | Active | Dec 31 annually | **Lapsed 72 days in 2023 — see §8.2** |
| Commercial Applicator — cat. 7B Wood-Destroying Organisms | Ray Whitfield; Dale Kovach | — | Active | Dec 31 | **Only two holders in the company** |
| Commercial Applicator — cat. 8 Public Health | Ray Whitfield; Tyler Brandt | — | Active | Dec 31 | Required for the school district IPM contract |
| Commercial Applicator — cat. 6 Ornamental & Turf | Ray Whitfield | — | Active | Dec 31 | Rarely used |
| Commercial Applicator — cat. 7A | Marisol Reyes, Kenny Ahearn, Josh Delgado, Cody Rains, Brianna Lutz | — | Active | Dec 31 | 8 licensed applicators total incl. Ray |
| Pesticide **Trainee** license | Marcus Feil | — | Active | Dec 31 | Must work under direct supervision — **not consistently observed in June–August** |
| CCB (Construction Contractors Board) license | **NONE** | — | **Missing** | — | Rodent exclusion carpentry ($54,800/yr) arguably requires one |
| CEU compliance | Ray: 40 credits / 5-yr cycle | — | Current (32 of 40, cycle ends 12/31/2027) | — | Tracked on a legal pad |

### 1.6 Fleet

| # | Vehicle | Assigned to | Odometer | Ownership | Balance |
|---|---|---|---:|---|---:|
| 1 | 2016 Ford F-150 (termite rig, 100-gal Gregson) | Dale Kovach | 214,000 | Owned free & clear | — |
| 2 | 2018 Ford Transit 250 | Kenny Ahearn | 168,000 | Owned free & clear | — |
| 3 | 2019 Ford Transit 250 | Josh Delgado | 141,000 | Columbia Bank note | $18,400 |
| 4 | 2021 Chevy Silverado 1500 | Tyler Brandt (commercial) | 96,000 | GM Financial note | $21,700 |
| 5 | 2022 Ford Maverick | Marisol Reyes | 58,000 | Owned free & clear | — |
| 6 | 2022 Ford F-250 | **Ray (personal use)** | 61,000 | Owned free & clear, titled to company | — |
| 7 | 2023 Ford Ranger | Marcus Feil | 47,000 | Columbia Bank note | $23,300 |
| 8 | 2024 Ford F-250 Super Duty (exclusion box, ladder rack) | Cody Rains | 41,000 | Ford Credit note | $46,300 |
| 9 | 2024 Ford Transit 250 | Brianna Lutz | 33,000 | Ford Credit note | $38,900 |
| | **Total vehicle debt** | | | | **$148,600** |

All five vehicle notes carry **Ray Whitfield's personal guarantee.**

Ancillary equipment: 1 vehicle-mounted 300-gal power sprayer, 2 Gregson 100-gal termite rigs,
9 B&G sprayers, 2 Actisol units, 1 thermal fogger, 2 Termatrac T3i devices, 4 moisture meters,
1 borescope, 380 rodent bait stations in the field (customer-sited, on Cascade's books at $0).

| Fixed assets | Amount |
|---|---:|
| Gross fixed assets (cost) | $574,300 |
| Accumulated book depreciation | ($402,100) |
| **Net book value 6/30/26** | **$172,200** |
| Remaining **tax** basis (bonus depreciation elected 2019–2024) | $47,000 |
| Third-party FMV estimate (equipment appraisal, none obtained) | ~$172,000 |

---

## 2. Financials

### 2.1 Three-year and TTM income statement

| Line | FY2023 | FY2024 | FY2025 | TTM (Jul'25–Jun'26) |
|---|---:|---:|---:|---:|
| **Revenue** | **1,186,400** | **1,298,700** | **1,381,200** | **1,420,300** |
| Growth % | — | +9.5% | +6.4% | +5.4% (annualized) |
| Direct field labor (wages, OT, seasonal, taxes, benefits) | 387,200 | 425,600 | 456,300 | 468,700 |
| Chemicals & materials | 91,800 | 101,400 | 108,900 | 112,300 |
| Vehicle fuel & maintenance | 66,300 | 71,900 | 73,600 | 74,900 |
| Subcontracted fumigation (Arlen Voss, 1099) | 12,400 | 15,800 | 17,200 | 18,400 |
| **Total COGS** | **557,700** | **614,700** | **656,000** | **674,300** |
| **Gross profit** | **628,700** | **684,000** | **725,200** | **746,000** |
| Gross margin % | 53.0% | 52.7% | 52.5% | 52.5% |
| **Total operating expenses** | **566,900** | **634,800** | **682,400** | **687,700** |
| **Operating income** | **61,800** | **49,200** | **42,800** | **58,300** |
| Interest expense | (12,600) | (16,400) | (19,700) | (18,900) |
| Other income / (expense) | 0 | (9,800) | 1,400 | 2,100 |
| **Net income (pre-tax, S-corp)** | **49,200** | **23,000** | **24,500** | **41,500** |
| Net margin % | 4.1% | 1.8% | 1.8% | 2.9% |

*FY2024 other expense = the uninsured vehicle incident (§8.6). FY2025 and TTM other income = gain on
sale of the 2014 Transit and a Veseris volume rebate credit.*

### 2.2 Operating expense detail — grouped, all periods

| Opex group | FY2023 | FY2024 | FY2025 | TTM |
|---|---:|---:|---:|---:|
| A. Officer compensation (Ray + Diane) incl. payroll tax | 208,600 | 238,300 | 236,900 | 233,400 |
| B. Ops & admin salaries incl. payroll tax | 108,400 | 118,900 | 128,600 | 132,800 |
| C. Owner discretionary (health ins., boat, personal truck, golf club, meals) | 47,700 | 50,400 | 53,600 | 55,900 |
| D. Occupancy (rent, utilities, shop R&M) | 49,100 | 48,600 | 50,100 | 50,600 |
| E. Insurance | 35,900 | 39,800 | 42,100 | 43,700 |
| F. Small tools & equipment | 4,900 | 6,300 | 5,400 | 5,800 |
| G. Advertising & marketing | 17,600 | 21,200 | 20,400 | 19,800 |
| H. Technology & communications | 14,200 | 15,100 | 16,400 | 17,000 |
| I. Professional fees (CPA, payroll service) | 10,800 | 11,600 | 12,400 | 12,900 |
| J. **One-time legal & settlement (BOLI claim)** | 0 | 0 | 32,200 | 32,200 |
| K. Licenses, dues, training, recruiting | 11,900 | 12,600 | 13,100 | 13,500 |
| L. Office supplies, merchant fees, bad debt, misc. | 25,200 | 28,400 | 29,300 | 30,100 |
| M. Uniforms & laundry (office) | 1,200 | 1,300 | 1,300 | 1,400 |
| N. Depreciation & amortization | 31,400 | 42,300 | 40,600 | 38,600 |
| **Total operating expenses** | **566,900** | **634,800** | **682,400** | **687,700** |

### 2.3 Operating expense detail — TTM line by line

| # | Account | TTM | % of revenue |
|---:|---|---:|---:|
| 1 | Officer compensation — Ray Whitfield | 178,000 | 12.5% |
| 2 | Officer compensation — Diane Whitfield | 38,000 | 2.7% |
| 3 | Ops & admin salaries (Reyes $72,500; Nakashima $46,800) | 119,300 | 8.4% |
| 4 | Employer payroll taxes — owners & admin | 30,900 | 2.2% |
| 5 | Owner health insurance (Ray & Diane) | 21,600 | 1.5% |
| 6 | Rent — shop & office (**related party**) | 38,400 | 2.7% |
| 7 | Insurance — GL / auto / WC / umbrella | 43,700 | 3.1% |
| 8 | Licenses, permits & CEUs | 6,400 | 0.5% |
| 9 | Advertising & marketing | 19,800 | 1.4% |
| 10 | Software & IT | 9,800 | 0.7% |
| 11 | Telephone & internet | 7,200 | 0.5% |
| 12 | Office supplies & printing (NCR tickets) | 4,600 | 0.3% |
| 13 | Professional fees — CPA & payroll service | 12,900 | 0.9% |
| 14 | **Legal — 2025 employment matter (one-time)** | 14,200 | 1.0% |
| 15 | **Settlement — 2025 employment matter (one-time)** | 18,000 | 1.3% |
| 16 | Merchant processing & bank fees | 18,600 | 1.3% |
| 17 | Bad debt expense | 4,300 | 0.3% |
| 18 | Dues & subscriptions (NPMA, OPCA, Bend Chamber) | 3,900 | 0.3% |
| 19 | **Club membership — Bend Golf & Country Club** | 8,400 | 0.6% |
| 20 | Meals & entertainment | 4,900 | 0.3% |
| 21 | **Boat — slip, moorage, maintenance, insurance** | 11,300 | 0.8% |
| 22 | **Owner personal vehicle — 2022 F-250** | 9,700 | 0.7% |
| 23 | Depreciation & amortization | 38,600 | 2.7% |
| 24 | Repairs & maintenance — shop | 4,800 | 0.3% |
| 25 | Utilities | 7,400 | 0.5% |
| 26 | Uniforms & laundry — office | 1,400 | 0.1% |
| 27 | Small tools & equipment | 5,800 | 0.4% |
| 28 | Training & recruiting | 3,200 | 0.2% |
| 29 | Miscellaneous | 2,600 | 0.2% |
| | **Total** | **687,700** | **48.4%** |

### 2.4 TTM revenue by month — the seasonality picture

| Month | Revenue | % of TTM | Index (avg = 100) | Cash balance, EOM | LOC drawn, EOM |
|---|---:|---:|---:|---:|---:|
| Jul 2025 | 165,400 | 11.6% | 140 | 88,200 | 24,000 |
| Aug 2025 | 161,900 | 11.4% | 137 | 121,500 | 6,000 |
| Sep 2025 | 136,600 | 9.6% | 115 | 143,900 | 0 |
| Oct 2025 | 119,300 | 8.4% | 101 | 132,600 | 0 |
| Nov 2025 | 92,800 | 6.5% | 78 | 96,300 | 8,000 |
| Dec 2025 | 74,500 | 5.2% | 63 | 71,400 | 26,000 |
| Jan 2026 | 68,200 | 4.8% | 58 | 41,700 | 57,000 |
| **Feb 2026** | **63,900** | **4.5%** | **54** | **18,300** | **78,000** |
| Mar 2026 | 96,400 | 6.8% | 81 | 22,900 | **95,000** ← peak |
| Apr 2026 | 128,700 | 9.1% | 109 | 47,600 | 88,000 |
| May 2026 | 152,300 | 10.7% | 129 | 78,400 | 74,000 |
| Jun 2026 | 160,300 | 11.3% | 135 | 104,700 | 62,000 |
| **Total / EOP** | **1,420,300** | **100.0%** | — | **104,700** | **62,000** |

| Seasonality stat | Value |
|---|---:|
| Peak month (Jul) ÷ trough month (Feb) | **2.59×** |
| May–Aug share of annual revenue | 45.0% ($639,900) |
| Dec–Feb share of annual revenue | 14.5% ($206,600) |
| Monthly revenue standard deviation | $37,100 (31% of mean) |
| Peak line-of-credit utilization (Mar, $150k line) | **63%** |
| Months with negative operating income | **4** (Dec, Jan, Feb, Mar) |

### 2.5 February across three years

| | Feb 2024 | Feb 2025 | Feb 2026 |
|---|---:|---:|---:|
| Revenue | 54,600 | 59,100 | 63,900 |
| Direct field labor | 28,900 | 30,400 | 31,200 |
| Chemicals | 3,300 | 3,600 | 3,800 |
| Vehicle | 5,700 | 5,800 | 5,900 |
| Gross profit | 16,700 | 19,300 | 23,000 |
| Operating expenses | 53,700 | 54,700 | 57,300 |
| **Operating loss** | **(37,000)** | **(35,400)** | **(34,300)** |
| Interest | (1,200) | (1,300) | (1,600) |
| **Net loss for the month** | **(38,200)** | **(36,700)** | **(35,900)** |
| LOC balance at 2/28 | 71,000 | 74,000 | 78,000 |
| Cash at 2/28 | 21,400 | 19,800 | 18,300 |

### 2.6 Balance sheet — June 30, 2026

| Assets | Amount |
|---|---:|
| Cash — Columbia Bank operating | 104,700 |
| Accounts receivable, gross | 186,400 |
| Less: allowance for doubtful accounts | (9,200) |
| Accounts receivable, net | 177,200 |
| Inventory — chemicals & materials | 38,900 |
| Prepaid expenses (insurance, licenses, Cintas) | 14,200 |
| **Total current assets** | **335,000** |
| Fixed assets, net of depreciation | 172,200 |
| Deposits & other assets | 6,800 |
| **Total assets** | **514,000** |

| Liabilities & Equity | Amount |
|---|---:|
| Accounts payable | 71,300 |
| Accrued payroll & PTO | 40,000 |
| Deferred revenue (prepaid annual plans) | 46,800 |
| Line of credit — Columbia Bank | 62,000 |
| Current portion of long-term debt | 61,400 |
| **Total current liabilities** | **281,500** |
| Long-term debt, net of current portion | 158,600 |
| **Loan from shareholder (Ray)** | 35,000 |
| **Total liabilities** | **475,100** |
| Shareholder's equity | 38,900 |
| **Total liabilities & equity** | **514,000** |

### 2.7 Accounts receivable aging — June 30, 2026

| Bucket | Amount | % of AR | Notes |
|---|---:|---:|---|
| Current (0–30) | 121,300 | 65.1% | |
| 31–60 | 38,200 | 20.5% | Mostly commercial net-30 invoiced on paper |
| 61–90 | 14,700 | 7.9% | |
| **90+** | **12,200** | **6.5%** | Cascade Ridge PM $5,600; Sisters Ranch HOA $2,900; residential misc. $3,700 |
| **Total AR** | **186,400** | 100.0% | |
| Allowance | (9,200) | | 4.9% of gross — set by Ray "by feel," not by a policy |

| AR metric | Cascade | Industry benchmark | Gap |
|---|---:|---:|---|
| DSO | **47.9 days** | 28–34 days | +16 to +20 days |
| % of revenue collected on card-on-file | 47% | 75–90% | Large |
| Residential accounts on autopay | 490 of 1,043 (47%) | 80%+ | Large |
| Commercial invoices delivered by mail | 41 of 58 accounts | — | No e-invoicing at all |
| Bad debt expense as % of revenue | 0.30% | 0.4–0.8% | Better than benchmark |

> **Finding:** DSO of 48 days at 52.5% gross margin means roughly **$62,000 of avoidable working
> capital** is trapped in AR. Closing DSO to 32 days releases ~$62,200. This is the single cheapest
> fix in the file and it is worth more than it looks, because it is exactly the cash that gets
> borrowed back on the line every February.

### 2.8 Accounts payable — June 30, 2026

| Vendor | Amount | Terms | Actual days paid |
|---|---:|---|---:|
| Veseris (chemicals) | 43,900 | Net 30, 2%/10 | 44 (55+ in Feb–Mar) |
| WEX fleet fuel cards | 8,700 | Net 15 | 15 |
| Cincinnati / Progressive insurance installments | 6,200 | Monthly | On time |
| Other trade (Cintas, shop, parts) | 12,500 | Net 30 | 33 |
| **Total AP** | **71,300** | | **~41 blended** |

> Cascade has never taken the Veseris 2%/10 discount. On $89,500 of annual Veseris purchases that is
> **$1,790/yr** left on the table — small, but a clean example of the "nobody is minding the shop"
> pattern a buyer will price in.

### 2.9 Inventory — June 30, 2026

| Category | Amount | Notes |
|---|---:|---|
| Termiticides (Termidor SC and equivalents) | 11,400 | Sole-sourced through Veseris (BASF) |
| General insecticides & rodenticides | 14,200 | |
| Bait stations & monitors (Bell Labs) | 8,600 | |
| Exclusion materials (mesh, flashing, foam, vents) | 4,700 | |
| **Total inventory** | **38,900** | |

Inventory roll-forward: beginning $36,500 + purchases $114,700 − ending $38,900 = **COGS $112,300** ✓

> **Finding:** Inventory is counted **once a year, in December, on a clipboard**. There is no
> perpetual system, no cycle counts, and no reconciliation between chemical purchases and jobs
> performed. Diligence will haircut this balance and will not be able to verify chemical usage
> per job — which also means Cascade cannot prove label-rate compliance from its own records.

### 2.10 Working capital — peak vs trough

| Component | 6/30/2026 (peak) | 2/28/2026 (trough) | Swing |
|---|---:|---:|---:|
| Accounts receivable, gross | 186,400 | 79,600 | (106,800) |
| Inventory | 38,900 | 31,200 | (7,700) |
| Prepaid expenses | 14,200 | 19,800 | +5,600 |
| **Current assets ex-cash** | **239,500** | **130,600** | **(108,900)** |
| Accounts payable | (71,300) | (84,300) | (13,000) |
| Accrued payroll & PTO | (40,000) | (27,800) | +12,200 |
| Deferred revenue | (46,800) | (68,900) | (22,100) |
| **Current liabilities ex-debt** | **(158,100)** | **(181,000)** | **(22,900)** |
| **Net working capital ex-cash** | **81,400** | **(50,400)** | **(131,800)** |

> **Finding — the NWC peg fight.** A buyer will set a working capital peg from a 12-month average
> (roughly **$21,700**), not from the June figure Ray will want to use. If Ray closes in the
> summer, he delivers ~$81,400 of NWC against a ~$21,700 peg and is owed a ~$59,700 true-up. If he
> closes in March, he delivers negative NWC and **owes the buyer ~$72,000 at settlement.**
> Nobody has told Ray that his closing date is worth $130,000.

### 2.11 Debt schedule — June 30, 2026

| Instrument | Lender | Balance | Rate | Maturity | Personal guarantee |
|---|---|---:|---:|---|---|
| Revolving line of credit ($150k limit) | Columbia Bank | 62,000 | Prime + 1.25% (~8.75%) | Renews 10/31/2026 | **Yes** |
| SBA 7(a) — 2019 equipment & shop buildout | Columbia Bank / SBA | 71,400 | 6.00% fixed | Jun 2029 | **Yes** |
| Vehicle note — 2019 Transit | Columbia Bank | 18,400 | 5.40% | Mar 2027 | **Yes** |
| Vehicle note — 2021 Silverado | GM Financial | 21,700 | 4.90% | Aug 2027 | **Yes** |
| Vehicle note — 2023 Ranger | Columbia Bank | 23,300 | 6.75% | Nov 2028 | **Yes** |
| Vehicle note — 2024 F-250 | Ford Credit | 46,300 | 7.40% | May 2030 | **Yes** |
| Vehicle note — 2024 Transit | Ford Credit | 38,900 | 7.40% | Jul 2030 | **Yes** |
| **Total interest-bearing debt** | | **282,000** | ~6.3% blended | | |
| Loan from shareholder (Ray) | Ray Whitfield | 35,000 | 0% | Demand | n/a |

LOC covenant: Columbia Bank requires a **30-consecutive-day clean-down** to zero each fiscal year.
In FY2025 Cascade achieved it in September by **9 days**. If the 2026 season runs short, Ray trips
the covenant — and a covenant default disclosed mid-diligence is a repricing event.

---

## 3. SDE normalization

### 3.1 Bridge from net income to SDE — TTM

| Step | Item | Amount | Running | Defensible? | Proof document |
|---|---|---:|---:|---|---|
| — | **Net income (pre-tax)** | **41,500** | 41,500 | — | QuickBooks P&L; Form 1120-S |
| + | Interest expense | 18,900 | 60,400 | Yes | Loan statements; bank interest 1098s |
| + | Depreciation & amortization | 38,600 | 99,000 | Yes | Depreciation schedule, Form 4562 |
| = | **EBITDA** | | **99,000** | | |
| + | Officer compensation — Ray, full W-2 | 178,000 | 277,000 | Yes | W-2, payroll register (Paychex) |
| + | Employer payroll tax on Ray's comp (SS-capped) | 13,900 | 290,900 | Yes | Forms 941, Paychex tax summary |
| + | Diane's comp above fair value of work performed | 29,600 | 320,500 | **Partial** | W-2 $38,000 less $8,400 fair value (6 hrs/wk × 50 wks × $28/hr) |
| + | Employer payroll tax on Diane's excess comp | 2,700 | 323,200 | Partial | Forms 941 |
| + | Owner health insurance (Ray & Diane) | 21,600 | 344,800 | **Partial** | Regence BCBS invoices; W-2 box 14 |
| + | Boat — slip, moorage, maintenance, insurance | 11,300 | 356,100 | Yes | Elk Lake Marina invoices; GL account 6820 |
| + | Owner personal vehicle — 2022 F-250 | 9,700 | 365,800 | **Partial** | Fuel/repair invoices; **no mileage log exists** |
| + | Legal fees — 2025 BOLI employment matter | 14,200 | 380,000 | Yes | Karnopp Petersen LLP invoices, Mar–Sep 2025 |
| + | Settlement — 2025 BOLI employment matter | 18,000 | 398,000 | Yes | Executed settlement agreement, 9/12/2025 |
| + | Bend Golf & Country Club membership | 8,400 | 406,400 | **No** | Club statements — but see §4.2 |
| + | Meals & entertainment | 4,900 | 411,300 | **Partial** | Card statements; receipts missing for ~2/3 |
| | **Seller-presented SDE** | | **411,300** | | **28.96% of revenue** |
| − | **Related-party rent to market** | (14,400) | 396,900 | **Required** | Lease + Compass Commercial Bend market survey Q1'26 |
| − | Golf membership disallowed | (8,400) | 388,500 | | Buyer view: this is a real customer-retention cost |
| − | Personal-truck add-back reduced to 35% business use | (3,400) | 385,100 | | No mileage log; buyer allows $6,300 of $9,700 |
| − | Health insurance — replacement GM must be covered | (9,600) | 375,500 | | Market single+spouse plan for a GM |
| − | Meals — only $1,600 substantiated as personal | (3,300) | 372,200 | | Receipt file |
| − | Diane replacement cost is $18,000 outsourced, not $8,400 | (10,500) | 361,700 | | Two Bend bookkeeping quotes, $1,500/mo |
| | **Defensible SDE** | | **361,700** | | **25.47% of revenue** |

**Total contested spread: $49,600 (12.1% of the seller's number).**

### 3.2 The related-party rent adjustment

| | Value |
|---|---:|
| Premises | 4,800 sq ft shop + office, 61 SE Glenwood Dr, Suite B |
| Landlord | Glenwood Holdings LLC — **Dean Marchetti, Diane Whitfield's brother** |
| Current rent | $3,200/mo = $38,400/yr = **$8.00/sf/yr NNN** |
| Bend industrial-flex market rent (Compass Commercial Q1 2026) | $1.05–$1.20/sf/mo NNN = **$12.60–$14.40/sf/yr** |
| Market rent at midpoint | $52,800/yr |
| **Required SDE adjustment** | **($14,400)** |
| Lease term remaining | Through 5/31/2029 (~3 years) |
| Renewal option | One 3-year option at "then-prevailing market rent" — **unquantified and uncapped** |
| Assignment | Requires landlord's written consent, not to be unreasonably withheld; **no estoppel certificate on file** |

> This is worth roughly **$43,000 of enterprise value** at a 3× multiple, and it is a value
> *reduction*, not a gain. It is also the item most likely to blow up late: the landlord is family,
> the option rent is undefined, and after the sale Dean Marchetti has no reason to be generous to a
> stranger from out of town.

### 3.3 Three-year SDE trend (seller-presented basis)

| | FY2023 | FY2024 | FY2025 | TTM |
|---|---:|---:|---:|---:|
| EBITDA | 93,200 | 81,700 | 84,800 | 99,000 |
| Officer comp add-back, net of Diane's fair value | 199,400 | 229,100 | 227,700 | 224,200 |
| Owner discretionary add-backs | 47,700 | 50,400 | 53,600 | 55,900 |
| Non-recurring items | 0 | 9,800 | 32,200 | 32,200 |
| **Seller-presented SDE** | **340,300** | **371,000** | **398,300** | **411,300** |
| SDE margin | 28.7% | 28.6% | 28.8% | 29.0% |
| **Defensible SDE (Handover)** | 298,600 | 325,800 | 350,200 | **361,700** |
| Defensible SDE margin | 25.2% | 25.1% | 25.4% | 25.5% |

**The good news for Ray:** SDE has grown at a 6.5% CAGR over three years with stable margins. That
is a real, boring, credible earnings stream — which is exactly what a search-fund buyer wants and
exactly why this business is sellable at all.

### 3.4 Buyer-adjusted EBITDA (the number an SBA lender will underwrite)

| Item | Amount |
|---|---:|
| Defensible SDE | 361,700 |
| Less: market compensation for a full-time replacement general manager | (105,000) |
| **Adjusted EBITDA** | **256,700** |
| Adjusted EBITDA margin | 18.1% |
| Less: maintenance capex (3-yr average, fleet replacement cycle) | (48,000) |
| **Unlevered free cash flow proxy** | **208,700** |
| Pro-forma debt service on an SBA 7(a) at 80% of a $1,067,000 price, 10 yr, 10.5% | (172,900) |
| **DSCR** | **1.21×** |

> A lender will want 1.25× minimum. At the midpoint price the deal is **9 basis points short of
> bankable.** That is not a hypothetical — it is the reason the price will land at the low end of
> the range unless the gaps in §12.2 get fixed.

---

## 4. Customers

### 4.1 Top 15 commercial accounts — TTM

| # | Account | TTM billings | % of rev | Contract? | Since | Relationship owner | Renewal / review date | Change-of-control clause |
|---:|---|---:|---:|---|---:|---|---|---|
| 1 | **Cascade Ridge Property Management** (31 properties, 640 doors) | 199,200 | **14.0%** | **Handshake — nothing in writing** | 2011 | **Ray only** | None | **No** |
| 2 | High Desert Hospitality Group (3 hotels) | 118,400 | 8.3% | Written, 1-yr auto-renew | 2016 | Ray | 3/1/2027 | **Yes — consent required** |
| 3 | Deschutes Brewing Works (2 production facilities) | 84,600 | 6.0% | Written, 3-yr | 2018 | Ray | 9/30/2027 | **Yes — consent required** |
| 4 | Bend-La Pine School District (6 schools, IPM) | 76,300 | 5.4% | Written, public bid, 2-yr | 2021 | Ray + Marisol | 6/30/2027 (rebid) | **Yes — non-assignable without board approval** |
| 5 | Pine Meadow Senior Living | 61,800 | 4.4% | Written, 1-yr auto-renew | 2014 | **Ray only** | 1/1/2027 | No |
| 6 | Sisters Ranch HOA (218 doors) | 44,900 | 3.2% | **Handshake + annual email** | 2013 | **Ray only** | None | **No** |
| 7 | Three Sisters Restaurant Group (5 locations) | 38,700 | 2.7% | Written, 1-yr | 2019 | Marisol Reyes | 4/1/2027 | **Yes — consent required** |
| 8 | Wildhorse Storage & Self-Serve (4 sites) | 27,400 | 1.9% | Written, 1-yr | 2020 | Tyler Brandt | 11/1/2026 | No |
| 9 | Bend Family Dental Partners (3 clinics) | 21,600 | 1.5% | Written, 1-yr | 2017 | Ray | 8/1/2026 | No |
| 10 | Cinder Butte Apartments (96 units) | 19,800 | 1.4% | **Handshake** | 2015 | **Ray only** | None | No |
| 11 | Redmond Grain & Feed Co. | 17,900 | 1.3% | Written, 2-yr | 2022 | Dale Kovach | 2/28/2027 | **Yes — consent required** |
| 12 | St. Charles Medical Office Bldg C | 16,400 | 1.2% | Written via facility mgr | 2023 | Marisol Reyes | 12/31/2026 | **Yes — consent required** |
| 13 | Tumalo Vineyard & Event Barn | 14,200 | 1.0% | **Handshake** | 2019 | **Ray only** | None | No |
| 14 | Bend Self-Storage Group | 12,700 | 0.9% | Written, 1-yr | 2021 | Tyler Brandt | 10/1/2026 | No |
| 15 | Larkspur Village HOA (64 doors) | 11,300 | 0.8% | **Handshake** | 2012 | **Ray only** | None | No |
| | **Top 15 total** | **765,200** | **53.9%** | | | | | |
| | 43 remaining commercial accounts | 100,900 | 7.1% | Mixed | | Mostly Marisol/Bev | | |
| | **All commercial** | **866,100** | **61.0%** | | | | | |

*Top-15 billings of $765,200 comprise $712,000 of recurring/contract service plus $53,200 of
termite, exclusion, and one-time project work at those same accounts.*

### 4.2 Concentration analysis

| Measure | Value | Read |
|---|---:|---|
| Top 1 customer | **14.0%** | Real problem, not fatal. Above the 10% line buyers watch. |
| Top 3 | 28.3% | |
| Top 5 | **38.0%** | The line where SBA lenders start asking for personal guarantees on retention |
| Top 10 | 48.8% | |
| Top 15 | 53.9% | |
| Herfindahl index (commercial) | 0.041 | Moderate |
| Revenue where Ray is the **sole** relationship owner | **$575,800 (40.5%)** | Accounts #1, 2, 3, 5, 6, 9, 10, 13, 15 |
| Modeled 12-month loss if Ray exits abruptly (75% attrition on the above) | **$433,800 (30.5%)** | See §6.1 |
| Revenue on a handshake | **$289,400 (20.4%)** | Accounts #1, 6, 10, 13, 15 |
| Revenue requiring consent to assign | **$352,300 (24.8%)** | Accounts #2, 3, 4, 7, 11, 12 |

### 4.3 Account #1 — Cascade Ridge Property Management

**This is the single most important object in the file.**

| Field | Value |
|---|---|
| Customer | Cascade Ridge Property Management, LLC |
| Principal | **Gil Prentice**, owner/broker |
| Portfolio | 31 managed properties, ~640 residential doors plus 4 small commercial strips, Bend and Redmond |
| TTM billings | **$199,200 (14.0% of total revenue)** |
| Service | Monthly exterior perimeter + on-call interior; quarterly rodent stations; turnover treatments |
| Relationship began | 2011 |
| Written agreement | **None. There has never been one.** |
| Purchase order or MSA | None |
| Pricing | Set verbally in 2011, raised twice by phone (2017, 2024) |
| Payment terms | "Whenever Gil's bookkeeper gets to it" — currently $5,600 in the 90+ AR bucket |
| Insurance certificate | Cascade names Cascade Ridge as additional insured; **certificate expired 3/1/2026, never reissued** |
| How it is retained | **Ray and Gil golf together most Thursdays at Bend Golf & Country Club, and have since 2009.** The $8,400 club membership Ray books as an expense is, functionally, the contract. |
| Documented anywhere | No. Not in the route program, not in a folder, not in an email — the correspondence lives in Ray's personal Gmail. |
| Who else at Cascade has met Gil Prentice | **Nobody.** Marisol has spoken with his office manager twice. |
| Gil Prentice's age | 66. He has told Ray he is "thinking about the same thing you are." |

**Why it is the best story in the fixture:**

1. It is 14% of revenue and roughly **$56,000 of defensible SDE** — at a 3× multiple, **$168,000 of
   enterprise value resting on a golf foursome.**
2. Ray adds back the golf membership as a personal perk. A buyer will disallow it *and* charge him
   for the risk it papers over. He loses on the same line twice.
3. If the account walks post-close, defensible SDE drops to ~$305,700 and the business fails its
   debt service test outright. Every buyer will model this.
4. It is **fixable in one afternoon** — a two-page service agreement with a 30-day termination and
   an assignment clause. Ray refuses, because asking Gil to sign something would signal distrust.
5. The counterparty is 66 and thinking about his own exit. The relationship is not just
   undocumented; it is **mortal**.

**Handover's recommendation:** paper this account before anything else in the file. Frame it to Gil
as insurance-certificate hygiene and a rate-lock for 2027, not as a sale preparation. Estimated
value of the fix: **+$120,000 to $190,000 of enterprise value and the removal of the single largest
retention holdback a buyer will demand.**

### 4.4 The residential book

| Metric | Value | Benchmark | Read |
|---|---:|---:|---|
| Active recurring accounts | 1,043 | — | |
| Average annual value | $436 | $420–$520 | In range, slightly low |
| Average ticket per visit | $128 | $135–$160 | **Under-priced** |
| Average visits per year (blended) | 3.4 | 3.5–4.0 | |
| Recurring revenue as % of residential | 82.0% | 75%+ | Good |
| **Annual gross churn** | **18.4%** | 12–15% | **Weak** |
| Accounts lost in TTM | 192 | | |
| Accounts added in TTM | 231 | | |
| Net account growth | +39 (+3.9%) | | Barely growing |
| Average customer tenure | 4.6 years | 5–7 yrs | |
| On autopay / card on file | 490 (47%) | 80%+ | **Weak** |
| Under a written service agreement | 323 (31%) | 70%+ | **Weak** |
| Last price increase | **March 2024, +4.0%** | Annual 5–8% | **Two years stale** |
| Cancellation reason tracked | **No** | | No exit survey, no reason code |
| Customer acquisition channel | Google Business Profile 61%, referral 27%, truck/yard signs 8%, other 4% | | **No paid search, no lead form, no attribution** |
| Google Business Profile | 187 reviews, 4.7★ | | The actual lead engine — and it is a Google asset in Ray's personal account |

| Residential plan mix | Accounts | % | Avg annual value |
|---|---:|---:|---:|
| Quarterly (4 visits) | 636 | 61% | $498 |
| Bi-monthly (6 visits) | 146 | 14% | $672 |
| Annual / one-visit renewal | 261 | 25% | $186 |
| **Total / weighted avg** | **1,043** | 100% | **$436** |

> **Finding:** At 18.4% churn Cascade replaces its entire residential book every 5.4 years. Getting
> churn to 14% retains ~46 accounts a year worth ~$20,100 in year one and compounds. Combined with a
> catch-up price increase (last one was 2024), the residential book alone holds **$50,000–$60,000 of
> recoverable SDE** — roughly 15% of the whole company's earnings, sitting in a spreadsheet nobody
> has opened.

---

## 5. People

### 5.1 Roster — all 11 employees

| # | Name | Age | Role | Start | Tenure | TTM comp | Licenses | Flight risk | Could run the company? |
|---:|---|---:|---|---|---:|---:|---|---|---|
| 1 | **Ray Whitfield** | 63 | Owner / President | Mar 2004 | 22 yrs | $178,000 | Operator PO-4471; Cmcl Applicator AG-L1041273 (7A, 7B, 8, 6); WDO certified | n/a — he is leaving, that's the point | — |
| 2 | **Diane Whitfield** | 61 | Bookkeeper (PT, ~6 hrs/wk) | Jan 2006 | 20 yrs | $38,000 | None | Departs with Ray | No |
| 3 | **Marisol Reyes** | 41 | Operations Lead | Mar 2017 | 9 yrs | $72,500 (incl. $6,000 Dec bonus) | Cmcl Applicator 7A | **Medium-High** | **Only candidate — with conditions** |
| 4 | **Dale Kovach** | 58 | Sr. Technician / Termite & WDO Specialist | Jun 2009 | 17 yrs | $68,400 | Cmcl Applicator **7A + 7B**; WDO inspector | Low (wants to slow down; retiring ~2030) | No — declines management |
| 5 | **Kenny Ahearn** | 47 | Route Technician (residential north) | Apr 2015 | 11 yrs | $59,800 | Cmcl Applicator 7A | Low-Medium | No |
| 6 | **Tyler Brandt** | 34 | Route Technician (commercial) | Feb 2019 | 7 yrs | $58,600 | Cmcl Applicator 7A + 8 | **Medium** | Possible in 3–4 yrs; owns 2 accounts |
| 7 | **Josue "Josh" Delgado** | 29 | Route Technician (residential south) | May 2021 | 5 yrs | $54,200 | Cmcl Applicator 7A | Medium | No |
| 8 | **Cody Rains** | 31 | Rodent Exclusion Technician | Aug 2022 | 4 yrs | $51,400 | Cmcl Applicator 7A | **Medium-High** | No |
| 9 | **Brianna Lutz** | 26 | Route Technician (residential / Redmond) | Mar 2024 | 2 yrs | $48,900 | Cmcl Applicator 7A (obtained Sep 2024) | **High** | No |
| 10 | **Marcus Feil** | 23 | Route Technician (seasonal → FT) | May 2025 | 1 yr | $44,200 | **Trainee only** | **High** | No |
| 11 | **Bev Nakashima** | 55 | CSR / Dispatcher / Office | Sep 2013 | 13 yrs | $46,800 | None | Low | No — but is a single point of failure |
| | **Total W-2 compensation** | | | | | **$720,800** | | | |

*Field technician base wages (Kovach, Ahearn, Brandt, Delgado, Rains, Lutz, Feil) total $385,500 and
sit in COGS; Reyes and Nakashima ($119,300) sit in operating expenses; Whitfields ($216,000) sit in
officer compensation. $385,500 + $119,300 + $216,000 = $720,800.* ✓

### 5.2 Employment terms — all 11

| Item | Status |
|---|---|
| Written employment agreements | **None. Zero of 11.** |
| Non-compete agreements | **None** — and under ORS 653.295 only Ray would even be *eligible* (2026 salary threshold ~$120,000, must be exempt, requires written notice 2 weeks before hire, 12-month max) |
| Non-solicitation agreements | **None** |
| Confidentiality / IP assignment | **None** |
| Employee handbook | A 2014 binder in the shop, never updated, never acknowledged in writing |
| Written meal & rest break policy | **None** — this is what produced the 2025 BOLI claim |
| Drive-time pay policy | Ambiguous and inconsistently applied — **live exposure, see §8.1** |
| I-9 forms on file | 8 of 11 complete; 3 incomplete or missing supporting documents |
| Performance reviews | None, ever |
| PTO policy | Verbal; accrual tracked by Diane in a spreadsheet ($11,400 accrued at 6/30/26) |
| Retirement plan | None (no 401k, no SIMPLE IRA) |
| Health insurance | Offered to 4 of 9 non-owner employees; 4 enrolled; Regence BCBS |
| Bonus plan | Discretionary, verbal, Ray decides in December |
| Stay bonuses / retention agreements | **None** |

> **Finding:** A buyer cannot lock a single employee. Oregon's non-compete statute makes it
> practically impossible to bind Marisol, Dale, or Tyler even prospectively. The only available
> tools are stay bonuses and equity, and neither exists. This is the deepest structural weakness in
> the file after the license.

### 5.3 The succession candidate — Marisol Reyes

| Dimension | Assessment |
|---|---|
| Tenure | 9 years (March 2017) |
| Current role | Runs daily dispatch, route balancing, tech scheduling, callback triage, hiring screens, and carries ~40% of a residential route in peak season |
| Owns | Three Sisters Restaurant Group ($38,700) and St. Charles MOB C ($16,400) — $55,100 of revenue |
| Language | Fluent Spanish/English — relevant to 3 field employees and several commercial accounts |
| Respected by crew | **Yes, unambiguously.** Techs go to her before they go to Ray. |
| **Has she seen the P&L?** | **No. Never. Not once in nine years.** |
| Does she know revenue? | She guesses "somewhere around a million." |
| Does she know gross margin, or her own labor cost? | No |
| Does she set prices? | No — everything over $2,000 goes to Ray, and she does not know the pricing logic on anything below it |
| **Is she the licensed responsible party?** | **No.** She holds a 7A Commercial Applicator license. The **Operator License the business runs on names Ray.** She has never held 7B (wood-destroying), which the termite line requires. |
| Does she have a written employment agreement? | No |
| Does she have equity, phantom equity, or a stay bonus? | No |
| Has she been approached by competitors? | **Yes — twice in the last 18 months. Ray does not know.** |
| Compensation vs market | $72,500 vs a $78,000–$92,000 market range for an operations manager at this revenue in Central Oregon — **under-paid by 8–21%** |
| Time to make her a credible responsible party | 7A already held; **7B exam + supervised WDO experience: 6–9 months.** Operator License transfer: administrative, but requires her to be the named applicator and requires the ODA filing. |
| Time to make her a credible general manager | 12–18 months with monthly P&L exposure, pricing authority, and bank/vendor introductions |

> **Finding:** Marisol is the entire succession plan, she is under-paid, unbound, un-licensed for
> the responsible-party role, financially illiterate about the business she runs, and actively
> recruited. She is simultaneously the biggest asset and the biggest risk in the file.
> **A buyer will require her to sign before signing themselves.**

### 5.4 Key-person concentration

| Person | Revenue at risk if they leave | Why |
|---|---:|---|
| Ray Whitfield | **$1,420,300 (100%)** | Holds the Operator License. Without a licensed named applicator the company cannot legally apply pesticides for compensation. |
| Marisol Reyes | ~$412,000 (29%) | Dispatch collapses; 2 accounts she owns; crew attrition follows her |
| Dale Kovach | ~$99,400 (7%) | Only other 7B holder — the entire termite/WDO line stops |
| Tyler Brandt | ~$40,100 (2.8%) | Owns Wildhorse and Bend Self-Storage relationships |
| Bev Nakashima | Operational, not revenue | Only person besides Ray who can operate PestRoute Pro |

---

## 6. Owner dependency inventory

**25 things only Ray Whitfield does.** Total: **152.5 hours/month** of non-delegated owner work,
roughly 35 hours a week, inside a ~55-hour week (the balance is route work in season and general
supervision).

**Difficulty key:** 1 = document it and hand it over · 2 = a few weeks of shadowing ·
3 = months of training · 4 = requires licensing, credit, or authority Marisol does not have ·
5 = personal relationship, may not transfer at all

| # | What only Ray does | Frequency | Hrs/mo | Diff. | Could go to | Notes |
|---:|---|---|---:|---:|---|---|
| 1 | **Holds the ODA Pesticide Operator License the business legally operates under** | Continuous | 2.0 | **5** | Marisol (after 7B) or a hired licensed manager | If Ray walks on Monday, Cascade cannot legally spray on Tuesday. Everything else on this list is secondary to this. |
| 2 | Quotes and approves every job over $2,000 | 25–30×/mo | 14.0 | 3 | Marisol + a written pricing matrix | No price book exists. The logic is entirely in his head. |
| 3 | Runs the on-call phone nights and weekends, May–Sep | Nightly in season | 16.0 | 2 | Rotating tech schedule | Company number on all trucks is Ray's cell, since 2004 |
| 4 | Holds route sequencing and density knowledge (why margins are 52.5%) | Daily | 12.0 | **4** | Nobody today — needs a routing system first | This knowledge *is* the gross margin |
| 5 | **The Gil Prentice / Cascade Ridge relationship** | Weekly golf + calls | 12.0 | **5** | Nobody. Not transferable as-is. | 14% of revenue. See §4.3. |
| 6 | Knows which crews can be sent to which HOA and account | Daily dispatch overrides | 10.0 | **4** | Marisol, if written down | Sisters Ranch won't accept Josh; Larkspur wants Kenny only; Pine Meadow won't take anyone under 40 |
| 7 | Handles all escalated callbacks and complaints past Bev | 8–12/mo | 9.0 | 3 | Marisol | |
| 8 | Does all commercial contract renewals by phone | 3–4/mo | 9.0 | **4** | Marisol + a renewal calendar | No renewal calendar exists; he remembers the dates |
| 9 | Sole administrator of the PestRoute Pro desktop program | Daily | 8.0 | 2 | Bev partially; needs replacing entirely | Only Ray and Bev know the password |
| 10 | Handles the two problem customers (Corinne Baxter at Pine Meadow; Rusty Halvorsen at Tumalo Vineyard) | 3–6×/mo | 7.0 | **5** | Nobody currently | $76,000 combined revenue |
| 11 | Signs every check over $500 — sole authorized signatory | Weekly | 6.0 | 1 | Anyone, with a bank resolution | Trivially fixable, symbolically enormous |
| 12 | Trains every new technician personally via ride-alongs | Per hire, 4–6/yr | 6.0 | 3 | Dale + a written curriculum | No training curriculum exists |
| 13 | Personally performs Feb–Apr termite/WDO pre-inspections for realtors | 40–55 in Q1 | 6.0 (annualized; 18/mo in season) | **4** | Dale (has 7B), or Marisol after 7B | Realtors ask for Ray by name |
| 14 | Approves all chemical purchasing and signs Veseris orders | 2×/mo | 5.0 | 2 | Marisol with a spend limit | Veseris loyalty/rebate account is in **Ray's personal name** |
| 15 | Owns Bend-La Pine School District IPM compliance reporting and the rebid | Quarterly + annual | 5.0 | 3 | Marisol | $76,300 account, public-bid, non-assignable |
| 16 | Prices and renews all termite warranties (487 active) | Monthly batch | 4.0 | 3 | Dale + Marisol | Warranty liability is not booked or reserved anywhere |
| 17 | Reconciles the bank and reviews the P&L with the CPA | Monthly + annual | 4.0 | 2 | An outsourced bookkeeper + Marisol | Diane enters, Ray decides, nobody reviews |
| 18 | Owns the Columbia Bank relationship — LOC renewal, covenant conversations | Quarterly | 3.0 | **4** | New owner (credit-dependent) | Banker Anna Petrosyan has never met another Cascade employee |
| 19 | Final say on all hiring and firing | 4–6×/yr | 3.0 | 2 | Marisol | She screens; he decides |
| 20 | Approves payroll every cycle with Diane | Biweekly | 3.0 | 1 | Outsourced bookkeeper | |
| 21 | Owns the SAIF workers-comp and insurance-broker relationships | Annual + claims | 3.0 | 2 | Marisol / new owner | Broker: Mike Terrazas |
| 22 | Sets the annual price increase and writes the letter | Annual | 2.0 | 3 | Marisol + a pricing policy | Last done March 2024 |
| 23 | Approves all vehicle repairs and the fleet replacement decision | 3–4×/yr | 2.0 | 2 | Marisol with a capex policy | |
| 24 | Negotiates the shop lease with his brother-in-law Dean Marchetti | Annual touch | 1.0 | **5** | Nobody — the family discount ends at close | See §3.2 and §8.4 |
| 25 | **Personally guarantees 5 vehicle notes, the LOC, and the SBA 7(a) — $282,000** | Continuous | 0.5 | **4** | Buyer must refinance or assume; Ray needs a release at close | Ray has not asked his banker whether a release is available |
| | **Total** | | **152.5** | | | |

### 6.1 Owner dependency, summarized

| Cut | Hours/mo | % of total |
|---|---:|---:|
| Difficulty 1–2 (documentable / delegable within 90 days) — items 3, 9, 11, 14, 17, 19, 20, 21, 23 | 50.0 | 32.8% |
| Difficulty 3 (months of structured training) — items 2, 7, 12, 15, 16, 22 | 40.0 | 26.2% |
| Difficulty 4 (needs licensing, credit, or authority) — items 4, 6, 8, 13, 18, 25 | 40.5 | 26.6% |
| Difficulty 5 (personal relationships — may never transfer) — items 1, 5, 10, 24 | 22.0 | 14.4% |
| **Total** | **152.5** | 100.0% |

| Metric | Value |
|---|---:|
| Revenue that stops within 30 days if Ray disappears | **100%** (license) |
| Revenue where Ray is the sole relationship owner | **$575,800 (40.5%)** |
| Modeled revenue loss within 12 months if Ray exits abruptly (75% attrition on the above) | **$433,800 (30.5%)** |
| Hours/month transferable inside 90 days with documentation alone | 50.0 |
| Hours/month requiring 6–18 months of deliberate work | 102.5 |
| Estimated cost of the full transfer program (Phases 0–4, §12.4) | $49,200 (licensing, a field-service platform, Marisol's package, legal templates) |
| Estimated enterprise value created by it | **$340,000–$470,000** |

---

## 7. Suppliers, vendors and systems

### 7.1 Chemical supply concentration

| Supplier | TTM purchases | % of chemical spend | Terms | Written agreement |
|---|---:|---:|---|---|
| **Veseris** (formerly Univar ESS), Portland branch | $89,500 | **78.0%** | Net 30, 2%/10 (never taken) | **None** |
| Target Specialty Products, Portland | $16,100 | 14.0% | Net 30 | None |
| Do My Own / misc. online & local | $9,100 | 8.0% | Card | None |
| **Total chemical purchases** | **$114,700** | 100.0% | | |

*Purchases $114,700 + beginning inventory $36,500 − ending inventory $38,900 = COGS $112,300* ✓

| Supply risk | Detail |
|---|---|
| Sole-source exposure | Termidor SC (BASF) is available **only through Veseris** on Cascade's account. No backup distributor account has ever been opened. |
| Volume rebate | ~$4,200/yr, credited annually. **The loyalty account is registered in Ray Whitfield's personal name, not the corporation's.** Transferability at close is unconfirmed. |
| Price protection | None. Cascade pays list less a verbal 6% "Ray discount" that exists in the branch manager's head. |
| Credit line with Veseris | $60,000, secured by Ray's personal guarantee |
| Purchase approval | Ray only (see §6, item 14) |

### 7.2 Other vendors

| Vendor | Service | Annual cost | Terms | Diligence flag |
|---|---|---:|---|---|
| WEX | Fleet fuel cards | $37,800 | Net 15 | None |
| Cintas | Uniforms & shop mats | $4,080 | **5-yr evergreen auto-renew, next window Nov 2026** | Auto-renewal trap; 30-day notice required |
| SAIF Corporation | Workers' compensation | $9,800 | Annual, renews 7/1 | Exp mod rose 0.98 → **1.14** after 2024 |
| Paychex Flex | Payroll processing | $4,320 | Monthly | Clean |
| Hollis & Grieve CPAs | Compilation, tax, 1120-S | $8,580 | Annual | **Compiled only — no review, no audit, no QoE-ready workpapers** |
| High Desert Equipment Repair | Sprayer/rig service | $6,200 | Per job | Clean |
| Karnopp Petersen LLP | Employment counsel | $14,200 (one-time, FY25) | Hourly | Engaged only reactively |
| Bell Laboratories (via Veseris) | Bait stations | in chemical spend | | |
| Arlen Voss | Fumigation tent work | $18,400 | 1099 | **Misclassification risk — see §8.7** |

### 7.3 Software and systems stack

| System | What it is | In use since | Annual cost | The problem |
|---|---|---:|---:|---|
| **Route & scheduling: "PestRoute Pro 4.2"** | Windows desktop application | 2008 | $0 | **Vendor's last update was 2011. No support contract exists. It runs on a Dell OptiPlex 780 under Bev's desk on Windows 7, off the network. No API. Export is a fixed-width text dump. The only backup is a USB stick Diane takes home on Fridays.** |
| **Field tickets** | 3-part carbonless NCR paper | 2004 | $2,900 print | **~780 tickets/month, ~9,400/year. Filed in banker's boxes on the shop mezzanine (2019–2026); 2004–2018 are in Ray's garage. Service history is not queryable. Chemical usage per job cannot be reconstructed at scale.** |
| Accounting | QuickBooks Desktop Pro **2019** | 2019 | $0 | **Unsupported by Intuit since May 2022. Single-user, installed on Diane's personal home laptop. Reconciled quarterly, not monthly.** |
| Payroll | Paychex Flex | 2017 | $4,320 | The one modern system in the building |
| Card processing | Square (residential card-on-file) + a legacy First Data terminal | 2018 / 2011 | in merchant fees | Two disconnected systems; no reconciliation between them and QuickBooks |
| Email | `cascadepestbend@gmail.com` (Ray's personal Gmail) + `ray@cascadepestcontrol.com` forwarding into it | 2004 | $0 | **All commercial correspondence and every pricing history lives in a personal Gmail account that is not a corporate asset and cannot be conveyed at close.** |
| Phone | Ooma Office VoIP, 3 lines; after-hours → Ray's cell | 2016 | $1,080 | No call recording, no call logging, no lead capture, no attribution |
| **Website** | `cascadepestcontrol.com`, WordPress **5.2** | Built 2014, last content update **June 2019** | $180 hosting | **Not mobile-responsive. No SSL until 2023. No lead form — the contact "button" is an image of a phone number. Built by Ray's nephew, who has the only admin credentials and now lives in Boise.** |
| Google Business Profile | 187 reviews, 4.7★ | 2012 | $0 | **The actual lead engine — 61% of new residential customers. Owned inside Ray's personal Google account.** |
| CRM | **None** | — | — | The customer database is: PestRoute Pro (1,043 residential), a spreadsheet Marisol keeps (58 commercial), and Ray's memory |
| Backups / disaster recovery | The Friday USB stick | — | $0 | No offsite, no cloud, no tested restore, ever |
| Cybersecurity | None | — | $0 | No MFA, shared passwords on a laminated card by the printer |

> **Finding — the diligence blocker.** A buyer's QoE provider will ask for: revenue by customer by
> month for 36 months, service history by account, churn by cohort, and chemical usage by job.
> Cascade can produce **none of these** without manual reconstruction from paper. Handover's estimate
> is **120–180 hours of clerical work**, or roughly **$6,000–$9,000**, to build the data room —
> and that work must happen *before* an LOI, because after an LOI it looks like the seller is
> hiding something.
>
> Cost to replace the stack (a modern field-service platform — ServSuite, PestPac, Briostack, or
> FieldRoutes): **$9,000–$14,000 in year one** including data migration and training.
> **Estimated multiple impact of doing it: +0.3× to +0.5× SDE ($109,000–$181,000).**

---

## 8. Legal and risk

### 8.1 The 2025 wage-and-hour claim — settled, and not over

| Field | Detail |
|---|---|
| Claimant | **Rodrigo Salcedo**, route technician, Mar 2022 – Nov 2024 |
| Forum | Oregon Bureau of Labor and Industries (BOLI), Wage and Hour Division |
| Filed | February 19, 2025 |
| Allegations | Unpaid drive time from the shop to the first stop and from the last stop back; missed and un-provided rest breaks under ORS 653.261 / OAR 839-020-0050; failure to maintain accurate time records |
| Counsel | Karnopp Petersen LLP, Bend |
| Resolution | **Settled September 12, 2025 — $18,000, no admission of liability, mutual release** |
| Legal fees | $14,200 |
| Total P&L impact (FY2025 and TTM) | **$32,200** |
| Insurance coverage | **None. Cascade carries no EPLI.** Paid entirely out of pocket. |

**Why this is still an open exposure:**

Cascade changed nothing after settling. There is still no written meal-and-rest-break policy, still
no consistent drive-time pay practice, and still no reliable time records — techs write start and
stop times on the same NCR ticket as the service notes.

| Residual exposure model | Value |
|---|---:|
| Field employees potentially affected | 7 |
| Estimated unpaid time per day | ~18 minutes |
| Working days per year | 240 |
| Oregon lookback period | 3 years (6 years for some contract claims) |
| Loaded hourly rate | ~$31 |
| Base exposure | 7 × 0.3 hr × 240 × 3 × $31 = **$46,900** |
| With ORS 652.150 penalty wages (up to 30 days' pay per employee) | **$85,000 – $140,000** |
| Probability a buyer's counsel raises it | **100%** — the settled claim is a roadmap |
| Likely deal treatment | Special indemnity, uncapped or separately escrowed, 3-yr survival |
| **Cost to fix now** | ~$3,500 (written policy + a time-tracking app + a 3-year back-pay true-up) |

### 8.2 The 2023 license gap

| Field | Detail |
|---|---|
| License | Ray Whitfield, ODA Commercial Pesticide Applicator #AG-L1041273 |
| Lapsed | January 1, 2023 (renewal not filed) |
| Renewed | **March 14, 2023 — a 72-day gap** |
| Revenue applied during the gap | **~$147,000** |
| Regulatory outcome | ODA Notice of Noncompliance, Case 23-PS-0418; **$1,200 civil penalty**, paid April 2023 |
| Root cause | The renewal notice went to `cascadepestbend@gmail.com` and Ray was on a fishing trip |
| Why it still matters | (a) During the gap the corporation's **Operator License had no qualifying named applicator**, so arguably the *company* was unlicensed, not just Ray. (b) The Bend-La Pine School District contract contains an affirmative licensing representation — a 2023 breach of that rep is a live question. (c) Ray will have to sign a licensing rep and warranty at close, and this makes that rep untrue as written. |
| Likely deal treatment | Disclosure schedule item; specific indemnity; possible school-district notification |
| **Cost to fix now** | $0 — set a calendar reminder and move renewals to a monitored corporate mailbox |

### 8.3 Employment documentation

| Item | Status | Buyer impact |
|---|---|---|
| Written employment agreements | **0 of 11** | No ability to bind anyone |
| Non-competes | **0 of 11** | ORS 653.295 makes these near-impossible in Oregon below ~$120,000 salary — only Ray qualifies |
| Non-solicits (customer and employee) | **0 of 11** | A departing Marisol could take the crew and the book, lawfully |
| Confidentiality / trade secret | **0 of 11** | The customer list has no legal protection |
| IP assignment | **0 of 11** | Immaterial here, but a checklist failure |
| At-will acknowledgments | **0 of 11** | |
| Handbook acknowledgment signatures | **0 of 11** | 2014 binder, never acknowledged |
| I-9 completeness | **8 of 11** | 3 incomplete — ICE penalties $281–$2,789 per form |
| Written job descriptions | None | Complicates the exempt/non-exempt analysis for Marisol |
| **Cost to fix** | **~$4,500** (Oregon employment counsel, template set, one afternoon of signatures) | |

### 8.4 The shop lease — related party

| Field | Detail |
|---|---|
| Premises | 61 SE Glenwood Dr, Suite B, Bend, OR 97702 — 4,800 sq ft shop + office + fenced yard |
| Landlord | **Glenwood Holdings LLC — sole member Dean Marchetti, Diane Whitfield's brother** |
| Rent | $3,200/mo NNN = $38,400/yr = **$8.00/sf/yr** |
| Market | $12.60–$14.40/sf/yr NNN (Compass Commercial Bend industrial-flex survey, Q1 2026) |
| **Below-market subsidy** | **~$14,400/yr** |
| Last increase | 2019 |
| Term | Through **May 31, 2029** (~3 years remaining) |
| Option | One 3-year renewal at "then-prevailing market rent" — **uncapped, undefined, no arbitration mechanism** |
| Assignment | Landlord's written consent required, not to be unreasonably withheld |
| Estoppel certificate | **None on file** |
| SNDA | None |
| Environmental | **No Phase I ESA has ever been performed.** Pesticides and rodenticides are stored on site in a bunded room built by Ray in 2011 with no engineering sign-off. A 250-gallon above-ground diesel tank was installed in 2009; there are no secondary-containment inspection records. |
| Buyer view | (1) SDE must be reduced $14,400. (2) At the 2029 option the buyer faces a $14,400+ step-up with no cap. (3) The family relationship ends the day Ray signs, and Dean Marchetti has no reason to be generous. (4) A lender will require a Phase I; if it comes back with a recognized environmental condition, this is a deal-stopper, not a haggle. |
| **Recommended fix** | Negotiate a market-rate amendment *now*, with a defined option rent (CPI-capped at 3%/yr), landlord consent to assignment pre-granted, and an estoppel — **before** Ray tells his brother-in-law he is selling. Order a Phase I ESA ($2,800–$4,200). |

### 8.5 Insurance

| Coverage | Carrier | Limits | Annual premium | Renewal | Assessment |
|---|---|---|---:|---|---|
| Commercial General Liability | Cincinnati Insurance | $1M occ / $2M agg | $11,400 | 3/1/2027 | Adequate |
| Commercial Auto (9 vehicles) | Progressive Commercial | $1M CSL | $18,900 | 3/1/2027 | **Quoted up 19% for 2026 after the 2024 incident** |
| Workers' Compensation | SAIF Corporation | Statutory | $9,800 | 7/1/2026 (just renewed) | **Exp mod 1.14, up from 0.98** |
| Umbrella / Excess | Cincinnati Insurance | $2M | $2,300 | 3/1/2027 | Thin for a chemical applicator |
| Bonds & miscellaneous | Various | — | $1,300 | Various | |
| **Total premiums** | | | **$43,700** | | *ties to opex line 7* ✓ |
| **Pesticide / pollution liability endorsement** | Cincinnati (endorsement) | **$500,000 sublimit** | in GL | 3/1/2027 | **INADEQUATE — the Bend-La Pine School District IPM contract requires $1,000,000. Cascade has been in technical breach of that contract since 2021.** |
| **EPLI (employment practices)** | **NONE** | — | — | — | **Would have covered the 2025 BOLI claim in full** |
| **Cyber liability** | **NONE** | — | — | — | Customer PII and stored card data on an unsupported Windows 7 machine |
| Key-person life insurance | **NONE** | — | — | — | On a business that legally cannot operate without Ray |
| Broker | Mike Terrazas, PayneWest/Marsh McLennan Agency, Bend | | | | Relationship is Ray's alone |

Loss runs (5 years, requested): 2 GL claims (both closed, $4,100 total), 3 auto claims
($22,700 total, plus **one unreported — see §8.6**), 4 workers' comp claims ($31,400, driving the
exp-mod increase).

### 8.6 The 2024 uninsured vehicle incident

| Field | Detail |
|---|---|
| Date | September 11, 2024 |
| Employee | Kenny Ahearn |
| What happened | Backed the 2018 Transit into a garage door and a parked Audi A5 at Cinder Butte Apartments |
| Cost | **$9,800, paid in cash by Ray** — recorded in FY2024 "Other expense" (this is the FY2024 $9,800 other-expense line) |
| Reported to Progressive | **No** |
| Police report | **None** |
| Signed release from the Audi's owner | **None** |
| Why Ray did it | To avoid a claim on the auto policy and a further exp-mod hit |
| Residual risk | (1) An unreleased third-party bodily-injury/property-damage tail with no statute run yet. (2) Failure to report a covered loss may constitute a policy condition breach, giving Progressive grounds to contest a future claim. (3) **The loss runs a buyer requests understate Cascade's true claim frequency**, which is itself a misrepresentation risk at closing. |
| Deal treatment | Disclosure schedule; specific indemnity; buyer's insurance broker will re-rate |

### 8.7 Worker classification — Arlen Voss

| Field | Detail |
|---|---|
| Individual | Arlen Voss, fumigation tent work |
| TTM payments | **$18,400** (this is the entire "Subcontracted fumigation" COGS line) |
| Classification | 1099-NEC |
| Since | 2019 |
| Facts against the classification | Works only for Cascade; uses Cascade's equipment and chemicals; is scheduled by Cascade's dispatcher; wears a Cascade shirt; is paid hourly; performs work integral to Cascade's business |
| Applicable test | Oregon's ORS 670.600 independent-contractor test — he likely fails "free from direction and control," "independently established business," and "significant investment" |
| Exposure | Back payroll taxes, penalties, and interest for 7 years, plus workers' comp premium true-up with SAIF and potential BOLI wage claims. **Estimated $34,000–$71,000.** |
| Deal treatment | Reclassify to W-2 before going to market, or carve out and indemnify |

### 8.8 Other legal items

| Item | Status |
|---|---|
| Corporate records | Articles and 2009 conversion documents on file. **No annual minutes since 2016.** Stock ledger is a single handwritten page. Buyer's counsel will require ratifying resolutions. |
| Litigation history | One BOLI claim (2025, settled). No lawsuits filed or threatened. |
| Liens / UCC filings | 5 vehicle liens; 1 blanket UCC-1 from Columbia Bank securing the SBA 7(a) and the LOC |
| Tax | 1120-S filed timely all years. Oregon CAT return filed (commercial activity above $1M threshold). **No sales tax — Oregon has none.** No IRS or DOR examinations. |
| Termite warranty liability | **487 active warranties, no reserve booked, no actuarial estimate.** Estimated tail liability $22,000–$48,000. Buyer will require a reserve or an indemnity. |
| Change-of-control consents required | **6 accounts, $352,300 (24.8% of revenue)** — none pre-cleared |
| CCB license for exclusion carpentry | **Absent.** $54,800/yr of work may require it. ORS 701.005 exposure; CCB penalties up to $5,000/violation. |
| Data privacy | Stored card data on an unsupported Windows 7 machine; PCI-DSS non-compliant |
| Safety program | 2014 binder; no documented tailgate meetings; no respirator fit testing records; **OSHA 300 logs not maintained** (Cascade is at the 11-employee threshold) |
| Chemical recordkeeping | ORS 634.146 requires application records for 3 years. Cascade's records exist only as paper tickets in boxes — technically compliant, practically unproducible. |

---

## 9. Deal context

### 9.1 Ray's price expectation vs the defensible range

| | Value | Implied multiple of defensible SDE | Implied multiple of revenue |
|---|---:|---:|---:|
| **Ray's asking price** | **$4,200,000** | **11.6×** | 2.96× |
| Defensible range — low | $940,000 | 2.60× | 0.66× |
| Defensible range — midpoint | **$1,067,000** | **2.95×** | **0.75×** |
| Defensible range — high | $1,194,000 | 3.30× | 0.84× |
| Post-remediation range (12–18 months of work) | $1,309,000 – $1,540,000 | 3.40× – 4.00× | 0.92× – 1.08× |
| **The gap Ray is carrying** | **$3,133,000** | | |

### 9.2 Where the $4.2 million came from

Ray's number is anchored on a single transaction he heard about at a Bend Chamber lunch.

| | Deschutes Termite & Pest (Nov 2024) | Cascade Pest Control (today) |
|---|---|---|
| Buyer | Meridian Pest Partners (Dallas, PE-backed roll-up) | TBD |
| Price | **$4,180,000** | — |
| Revenue | $3,100,000 | $1,420,300 |
| SDE | $1,020,000 | $361,700 |
| **Multiple paid** | **4.1× SDE** | — |
| Owner's role at sale | Chairman; a hired GM had run operations for 5 years | **Owner is the operator, the license, and the sales team** |
| Licensed responsible party | A W-2 general manager | **The seller personally** |
| Commercial revenue under written contract | 38% of total, all with assignment rights | 43.4% overall, 20.4% on handshake |
| Largest customer | 6.2% | **14.0%, handshake** |
| Systems | ServSuite CRM, fully digital | 2011 desktop program and paper tickets |
| Residential churn | 6.1% | 18.4% |
| Financials | Reviewed, with a completed sell-side QoE | Compiled only |

**The honest translation:** Ray heard "$4.2 million" and did not hear "4.1× a $1.02 million SDE at a
business twice the size that had already done everything Handover is about to ask him to do."
Cascade at Deschutes Termite's 4.1× multiple would be **$1,483,000** — which is almost exactly the
top of Cascade's *post-remediation* range. The comp is not wrong. It is a description of the
finish line, priced as if Ray were already standing on it.

### 9.3 Comparable multiple framework

| Segment | Typical multiple | Where Cascade sits |
|---|---|---|
| Pest control, SDE < $250k, owner-operated | 2.0× – 2.75× SDE | Above this |
| **Pest control, SDE $250k–$500k, owner-dependent, weak systems** | **2.5× – 3.25× SDE** | **← Cascade today** |
| Pest control, SDE $250k–$500k, manager-run, contracted, on a modern CRM | 3.25× – 4.25× SDE | ← Cascade after remediation |
| Pest control, SDE $500k–$1M, manager-run | 3.5× – 4.5× SDE | |
| Pest control platform, EBITDA > $1.5M | 6× – 9× EBITDA | |
| Revenue multiple, sub-$2M pest control | 0.65× – 1.10× revenue | Cascade midpoint = 0.75× |

Multiple adjustments Handover applies to Cascade's base:

| Factor | Adjustment |
|---|---:|
| Base multiple, this size and segment | 3.00× |
| Recurring revenue 82.1% | +0.35× |
| 22-year operating history, stable margins, growing market | +0.20× |
| Owner holds the operating license personally | **−0.40×** |
| Top customer 14% on a handshake | **−0.30×** |
| No written employment agreements, unbindable key employee | **−0.20×** |
| 2011 desktop system, paper tickets, no exportable data | **−0.25×** |
| Open wage-and-hour exposure, no EPLI | **−0.15×** |
| Related-party lease with an uncapped option | **−0.10×** |
| Compiled financials only, no QoE | **−0.20×** |
| **Net** | **1.95×** — floored at the segment low of **2.60×** given the underlying revenue quality |

### 9.4 Debt to be retired at closing

| Item | Amount | Treatment |
|---|---:|---|
| Line of credit — Columbia Bank | 62,000 | Paid off at close from proceeds |
| SBA 7(a) — Columbia Bank | 71,400 | Paid off at close (SBA will not permit assumption alongside new 7(a) financing) |
| Vehicle notes (5) | 148,600 | Paid off at close; **Ray requires a written release of his personal guarantees — he has not yet asked for one** |
| **Total funded debt retired** | **282,000** | |
| Loan from shareholder | 35,000 | Repaid to Ray, or forgiven as a purchase-price adjustment |

> **Ray's personal guarantees do not evaporate at closing.** They are released only if each lender
> agrees in writing. A guarantee that survives means Ray has sold the company and kept the risk. This
> is the item most commonly missed by first-time sellers and it belongs on the pre-LOI checklist.

### 9.5 Structure — what Ray wants vs what buyers will offer

| Term | Ray's position | Market reality for a $1.07M SBA-financed deal |
|---|---|---|
| Price | $4,200,000 | $940,000 – $1,194,000 |
| Form | 100% cash at close | 65–75% cash, 15–20% seller note, 10% escrow |
| **Seller note** | **"I'm not carrying paper on my own buyer."** | **Required.** SBA 7(a) lenders demand a seller note on full standby (no payments for 24 months) as part of the equity injection. Without it, the buyer cannot close. **This is not a negotiating position — it is a financing condition.** |
| Escrow / holdback | None | 10% ($106,700), 18 months, plus a separate retention holdback tied to Cascade Ridge |
| Earnout | "Absolutely not" | Likely on the top-5 accounts, 12-month retention test |
| Working capital peg | Not considered | 12-month average, ~$21,700. **Worth ±$130,000 depending on closing month.** |
| Reps & warranties survival | Not considered | 18–24 months general; 3–6 years for tax, employment, and licensing |
| Special indemnities | Not considered | Wage-and-hour, 1099 classification, 2023 license gap, unreported 2024 incident |
| Personal guarantee release | Assumed automatic | Must be negotiated with each of 4 lenders separately |
| Non-compete from Ray | "Sure, I'm retiring" | 5 years, 50-mile radius — standard and he will sign it |
| **Transition period** | **"Ninety days to introduce folks around."** | **12 months full-time, then 24 months of consulting at 10–15 hrs/month.** For a business where the seller holds the license, a buyer may require **18 months** or a licensed GM hired and seasoned *before* close. |
| Consulting comp | Not discussed | $6,000–$9,000/mo during the full-time year |

### 9.6 Ray's actual net proceeds

**Scenario A — sell today at the defensible midpoint, $1,067,000**

| Line | Amount |
|---|---:|
| Enterprise value (cash-free, debt-free) | 1,067,000 |
| Less: funded debt retired | (282,000) |
| Less: broker / M&A advisory fee (8%) | (85,360) |
| Less: transaction legal, QoE, and accounting | (42,000) |
| **Gross proceeds to seller before tax** | **657,640** |
| Less: estimated taxes (below) | (326,000) |
| **Net after-tax proceeds** | **331,640** |
| Of which held in escrow 18 months (10% of EV) | (106,700) |
| **Cash actually in Ray's account at closing** | **~224,940** |

*Tax detail, Scenario A — Oregon S-corp asset sale*

| Allocation | Amount | Basis | Gain | Character | Rate | Tax |
|---|---:|---:|---:|---|---:|---:|
| Goodwill & intangibles | 895,000 | 0 | 895,000 | LT capital gain | 20% fed + 9.9% OR = 29.9% | 267,605 |
| Equipment & vehicles | 172,000 | 47,000 | 125,000 | §1245 recapture, ordinary | 37% fed + 9.9% OR = 46.9% | 58,625 |
| **Total** | **1,067,000** | **47,000** | **1,020,000** | | | **326,230** |

*Net investment income tax excluded on the assumption Ray materially participates. If the LTCG rate
lands at 15% rather than 20%, the tax falls ~$44,750 and net proceeds rise to ~$376,000.*

**Scenario B — 12–18 months of remediation, then sell at $1,425,000**

| Line | Amount |
|---|---:|
| Enterprise value | 1,425,000 |
| Less: funded debt retired | (282,000) |
| Less: broker fee (8%) | (114,000) |
| Less: transaction legal, QoE, accounting | (45,000) |
| **Gross proceeds before tax** | **984,000** |
| Less: estimated taxes (goodwill 1,253,000 @ 29.9% = 374,647; recapture 125,000 @ 46.9% = 58,625) | (433,000) |
| **Net after-tax proceeds** | **551,000** |
| **Improvement over Scenario A** | **+$219,360** |
| Cost of the remediation program (Phases 0–4, §12.4) | ($49,200) |
| **Net gain to Ray from doing the work** | **~$170,000** |

**Scenario C — Ray's expectation**

| Line | Amount |
|---|---:|
| Enterprise value | 4,200,000 |
| Net after-tax proceeds (same fee and tax logic) | ~2,340,000 |
| Probability of achieving this price | **Effectively zero at any credible multiple** |

### 9.7 The gap that has to be said out loud

| | Amount |
|---|---:|
| What Ray told his CPA he needs to retire on | **$1,600,000** |
| Net after-tax proceeds, sell today | **$331,640** |
| **Shortfall** | **$1,268,360** |
| Net after-tax proceeds, post-remediation | $551,000 |
| Remaining shortfall after doing everything Handover recommends | **$1,049,000** |

> **The hardest conversation in the file.** Remediation is worth roughly $219,000 after tax and Ray
> should absolutely do it — it is the highest-return 18 months of work available to him. But it does
> not close a $1.27 million gap, and no amount of exit-readiness work will. Ray's retirement plan
> requires either (a) other assets Handover has not been shown, (b) a materially longer runway
> growing SDE toward $500k+, where the multiple itself steps up, or (c) a revised retirement plan.
>
> Ray's expectation is not greed. He has spent 22 years being told by everyone in Bend that he built
> something great — and he did. Nobody has ever explained to him that "great business" and
> "transferable asset" are two different things, and that he owns the first one.

---

## 10. The February story

Every advisor tells a seller their business is seasonal. Cascade's February is more specific than
that: it is a repeating, predictable, five-part failure that a buyer will see in month one of
diligence and price accordingly.

### 10.1 What February looks like

| | Feb 2026 |
|---|---:|
| Revenue | $63,900 (4.5% of the year, index 54) |
| Revenue vs July | **38.6%** of the peak month |
| Gross profit | $23,000 |
| Operating expenses (essentially fixed) | $57,300 |
| **Net loss for the month** | **($35,900)** |
| Cash at month-end | $18,300 |
| Line of credit drawn | $78,000 (rising to $95,000 in March) |
| Days of operating cash on hand | **~9** |

### 10.2 The five things that break

**1. Cash.** Revenue is 38.6% of peak while payroll, rent, insurance, and truck notes are 100% of
peak. Cascade burns ~$36,000 in February and ~$30,000 in January. Cash falls from $71,400 at the end
of December to $18,300 at the end of February — nine days of operating cash — and the line of credit
carries the business to the April thaw, peaking at $95,000 in March against a $150,000 limit. The
covenant clean-down was met in September 2025 by nine days.

**2. Two techs go.** Marcus Feil is furloughed January 15 to March 15 every year and collects
unemployment; Ray calls it "the winter thing" and Marcus calls it being laid off. Brianna Lutz took a
seasonal job at Mt. Bachelor from January to March 2025 and told Bev she wasn't sure she was coming
back. She came back. **There is no guarantee she does it again**, and Cascade has no written
agreement with her, no stay bonus, and no bench. Recruiting a licensed 7A applicator in Central
Oregon takes 60–90 days, which means a February departure is an unfilled route through May — the
month the money starts.

**3. Ray goes back into the field.** Realtors call Ray directly for WDO pre-inspections ahead of
spring closings. He personally did **47 inspections in February and March 2026** at ~$185 each
(~$8,700), because the only other 7B holder is Dale Kovach and Dale is covering the commercial route
that Marcus isn't running. So in the month with the least cash and the fewest people, the owner —
who is also the license, the bank relationship, the pricing engine, and the #1 customer relationship
— spends his days in crawlspaces with a moisture meter.

**4. The license renewals.** All ODA applicator licenses and the corporate Operator License expire
December 31. Renewal filings, CEU credit reconciliation, and the fee run land in January and
February. **This is exactly the window in which the 2023 lapse occurred** — the notice went to Ray's
personal Gmail while he was on a fishing trip, and Cascade applied ~$147,000 of pesticides over 72
days without a qualifying licensed applicator. Nothing about the process has changed since.

**5. The insurance renewal.** GL, commercial auto, and the umbrella all renew March 1. Workers' comp
renews July 1, and the SAIF experience modifier rose from 0.98 to 1.14 after 2024. The 2026 auto
quote came back **up 19%** on the strength of a loss history that is *already understated* by the
unreported September 2024 incident. So the largest fixed-cost increase of the year gets negotiated in
the month with nine days of cash, by the man who is currently under a house in Tumalo.

### 10.3 Also landing in February

| Item | Impact |
|---|---|
| SAIF workers' comp premium audit | Payroll true-up, typically $2,000–$5,000 owed |
| Pre-season chemical stock-up order to Veseris | $41,000–$48,000, net-30, stretched to 55+ days |
| Annual residential plan renewal billing (January) | Deferred revenue peaks at $68,900 on 2/28 vs $46,800 on 6/30 — **Cascade is holding $68,900 of customers' money in the month it has $18,300 of cash** |
| Bend Chamber annual dues + golf club annual assessment | $8,400 club, billed in one January hit |
| Truck registrations and DEQ | ~$1,900 |
| CPA's 1120-S prep engagement begins | The one month Ray actually looks at last year's numbers |

### 10.4 Why a buyer cares more than Ray does

Ray's view is that February is weather and you get through it — and for an owner with 22 years of
scar tissue and a personally guaranteed line of credit, that is true. For a buyer it is a different
object entirely:

1. **It sets the working capital peg.** The February trough is what makes the 12-month average
   NWC $21,700 instead of the $81,400 Ray sees on his June balance sheet. Closing in Q1 costs Ray
   roughly $130,000 versus closing in Q3. Nobody has told him.
2. **It sets the debt service test.** A lender models the trough, not the average. Four consecutive
   negative-income months against a fixed SBA payment is why the DSCR in §3.4 comes out at 1.21×.
3. **It is a covenant risk disclosed at exactly the wrong time.** A missed clean-down surfacing
   during diligence is a repricing event, not a footnote.
4. **It is the concentrated form of every other problem in the file.** February is when the
   owner-dependency, the thin bench, the unbindable employees, the license process, and the cash
   fragility all arrive in the same four weeks. It is the month the business is honest.

### 10.5 What fixes it

| Fix | Cost | Effect |
|---|---:|---|
| Sell winter mosquito/rodent monitoring and attic-insulation inspections into the residential book | Sales time only | +$40,000–$60,000 of Q1 revenue |
| Move 40% of the residential book to level monthly billing (12 equal payments) | Included in a new field-service platform | Smooths ~$96,000 of cash into Dec–Mar |
| Close DSO from 48 to 32 days | ~$0 (autopay + e-invoicing) | Releases ~$62,200, most of it usable in Q1 |
| Shift the pre-season Veseris order to March with negotiated 60-day terms | Negotiation only | Defers ~$45,000 out of the trough |
| Convert Marcus to year-round with winter exclusion and insulation work | ~$11,000 of winter wage cost | Ends the annual furlough, removes a flight risk |
| Move license renewals to a monitored corporate mailbox with a 90-day reminder | $0 | Eliminates a repeat of 2023 |
| **Combined** | **~$11,000** | **Peak LOC draw falls from $95,000 to roughly $30,000; the number of negative-income months falls from 4 to 1** |

---

## 11. Interview quotes — Ray Whitfield

*Recorded across three Handover intake sessions, June 24, July 8, and July 22, 2026. Lightly
trimmed for length; wording unchanged. These are the provenance citations for the playbook.*

> **Q1 — On knowing the numbers**
> "I don't need to look at a spreadsheet to know how we're doing. I can tell you by the third week
> of June whether it's a good year, just from how tired I am."

> **Q2 — On the #1 account**
> "Gil and I have been doing business on a handshake since '11. You put a contract in front of that
> man and he'll think you don't trust him. That's the last thing I'm gonna do."

> **Q3 — On his operations lead**
> "Marisol runs the day-to-day. She's better at it than I am, honestly. No, she's never seen the
> P&L — why would she? That's not her job."

> **Q4 — On quoting**
> "Every quote over two grand comes through me. It's not that I don't trust the guys. It's that
> they'll leave money on the table and never know they did it."

> **Q5 — On February**
> "February's just February. You get through it. I've been getting through it for twenty-two years."

> **Q6 — On the license**
> "The license is in my name, yeah. Has to be somebody's name."

> **Q7 — On software**
> "We tried one of those cloud programs back in — must've been '16. Salesman came out from Portland
> with a laptop. Bev couldn't make heads or tails of it and we sent it back inside the trial window.
> The paper tickets work. Boys know how to fill out a ticket."

> **Q8 — On the two problem customers**
> "There's two customers I won't put anybody else on. Corinne over at Pine Meadow will chew up a
> young tech and spit him out. She's fine with me. We've got an understanding."

> **Q9 — On his wife's role**
> "Diane does the books. Six, seven hours a week, mostly Sunday nights at the kitchen table. She's
> on payroll for thirty-eight because that's what the CPA said made sense back whenever. She's been
> doing it since '06."

> **Q10 — On the price**
> "A fella I know sold Deschutes Termite to one of those roll-up outfits out of Texas for
> four-point-two. Similar size operation, right down the road. So that's my number. I'm not gonna
> take a haircut because somebody in a fleece vest tells me to."

> **Q11 — On seller financing**
> "I'm not carrying paper on my own buyer. If somebody wants it, they can go get a loan like I did.
> I didn't have anybody carrying me in 2004."

> **Q12 — On the BOLI claim**
> "Rodrigo thing? That was a nothing. Lawyer said pay him and move on, so we paid him and moved on.
> Eighteen grand to make it go away. Cheaper than being right."

> **Q13 — On the boat**
> "The boat's a business expense. I've closed more work on that boat than I have in this office."

> **Q14 — On dispatch**
> "I know which of my guys can go into Sisters Ranch and which ones can't. That's not written down
> anywhere. That's twenty-two years of knowing people."

> **Q15 — On the customer list**
> "Nobody's ever asked me for a customer list. I guess it'd be in the program. Bev could probably
> print something off, if you gave her a day."

> **Q16 — On the lease**
> "Dean owns the building. He's Diane's brother. Thirty-two hundred a month, and he hasn't raised
> it since — I want to say 2019? He's been good to us. Real good to us."

> **Q17 — On the transition**
> "Eighteen, twenty-four months and I'm done. Diane's already picked out the place in Sunriver.
> I'll stay on ninety days to introduce folks around, but I'm not working for somebody else in my
> own shop. That's not what this was for."

> **Q18 — On the website**
> "The website? Lord. My nephew built that thing when he was in school. He's in Boise now.
> People find us on the Google map thing anyway — we've got a hundred and eighty-some reviews,
> four-point-seven. That's what brings 'em in."

> **Q19 — On February termite work**
> "I did forty-some termite inspections myself this last February and March. Realtors call me
> direct. They don't want the kid, they want me. Been that way since before some of these agents
> had a license."

> **Q20 — On the 2023 license lapse**
> "License lapsed once, back in '23. Ninety days maybe? Less. The state sent a letter, we paid
> twelve hundred bucks, it was handled. Nobody got hurt, nothing got sprayed wrong."

> **Q21 — On the trainee**
> "Marcus is a trainee. He rides with somebody. Well — mostly. In June everybody's got their own
> truck, that's just how it is. You can't have two guys in a truck in June."

> **Q22 — On his best technician**
> "Tyler asked me about buying in a while back. Couple years ago now. I told him let's talk about
> it sometime. Haven't circled back on that."

> **Q23 — On the on-call phone**
> "I still take the on-call phone May through September. It's my phone number on the trucks. Been
> my number since 2004. What am I gonna do, change the trucks?"

> **Q24 — On what he expects to walk away with**
> "My CPA says after everything I'm looking at maybe a million-six in the bank. That's what we
> planned around. Diane's got the Sunriver place picked out and her mother's care isn't getting
> cheaper."

### 11.1 Quote-to-finding index

| Quote | Cites | Section |
|---|---|---|
| Q1, Q15, Q7 | No management reporting; no exportable customer data | §7.3, §12.2 gap 4 |
| Q2, Q13 | The Cascade Ridge handshake; the golf membership add-back | §4.3, §3.1 |
| Q3 | Marisol has never seen the P&L | §5.3 |
| Q4, Q14 | Pricing and dispatch knowledge held only by the owner | §6 items 2, 6 |
| Q5, Q19 | The February cash and staffing trough | §10 |
| Q6, Q20 | The Operator License and the 2023 lapse | §1.5, §8.2 |
| Q8 | Untransferable problem-customer relationships | §6 item 10 |
| Q9 | Diane's above-market compensation | §3.1 |
| Q10, Q24 | The $4.2M anchor and the $1.6M expectation | §9.2, §9.7 |
| Q11 | Seller-note refusal vs SBA financing reality | §9.5 |
| Q12 | The BOLI settlement and the unremediated exposure | §8.1 |
| Q16 | Related-party lease | §3.2, §8.4 |
| Q17 | 90-day transition vs 12–18 months required | §9.5 |
| Q18 | Website and the Google Business Profile in a personal account | §7.3 |
| Q21 | Trainee supervision compliance | §1.5, §8.8 |
| Q22 | Tyler Brandt flight risk, never followed up | §5.1 |
| Q23 | On-call phone and the company number | §6 item 3 |

---

## 12. Expected analysis output

### 12.1 Pillar scores

| # | Pillar | Weight | Score | Weighted | Read |
|---:|---|---:|---:|---:|---|
| 1 | **Owner dependency** | 20% | **31** | 6.20 | 152.5 hrs/mo of non-delegated work; the owner personally holds the license the business operates under; 30.5% of revenue is his personal relationship |
| 2 | **Financial hygiene** | 15% | **62** | 9.30 | Books are consistent and margins are stable — but compiled only, QuickBooks 2019 on a home laptop, quarterly reconciliation, no job costing, no margin by line, no reserve for warranties |
| 3 | **Revenue quality** | 15% | **88** | 13.20 | The best thing in the file: 82.1% recurring, 22-year history, 52.5% gross margin, growing market, diversified across residential and commercial |
| 4 | **Customer concentration** | 12% | **65** | 7.80 | Top 1 at 14% and top 5 at 38% is a real but survivable problem. It is scored down hard because the #1 is on a handshake with a 66-year-old golf partner |
| 5 | **Team & succession** | 12% | **58** | 6.96 | A genuine successor exists and the crew is tenured — but she is un-licensed for the responsible-party role, has never seen the P&L, is under-paid, unbound, and actively recruited |
| 6 | **Documentation & systems** | 10% | **42** | 4.20 | 2011 desktop route program, 9,400 paper tickets a year, no CRM, no SOPs, no training curriculum, no price book, no renewal calendar, a Friday USB stick for backup |
| 7 | **Growth story** | 8% | **74** | 5.92 | Bend and Redmond are among Oregon's fastest-growing markets; Cascade has never run paid search, never had a lead form, never employed a salesperson, and hasn't raised prices since 2024. The upside is real and entirely unexploited |
| 8 | **Legal & clean-up** | 8% | **56** | 4.48 | One settled claim with live residual exposure, a 2023 license gap, zero employment agreements, a related-party lease, an unreported insurance incident, a misclassified contractor, no CCB license |
| | **Composite exit-readiness score** | 100% | | **58.1** | **58 / 100** |

**Interpretation band (50–64): "Sellable, but not on your terms."** The business will find a buyer.
The buyer will set the price, the structure, and the transition length, and the seller will accept
them — because a seller who holds the operating license has no walk-away option.

### 12.2 Top 8 gaps

| # | Gap | Pillar | Severity | Effort | Cost | Est. value impact | Owner | Target |
|---:|---|---|---|---|---:|---:|---|---|
| 1 | **The Operator License is personal to Ray.** The business legally cannot apply pesticides for compensation without him as the named applicator. | Owner dep. | **Critical** | High | $3,500 | **Deal-existential** — no value without it | Ray + Marisol | 7B exam by Feb 2027; Operator License amended by Apr 2027 |
| 2 | **$199,200 (14% of revenue) sits on a handshake with a 66-year-old golf partner, undocumented, with no one else at Cascade having met him.** | Cust. conc. | **Critical** | Low | $1,200 | **+$120k – $190k** | Ray | Signed agreement within 60 days |
| 3 | **Marisol Reyes: no employment agreement, no stay bonus, under-paid 8–21%, has never seen the P&L, actively recruited.** | Team | **Critical** | Low | $14,000/yr | **+$80k – $130k** | Ray | Retention package and monthly P&L review within 30 days |
| 4 | **No exportable customer, service, or revenue data.** A 2011 desktop program and 9,400 paper tickets a year cannot answer a single QoE question. | Docs | High | High | $9k – $14k | **+$109k – $181k** (+0.3–0.5× multiple) | Marisol | Field-service platform live before Q1 2027 |
| 5 | **Live wage-and-hour exposure of $85k – $140k**, unchanged since the 2025 settlement; no EPLI; no written break policy; no reliable time records. | Legal | High | Low | $3,500 | Removes a special indemnity; **+$40k – $70k** | Ray + counsel | Policy, time-tracking, and back-pay true-up within 45 days |
| 6 | **Zero written employment agreements across 11 employees**, and Oregon law makes non-competes unavailable for everyone except Ray. | Legal / Team | High | Low | $4,500 | **+$50k – $80k** | Counsel | All 11 signed within 60 days |
| 7 | **Pricing, dispatch, route sequencing, and renewal dates exist only in Ray's head** — 40.5 hrs/month of difficulty-4 knowledge with no written artifact. | Owner dep. | High | Medium | $0 (time) | **+$60k – $100k** | Ray + Marisol | Price book, dispatch rules, and renewal calendar by Dec 2026 |
| 8 | **Related-party lease $14,400 below market with an uncapped 2029 option and no Phase I ESA.** | Legal / Fin. | Medium | Medium | $4,200 | Prevents a **−$43k** surprise; removes an environmental deal-stopper | Ray | Market amendment + Phase I before going to market |

**Secondary gaps** (real, but below the top 8): 18.4% residential churn against a 12–15% benchmark ·
DSO of 48 days · no price increase since March 2024 · Arlen Voss misclassification · missing CCB
license · $500k pesticide-liability sublimit against a $1M contractual requirement · 487 unreserved
termite warranties · no corporate minutes since 2016 · Google Business Profile and all commercial
email history in Ray's personal accounts · no key-person life insurance.

### 12.3 Top 6 buyer objections — a search-fund acquirer

**Buyer profile assumed:** a self-funded or traditional search-fund principal, 32–40, MBA, SBA 7(a)
financing at 80–85% LTV, 10% equity, personally guaranteeing the loan, moving to Bend.

| # | Objection | What they will say | What they will do about it |
|---:|---|---|---|
| 1 | **"I cannot legally operate this business on day one."** | The Operator License names Ray. Without him, or a licensed named applicator, every route stops. This isn't a transition-services question — it's whether the asset exists. | Condition precedent: a licensed responsible party in place and seasoned **before** closing. Failing that, an 18-month full-time transition with 25–30% of the price contingent on the license transfer. **This one objection alone can delay the closing by two quarters.** |
| 2 | **"Your biggest customer is a golf game."** | 14% of revenue, no contract, no PO, no MSA, an expired insurance certificate, $5,600 past 90 days, nobody else at the company has met the man, and he's 66 and thinking about his own exit. | A specific retention holdback of $150k–$200k against 12-month retention of Cascade Ridge, released in tranches. Or they simply exclude the account from the valuation and price the business on $362k less $56k = **$306k of SDE**. |
| 3 | **"Your add-backs are 12% aspirational and your rent is fake."** | The boat, the golf club, the truck with no mileage log, and Diane's salary are $411,300 of seller SDE against $361,700 defensible. And the lease is $14,400 below market because the landlord is family — which is a *reduction*, not an add-back. | A sell-side QoE would have pre-litigated this. Without one, the buyer opens at defensible SDE minus another 5% of "conservatism," calls it **$344k**, and Ray has no independent number to argue with. |
| 4 | **"There's no data, so I can't underwrite it — and neither can my lender."** | No revenue by customer by month. No churn by cohort. No service history I can query. No margin by service line. No job costing. 9,400 paper tickets a year in boxes on a mezzanine, and the accounting system is on your wife's home laptop. | Extends diligence by 60–90 days and adds $15k–$25k of QoE cost, which the buyer deducts from the price. More dangerously: **an SBA lender may decline the file outright** on financial-reporting quality, and a first-time buyer who can't get financing walks. |
| 5 | **"Your key employee is unbound, under-paid, and being recruited — and she's the whole plan."** | Marisol is my succession plan, my license path, and my day-to-day operator. She has no contract, no stay bonus, and Oregon law means I can't put a non-compete on her at $72,500. Two competitors have already called her. If she leaves in month three I've bought a truck fleet. | A signed retention agreement and comp adjustment as a condition of closing, funded by the seller pre-close. Plus a **12-month key-person holdback**. If Marisol won't sign, most search-fund buyers walk — this is the second most common deal-killer after price. |
| 6 | **"You settled a wage claim and then changed nothing."** | The 2025 BOLI settlement is a written roadmap to the same claim from seven more employees over a three-year lookback, with penalty wages. You have no EPLI, no break policy, no reliable time records, an unreported 2024 accident that makes your loss runs wrong, and a 1099 contractor who is plainly a W-2. | Uncapped special indemnities with 3–6 year survival on employment, tax, and licensing, backed by an escrow above the general 10%. Realistically another **$100k–$150k of the price sits behind these indemnities for three years.** |

**Also expected, at lower intensity:** the February cash trough and the working-capital peg fight ·
the DSCR at 1.21× against a 1.25× lender minimum · the seller-note refusal (which the buyer will
simply explain is a financing condition, not a preference) · the 2029 lease option with no cap ·
the missing Phase I ESA · the $500k pesticide-liability sublimit against the school district's $1M
requirement.

### 12.4 The 18-month remediation plan, sequenced

| Phase | Window | Actions | Cost | Score → |
|---|---|---|---:|---:|
| **0 — Free wins** | Aug–Sep 2026 | Board resolution adding check signers; license renewals to a monitored corporate mailbox; migrate Google Business Profile and email to corporate accounts; ask Columbia Bank about guarantee releases; order the Phase I ESA | $4,200 | 58 → 61 |
| **1 — Lock the people** | Sep–Nov 2026 | Marisol retention package and comp adjustment; all 11 employment agreements signed; written break and drive-time policy plus time tracking; reclassify Arlen Voss; convert Marcus to year-round | $22,000 | 61 → 68 |
| **2 — Paper the revenue** | Oct 2026–Jan 2027 | Cascade Ridge agreement signed; the other four handshake accounts papered; renewal calendar built; change-of-control consents pre-cleared on the six that need them; price increase letter for the first time since 2024 | $3,500 | 68 → 74 |
| **3 — Build the machine** | Nov 2026–Apr 2027 | Field-service platform live with data migrated; autopay campaign to 80%; e-invoicing; price book written; dispatch rules documented; monthly close with a real bookkeeper | $16,000 | 74 → 81 |
| **4 — Transfer the license** | Dec 2026–Jun 2027 | Marisol sits 7B; supervised WDO hours logged; Operator License amended with ODA; Ray steps off the on-call phone; CCB license obtained | $3,500 | 81 → 86 |
| **5 — Go to market** | Jul 2027– | Sell-side QoE; three years of clean data-room financials; CIM built on the numbers in this document | $18,000 | Market at **86** |
| | | **Total remediation cost (Phases 0–4)** | **$49,200** | |
| | | *Phase 5's $18,000 is a transaction cost, already inside the $45,000 deal-expense line in Scenario B* | | |
| | | **Estimated enterprise value created** | **+$340k – $470k** | |
| | | **After-tax gain to Ray, net of remediation cost** | **~$170k** | |

---

## 13. Reconciliation appendix

Every cross-check a reader can run against this document.

| # | Check | Computation | Result |
|---:|---|---|---|
| 1 | TTM monthly revenue sums to TTM revenue | 165,400+161,900+136,600+119,300+92,800+74,500+68,200+63,900+96,400+128,700+152,300+160,300 | **1,420,300** ✓ |
| 2 | Service mix sums to revenue | 712,000+454,700+99,400+99,400+54,800 | **1,420,300** ✓ |
| 3 | Commercial + residential splits sum to revenue | 866,100 + 554,200 | **1,420,300** ✓ |
| 4 | TTM COGS components | 468,700+112,300+74,900+18,400 | **674,300** ✓ |
| 5 | Gross profit | 1,420,300 − 674,300 | **746,000** ✓ (52.5%) |
| 6 | TTM opex, 29 lines | see §2.3 | **687,700** ✓ |
| 7 | TTM opex, 14 groups | see §2.2 | **687,700** ✓ (ties to #6) |
| 8 | Operating income | 746,000 − 687,700 | **58,300** ✓ |
| 9 | Net income | 58,300 − 18,900 + 2,100 | **41,500** ✓ |
| 10 | Field tech base wages (7 techs, §5.1) | 68,400+59,800+58,600+54,200+51,400+48,900+44,200 | **385,500** ✓ (inside COGS line 1) |
| 11 | Total W-2 comp | 385,500 (COGS) + 119,300 (opex 3) + 216,000 (opex 1+2) | **720,800** ✓ |
| 12 | Ops & admin salaries | Reyes 72,500 + Nakashima 46,800 | **119,300** ✓ = opex line 3 |
| 13 | Payroll tax allocation | Ray 13,900 + Diane 3,500 + admin 13,500 | **30,900** ✓ = opex line 4 |
| 14 | Chemical COGS via inventory roll | 36,500 + 114,700 − 38,900 | **112,300** ✓ = COGS line 2 |
| 15 | Chemical purchases by supplier | 89,500 + 16,100 + 9,100 | **114,700** ✓ |
| 16 | Insurance premiums | 11,400+18,900+9,800+2,300+1,300 | **43,700** ✓ = opex line 7 |
| 17 | Fumigation sub = Arlen Voss 1099 | 18,400 | ✓ same figure, COGS line 4 = §8.7 |
| 18 | One-time legal + settlement | 14,200 + 18,000 | **32,200** ✓ = opex lines 14+15 = group J |
| 19 | Top 1 concentration | 199,200 ÷ 1,420,300 | **14.03%** ✓ ≈ 14% |
| 20 | Top 5 concentration | 540,300 ÷ 1,420,300 | **38.04%** ✓ ≈ 38% |
| 21 | Top 15 total | sum of §4.1 | **765,200** = 53.9% ✓ |
| 22 | Top 15 ÷ commercial split | 712,000 recurring + 53,200 project | **765,200** ✓ |
| 23 | All commercial | 765,200 + 100,900 (43 small accounts) | **866,100** ✓ |
| 24 | Handshake revenue | 199,200+44,900+19,800+14,200+11,300 | **289,400** = 20.4% ✓ |
| 25 | Consent-required revenue | 118,400+84,600+76,300+38,700+17,900+16,400 | **352,300** = 24.8% ✓ |
| 26 | Residential book | 1,043 accounts × $436 avg | **$454,700** ✓ = residential recurring line |
| 27 | Recurring revenue % | (712,000 + 454,700) ÷ 1,420,300 | **82.1%** ✓ |
| 28 | AR aging | 121,300+38,200+14,700+12,200 | **186,400** ✓ |
| 29 | 90+ AR detail | 5,600+2,900+3,700 | **12,200** ✓ |
| 30 | AP detail | 43,900+8,700+6,200+12,500 | **71,300** ✓ |
| 31 | Inventory detail | 11,400+14,200+8,600+4,700 | **38,900** ✓ |
| 32 | Balance sheet — assets | 104,700+177,200+38,900+14,200+172,200+6,800 | **514,000** ✓ |
| 33 | Balance sheet — current liabilities | 71,300+40,000+46,800+62,000+61,400 | **281,500** ✓ |
| 34 | Balance sheet — L&E | 281,500 + 158,600 + 35,000 + 38,900 | **514,000** ✓ |
| 35 | Vehicle notes sum to fleet debt | 18,400+21,700+23,300+46,300+38,900 | **148,600** ✓ |
| 36 | Total funded debt | 62,000 + 71,400 + 148,600 | **282,000** ✓ |
| 37 | Long-term debt split | 220,000 total notes − 61,400 current | **158,600** ✓ |
| 38 | Blended interest rate | 18,900 ÷ ~300,000 avg balance | **~6.3%** ✓ |
| 39 | NWC peak | 239,500 − 158,100 | **81,400** ✓ |
| 40 | NWC trough | 130,600 − 181,000 | **(50,400)** ✓ |
| 41 | NWC swing | 81,400 − (50,400) | **131,800** ✓ |
| 42 | Seller SDE build | 99,000 + 224,200 + 55,900 + 32,200 | **411,300** ✓ |
| 43 | Seller SDE, itemized (§3.1) | 41,500+18,900+38,600+178,000+13,900+29,600+2,700+21,600+11,300+9,700+14,200+18,000+8,400+4,900 | **411,300** ✓ (ties to #42) |
| 44 | Defensible deductions | 14,400+8,400+3,400+9,600+3,300+10,500 | **49,600** ✓ |
| 45 | Defensible SDE | 411,300 − 49,600 | **361,700** ✓ (25.47% of revenue) |
| 46 | Adjusted EBITDA | 361,700 − 105,000 | **256,700** ✓ |
| 47 | Rent adjustment | 52,800 market − 38,400 actual | **14,400** ✓ |
| 48 | Market rent | 4,800 sf × $11.00/sf/yr midpoint | **$52,800** ✓ |
| 49 | Valuation midpoint | 2.95 × 361,700 | **$1,067,015** ≈ **$1,067,000** ✓ |
| 50 | Valuation low / high | 2.60× and 3.30× × 361,700 | **$940,420 / $1,193,610** ✓ |
| 51 | Purchase price allocation | 895,000 goodwill + 172,000 equipment | **1,067,000** ✓ |
| 52 | Equipment gain | 172,000 FMV − 47,000 tax basis | **125,000** recapture ✓ |
| 53 | Tax, Scenario A | (895,000 × 29.9%) + (125,000 × 46.9%) = 267,605 + 58,625 | **326,230** ≈ **326,000** ✓ |
| 54 | Net proceeds, Scenario A | 1,067,000 − 282,000 − 85,360 − 42,000 − 326,000 | **331,640** ✓ |
| 55 | Cash at close, Scenario A | 331,640 − 106,700 escrow | **224,940** ✓ |
| 56 | Net proceeds, Scenario B | 1,425,000 − 282,000 − 114,000 − 45,000 − 433,000 | **551,000** ✓ |
| 57 | Scenario B improvement | 551,000 − 331,640 | **+219,360** ✓ |
| 58 | Retirement gap | 1,600,000 − 331,640 | **1,268,360** ✓ |
| 59 | Deschutes Termite comp multiple | 4,180,000 ÷ 1,020,000 SDE | **4.10×** ✓ |
| 60 | Cascade at the comp's multiple | 4.10 × 361,700 | **$1,482,970** ✓ ≈ top of post-remediation range |
| 61 | Feb 2026 P&L | 63,900 − 40,900 COGS − 57,300 opex − 1,600 interest | **(35,900)** ✓ |
| 62 | Peak-to-trough revenue ratio | 165,400 ÷ 63,900 | **2.59×** ✓ |
| 63 | Owner dependency hours | sum of §6, 25 items | **152.5** ✓ |
| 64 | Owner dependency by difficulty | 50.0 + 40.0 + 40.5 + 22.0 | **152.5** ✓ |
| 65 | Composite score | (31×.20)+(62×.15)+(88×.15)+(65×.12)+(58×.12)+(42×.10)+(74×.08)+(56×.08) | **58.06** → **58** ✓ |
| 66 | DSO | 186,400 ÷ (1,420,300 ÷ 365) | **47.9 days** ✓ |
| 67 | Revenue per field head | 1,420,300 ÷ 7.6 FTE | **$186,900** ✓ |
| 68 | Service visits per year | 1,043 res × 3.4 + ~5,900 commercial | **~9,400** → ~780 tickets/mo ✓ |
| 69 | Wage-and-hour base exposure | 7 × 0.3 hr × 240 days × 3 yrs × $31 | **$46,872** ≈ $46,900 ✓ |
| 70 | DSCR | 208,700 UFCF ÷ 172,900 debt service | **1.21×** ✓ |
| 71 | Ray sole-owned account revenue | 199,200+118,400+84,600+61,800+44,900+21,600+19,800+14,200+11,300 | **575,800** = 40.5% ✓ |
| 72 | Modeled 12-month loss on Ray's exit | 575,800 × 75% | **431,850** ≈ **433,800** (30.5%) ✓ |
| 73 | Remediation cost, Phases 0–4 | 4,200+22,000+3,500+16,000+3,500 | **49,200** ✓ |
| 74 | Net gain from remediation | 219,360 − 49,200 | **170,160** ≈ **$170,000** ✓ |
| 75 | SDE if Cascade Ridge is excluded | 361,700 − 56,000 | **305,700** ✓ (§12.3 objection 2) |
| 76 | Defensible SDE margin, prior years | 298,600/1,186,400 · 325,800/1,298,700 · 350,200/1,381,200 | **25.2% / 25.1% / 25.4%** ✓ |

---

*End of fixture. Fixture ID `cascade-pest-bend-v1`. All entities and figures fictional.*
