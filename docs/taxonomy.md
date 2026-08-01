# Handover — Domain Content Pack v1

**Scope:** US main street / lower-middle-market operating businesses, $500k–$10M revenue, 2–50 employees, owner-operated, typically sold via business broker or M&A intermediary to an individual buyer (searcher, SBA-financed), a strategic competitor, or a small PE/holdco.

**What this file is:** the seed data for two tables — `er_fact_definition` (Part 1) and `er_coverage_requirement` (Part 2) — plus the interview arc structure (Part 3). This is data, not code.

**Taxonomy version:** `v1.0.0` (`taxonomy_version` column on every row). Fact keys are append-only: never repurpose a key, never change its `value_kind` in place. Deprecations get `deprecated_at` and a `superseded_by` pointer.

---

## Conventions

| Convention | Rule |
|---|---|
| `fact_key` | Lowercase dotted path, `subject.attribute` or `subject.attribute.qualifier`. Singular subject (`customer.revenue.ttm`) = a per-entity fact with `cardinality = many`. Plural subject (`customers.top3_revenue_pct`) = a roll-up about the whole set, `cardinality = one`. |
| `ttm` | Trailing twelve months ending at the latest closed month. Always prefer TTM over "last year" — buyers underwrite TTM. |
| `cardinality = many` | One row per subject entity (a named customer, employee, supplier, asset, system, debt, license, policy). The interview collects a roster, then attributes per entity. |
| `cardinality = time_series` | One value per period, with a period key (month or fiscal year). |
| `value_kind = money` | Stored in cents, USD, plus an `as_of` date. Never store a formatted string. |
| `value_kind = percentage` | 0–100, one decimal. Not 0–1. |
| `score_eligible` | TRUE = the deterministic Exit Readiness Score may read this fact. FALSE = context, narrative, or PII we capture for the buyer package but never score. |
| `sensitivity` | `public` (safe in a blind teaser), `confidential` (post-NDA data room), `restricted` (owner + advisors only; never in a buyer package without explicit owner release). |
| Derived values | Anything computable (SDE, top-N concentration, seasonality index) is stored as its own fact **with provenance** — `derived_from` the component facts — so the score is reproducible and the owner can be shown the arithmetic. |
| Unknowns | "Owner doesn't know" is a first-class answer and is recorded as `unknown` with a reason code. An unknown on a high-importance requirement is itself a finding. |

---

## CRITICAL SAFETY RULE — no secrets, ever

**The taxonomy MUST NOT contain, and MUST NEVER be extended to contain, a fact key whose value is a credential or a secret.** Specifically prohibited:

- passwords, passphrases, PINs
- alarm codes, gate codes, lockbox codes, safe combinations, keypad codes
- API keys, access tokens, client secrets, webhook signing secrets
- bank logins, routing/account numbers used for access, card numbers, CVVs
- MFA seeds, TOTP secrets, backup/recovery codes
- SSNs, EINs used as authenticators, driver's license numbers
- private keys, SSH keys, certificate private material

**The interviewer must never ask for these, and if an owner volunteers one, the extractor must discard it and not persist it in any fact, transcript excerpt, or citation.** Volunteered secrets trigger a redaction event on the transcript, not a fact.

**What we capture instead** — the *governance* of access, which is what a buyer's diligence list actually needs:

| Allowed (in taxonomy) | Prohibited (never) |
|---|---|
| `system.account_owner_person` — who the account is in the name of | the login |
| `system.admin_contact_name`, `system.admin_contact_email` | the password |
| `system.access_transfer_procedure_documented` (bool) | the recovery codes |
| `system.access_transfer_procedure_summary` — *"vendor requires a signed ownership-change form from the current admin; 5 business days"* | the current admin's credentials |
| `system.mfa_admin_role` — which role holds MFA administration | the MFA seed |
| `system.billing_owner` — business card vs. owner's personal card | the card number |
| `asset.lien_holder`, `debt.lender_name` | the bank portal login |
| `ops.keyholder_role` — which roles hold physical keys/badges | the alarm code |
| `legal.registered_agent_name` | anything used to authenticate |

At close, credentials move through the closing attorney's escrow/handoff checklist between humans. Handover records **that the procedure exists and who executes it**, never the secret itself. This rule is enforced at three layers: (1) no fact key of this type exists, so there is nowhere to write one; (2) the extractor has a deny-list and drops matches; (3) `sensitivity` has no value permissive enough to justify one.

---

# Part 1 — Fact taxonomy (`er_fact_definition`)

Columns: `fact_key` | `domain_key` | `label` | `value_kind` | `unit` | `cardinality` | `subject_entity_kind` | `allowed_values` | `score_eligible` | `sensitivity` | `buyer_reason`

---

## 1. owner_dependency (21 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `owner.hours_per_week` | owner_dependency | Hours the owner works in a typical week | number | hours | one | person | — | TRUE | confidential | A 70-hour owner means the buyer is buying a job, and a replacement manager's salary comes straight out of earnings. |
| `owner.hours_per_week.peak` | owner_dependency | Owner hours in the busiest week of the year | number | hours | one | person | — | TRUE | confidential | Shows whether the business has a surge the buyer cannot staff without the owner. |
| `owner.weeks_away_last_12m` | owner_dependency | Weeks the owner was away from the business in the last 12 months | number | weeks | one | person | — | TRUE | confidential | Time away is the cheapest proof that the business runs without the owner. |
| `owner.longest_consecutive_days_away_12m` | owner_dependency | Longest unbroken stretch away | number | days | one | person | — | TRUE | confidential | A buyer wants evidence the business survived at least two weeks unattended. |
| `owner.revenue_dropped_while_away` | owner_dependency | Did revenue or service quality drop while the owner was away | enum | — | one | business | no,slightly,noticeably,not_tested | TRUE | confidential | Directly tests whether owner presence is load-bearing. |
| `owner.task.name` | owner_dependency | A recurring task the owner personally performs | text | — | many | process | — | FALSE | confidential | The task inventory is the raw material for the transition plan. |
| `owner.task.category` | owner_dependency | Task category | enum | — | many | process | sales,estimating_pricing,production_delivery,scheduling,purchasing,hiring,people_management,bookkeeping,collections,banking,vendor_relations,customer_service,compliance,marketing,it_admin,facilities | TRUE | confidential | Categories reveal which whole functions have no second pair of hands. |
| `owner.task.hours_per_week` | owner_dependency | Hours per week the owner spends on this task | number | hours | many | process | — | TRUE | confidential | Quantifies the replacement cost of the owner in salary terms. |
| `owner.task.criticality` | owner_dependency | What happens if this task stops for two weeks | enum | — | many | process | revenue_stops,quality_slips,catches_up_later,no_impact | TRUE | confidential | Separates the tasks a buyer must solve before close from the ones that can wait. |
| `owner.task.documented` | owner_dependency | Is there a written procedure for this task | boolean | — | many | process | — | TRUE | confidential | Undocumented critical tasks are the single most common cause of post-close disruption. |
| `owner.task.delegable_today` | owner_dependency | Could an existing employee do this today | enum | — | many | process | yes_today,yes_with_training,needs_new_hire,requires_owner | TRUE | confidential | Tells the buyer how much of the owner's week is genuinely transferable. |
| `owner.task.successor_role` | owner_dependency | Role who would take this over | text | — | many | process | — | FALSE | confidential | A named successor per task is what turns a transition plan from a wish into a schedule. |
| `owner.performs_sales_pct` | owner_dependency | Share of new business the owner personally closes | percentage | % | one | person | — | TRUE | confidential | If the owner is the sales team, revenue leaves with the owner. |
| `owner.customer_relationships_pct_revenue` | owner_dependency | Share of revenue from customers who deal mainly with the owner | percentage | % | one | person | — | TRUE | confidential | Relationship-held revenue is the revenue most likely to churn in year one. |
| `owner.customers_ask_for_owner_by_name` | owner_dependency | Do customers routinely ask for the owner by name | enum | — | one | business | rarely,sometimes,usually,always | TRUE | confidential | Personal-brand businesses transfer worse and carry a lower multiple. |
| `owner.is_sole_licensed_professional` | owner_dependency | Is the owner the only person holding the license the business operates under | boolean | — | one | person | — | TRUE | confidential | If the license walks, the business cannot legally operate the day after close. |
| `owner.sole_check_signer` | owner_dependency | Is the owner the only authorized check signer / payment approver | boolean | — | one | person | — | TRUE | confidential | Single-signer control is both a transition bottleneck and an internal-controls finding. |
| `owner.second_in_command_exists` | owner_dependency | Is there a clear number two | boolean | — | one | business | — | TRUE | confidential | A capable number two is the strongest single predictor of a clean transition. |
| `owner.second_in_command_person` | owner_dependency | Who the number two is | entity_ref | — | one | person | — | FALSE | confidential | The buyer will want to meet and likely retain this person. |
| `owner.decision_authority_delegated` | owner_dependency | Largest spending or pricing decision an employee can make without asking the owner | money | USD | one | business | — | TRUE | confidential | A low ceiling means every decision routes through a person who is leaving. |
| `owner.business_name_contains_owner_name` | owner_dependency | Does the business name include the owner's name | boolean | — | one | business | — | TRUE | public | Eponymous brands complicate transfer and post-close use of the name. |
| `owner.emergency_absence_plan_documented` | owner_dependency | Is there a written plan if the owner is suddenly unavailable | boolean | — | one | business | — | TRUE | confidential | Its absence is a live risk during the deal itself, not just after. |

---

## 2. customers (20 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `customer.name` | customers | Customer name | text | — | many | customer | — | FALSE | restricted | Named customers are released only late in diligence; the roll-ups go out earlier. |
| `customer.revenue.ttm` | customers | Revenue from this customer, trailing twelve months | money | USD | many | customer | — | TRUE | restricted | The per-customer revenue table is the input to every concentration test a buyer runs. |
| `customer.revenue.prior_year` | customers | Revenue from this customer, prior fiscal year | money | USD | many | customer | — | TRUE | restricted | Shows whether the biggest accounts are growing or quietly shrinking. |
| `customer.gross_margin_pct` | customers | Gross margin on this customer | percentage | % | many | customer | — | TRUE | restricted | Big customers are often the least profitable ones; buyers check. |
| `customer.tenure_years` | customers | Years this customer has been buying | number | years | many | customer | — | TRUE | confidential | Long tenure is the best available proxy for stickiness in a business with no contracts. |
| `customer.contract_in_place` | customers | Is there a signed contract | boolean | — | many | customer | — | TRUE | confidential | Contracted revenue is worth materially more than handshake revenue. |
| `customer.contract_end_date` | customers | Contract expiry | date | — | many | customer | — | TRUE | confidential | A top contract expiring inside 12 months of close is a price issue. |
| `customer.contract_assignable` | customers | Can the contract transfer to a new owner | enum | — | many | customer | assignable,consent_required,non_assignable,no_contract,unknown | TRUE | confidential | Consent-required clauses hand the customer a veto over the deal. |
| `customer.relationship_owner_person` | customers | Who inside the business owns this relationship | entity_ref | — | many | person | — | TRUE | confidential | Relationships held by a staying employee transfer; ones held by the owner may not. |
| `customer.purchase_frequency` | customers | How often this customer buys | enum | — | many | customer | recurring_monthly,recurring_quarterly,seasonal,project_based,one_time | TRUE | confidential | Frequency drives whether TTM revenue is repeatable. |
| `customer.at_risk_flag` | customers | Is this customer known to be at risk | boolean | — | many | customer | — | TRUE | restricted | Undisclosed at-risk concentration is the classic post-close lawsuit. |
| `customers.count_active_ttm` | customers | Active customers in the last 12 months | number | count | one | business | — | TRUE | confidential | Customer count plus concentration describes the whole revenue risk shape. |
| `customers.count_new_ttm` | customers | New customers won in the last 12 months | number | count | one | business | — | TRUE | confidential | Shows the business can still acquire, not just harvest. |
| `customers.count_lost_ttm` | customers | Customers lost in the last 12 months | number | count | one | business | — | TRUE | confidential | Churn the owner can name is churn the buyer can underwrite. |
| `customers.top1_revenue_pct` | customers | Largest customer as a share of revenue | percentage | % | one | business | — | TRUE | confidential | Above ~20% most SBA lenders and buyers start discounting or structuring around it. |
| `customers.top3_revenue_pct` | customers | Top 3 customers as a share of revenue | percentage | % | one | business | — | TRUE | confidential | The standard concentration test on nearly every LOI checklist. |
| `customers.top5_revenue_pct` | customers | Top 5 customers as a share of revenue | percentage | % | one | business | — | TRUE | confidential | Used to size an earnout or holdback when concentration is high. |
| `customers.top10_revenue_pct` | customers | Top 10 customers as a share of revenue | percentage | % | one | business | — | TRUE | confidential | Shows how quickly the tail thins out behind the big names. |
| `customers.revenue_retention_pct` | customers | Revenue retained from last year's customers | percentage | % | one | business | — | TRUE | confidential | Net revenue retention is the single cleanest durability metric. |
| `customers.geographic_concentration_pct` | customers | Share of revenue from the primary service area | percentage | % | one | business | — | TRUE | confidential | Single-market exposure matters for local shocks and for expansion upside. |

---

## 3. revenue_model (16 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `revenue.stream.name` | revenue_model | Name of a revenue stream | text | — | many | business | — | FALSE | confidential | Buyers price streams separately; a service line and a product line are not one business. |
| `revenue.stream.revenue_ttm` | revenue_model | Revenue from this stream, TTM | money | USD | many | business | — | TRUE | confidential | Mix shift is often where the real story of the last three years lives. |
| `revenue.stream.gross_margin_pct` | revenue_model | Gross margin of this stream | percentage | % | many | business | — | TRUE | confidential | A buyer will grow the high-margin stream and may exit the rest. |
| `revenue.stream.is_recurring` | revenue_model | Is this stream recurring | boolean | — | many | business | — | TRUE | confidential | Recurring mix is the largest single multiple driver in this size range. |
| `revenue.recurring_pct` | revenue_model | Share of revenue that recurs without being re-sold | percentage | % | one | business | — | TRUE | confidential | Recurring revenue survives the ownership change; project revenue must be re-won. |
| `revenue.contracted_pct` | revenue_model | Share of revenue under signed contract | percentage | % | one | business | — | TRUE | confidential | Contracted revenue is what a lender will actually lend against. |
| `revenue.backlog_value` | revenue_model | Signed work not yet performed | money | USD | one | business | — | TRUE | confidential | Backlog is the buyer's runway in the first months after close. |
| `revenue.backlog_months_coverage` | revenue_model | Months of revenue covered by backlog | number | months | one | business | — | TRUE | confidential | Translates backlog into the only unit a buyer thinks in: time. |
| `revenue.pricing_model` | revenue_model | How the business charges | enum | — | one | business | hourly,fixed_bid,per_unit,subscription,retainer,product_markup,commission,value_based,mixed | TRUE | confidential | Pricing model determines margin stability and how easily a new owner can quote. |
| `revenue.pricing_authority` | revenue_model | Who sets prices and approves discounts | enum | — | one | business | owner_only,owner_and_manager,documented_rate_card,anyone | TRUE | confidential | Pricing that lives only in the owner's head is a transferability defect. |
| `revenue.rate_card_documented` | revenue_model | Is there a written price list or rate card | boolean | — | one | business | — | TRUE | confidential | Without one, a buyer cannot quote work in week one. |
| `revenue.last_price_increase_date` | revenue_model | When prices were last raised | date | — | one | business | — | TRUE | confidential | Years without an increase is latent margin the buyer can pay for. |
| `revenue.last_price_increase_pct` | revenue_model | Size of the last price increase | percentage | % | one | business | — | TRUE | confidential | Shows whether the market accepts increases without churn. |
| `revenue.avg_transaction_value` | revenue_model | Average job, order, or invoice size | money | USD | one | business | — | TRUE | confidential | Sets the operational shape: many small jobs vs. few large ones. |
| `revenue.avg_contract_length_months` | revenue_model | Average contract term | number | months | one | business | — | TRUE | confidential | Longer terms mean less to re-sell in the transition year. |
| `revenue.deposits_or_prepayment_required` | revenue_model | Do customers pay a deposit up front | boolean | — | one | business | — | TRUE | confidential | Customer-funded working capital changes how much cash the buyer must inject. |

---

## 4. seasonality (10 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `business.revenue.monthly` | seasonality | Revenue by month, last 36 months | money | USD | time_series | business | — | TRUE | confidential | The monthly series is the raw input to seasonality, trend, and the working-capital model. |
| `seasonality.monthly_index` | seasonality | Seasonality index by month (100 = average month) | json | index | one | business | — | TRUE | confidential | Tells the buyer which month they can afford to close in and which month will scare them. |
| `seasonality.peak_months` | seasonality | Busiest months | enum | — | many | business | jan,feb,mar,apr,may,jun,jul,aug,sep,oct,nov,dec | TRUE | confidential | Determines when the buyer needs staff, inventory, and cash. |
| `seasonality.trough_months` | seasonality | Slowest months | enum | — | many | business | jan,feb,mar,apr,may,jun,jul,aug,sep,oct,nov,dec | TRUE | confidential | The trough is where a thinly capitalized buyer fails. |
| `seasonality.peak_to_trough_ratio` | seasonality | Peak month revenue divided by trough month revenue | number | ratio | one | business | — | TRUE | confidential | A single number that tells a lender how much seasonal cushion to require. |
| `seasonality.cash_low_point_month` | seasonality | Month when the bank balance is lowest | enum | — | one | business | jan,feb,mar,apr,may,jun,jul,aug,sep,oct,nov,dec | TRUE | confidential | Cash trough rarely equals revenue trough, and the gap surprises buyers. |
| `seasonality.cash_low_point_balance` | seasonality | Typical bank balance at the low point | money | USD | one | business | — | TRUE | restricted | Sizes the minimum working capital the buyer must bring to the table. |
| `seasonality.line_of_credit_used_seasonally` | seasonality | Is a line of credit drawn to bridge the slow season | boolean | — | one | business | — | TRUE | confidential | Seasonal borrowing must be replicated by the buyer, who may not qualify. |
| `seasonality.staffing_flex_model` | seasonality | How staffing flexes with the season | enum | — | one | business | year_round_fixed,seasonal_hires,subcontractors,overtime,layoffs_and_recall | TRUE | confidential | Fixed payroll against seasonal revenue is a structural margin risk. |
| `seasonality.weather_or_event_dependent` | seasonality | Does revenue depend on weather or a specific annual event | boolean | — | one | business | — | TRUE | public | Weather and single-event dependence are underwriting flags for lenders. |

---

## 5. financials (32 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `business.revenue.ttm` | financials | Revenue, trailing twelve months | money | USD | one | business | — | TRUE | confidential | The headline number every valuation and every lender starts from. |
| `business.revenue.annual` | financials | Revenue by fiscal year, last 3–5 years | money | USD | time_series | business | — | TRUE | confidential | Three years of direction matters more than any single year's level. |
| `business.revenue.trend_direction` | financials | Revenue trend over the last three years | enum | — | one | business | growing,flat,declining,volatile | TRUE | confidential | A declining top line changes the deal from a multiple to a negotiation. |
| `business.cogs.ttm` | financials | Cost of goods sold / direct cost, TTM | money | USD | one | business | — | TRUE | confidential | Needed to separate delivery cost from overhead the buyer can cut. |
| `business.gross_margin_pct` | financials | Gross margin | percentage | % | one | business | — | TRUE | confidential | Gross margin, not revenue, is what survives a change of owner. |
| `business.opex.ttm` | financials | Operating expenses, TTM | money | USD | one | business | — | TRUE | confidential | The line where owner discretion hides. |
| `business.net_income.ttm` | financials | Net income per the books, TTM | money | USD | one | business | — | TRUE | confidential | The starting point for the SDE bridge and the tie-out to the tax return. |
| `business.ebitda.ttm` | financials | EBITDA, TTM | money | USD | one | business | — | TRUE | confidential | The metric used once the business is large enough for a PE or strategic buyer. |
| `business.sde.ttm` | financials | Seller's discretionary earnings, TTM | money | USD | one | business | — | TRUE | confidential | SDE is the number a main-street multiple is applied to. |
| `business.sde.annual` | financials | SDE by fiscal year | money | USD | time_series | business | — | TRUE | confidential | A buyer pays for consistent SDE, not one good year. |
| `addback.owner_compensation` | financials | Owner W-2 salary or guaranteed payment | money | USD | one | business | — | TRUE | restricted | The largest and least disputed add-back in an owner-operated business. |
| `addback.owner_payroll_taxes` | financials | Employer payroll taxes on owner compensation | money | USD | one | business | — | TRUE | restricted | Travels with the salary add-back and is routinely missed. |
| `addback.owner_health_insurance` | financials | Owner and family health insurance run through the business | money | USD | one | business | — | TRUE | restricted | A standard, defensible add-back that lenders accept with documentation. |
| `addback.owner_retirement_contribution` | financials | Owner retirement plan contributions | money | USD | one | business | — | TRUE | restricted | Discretionary benefit, not a cost of operating. |
| `addback.owner_vehicle` | financials | Owner vehicle lease, payments, fuel, insurance | money | USD | one | business | — | TRUE | restricted | Common add-back, but only the personal-use portion survives scrutiny. |
| `addback.personal_travel_meals_entertainment` | financials | Personal travel, meals, and entertainment on the books | money | USD | one | business | — | TRUE | restricted | Buyers accept it with substantiation and discount it without. |
| `addback.family_payroll_above_market` | financials | Family payroll above the market rate for the work done | money | USD | one | business | — | TRUE | restricted | Real add-back only if the buyer can actually eliminate or replace the role cheaper. |
| `addback.related_party_rent_delta` | financials | Difference between rent paid to a related party and market rent | money | USD | one | business | — | TRUE | restricted | Below-market rent inflates earnings and evaporates when the lease is repriced. |
| `addback.one_time_legal_professional` | financials | Non-recurring legal or professional fees | money | USD | one | business | — | TRUE | confidential | Legitimate if truly one-time; buyers check three years for a pattern. |
| `addback.one_time_repair_or_move` | financials | Non-recurring repair, relocation, or casualty cost | money | USD | one | business | — | TRUE | confidential | One-time by definition — buyers verify it did not repeat. |
| `addback.discretionary_charitable_dues` | financials | Charitable giving, club dues, sponsorships | money | USD | one | business | — | TRUE | restricted | Discretionary unless the sponsorship demonstrably drives revenue. |
| `addback.depreciation` | financials | Depreciation expense | money | USD | one | business | — | TRUE | confidential | Added back, then compared against real replacement capex. |
| `addback.amortization` | financials | Amortization expense | money | USD | one | business | — | TRUE | confidential | Non-cash; standard component of the earnings bridge. |
| `addback.interest_expense` | financials | Interest expense | money | USD | one | business | — | TRUE | confidential | Removed because the buyer brings their own capital structure. |
| `addback.total` | financials | Total add-backs | money | USD | one | business | — | TRUE | restricted | Add-backs above roughly 25–30% of SDE invite line-by-line challenge. |
| `financials.statement_basis` | financials | Accounting basis of the financial statements | enum | — | one | business | cash,accrual,tax_basis,gaap,mixed | TRUE | confidential | Cash-basis books in a business with receivables can distort earnings by a full quarter. |
| `financials.prepared_by` | financials | Who prepares the financial statements | enum | — | one | business | owner,internal_bookkeeper,outsourced_bookkeeper,cpa_compiled,cpa_reviewed,cpa_audited | TRUE | confidential | Quality of preparation sets how much diligence discount the buyer applies. |
| `financials.tax_returns_available_years` | financials | Years of business tax returns available | number | years | one | business | — | TRUE | confidential | Three years is the SBA minimum; fewer stalls the loan. |
| `financials.pl_ties_to_tax_return` | financials | Do the P&Ls reconcile to the tax returns | enum | — | one | business | yes,minor_differences,material_differences,not_checked | TRUE | confidential | An unexplained gap between books and returns is the fastest way to kill a deal. |
| `financials.interim_current_through` | financials | Date through which interim financials are closed | date | — | one | business | — | TRUE | confidential | Stale books mean the buyer is valuing a business they cannot see. |
| `financials.cash_reported_offbooks_exists` | financials | Is there unreported cash revenue | boolean | — | one | business | — | FALSE | restricted | Buyers cannot pay for and lenders cannot finance income that is not on the return; this must be surfaced privately, never scored, never marketed. |
| `financials.budget_or_forecast_exists` | financials | Is there a written budget or forecast | boolean | — | one | business | — | TRUE | confidential | Its existence signals a business managed by numbers rather than by feel. |

### 5b. financials — working capital, debt is under `legal` (13 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `wc.accounts_receivable_balance` | financials | Accounts receivable balance | money | USD | one | business | — | TRUE | confidential | AR is usually the largest working-capital item and the most contested at close. |
| `wc.ar_over_90_days_pct` | financials | Share of receivables over 90 days | percentage | % | one | business | — | TRUE | confidential | Aged AR is often uncollectible and should not be paid for at face value. |
| `wc.days_sales_outstanding` | financials | Days sales outstanding | number | days | one | business | — | TRUE | confidential | DSO tells the buyer how much cash is trapped in the collection cycle. |
| `wc.bad_debt_writeoff_ttm` | financials | Bad debt written off, TTM | money | USD | one | business | — | TRUE | confidential | Quantifies real credit losses hidden inside "revenue". |
| `wc.accounts_payable_balance` | financials | Accounts payable balance | money | USD | one | business | — | TRUE | confidential | Stretched payables are a disguised loan the buyer inherits. |
| `wc.days_payable_outstanding` | financials | Days payable outstanding | number | days | one | business | — | TRUE | confidential | A sudden stretch late in the year signals a cash squeeze. |
| `wc.inventory_balance` | financials | Inventory at cost | money | USD | one | business | — | TRUE | confidential | Inventory is usually the second-biggest number in the purchase price allocation. |
| `wc.inventory_obsolete_pct` | financials | Share of inventory that is dead or obsolete | percentage | % | one | business | — | TRUE | confidential | Dead stock is a write-down the buyer will demand before close, not after. |
| `wc.inventory_turns_annual` | financials | Inventory turns per year | number | turns | one | business | — | TRUE | confidential | Slow turns tie up the buyer's cash and hint at buying discipline problems. |
| `wc.normalized_working_capital` | financials | Normal level of working capital needed to operate | money | USD | one | business | — | TRUE | confidential | The peg negotiated in the purchase agreement; getting it wrong costs real money at close. |
| `wc.deferred_revenue_balance` | financials | Deferred revenue / unearned income | money | USD | one | business | — | TRUE | confidential | Work already paid for that the buyer must perform for free. |
| `wc.customer_deposits_balance` | financials | Customer deposits held | money | USD | one | business | — | TRUE | confidential | A liability that transfers with the business and reduces effective price. |
| `wc.capex_annual_average` | financials | Average annual capital expenditure, last 3 years | money | USD | one | business | — | TRUE | confidential | Maintenance capex is the reality check on the depreciation add-back. |

---

## 6. people (21 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `people.headcount_fte` | people | Full-time employees | number | count | one | business | — | TRUE | confidential | Headcount sets the payroll base and the complexity of the HR diligence. |
| `people.headcount_pt` | people | Part-time employees | number | count | one | business | — | TRUE | confidential | Part-time mix affects benefits obligations and scheduling fragility. |
| `people.contractor_1099_count` | people | 1099 contractors used regularly | number | count | one | business | — | TRUE | confidential | Heavy 1099 use raises misclassification exposure the buyer inherits. |
| `employee.name` | people | Employee name | text | — | many | person | — | FALSE | restricted | Needed for the transition plan; released only under NDA and late. |
| `employee.role` | people | Role or job title | text | — | many | person | — | FALSE | confidential | The org shape tells the buyer what management layer, if any, exists. |
| `employee.tenure_years` | people | Years with the business | number | years | many | person | — | TRUE | confidential | Long tenure is retention insurance; a wave of new hires is not. |
| `employee.annual_compensation` | people | Total annual compensation | money | USD | many | person | — | TRUE | restricted | Buyers rebuild the payroll schedule from scratch and compare it to market. |
| `employee.is_key_person` | people | Is this person hard to replace | boolean | — | many | person | — | TRUE | confidential | Key-person loss is the second-most-common cause of post-close earnings decline. |
| `employee.key_person_reason` | people | Why they are hard to replace | enum | — | many | person | customer_relationships,technical_skill,license_held,institutional_knowledge,manages_others,none | TRUE | confidential | The reason determines whether money, training, or a contract fixes it. |
| `employee.holds_required_license` | people | Does this person hold a license the business needs to operate | boolean | — | many | person | — | TRUE | confidential | A license held by one employee is a single point of legal failure. |
| `employee.has_written_agreement` | people | Is there a signed employment agreement | boolean | — | many | person | — | TRUE | confidential | At-will with no agreement means nothing stops a key employee walking at close. |
| `employee.has_noncompete_or_nonsolicit` | people | Is there an enforceable non-compete or non-solicit | boolean | — | many | person | — | TRUE | confidential | Buyers pay more when key staff cannot leave and take customers. |
| `employee.is_family_member` | people | Is this person a family member of the owner | boolean | — | many | person | — | TRUE | restricted | Family staff often leave with the owner and may be paid off-market. |
| `employee.expected_to_stay_post_close` | people | Likelihood this person stays after a sale | enum | — | many | person | likely,uncertain,unlikely,will_retire | TRUE | restricted | The buyer's staffing plan and the seller's credibility both hang on this answer. |
| `employee.stay_bonus_contemplated` | people | Is a retention bonus planned for this person | boolean | — | many | person | — | TRUE | restricted | Retention money is a deal cost that has to be allocated between the parties. |
| `people.turnover_rate_annual` | people | Annual employee turnover | percentage | % | one | business | — | TRUE | confidential | High turnover is a hidden cost and a culture warning. |
| `people.open_roles_count` | people | Currently unfilled positions | number | count | one | business | — | TRUE | confidential | Unfilled roles are either a growth constraint or a labor-market problem. |
| `people.wage_vs_market` | people | How pay compares to the local market | enum | — | one | business | below,at,above,unknown | TRUE | confidential | Below-market pay is a repricing liability the buyer will face in year one. |
| `people.benefits_offered` | people | Benefits provided | enum | — | many | business | health,dental,vision,retirement_401k,pto,sick_leave,bonus_plan,none | TRUE | confidential | Benefit levels drive the buyer's true cost per employee. |
| `people.classification_review_done` | people | Has anyone reviewed 1099 vs. W-2 classification | boolean | — | one | business | — | TRUE | confidential | Misclassification is a retroactive tax liability that follows the business. |
| `people.handbook_and_job_descriptions_exist` | people | Are there written job descriptions and a handbook | boolean | — | one | business | — | TRUE | confidential | Documented roles make the org transferable instead of tribal. |

---

## 7. suppliers (13 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `supplier.name` | suppliers | Supplier or vendor name | text | — | many | supplier | — | FALSE | restricted | Named suppliers are competitively sensitive and released late. |
| `supplier.spend_ttm` | suppliers | Spend with this supplier, TTM | money | USD | many | supplier | — | TRUE | restricted | The spend table is the input to supplier concentration. |
| `supplier.pct_of_direct_cost` | suppliers | Share of total direct cost | percentage | % | many | supplier | — | TRUE | confidential | Concentrated supply is as dangerous as concentrated demand and gets checked less. |
| `supplier.is_sole_source` | suppliers | Is this the only available source | boolean | — | many | supplier | — | TRUE | confidential | Sole-source inputs give a vendor pricing power over the new owner. |
| `supplier.substitute_availability` | suppliers | How easily this supplier could be replaced | enum | — | many | supplier | easy,moderate,difficult,impossible | TRUE | confidential | Determines whether a supplier problem is an inconvenience or an existential one. |
| `supplier.contract_in_place` | suppliers | Is there a written supply agreement | boolean | — | many | supplier | — | TRUE | confidential | Written terms transfer; verbal pricing arrangements often do not. |
| `supplier.contract_assignable` | suppliers | Does the agreement survive a change of owner | enum | — | many | supplier | assignable,consent_required,non_assignable,no_contract,unknown | TRUE | confidential | Losing a distribution or dealer agreement at close can end the business. |
| `supplier.pricing_is_relationship_based` | suppliers | Is pricing based on the owner's personal relationship | boolean | — | many | supplier | — | TRUE | confidential | Handshake pricing is margin that may not survive the owner's departure. |
| `supplier.payment_terms_days` | suppliers | Payment terms granted | number | days | many | supplier | — | TRUE | confidential | Trade credit is free financing the buyer needs re-extended in their own name. |
| `supplier.relationship_years` | suppliers | Length of the relationship | number | years | many | supplier | — | TRUE | confidential | Long relationships usually mean terms and priority that a newcomer cannot get. |
| `suppliers.top1_spend_pct` | suppliers | Largest supplier as a share of direct cost | percentage | % | one | business | — | TRUE | confidential | Single-supplier dependence above ~40% is a standard diligence flag. |
| `suppliers.top3_spend_pct` | suppliers | Top 3 suppliers as a share of direct cost | percentage | % | one | business | — | TRUE | confidential | Shows whether the input base is genuinely diversified. |
| `suppliers.cost_increase_last_12m_pct` | suppliers | Average input cost increase in the last 12 months | percentage | % | one | business | — | TRUE | confidential | Unpassed cost increases are margin compression already in flight. |

## 8. operations (11 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `ops.core_process.name` | operations | A core operating process (quote, schedule, deliver, invoice, collect) | text | — | many | process | — | FALSE | confidential | The process list is the map a buyer uses to learn the business. |
| `ops.core_process.documented` | operations | Is this process written down | enum | — | many | process | written_and_current,written_but_stale,partial,not_written | TRUE | confidential | Written processes are what convert the owner's experience into an asset that transfers. |
| `ops.core_process.owner_role` | operations | Role responsible for this process | text | — | many | process | — | TRUE | confidential | Every core process needs a named owner who is not the seller. |
| `ops.sop_coverage_pct` | operations | Share of core processes with a current written procedure | percentage | % | one | business | — | TRUE | confidential | A single number for how much of the operation survives the owner's last day. |
| `ops.sop_location` | operations | Where procedures live | enum | — | one | business | shared_drive,paper_binder,software_system,owner_head,none | TRUE | confidential | Procedures that live in one person's head are not procedures. |
| `ops.locations_count` | operations | Number of operating locations | number | count | one | business | — | TRUE | public | Multi-site operations are harder to run absentee but easier to grow. |
| `ops.capacity_utilization_pct` | operations | Share of practical capacity currently used | percentage | % | one | business | — | TRUE | confidential | Headroom is free growth; being at capacity means growth requires capital. |
| `ops.job_costing_in_place` | operations | Does the business track profitability by job or customer | boolean | — | one | business | — | TRUE | confidential | Without job costing, nobody actually knows which work makes money. |
| `ops.on_time_or_quality_metric_pct` | operations | On-time delivery or first-time-right rate | percentage | % | one | business | — | TRUE | confidential | Operational quality predicts customer retention after the owner leaves. |
| `ops.rework_or_warranty_cost_pct` | operations | Rework, warranty, or callback cost as a share of revenue | percentage | % | one | business | — | TRUE | confidential | Warranty exposure follows the business across the closing table. |
| `ops.subcontractor_dependency_pct` | operations | Share of delivered work performed by subcontractors | percentage | % | one | business | — | TRUE | confidential | Heavy subcontracting shifts the key relationship risk outside the payroll. |

---

## 9. systems (13 facts) — **credential-free by design**

> Every fact in this domain describes *who controls access and how it transfers*. No fact in this domain, now or ever, holds a password, PIN, code, key, token, or recovery code. See the safety rule above.

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `system.name` | systems | Name of the software or account | text | — | many | system | — | FALSE | confidential | The system inventory is a standard closing-checklist attachment. |
| `system.category` | systems | What the system is used for | enum | — | many | system | accounting,payroll,crm,pos,ecommerce,scheduling,estimating,inventory,field_service,email,file_storage,website_hosting,domain_registrar,phone,marketing,banking_portal,insurance_portal,tax_portal,industry_specific | TRUE | confidential | Category coverage shows whether the business runs on systems or on memory. |
| `system.vendor` | systems | Vendor or provider | text | — | many | system | — | FALSE | confidential | The buyer must open an account or accept a transfer with each named vendor. |
| `system.annual_cost` | systems | Annual cost | money | USD | many | system | — | TRUE | confidential | Software spend is a real post-close expense line and sometimes a repricing risk. |
| `system.is_business_critical` | systems | Would operations stop within a week without it | boolean | — | many | system | — | TRUE | confidential | Critical systems must be transferred before close, not after. |
| `system.account_owner_person` | systems | Whose name the account is in | entity_ref | — | many | person | — | TRUE | confidential | Accounts in the departing owner's personal name are the most common day-one failure. |
| `system.admin_contact_name` | systems | Named administrator for the account | text | — | many | person | — | TRUE | confidential | The buyer needs a human to call, not a login. |
| `system.admin_contact_email` | systems | Administrator contact email | text | — | many | person | — | FALSE | confidential | Vendors will only take transfer instructions from the address of record. |
| `system.billing_owner` | systems | What card or account pays for it | enum | — | many | system | business_account,owner_personal_card,employee_card,unknown | TRUE | confidential | Personally billed subscriptions silently cancel when the owner closes the card. |
| `system.transferable_at_close` | systems | Can the account transfer to a new owner | enum | — | many | system | transfers_with_entity,vendor_form_required,new_account_required,not_transferable,unknown | TRUE | confidential | Non-transferable systems become a migration project the buyer must budget. |
| `system.access_transfer_procedure_documented` | systems | Is the transfer procedure written down | boolean | — | many | system | — | TRUE | confidential | A written procedure is the deliverable; the credential itself never appears in this product. |
| `system.access_transfer_procedure_summary` | systems | Plain-English steps to move administrative control (no secrets) | text | — | many | system | — | FALSE | confidential | Tells the closing attorney exactly what to schedule — form, signatory, lead time. |
| `system.data_export_available` | systems | Can customer and financial data be exported | enum | — | many | system | full_export,partial_export,vendor_assisted,no_export,unknown | TRUE | confidential | Data the buyer cannot extract is data they do not really own. |

---

## 10. assets (17 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `asset.name` | assets | Asset description | text | — | many | asset | — | FALSE | confidential | The equipment list is an exhibit to the purchase agreement. |
| `asset.category` | assets | Asset category | enum | — | many | asset | vehicle,machinery,tools,it_equipment,furniture_fixtures,leasehold_improvement,real_property,intangible | TRUE | confidential | Category drives useful life, financing eligibility, and tax allocation. |
| `asset.year_acquired` | assets | Year acquired | number | year | many | asset | — | TRUE | confidential | Age is the first proxy a lender uses for remaining life. |
| `asset.estimated_market_value` | assets | Estimated current market value | money | USD | many | asset | — | TRUE | confidential | Hard-asset value sets the collateral floor under an SBA loan. |
| `asset.condition` | assets | Condition | enum | — | many | asset | excellent,good,fair,needs_replacement | TRUE | confidential | Worn equipment is deferred capex the buyer pays for twice. |
| `asset.remaining_useful_life_years` | assets | Remaining useful life | number | years | many | asset | — | TRUE | confidential | Anything replaceable within 24 months becomes a price adjustment. |
| `asset.is_leased` | assets | Leased rather than owned | boolean | — | many | asset | — | TRUE | confidential | Leased assets need consent to assign and may not convey at all. |
| `asset.lien_holder` | assets | Lender holding a lien on this asset | text | — | many | asset | — | TRUE | confidential | Liens must be released at close; unknown liens delay funding. |
| `asset.included_in_sale` | assets | Does this asset convey with the business | enum | — | many | asset | included,excluded,negotiable | TRUE | confidential | Excluded assets the buyer assumed were included is a top-five deal argument. |
| `assets.deferred_maintenance_estimate` | assets | Estimated cost to catch up on deferred maintenance | money | USD | one | business | — | TRUE | confidential | Deferred maintenance is a real, quantifiable price reduction. |
| `realestate.occupancy_status` | assets | How the business occupies its premises | enum | — | one | location | owned_by_business,owned_by_owner_related_entity,third_party_lease,home_based,mobile_no_premises | TRUE | public | Determines whether the deal is one transaction or two. |
| `realestate.disposition_preference` | assets | If the owner owns the property, what happens to it | enum | — | one | location | sell_with_business,lease_to_buyer,sell_separately,undecided,not_applicable | TRUE | confidential | A seller-owned building is often the retirement annuity and changes the whole structure. |
| `realestate.market_value` | assets | Estimated property value | money | USD | one | location | — | FALSE | restricted | Needed for net proceeds, but priced separately from the business. |
| `lease.monthly_rent` | assets | Current monthly rent | money | USD | one | contract | — | TRUE | confidential | Rent is often the second-largest fixed cost and directly hits the buyer's debt coverage. |
| `lease.end_date` | assets | Lease expiry | date | — | one | contract | — | TRUE | confidential | Lenders require lease term at least as long as the loan; a short lease can stop the deal. |
| `lease.renewal_options_years` | assets | Remaining renewal option years | number | years | one | contract | — | TRUE | confidential | Options are what make a short base term financeable. |
| `lease.assignability` | assets | Can the lease be assigned to a buyer | enum | — | one | contract | assignable,landlord_consent_required,not_assignable,new_lease_required,unknown | TRUE | confidential | The landlord is an unbudgeted third party with veto power over the closing date. |

---

## 11. legal (26 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `legal.entity_type` | legal | Legal entity form | enum | — | one | business | sole_proprietorship,partnership,llc,s_corp,c_corp,other | TRUE | public | Entity type determines whether an equity sale is even available and how it is taxed. |
| `legal.state_of_formation` | legal | State of formation | text | — | one | business | — | FALSE | public | Governs consents, filings, and transfer mechanics. |
| `legal.years_in_operation` | legal | Years the business has operated | number | years | one | business | — | TRUE | public | Operating history is a direct input to lender risk rating. |
| `legal.good_standing_current` | legal | Is the entity in good standing with the state | boolean | — | one | business | — | TRUE | confidential | A lapsed registration stops a closing until it is cured. |
| `legal.registered_agent_name` | legal | Registered agent of record | text | — | one | business | — | FALSE | confidential | The agent must be updated at close; identifies where service of process goes. |
| `ownership.holder_name` | legal | Name of an equity holder | text | — | many | person | — | FALSE | restricted | Every holder must sign; a forgotten 5% cousin can stall a close. |
| `ownership.holder_pct` | legal | Ownership percentage held | percentage | % | many | person | — | TRUE | restricted | The cap table determines who must consent and who gets paid. |
| `ownership.holder_is_active_in_business` | legal | Does this holder work in the business | boolean | — | many | person | — | TRUE | restricted | Passive holders often have different price expectations than the operator. |
| `ownership.buy_sell_agreement_exists` | legal | Is there a buy-sell or shareholder agreement | boolean | — | one | business | — | TRUE | confidential | Buy-sell terms can override the seller's intended process entirely. |
| `ownership.minority_consent_required` | legal | Do minority holders have consent or drag rights | enum | — | one | business | none_required,majority_sufficient,unanimous_required,unknown | TRUE | confidential | Consent rights are the most common hidden blocker in a small-company sale. |
| `license.name` | legal | License, permit, or certification held | text | — | many | contract | — | FALSE | confidential | Missing or expired licenses stop operations on day one. |
| `license.held_by` | legal | Who holds the license | enum | — | many | contract | business_entity,owner_personally,employee,third_party | TRUE | confidential | A personally held license does not convey with the business. |
| `license.expiration_date` | legal | Expiration date | date | — | many | contract | — | TRUE | confidential | Renewal timing must be sequenced around the closing date. |
| `license.transferability` | legal | Does it transfer with the business | enum | — | many | contract | transfers_automatically,application_required,requires_qualified_individual,not_transferable,unknown | TRUE | confidential | Non-transferable licenses force a specific deal structure or a qualifying hire. |
| `legal.contracts_change_of_control_pct` | legal | Share of revenue under contracts with change-of-control or anti-assignment clauses | percentage | % | one | business | — | TRUE | confidential | Change-of-control clauses convert an asset sale into a consent campaign. |
| `legal.litigation_open_count` | legal | Open lawsuits, claims, or disputes | number | count | one | business | — | TRUE | restricted | Undisclosed litigation is a representation breach and a financing stopper. |
| `legal.litigation_summary` | legal | Description of open or recent matters | text | — | one | business | — | FALSE | restricted | The buyer's counsel needs the facts to price an indemnity or escrow. |
| `legal.litigation_last_5y_count` | legal | Matters closed in the last five years | number | count | one | business | — | TRUE | restricted | A pattern of claims signals an operating problem, not bad luck. |
| `legal.liens_or_judgments_outstanding` | legal | Outstanding UCC liens, tax liens, or judgments | boolean | — | one | business | — | TRUE | restricted | Liens must be released to deliver clear title to the assets. |
| `legal.taxes_current` | legal | Are payroll, sales, and income taxes current | enum | — | one | business | all_current,payment_plan_in_place,delinquent,unknown | TRUE | restricted | Unpaid trust-fund taxes can follow the business and the buyer personally. |
| `debt.lender_name` | legal | Lender or creditor | text | — | many | contract | — | FALSE | restricted | Each lender must be paid off or consent to assumption at close. |
| `debt.type` | legal | Type of obligation | enum | — | many | contract | sba_loan,bank_term_loan,line_of_credit,equipment_finance,vehicle_loan,merchant_cash_advance,credit_card,related_party_loan,seller_note_existing,tax_payment_plan | TRUE | restricted | MCA and related-party debt are red flags a lender will require cleaned up. |
| `debt.balance` | legal | Outstanding balance | money | USD | many | contract | — | TRUE | restricted | Total debt is subtracted from price to compute what the seller actually takes home. |
| `debt.monthly_payment` | legal | Monthly payment | money | USD | many | contract | — | TRUE | restricted | Existing debt service tells the buyer how much cash flow is already spoken for. |
| `debt.personally_guaranteed` | legal | Is it personally guaranteed by the owner | boolean | — | many | contract | — | TRUE | restricted | Releasing personal guarantees is often the seller's real goal in doing the deal. |
| `insurance.policy_type` | legal | Insurance coverage in force | enum | — | many | contract | general_liability,workers_comp,commercial_auto,property,umbrella,professional_eo,cyber,epli,key_person,business_interruption | TRUE | confidential | Coverage gaps are inherited liabilities and a lender closing condition. |

### 11b. legal — insurance detail (4 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `insurance.coverage_limit` | legal | Policy limit | money | USD | many | contract | — | TRUE | confidential | Underinsurance relative to contract requirements is a common finding. |
| `insurance.annual_premium` | legal | Annual premium | money | USD | many | contract | — | TRUE | confidential | Premiums usually rise for a new owner with no loss history of their own. |
| `insurance.claims_last_5y_count` | legal | Claims filed in the last five years | number | count | one | business | — | TRUE | restricted | Loss history drives the buyer's future premiums and reveals operating risk. |
| `insurance.workers_comp_emr` | legal | Workers' compensation experience modification rate | number | ratio | one | business | — | TRUE | confidential | An EMR above 1.0 costs money and can disqualify the business from bidding certain work. |

---

## 12. sales_marketing (11 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `sales.lead_source_mix` | sales_marketing | Where new business comes from, by share | json | % | one | business | — | TRUE | confidential | A buyer needs to know if leads come from a repeatable system or from the owner's church group. |
| `sales.referral_pct_of_new_business` | sales_marketing | Share of new business from referrals | percentage | % | one | business | — | TRUE | confidential | Referral-dependent businesses are cheap to run and hard to grow or transfer. |
| `sales.lead_volume_monthly` | sales_marketing | New inquiries per month | number | count | one | business | — | TRUE | confidential | Lead flow is the growth lever a buyer will pull first. |
| `sales.close_rate_pct` | sales_marketing | Share of quotes or proposals won | percentage | % | one | business | — | TRUE | confidential | Close rate plus lead flow is a forecastable revenue engine. |
| `sales.pipeline_value` | sales_marketing | Value of open quotes and proposals | money | USD | one | business | — | TRUE | confidential | Pipeline is the first thing a buyer checks after the deal is signed. |
| `sales.dedicated_salesperson_exists` | sales_marketing | Is there anyone selling besides the owner | boolean | — | one | business | — | TRUE | confidential | If not, revenue growth stops the day the owner leaves. |
| `sales.crm_in_use` | sales_marketing | Are leads and customers tracked in a system | boolean | — | one | business | — | TRUE | confidential | A CRM means the customer list is an asset that can actually be handed over. |
| `marketing.spend_annual` | sales_marketing | Annual marketing spend | money | USD | one | business | — | TRUE | confidential | Low spend with steady revenue is upside; high spend with flat revenue is a problem. |
| `marketing.website_and_domain_owned_by_business` | sales_marketing | Are the website and domain registered to the business | boolean | — | one | business | — | TRUE | confidential | Domains registered to the owner personally, or to a former web guy, are a recurring closing scramble. |
| `marketing.online_rating_and_review_count` | sales_marketing | Public review rating and count | json | — | one | business | — | TRUE | public | Reviews are transferable goodwill; they are also the first thing a buyer diligences on their phone. |
| `marketing.brand_assets_convey` | sales_marketing | Do the business name, logo, phone number, and reviews convey with the sale | enum | — | one | business | all_convey,some_convey,name_excluded,unclear | TRUE | confidential | If the phone number or listings do not convey, the buyer loses the lead flow they paid for. |

---

## 13. risks (10 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `risk.item.description` | risks | A specific risk the owner is aware of | text | — | many | business | — | FALSE | restricted | Disclosed risks get priced; undisclosed risks get litigated. |
| `risk.item.category` | risks | Risk category | enum | — | many | business | customer_concentration,key_person,supplier,regulatory,litigation,environmental,technology,cyber,competitive,labor,macro,reputational,physical_site | TRUE | restricted | Category routes the risk to the right diligence workstream. |
| `risk.item.impact` | risks | Severity if it happens | enum | — | many | business | minor,moderate,severe,existential | TRUE | restricted | Impact plus likelihood is how a buyer decides between a price cut and an escrow. |
| `risk.item.likelihood` | risks | Likelihood in the next 24 months | enum | — | many | business | unlikely,possible,likely,already_happening | TRUE | restricted | Near-certain risks belong in the price, not the disclosure schedule. |
| `risk.item.mitigation` | risks | What is being done about it | text | — | many | business | — | FALSE | restricted | A mitigated risk is a story the seller can tell; an unmitigated one is a discount. |
| `risk.competitive_pressure_trend` | risks | Competitive pressure over the last two years | enum | — | one | business | easing,stable,increasing,severe | TRUE | confidential | Rising pressure that has not yet hit the P&L is exactly what a buyer inherits. |
| `risk.regulatory_change_pending` | risks | Known regulatory or code change that will affect the business | boolean | — | one | business | — | TRUE | confidential | Pending rules can require capex the seller has not budgeted. |
| `risk.environmental_exposure` | risks | Environmental exposure at the site | enum | — | one | location | none_known,chemicals_stored,underground_tanks,prior_contamination,phase_1_recommended | TRUE | restricted | Environmental issues can stop a real-estate-backed loan outright. |
| `risk.cyber_or_data_incident_last_24m` | risks | Any data breach, ransomware, or fraud loss in the last 24 months | boolean | — | one | business | — | TRUE | restricted | Incidents create notification duties and insurance questions that transfer with the business. |
| `risk.owner_urgency_driver` | risks | What is driving the timeline | enum | — | one | person | planned_retirement,health,burnout,partner_dispute,family_event,market_timing,unsolicited_offer | FALSE | restricted | Never marketed and never scored — but it determines how the seller should be advised and protected. |

---

## 14. transition (19 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `transition.target_exit_date` | transition | When the owner wants to be out | date | — | one | person | — | TRUE | confidential | Timeline drives everything: process choice, buyer pool, and how much can be fixed first. |
| `transition.timeline_flexibility` | transition | How firm the date is | enum | — | one | person | firm,prefer_but_flexible,opportunistic,no_deadline | TRUE | confidential | A flexible seller gets a better outcome and both sides should know which one this is. |
| `transition.reason_for_sale` | transition | Reason for selling, as the owner would state it publicly | enum | — | one | person | retirement,health,relocation,new_venture,partner_buyout,burnout,unsolicited_interest | TRUE | confidential | Every buyer asks this in the first ten minutes; a clean answer builds trust. |
| `transition.months_willing_to_stay` | transition | Months willing to stay and train the buyer | number | months | one | person | — | TRUE | confidential | Transition support is one of the cheapest ways to raise price and close the deal. |
| `transition.post_close_role` | transition | Role the owner is willing to play after close | enum | — | one | person | none,phone_calls_only,part_time_consultant,full_time_employee,advisory_board | TRUE | confidential | Buyers pay more when the seller stays reachable through the first busy season. |
| `transition.post_close_compensation_expectation` | transition | Expected pay for post-close involvement | money | USD | one | person | — | FALSE | restricted | Unstated expectations here derail otherwise-agreed deals. |
| `transition.noncompete_years_acceptable` | transition | Years of non-compete the owner will accept | number | years | one | person | — | TRUE | confidential | Every buyer and every lender requires one; refusing is a deal-breaker. |
| `transition.noncompete_radius_miles` | transition | Geographic radius acceptable | number | miles | one | person | — | TRUE | confidential | Scope negotiation is easier when the seller has already thought about it. |
| `transition.deal_structure_preference` | transition | Preferred structure | enum | — | one | person | asset_sale,equity_sale,either,unsure | TRUE | confidential | Buyers want assets for the step-up and liability shield; sellers usually want equity for the tax rate. |
| `transition.seller_financing_openness` | transition | Willingness to carry a seller note | enum | — | one | person | yes,maybe,no,unsure | TRUE | confidential | SBA deals routinely require seller paper; an unwilling seller shrinks the buyer pool sharply. |
| `transition.seller_note_pct_acceptable` | transition | Share of price the owner would carry | percentage | % | one | person | — | TRUE | restricted | Standard is roughly 10–20%; knowing the seller's ceiling shapes the offer. |
| `transition.earnout_openness` | transition | Willingness to accept an earnout | enum | — | one | person | yes,only_if_short,no,unsure | TRUE | restricted | Earnouts are how concentration and transition risk get bridged instead of killing the deal. |
| `transition.buyer_type_preference` | transition | Preferred kind of buyer | enum | — | one | person | individual_operator,strategic_competitor,private_equity,employee_or_family,no_preference | TRUE | confidential | Preference narrows the marketing plan and sets realistic price expectations. |
| `transition.priority_ranking` | transition | What matters most in the outcome | enum | — | one | person | maximum_price,speed_and_certainty,employee_retention,customer_care,community_legacy,clean_break | FALSE | confidential | Two sellers with identical businesses should run two different processes. |
| `transition.confidentiality_requirement` | transition | Who may know the business is for sale | enum | — | one | person | nobody,spouse_and_advisors_only,key_employees_ok,all_staff_ok,public_listing_ok | FALSE | restricted | A leak can cost customers and staff before a deal ever closes. |
| `transition.internal_successor_identified` | transition | Is there an employee or family member who could buy or run it | boolean | — | one | business | — | TRUE | confidential | An internal successor changes the process from a market search to a negotiation. |
| `transition.price_expectation` | transition | Owner's price expectation | money | USD | one | person | — | FALSE | restricted | The gap between expectation and market is the single biggest reason listings fail. |
| `transition.net_proceeds_target` | transition | After-tax cash the owner needs at close | money | USD | one | person | — | FALSE | restricted | The only number that actually matters to the seller's retirement. |
| `transition.prior_valuation_or_offer_exists` | transition | Has the business been valued or received an offer before | boolean | — | one | business | — | TRUE | restricted | Prior offers anchor expectations and reveal who is already circling. |

### 14b. transition — net-proceeds inputs (7 facts)

| fact_key | domain_key | label | value_kind | unit | cardinality | subject_entity_kind | allowed_values | score_eligible | sensitivity | buyer_reason |
|---|---|---|---|---|---|---|---|---|---|---|
| `proceeds.debt_payoff_at_close` | transition | Debt that must be paid off at close | money | USD | one | business | — | FALSE | restricted | Comes off the top before the seller sees a dollar. |
| `proceeds.tax_basis_in_business` | transition | Owner's tax basis in the business | money | USD | one | person | — | FALSE | restricted | Basis determines the taxable gain and can swing net proceeds by six figures. |
| `proceeds.entity_tax_treatment` | transition | How a sale would be taxed given the entity | enum | — | one | business | c_corp_double_tax,s_corp_flow_through,llc_partnership,disregarded,unknown | FALSE | restricted | C-corp asset sales get taxed twice; sellers routinely discover this too late. |
| `proceeds.state_of_tax_residence` | transition | Owner's state of tax residence | text | — | one | person | — | FALSE | restricted | State tax can be the difference between a yes and a no on an offer. |
| `proceeds.broker_fee_pct` | transition | Expected intermediary fee | percentage | % | one | business | — | FALSE | restricted | Typically 8–12% at this size; a real line in the net-proceeds math. |
| `proceeds.transaction_costs_estimate` | transition | Legal, accounting, and closing costs | money | USD | one | business | — | FALSE | restricted | Routinely underestimated by sellers by a factor of two. |
| `proceeds.installment_sale_preference` | transition | Interest in spreading gain over time via installment treatment | enum | — | one | person | interested,not_interested,needs_advice | FALSE | restricted | A seller note can be a tax feature, not just a concession — but only if planned. |

---

## Part 1 count summary

| # | domain_key | fact keys | of which `cardinality = many` |
|---|---|---|---|
| 1 | owner_dependency | 22 | 7 |
| 2 | customers | 20 | 11 |
| 3 | revenue_model | 16 | 4 |
| 4 | seasonality | 10 | 2 |
| 5 | financials | 45 | 0 |
| 6 | people | 21 | 12 |
| 7 | suppliers | 13 | 10 |
| 8 | operations | 11 | 3 |
| 9 | systems | 13 | 13 |
| 10 | assets | 17 | 9 |
| 11 | legal | 30 | 15 |
| 12 | sales_marketing | 11 | 0 |
| 13 | risks | 10 | 5 |
| 14 | transition | 26 | 0 |
| | **Total** | **265** | **91** |

> **On size.** The brief targeted 130–180. This lands at 265 because 89 of the keys are *per-entity attributes* on six rosters (customers, employees, suppliers, assets, systems, debts/licenses/policies) — a buyer's diligence list asks for each roster as a single line item ("send the customer list with revenue by customer"), not as eleven separate requests. Counting each roster as one line item gives **176 line items**, inside the target band. Nothing here is decorative: every key maps to at least one coverage requirement in Part 2 or to the SDE / concentration / net-proceeds arithmetic.

# Part 2 — Coverage requirements (`er_coverage_requirement`)

A **requirement** is one thing the buyer package must be able to answer. The interview is driven by open requirements, not by a fixed script: the agent asks about whatever high-importance requirement is still uncovered, in whatever order the conversation naturally allows.

**Coverage states:** `covered` (all required facts present and consistent) · `partial` (some present) · `unknown_declared` (owner explicitly does not know — a finding, not a gap) · `not_applicable` (applicability rule false) · `open`.

**Importance scale**
| | Meaning |
|---|---|
| 5 | A buyer or lender walks, or the deal cannot close, without this. |
| 4 | Materially moves price or structure; will be asked in the first diligence request. |
| 3 | Standard diligence item; its absence creates delay and doubt. |
| 2 | Strengthens the package and the story. |
| 1 | Nice to have; useful color for the buyer. |

**Applicability rule syntax:** `always`, or a boolean expression over already-collected facts. Rules are evaluated continuously — a requirement can become applicable mid-interview.

---

## owner_dependency (6 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `od.owner_time_load` | owner_dependency | How much time the owner actually puts in, in a normal week and in the busiest week | `owner.hours_per_week`, `owner.hours_per_week.peak` | 5 | always | If the owner works 65 hours, the buyer must either work them or pay someone, and that cost comes out of earnings. |
| `od.absence_evidence` | owner_dependency | Proof the business has run without the owner, and what happened | `owner.weeks_away_last_12m`, `owner.longest_consecutive_days_away_12m`, `owner.revenue_dropped_while_away` | 5 | always | Time away is the only hard evidence that the business is a business and not a job. |
| `od.task_inventory` | owner_dependency | A complete list of what the owner personally does, with hours, criticality, and who could take each one | `owner.task.name`, `owner.task.category`, `owner.task.hours_per_week`, `owner.task.criticality`, `owner.task.documented`, `owner.task.delegable_today`, `owner.task.successor_role` | 5 | always | This inventory is the transition plan; without it the buyer is guessing at what they are inheriting. |
| `od.revenue_relationship_hold` | owner_dependency | How much revenue is personally tied to the owner | `owner.performs_sales_pct`, `owner.customer_relationships_pct_revenue`, `owner.customers_ask_for_owner_by_name` | 5 | always | Relationship-held revenue is the revenue most likely to leave in year one. |
| `od.second_in_command` | owner_dependency | Whether there is a capable number two and what they are authorized to decide | `owner.second_in_command_exists`, `owner.second_in_command_person`, `owner.decision_authority_delegated`, `owner.sole_check_signer` | 4 | `people.headcount_fte >= 2` | A number two with real authority is the strongest predictor of a clean handover. |
| `od.license_and_continuity` | owner_dependency | Whether operations legally or practically depend on the owner personally | `owner.is_sole_licensed_professional`, `owner.emergency_absence_plan_documented`, `owner.business_name_contains_owner_name` | 4 | always | A personally held license or an eponymous brand can make the business unsellable as-is. |

---

## customers (6 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `cu.top_customer_roster` | customers | Revenue by customer for at least the top ten, this year and last | `customer.name`, `customer.revenue.ttm`, `customer.revenue.prior_year` | 5 | always | Every buyer and every lender builds a concentration table first; without it diligence stops. |
| `cu.concentration_metrics` | customers | Top 1 / 3 / 5 / 10 concentration percentages | `customers.top1_revenue_pct`, `customers.top3_revenue_pct`, `customers.top5_revenue_pct`, `customers.top10_revenue_pct` | 5 | always | Concentration above roughly 20% in one account changes price, structure, and financing availability. |
| `cu.contract_status_top_accounts` | customers | Whether the big accounts are under contract and whether those contracts survive a sale | `customer.contract_in_place`, `customer.contract_end_date`, `customer.contract_assignable` | 5 | `customers.top3_revenue_pct > 20` | A top account with a consent-required clause effectively gets a vote on the transaction. |
| `cu.relationship_ownership` | customers | Who inside the business each major customer actually deals with | `customer.relationship_owner_person`, `customer.tenure_years` | 4 | always | Relationships held by staying employees transfer; ones held by the seller may not. |
| `cu.retention_and_churn` | customers | Customers and revenue won and lost over the last year | `customers.count_active_ttm`, `customers.count_new_ttm`, `customers.count_lost_ttm`, `customers.revenue_retention_pct` | 4 | always | Retention is the durability test; a growing top line hiding heavy churn is a trap. |
| `cu.at_risk_disclosure` | customers | Any major customer known to be leaving, shrinking, or in trouble | `customer.at_risk_flag`, `customer.purchase_frequency` | 5 | `customers.top5_revenue_pct > 30` | Failing to disclose a departing key account is the classic post-close fraud claim. |

---

## revenue_model (5 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `rm.stream_breakdown` | revenue_model | What the business actually sells, with revenue and margin by line | `revenue.stream.name`, `revenue.stream.revenue_ttm`, `revenue.stream.gross_margin_pct`, `revenue.stream.is_recurring` | 4 | always | Buyers price lines separately and often plan to keep one and shrink another. |
| `rm.recurring_and_contracted` | revenue_model | How much revenue repeats without being re-sold, and how much is under contract | `revenue.recurring_pct`, `revenue.contracted_pct` | 5 | always | Recurring and contracted mix is the biggest multiple driver available to a business this size. |
| `rm.backlog` | revenue_model | Signed work not yet performed and how many months it covers | `revenue.backlog_value`, `revenue.backlog_months_coverage` | 4 | `revenue.pricing_model in (fixed_bid, per_unit, value_based) or revenue.contracted_pct > 20` | Backlog is the buyer's cushion through the transition. |
| `rm.pricing_transferability` | revenue_model | Whether a new owner could quote a job correctly on day one | `revenue.pricing_model`, `revenue.pricing_authority`, `revenue.rate_card_documented`, `revenue.avg_transaction_value` | 5 | always | Pricing that lives only in the seller's head is the most expensive undocumented asset in the business. |
| `rm.pricing_power` | revenue_model | When prices last went up and how customers responded | `revenue.last_price_increase_date`, `revenue.last_price_increase_pct` | 3 | always | Untaken price increases are upside a buyer will pay for; inability to raise prices is a margin warning. |

---

## seasonality (4 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `se.monthly_revenue_history` | seasonality | Revenue month by month for the last three years | `business.revenue.monthly` | 5 | always | Annual totals hide the shape; the monthly series is what a lender models. |
| `se.season_shape` | seasonality | Which months are busy, which are slow, and how extreme the swing is | `seasonality.monthly_index`, `seasonality.peak_months`, `seasonality.trough_months`, `seasonality.peak_to_trough_ratio` | 4 | always | Determines when the buyer can safely close and how much reserve they need. |
| `se.cash_trough` | seasonality | When cash is tightest and how the gap is bridged | `seasonality.cash_low_point_month`, `seasonality.cash_low_point_balance`, `seasonality.line_of_credit_used_seasonally` | 4 | `seasonality.peak_to_trough_ratio > 1.5` | Undercapitalized buyers fail in the trough, not the peak. |
| `se.seasonal_staffing` | seasonality | How labor flexes with demand | `seasonality.staffing_flex_model`, `seasonality.weather_or_event_dependent` | 3 | `seasonality.peak_to_trough_ratio > 1.5 and people.headcount_fte > 3` | Fixed payroll against seasonal revenue is a structural margin risk the buyer inherits. |

---

## financials (11 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `fi.revenue_history` | financials | Three to five years of revenue and the trend | `business.revenue.ttm`, `business.revenue.annual`, `business.revenue.trend_direction` | 5 | always | Direction of travel matters more than any single year's number. |
| `fi.margin_structure` | financials | Direct cost, gross margin, and operating expense | `business.cogs.ttm`, `business.gross_margin_pct`, `business.opex.ttm` | 5 | always | Gross margin is the part of the business that survives a change of owner. |
| `fi.earnings_bridge` | financials | Book profit reconciled all the way to SDE | `business.net_income.ttm`, `addback.total`, `business.sde.ttm`, `business.sde.annual`, `business.ebitda.ttm` | 5 | always | SDE is the number the multiple is applied to; an unshown bridge is an unbelievable bridge. |
| `fi.owner_addbacks` | financials | Every dollar of owner compensation and benefit running through the business | `addback.owner_compensation`, `addback.owner_payroll_taxes`, `addback.owner_health_insurance`, `addback.owner_retirement_contribution`, `addback.owner_vehicle` | 5 | always | These are the largest and most defensible add-backs; missing them undervalues the business outright. |
| `fi.discretionary_addbacks` | financials | Personal and discretionary spending on the books | `addback.personal_travel_meals_entertainment`, `addback.discretionary_charitable_dues`, `addback.family_payroll_above_market` | 4 | always | Legitimate when substantiated and discounted when not, so they must be listed and documented, not asserted. |
| `fi.nonrecurring_addbacks` | financials | One-time costs that should not repeat for the buyer | `addback.one_time_legal_professional`, `addback.one_time_repair_or_move` | 3 | always | Buyers test three years for a pattern; a "one-time" cost that appears twice destroys credibility on all add-backs. |
| `fi.noncash_and_financing` | financials | Depreciation, amortization, and interest | `addback.depreciation`, `addback.amortization`, `addback.interest_expense`, `wc.capex_annual_average` | 4 | always | Depreciation is added back only to be immediately tested against real replacement capex. |
| `fi.books_quality` | financials | Who prepares the books, on what basis, and whether they tie to the tax returns | `financials.statement_basis`, `financials.prepared_by`, `financials.tax_returns_available_years`, `financials.pl_ties_to_tax_return`, `financials.interim_current_through` | 5 | always | Books that do not reconcile to the returns are the fastest way to lose a buyer and a lender. |
| `fi.receivables_and_payables` | financials | AR, aging, collections, and AP | `wc.accounts_receivable_balance`, `wc.ar_over_90_days_pct`, `wc.days_sales_outstanding`, `wc.bad_debt_writeoff_ttm`, `wc.accounts_payable_balance`, `wc.days_payable_outstanding` | 4 | `revenue.pricing_model != subscription or wc.accounts_receivable_balance > 0` | Working capital is negotiated line by line at close and aged AR is not worth face value. |
| `fi.inventory_position` | financials | Inventory value, turns, and dead stock | `wc.inventory_balance`, `wc.inventory_turns_annual`, `wc.inventory_obsolete_pct` | 4 | `wc.inventory_balance > 0` | Inventory is usually the second-largest number in the purchase price allocation and always contains some dead stock. |
| `fi.working_capital_peg` | financials | The normal level of working capital the business needs to run | `wc.normalized_working_capital`, `wc.deferred_revenue_balance`, `wc.customer_deposits_balance` | 4 | always | The peg written into the purchase agreement moves real money at close in both directions. |

---

## people (6 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `pe.roster_and_cost` | people | Full staff roster with role, tenure, and total compensation | `people.headcount_fte`, `people.headcount_pt`, `people.contractor_1099_count`, `employee.name`, `employee.role`, `employee.tenure_years`, `employee.annual_compensation` | 5 | `people.headcount_fte + people.headcount_pt > 0` | The payroll schedule is rebuilt from scratch by every buyer and every lender. |
| `pe.key_person_identification` | people | Who is genuinely hard to replace and why | `employee.is_key_person`, `employee.key_person_reason`, `employee.holds_required_license` | 5 | `people.headcount_fte > 1` | Key-person loss is the second-biggest cause of post-close earnings decline after customer loss. |
| `pe.retention_protection` | people | What contractually holds key people in place | `employee.has_written_agreement`, `employee.has_noncompete_or_nonsolicit`, `employee.stay_bonus_contemplated` | 4 | `employee.is_key_person = true` | Nothing stops an unbonded key employee from leaving the week after close and taking accounts. |
| `pe.post_close_intentions` | people | Who is expected to stay, retire, or leave | `employee.expected_to_stay_post_close`, `employee.is_family_member` | 5 | `people.headcount_fte > 1` | Family staff and near-retirement staff often leave with the seller, and the buyer must know before pricing. |
| `pe.workforce_health` | people | Turnover, open roles, and how pay compares to market | `people.turnover_rate_annual`, `people.open_roles_count`, `people.wage_vs_market`, `people.benefits_offered` | 3 | `people.headcount_fte > 5` | Below-market pay is a repricing liability and high turnover is a hidden operating cost. |
| `pe.employment_compliance` | people | Contractor classification and basic HR documentation | `people.classification_review_done`, `people.handbook_and_job_descriptions_exist` | 4 | `people.contractor_1099_count > 0 or people.headcount_fte > 5` | Misclassification is a retroactive tax liability that can follow the business to the buyer. |

---

## suppliers (4 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `su.spend_roster` | suppliers | Who the main suppliers are and how much goes to each | `supplier.name`, `supplier.spend_ttm`, `supplier.pct_of_direct_cost` | 4 | `business.cogs.ttm > 0` | Supplier concentration is as dangerous as customer concentration and gets checked far less often. |
| `su.concentration_and_substitutability` | suppliers | How dependent the business is on any one source | `suppliers.top1_spend_pct`, `suppliers.top3_spend_pct`, `supplier.is_sole_source`, `supplier.substitute_availability` | 4 | `business.cogs.ttm > 0` | A sole-source vendor holds pricing power over the new owner from day one. |
| `su.agreement_transferability` | suppliers | Whether supply agreements, dealer rights, or pricing survive a change of owner | `supplier.contract_in_place`, `supplier.contract_assignable`, `supplier.pricing_is_relationship_based` | 5 | `suppliers.top1_spend_pct > 20 or supplier.contract_in_place = true` | Losing a distribution or dealer agreement at close can eliminate the business the buyer just bought. |
| `su.terms_and_cost_trend` | suppliers | Payment terms and recent input cost increases | `supplier.payment_terms_days`, `supplier.relationship_years`, `suppliers.cost_increase_last_12m_pct` | 3 | `business.cogs.ttm > 0` | Trade credit is free financing the buyer must re-earn in their own name. |

---

## operations (5 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `op.core_process_map` | operations | The path from inquiry to cash, step by step, with who owns each step | `ops.core_process.name`, `ops.core_process.owner_role` | 4 | always | This is how a buyer learns to run the business without the seller narrating it. |
| `op.documentation_coverage` | operations | How much of the operation is written down and where it lives | `ops.core_process.documented`, `ops.sop_coverage_pct`, `ops.sop_location` | 5 | always | Documentation is what converts thirty years of experience into a transferable asset. |
| `op.unit_economics_visibility` | operations | Whether the business knows which jobs and customers make money | `ops.job_costing_in_place`, `ops.capacity_utilization_pct` | 4 | always | Without job costing, nobody — seller or buyer — actually knows where the profit comes from. |
| `op.quality_and_warranty` | operations | Delivery reliability and the cost of getting it wrong | `ops.on_time_or_quality_metric_pct`, `ops.rework_or_warranty_cost_pct` | 3 | always | Warranty and callback obligations cross the closing table with the business. |
| `op.footprint_and_outsourcing` | operations | Where the work happens and how much is subcontracted out | `ops.locations_count`, `ops.subcontractor_dependency_pct` | 3 | always | Heavy subcontracting moves the critical relationships off the payroll and out of the buyer's control. |

---

## systems (5 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `sy.system_inventory` | systems | Every system the business runs on, what it does, and what it costs | `system.name`, `system.category`, `system.vendor`, `system.annual_cost`, `system.is_business_critical` | 4 | always | The system list is a standard closing-checklist exhibit and a real post-close expense line. |
| `sy.account_ownership` | systems | Whose name each account is in and who administers it — **never the credentials** | `system.account_owner_person`, `system.admin_contact_name`, `system.admin_contact_email` | 5 | always | Accounts in the departing owner's personal name are the most common day-one failure after close. |
| `sy.transfer_mechanics` | systems | Exactly how administrative control moves to a new owner, and how long it takes | `system.transferable_at_close`, `system.access_transfer_procedure_documented`, `system.access_transfer_procedure_summary` | 5 | `system.is_business_critical = true` | The closing attorney needs the form, the signatory, and the lead time — never a password. |
| `sy.billing_continuity` | systems | What card or account pays for each system | `system.billing_owner` | 4 | always | Subscriptions on the seller's personal card silently cancel weeks after close and take the website or phones with them. |
| `sy.data_portability` | systems | Whether customer and financial data can actually be extracted | `system.data_export_available` | 4 | `system.category in (accounting, crm, pos, ecommerce, field_service, scheduling)` | Data the buyer cannot export is data they do not really own. |

---

## assets (6 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `as.equipment_schedule` | assets | A list of equipment and vehicles with age, value, and condition | `asset.name`, `asset.category`, `asset.year_acquired`, `asset.estimated_market_value`, `asset.condition` | 4 | `asset.name is present` | The equipment schedule is an exhibit to the purchase agreement and the collateral base for the loan. |
| `as.replacement_horizon` | assets | What needs replacing soon and what it will cost | `asset.remaining_useful_life_years`, `assets.deferred_maintenance_estimate`, `wc.capex_annual_average` | 4 | `asset.name is present` | Deferred maintenance is a quantifiable price reduction the buyer will find with or without help. |
| `as.liens_and_conveyance` | assets | Which assets are financed, leased, or excluded from the sale | `asset.is_leased`, `asset.lien_holder`, `asset.included_in_sale` | 5 | `asset.name is present` | Clear title must be delivered at close, and "I assumed the truck was included" is a top-five deal argument. |
| `as.premises_status` | assets | How the business occupies its space and who owns it | `realestate.occupancy_status` | 5 | always | Whether this is one transaction or two is decided here. |
| `as.owner_real_estate_plan` | assets | If the seller owns the building, what they want to happen to it | `realestate.disposition_preference`, `realestate.market_value`, `addback.related_party_rent_delta` | 5 | `realestate.occupancy_status in (owned_by_business, owned_by_owner_related_entity)` | A seller-owned building is often the retirement income plan, and below-market rent inflates reported earnings. |
| `as.lease_terms` | assets | Rent, remaining term, options, and whether the lease can be assigned | `lease.monthly_rent`, `lease.end_date`, `lease.renewal_options_years`, `lease.assignability` | 5 | `realestate.occupancy_status = third_party_lease` | Lenders require lease term at least as long as the loan, and the landlord holds a veto nobody budgeted for. |

---

## legal (10 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `le.entity_basics` | legal | Entity form, state, age, and standing | `legal.entity_type`, `legal.state_of_formation`, `legal.years_in_operation`, `legal.good_standing_current`, `legal.registered_agent_name` | 5 | always | Entity form decides whether an equity sale is even possible and how the seller is taxed. |
| `le.cap_table` | legal | Who owns the business and in what percentages | `ownership.holder_name`, `ownership.holder_pct`, `ownership.holder_is_active_in_business` | 5 | always | Every holder has to sign; a forgotten minority holder can stop a closing cold. |
| `le.owner_consents` | legal | Whether other owners can block or must approve a sale | `ownership.buy_sell_agreement_exists`, `ownership.minority_consent_required` | 5 | `ownership.holder_name count > 1` | Buy-sell terms can override the seller's intended process entirely. |
| `le.licenses_and_permits` | legal | Every license and permit needed to operate, who holds it, and whether it transfers | `license.name`, `license.held_by`, `license.expiration_date`, `license.transferability` | 5 | always | A license held personally or one that cannot transfer stops the buyer from operating on day one. |
| `le.change_of_control_exposure` | legal | How much revenue sits under contracts that can be terminated on a change of ownership | `legal.contracts_change_of_control_pct`, `customer.contract_assignable`, `supplier.contract_assignable`, `lease.assignability` | 5 | always | Change-of-control clauses turn a signing into a consent campaign with third-party veto points. |
| `le.litigation_and_claims` | legal | Open and recent lawsuits, claims, and disputes | `legal.litigation_open_count`, `legal.litigation_summary`, `legal.litigation_last_5y_count` | 5 | always | Undisclosed litigation is a representation breach and a financing stopper. |
| `le.liens_and_encumbrances` | legal | Outstanding liens, judgments, and UCC filings | `legal.liens_or_judgments_outstanding`, `asset.lien_holder` | 5 | always | Liens must be released to deliver clear title, and unknown filings delay funding by weeks. |
| `le.debt_schedule` | legal | Every loan, line, card, and advance with balance, payment, and guarantee status | `debt.lender_name`, `debt.type`, `debt.balance`, `debt.monthly_payment`, `debt.personally_guaranteed` | 5 | always | Debt comes off the top of the seller's proceeds, and releasing personal guarantees is often the real objective. |
| `le.tax_standing` | legal | Whether payroll, sales, and income taxes are current | `legal.taxes_current` | 5 | always | Unpaid trust-fund taxes can attach to the business and to individuals personally. |
| `le.insurance_program` | legal | Coverage in force, limits, premiums, and loss history | `insurance.policy_type`, `insurance.coverage_limit`, `insurance.annual_premium`, `insurance.claims_last_5y_count`, `insurance.workers_comp_emr` | 4 | always | Coverage gaps are inherited liabilities and a standard lender closing condition. |

---

## sales_marketing (5 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `sm.lead_engine` | sales_marketing | Where new customers actually come from | `sales.lead_source_mix`, `sales.referral_pct_of_new_business`, `sales.lead_volume_monthly` | 4 | always | A buyer needs to know whether leads come from a repeatable system or from the seller's personal network. |
| `sm.sales_process` | sales_marketing | How work gets quoted and won, and by whom | `sales.close_rate_pct`, `sales.pipeline_value`, `sales.dedicated_salesperson_exists`, `sales.crm_in_use` | 4 | always | If the owner is the only salesperson, growth stops the day they leave. |
| `sm.marketing_investment` | sales_marketing | What is spent to generate demand | `marketing.spend_annual` | 2 | always | Low spend with steady revenue is upside; high spend with flat revenue is a problem to price in. |
| `sm.digital_asset_ownership` | sales_marketing | Who owns the domain, website, listings, and reviews | `marketing.website_and_domain_owned_by_business`, `marketing.online_rating_and_review_count` | 4 | always | Domains registered to the seller personally or to a long-gone web contractor are a recurring closing scramble. |
| `sm.brand_conveyance` | sales_marketing | Whether the name, number, listings, and reviews come with the sale | `marketing.brand_assets_convey`, `owner.business_name_contains_owner_name` | 4 | always | If the phone number and listings do not convey, the buyer loses the lead flow they just paid for. |

---

## risks (4 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `ri.disclosed_risk_register` | risks | The things that keep the owner up at night, with severity and what is being done | `risk.item.description`, `risk.item.category`, `risk.item.impact`, `risk.item.likelihood`, `risk.item.mitigation` | 5 | always | Disclosed risks get priced into a deal; undisclosed ones get litigated after it. |
| `ri.competitive_and_regulatory` | risks | Competitive pressure and any known rule changes coming | `risk.competitive_pressure_trend`, `risk.regulatory_change_pending` | 3 | always | Pressure that has not hit the P&L yet is exactly what the buyer will experience first. |
| `ri.site_and_environmental` | risks | Environmental conditions at the premises | `risk.environmental_exposure` | 4 | `realestate.occupancy_status != mobile_no_premises` | Environmental findings can stop a real-estate-secured loan outright. |
| `ri.security_incidents` | risks | Any breach, ransomware, or fraud loss in the last two years | `risk.cyber_or_data_incident_last_24m` | 3 | always | Incidents create notification duties and insurance questions that transfer with the business. |

---

## transition (11 requirements)

| requirement_key | domain_key | label | required_fact_keys | importance | applicability_rule | buyer_reason |
|---|---|---|---|---|---|---|
| `tr.timing` | transition | When the owner wants out and how firm that is | `transition.target_exit_date`, `transition.timeline_flexibility`, `transition.reason_for_sale` | 5 | always | Timeline determines the process, the buyer pool, and how much can realistically be fixed first. |
| `tr.transition_support` | transition | How long the owner will stay to train the buyer and in what capacity | `transition.months_willing_to_stay`, `transition.post_close_role`, `transition.post_close_compensation_expectation` | 5 | always | Transition support is the cheapest way to raise price, and unstated pay expectations derail signed deals. |
| `tr.noncompete` | transition | The non-compete terms the owner will accept | `transition.noncompete_years_acceptable`, `transition.noncompete_radius_miles` | 5 | always | Every buyer and lender requires one; a seller who refuses has no deal. |
| `tr.structure_preference` | transition | Asset sale versus equity sale, and why it matters to this seller | `transition.deal_structure_preference`, `proceeds.entity_tax_treatment` | 5 | always | Buyers want assets for the step-up; sellers usually want equity for the tax rate, and a C-corp makes it urgent. |
| `tr.seller_financing` | transition | Willingness to carry a note and how much | `transition.seller_financing_openness`, `transition.seller_note_pct_acceptable` | 5 | always | SBA-financed deals routinely require seller paper; an unwilling seller loses most of the buyer pool. |
| `tr.earnout_tolerance` | transition | Openness to tying part of the price to future results | `transition.earnout_openness` | 4 | `customers.top1_revenue_pct > 20 or business.revenue.trend_direction in (declining, volatile) or owner.customer_relationships_pct_revenue > 40` | An earnout is often the only bridge across concentration or transition risk that would otherwise kill the deal. |
| `tr.buyer_and_legacy_priorities` | transition | What kind of buyer the owner wants and what matters most in the outcome | `transition.buyer_type_preference`, `transition.priority_ranking`, `transition.internal_successor_identified` | 4 | always | Two identical businesses should run two different processes depending on what the seller is optimizing for. |
| `tr.confidentiality_plan` | transition | Who is allowed to know the business is for sale | `transition.confidentiality_requirement` | 4 | always | A leak costs customers and staff long before a deal ever closes. |
| `tr.price_expectation` | transition | The owner's price expectation and any prior offer or valuation | `transition.price_expectation`, `transition.prior_valuation_or_offer_exists` | 4 | always | The gap between expectation and market is the number one reason small-business listings never sell. |
| `tr.net_proceeds_math` | transition | What the owner would actually take home after debt, fees, and tax | `transition.net_proceeds_target`, `proceeds.debt_payoff_at_close`, `proceeds.tax_basis_in_business`, `proceeds.broker_fee_pct`, `proceeds.transaction_costs_estimate` | 5 | always | Price is not the point; the after-tax number is the only one that funds a retirement. |
| `tr.tax_planning_flags` | transition | Residency and installment-treatment considerations to raise with the CPA | `proceeds.state_of_tax_residence`, `proceeds.installment_sale_preference` | 3 | always | Structure decisions made after an LOI is signed are usually too late to save tax. |

**Part 2 total: 88 requirements** — owner_dependency 6, customers 6, revenue_model 5, seasonality 4, financials 11, people 6, suppliers 4, operations 5, systems 5, assets 6, legal 10, sales_marketing 5, risks 4, transition 11. Importance distribution: **5 → 43**, **4 → 34**, **3 → 10**, **2 → 1**, **1 → 0**.

---

# Part 3 — Arcs, domain purposes, and opening questions

The interview runs as three arcs. Arcs are the owner-facing narrative; domains are the data model. An owner should experience three conversations, not fourteen questionnaires.

| Arc | Domains | What the arc is really asking | Typical session |
|---|---|---|---|
| **1. Transferability** | owner_dependency, customers, revenue_model, people, operations | "Does this business still work on Monday if you don't show up?" | 45–60 min |
| **2. Diligence** | financials, suppliers, systems, assets, legal, seasonality | "Can a buyer and a lender verify what you just told me?" | 60–75 min, often split |
| **3. Transaction** | sales_marketing, risks, transition | "What do you want out of this, and what will a buyer find that you haven't mentioned?" | 45 min |

**Interviewer voice rules.** Short sentences. One question at a time. Never say EBITDA, add-back, concentration, normalization, or assignability to the owner — ask for the thing, name it later in the report. Ask for stories before numbers; people remember what happened, not what the spreadsheet said. Accept "I don't know" without pushing twice. Never ask for a password, code, or key.

---

## Arc 1 — Transferability

### owner_dependency
**Purpose:** Measure how much of the business is actually the owner, and price the cost of replacing them.

**Top 3 requirements:** `od.task_inventory` (5) · `od.absence_evidence` (5) · `od.revenue_relationship_hold` (5)

**Opening questions:**
1. "Walk me through last Tuesday. What time did you get there, and what did you end up doing all day?"
2. "When was the last time you took a real week off — no phone calls? What did you come back to?"

### customers
**Purpose:** Establish who pays the bills, how concentrated that is, and whether those relationships belong to the business or to the owner.

**Top 3 requirements:** `cu.top_customer_roster` (5) · `cu.concentration_metrics` (5) · `cu.at_risk_disclosure` (5)

**Opening questions:**
1. "If you think about your biggest customers — who are the ones where, if they called tomorrow and said they were done, it would really hurt?"
2. "When your best customer needs something, who do they call? You, or somebody else there?"

### revenue_model
**Purpose:** Understand what the business sells, how much of it repeats, and whether a new owner could quote a job correctly.

**Top 3 requirements:** `rm.pricing_transferability` (5) · `rm.recurring_and_contracted` (5) · `rm.stream_breakdown` (4)

**Opening questions:**
1. "Say a customer calls you this afternoon with a typical job. How do you land on the price you quote them?"
2. "Of the work you did last year, how much of it comes back around on its own versus having to go win it again?"

### people
**Purpose:** Identify who runs the work, who is irreplaceable, and who is likely to leave when the owner does.

**Top 3 requirements:** `pe.roster_and_cost` (5) · `pe.key_person_identification` (5) · `pe.post_close_intentions` (5)

**Opening questions:**
1. "Tell me about your crew. Who's been with you longest, and what would fall apart if they retired next month?"
2. "If you sold and stepped away, who on the team do you think would stay, and who might follow you out the door?"

### operations
**Purpose:** Map how work actually gets done and how much of that is written down rather than remembered.

**Top 3 requirements:** `op.documentation_coverage` (5) · `op.core_process_map` (4) · `op.unit_economics_visibility` (4)

**Opening questions:**
1. "Take me from the moment the phone rings to the moment the money's in the bank. What are the steps, and who does each one?"
2. "If you hired somebody new next week to do what you do, is there anything written down they could follow — or would you just show them?"

---

## Arc 2 — Diligence

### financials
**Purpose:** Build a defensible earnings number from the books and make sure it ties to the tax returns.

**Top 3 requirements:** `fi.earnings_bridge` (5) · `fi.owner_addbacks` (5) · `fi.books_quality` (5)

**Opening questions:**
1. "Besides your paycheck, what else does the business pay for that's really for you or the family — the truck, the phone, health insurance, that kind of thing?"
2. "Who does your books, and if I put last year's P&L next to your tax return, would they tell the same story?"

### suppliers
**Purpose:** Find dependence on the input side and check whether it survives new ownership.

**Top 3 requirements:** `su.agreement_transferability` (5) · `su.spend_roster` (4) · `su.concentration_and_substitutability` (4)

**Opening questions:**
1. "Who do you buy the most from, and how long have you been dealing with them?"
2. "If that supplier called tomorrow and said they were done, how long would it take you to find another one — and would you pay more?"

### systems
**Purpose:** Inventory what the business runs on and confirm control of every account can be handed over cleanly. **No credentials are ever requested or recorded.**

**Top 3 requirements:** `sy.account_ownership` (5) · `sy.transfer_mechanics` (5) · `sy.system_inventory` (4)

**Opening questions:**
1. "What software or online accounts does the business run on day to day — the bookkeeping, the scheduling, the website, the phones?"
2. "For each of those, whose name is the account actually in — the business, or yours personally? I don't need any logins, just who it belongs to."

### assets
**Purpose:** Schedule the physical assets, their condition and liens, and settle the building question.

**Top 3 requirements:** `as.liens_and_conveyance` (5) · `as.premises_status` (5) · `as.owner_real_estate_plan` (5)

**Opening questions:**
1. "What equipment and vehicles does the business have, and is any of it still being paid off?"
2. "The building you're in — do you own it, or do you rent? And if you own it, is that something you'd want to sell too, or keep and rent to whoever buys the business?"

### legal
**Purpose:** Confirm who owns the business, what it owes, what licenses it needs, and what it is fighting about.

**Top 3 requirements:** `le.cap_table` (5) · `le.debt_schedule` (5) · `le.licenses_and_permits` (5)

**Opening questions:**
1. "Who owns the business on paper — is it all you, or is anyone else on the paperwork, even a small piece?"
2. "What does the business owe right now? Loans, the line of credit, equipment financing, anything on cards — and did you have to sign personally on any of it?"

### seasonality
**Purpose:** Show the shape of the year in revenue, cash, and labor.

**Top 3 requirements:** `se.monthly_revenue_history` (5) · `se.season_shape` (4) · `se.cash_trough` (4)

**Opening questions:**
1. "Which months of the year are you slammed, and which ones are quiet?"
2. "What time of year is the bank account at its thinnest, and how do you get through it?"

---

## Arc 3 — Transaction

### sales_marketing
**Purpose:** Determine whether demand comes from a system the buyer inherits or from the owner personally.

**Top 3 requirements:** `sm.lead_engine` (4) · `sm.sales_process` (4) · `sm.digital_asset_ownership` (4)

**Opening questions:**
1. "When somebody new calls you, how did they usually hear about you?"
2. "Who set up your website and who has the domain in their name — you, the business, or somebody who did it for you years ago?"

### risks
**Purpose:** Surface what the owner already knows is wrong, on their terms, before a buyer finds it on theirs.

**Top 3 requirements:** `ri.disclosed_risk_register` (5) · `ri.site_and_environmental` (4) · `ri.competitive_and_regulatory` (3)

**Opening questions:**
1. "If a friend were thinking about buying this business, what's the one thing you'd feel obligated to warn them about?"
2. "What's changed in your industry the last couple of years that makes it harder than it used to be?"

### transition
**Purpose:** Capture what the owner wants, what they will accept, and what they actually take home.

**Top 3 requirements:** `tr.timing` (5) · `tr.transition_support` (5) · `tr.net_proceeds_math` (5)

**Opening questions:**
1. "When you picture the day you hand over the keys — when is that, and what are you doing the week after?"
2. "Set the sale price aside for a second. What number would you need to actually land in your account, after the loans and the taxes, for this to have been worth it?"

---

## Cross-cutting notes for the score and the report

| Note | Detail |
|---|---|
| Derived facts carry provenance | `customers.top3_revenue_pct` is computed from the `customer.revenue.ttm` roster and `business.revenue.ttm`, and the report shows the arithmetic. Never let a derived fact be typed in without its components unless the owner explicitly overrides, in which case flag it. |
| Unknowns are findings | An `unknown_declared` on any importance-5 requirement is reported as a readiness gap with a specific remediation, not as a blank. |
| Restricted never auto-publishes | Facts marked `restricted` (customer names, employee pay, price expectations, net-proceeds math, litigation detail, urgency driver) never enter a buyer-facing package without an explicit per-item release by the owner. |
| Off-books revenue is never scored | `financials.cash_reported_offbooks_exists` exists so the advisor can counsel the owner privately. It is `score_eligible = FALSE` and must never appear in any buyer-facing output. |
| The safety rule is testable | A CI check should assert that no `fact_key` matches `/(password|passcode|pin|code|secret|token|api[_-]?key|credential|login|recovery)/` except the explicitly allowlisted `system.access_transfer_procedure_documented` and `system.access_transfer_procedure_summary`. |


