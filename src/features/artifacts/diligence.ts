/**
 * The buyer question list.
 *
 * This is the standard set a search fund, a strategic acquirer or an SBA
 * lender will send within a week of signing an NDA. Every question names the
 * canonical fact keys and projections that answer it, so the pack pre-fills
 * deterministically and the gaps show up red — with the model turned off and
 * with no generated prose at all.
 */

import type { DisclosureStage } from '@/contracts/domain';
import type { ProjectionKey } from '@/contracts/projections';

import type { GenerationPacket } from './types';

export type DiligenceSectionKey =
  | 'company'
  | 'financial'
  | 'commercial'
  | 'operations'
  | 'people'
  | 'legal';

export interface DiligenceQuestion {
  id: string;
  section: DiligenceSectionKey;
  question: string;
  /** Why the buyer asks. Shown to the owner, never to the buyer. */
  whyAsked: string;
  factKeys: readonly string[];
  projectionKeys: readonly ProjectionKey[];
  /** `er_document.document_type` values that would satisfy this. */
  documentTypes: readonly string[];
  stage: DisclosureStage;
  /** 1 = a lender will decline without it. 5 = nice to have. */
  weight: 1 | 2 | 3 | 4 | 5;
}

export const DILIGENCE_SECTION_TITLE: Record<DiligenceSectionKey, string> = {
  company: 'Company and ownership',
  financial: 'Financial information',
  commercial: 'Customers and commercial model',
  operations: 'Operations and systems',
  people: 'People',
  legal: 'Legal and compliance',
};

export const DILIGENCE_QUESTIONS: readonly DiligenceQuestion[] = [
  // -- Company ------------------------------------------------------------
  {
    id: 'co-entity',
    section: 'company',
    question: 'What is the legal entity, where is it formed, and is it in good standing?',
    whyAsked: 'A buyer cannot draft a purchase agreement without the entity name and standing.',
    factKeys: ['legal.entity_type', 'legal.state_of_formation', 'legal.good_standing_current', 'legal.registered_agent_name'],
    projectionKeys: [],
    documentTypes: ['formation_document', 'good_standing_certificate'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'co-history',
    section: 'company',
    question: 'How long has the business operated and under what ownership?',
    whyAsked: 'Operating history is the cheapest proof of durability a small business has.',
    factKeys: ['legal.years_in_operation', 'ownership.holder_name', 'ownership.holder_pct', 'ownership.holder_is_active_in_business'],
    projectionKeys: [],
    documentTypes: ['cap_table', 'operating_agreement'],
    stage: 'nda',
    weight: 2,
  },
  {
    id: 'co-captable',
    section: 'company',
    question: 'Who owns the equity, and does anyone else have to consent to a sale?',
    whyAsked: 'A minority holder with consent rights can stop a closing on the day.',
    factKeys: ['ownership.holder_name', 'ownership.holder_pct', 'ownership.minority_consent_required', 'ownership.buy_sell_agreement_exists'],
    projectionKeys: [],
    documentTypes: ['cap_table', 'buy_sell_agreement'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'co-reason',
    section: 'company',
    question: 'Why is the owner selling, and on what timetable?',
    whyAsked: 'Every buyer asks it, and an evasive answer is read as a hidden problem.',
    factKeys: ['transition.reason_for_sale', 'transition.target_exit_date', 'transition.timeline_flexibility'],
    projectionKeys: [],
    documentTypes: [],
    stage: 'nda',
    weight: 2,
  },
  {
    id: 'co-transaction',
    section: 'company',
    question: 'Is this an asset sale or a stock sale, and what is excluded?',
    whyAsked: 'The structure changes the tax outcome for both sides by six figures.',
    factKeys: ['transition.deal_structure_preference', 'proceeds.entity_tax_treatment', 'realestate.disposition_preference'],
    projectionKeys: ['net_proceeds'],
    documentTypes: [],
    stage: 'loi',
    weight: 2,
  },

  // -- Financial ----------------------------------------------------------
  {
    id: 'fi-statements',
    section: 'financial',
    question: 'Three years of profit and loss statements plus a current interim, on a consistent basis.',
    whyAsked: 'No lender underwrites a file without them. This is the first request, every time.',
    factKeys: ['financials.statement_basis', 'financials.interim_current_through', 'financials.prepared_by'],
    projectionKeys: ['financial.hygiene'],
    documentTypes: ['profit_and_loss', 'interim_financials'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'fi-tax',
    section: 'financial',
    question: 'Three years of business tax returns, and do they tie to the profit and loss?',
    whyAsked: 'When the books and the returns disagree, the buyer prices off the lower one.',
    factKeys: ['financials.tax_returns_available_years', 'financials.pl_ties_to_tax_return', 'legal.taxes_current'],
    projectionKeys: ['financial.hygiene'],
    documentTypes: ['tax_return'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'fi-balance',
    section: 'financial',
    question: 'A current balance sheet with accounts receivable and payable aging.',
    whyAsked: 'It sets the working-capital peg, which is real money at closing.',
    factKeys: ['wc.accounts_receivable_balance', 'wc.accounts_payable_balance', 'wc.ar_over_90_days_pct', 'wc.days_sales_outstanding'],
    projectionKeys: [],
    documentTypes: ['balance_sheet', 'ar_aging', 'ap_aging'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'fi-sde',
    section: 'financial',
    question: 'What is seller\'s discretionary earnings, and what is every add-back in the bridge?',
    whyAsked: 'This is the number the price is a multiple of. Each add-back gets tested individually.',
    factKeys: ['business.sde.ttm', 'business.net_income.ttm', 'addback.total'],
    projectionKeys: ['sde.normalized'],
    documentTypes: ['addback_schedule', 'quality_of_earnings'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'fi-addback-support',
    section: 'financial',
    question: 'What documentation supports each add-back?',
    whyAsked: 'An undocumented add-back is removed from the earnings base, not discounted.',
    factKeys: ['addback.owner_compensation', 'addback.owner_vehicle', 'addback.personal_travel_meals_entertainment', 'addback.related_party_rent_delta', 'addback.family_payroll_above_market'],
    projectionKeys: ['sde.normalized'],
    documentTypes: ['addback_schedule', 'general_ledger'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'fi-monthly',
    section: 'financial',
    question: 'Monthly revenue for the last 24 to 36 months.',
    whyAsked: 'Predictability and the cash trough are visible only at monthly resolution.',
    factKeys: ['business.revenue.monthly', 'financials.gross_margin.monthly'],
    projectionKeys: ['revenue.predictability', 'seasonality.calendar'],
    documentTypes: ['monthly_revenue_detail'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'fi-close',
    section: 'financial',
    question: 'Who closes the books, how long does the monthly close take, and how often are accounts reconciled?',
    whyAsked: 'A slow or informal close is the single strongest predictor of diligence surprises.',
    factKeys: ['financials.monthly_close_days', 'financials.prepared_by'],
    projectionKeys: ['financial.hygiene'],
    documentTypes: ['bank_reconciliation'],
    stage: 'loi',
    weight: 2,
  },
  {
    id: 'fi-margin',
    section: 'financial',
    question: 'Gross margin by service line or revenue stream.',
    whyAsked: 'A buyer needs to know which revenue is worth keeping.',
    factKeys: ['business.gross_margin_pct', 'revenue.stream.gross_margin_pct', 'revenue.stream.name', 'revenue.stream.revenue_ttm'],
    projectionKeys: ['revenue.predictability'],
    documentTypes: ['job_costing_report'],
    stage: 'nda',
    weight: 2,
  },
  {
    id: 'fi-debt',
    section: 'financial',
    question: 'A full debt schedule, including anything personally guaranteed.',
    whyAsked: 'Debt is retired from the proceeds, so it comes straight off the seller\'s cheque.',
    factKeys: ['debt.lender_name', 'debt.balance', 'debt.monthly_payment', 'debt.personally_guaranteed', 'debt.type'],
    projectionKeys: ['net_proceeds'],
    documentTypes: ['loan_agreement', 'debt_schedule'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'fi-capex',
    section: 'financial',
    question: 'Annual capital expenditure and deferred maintenance.',
    whyAsked: 'Deferred maintenance is a price adjustment the buyer will find eventually.',
    factKeys: ['wc.capex_annual_average', 'assets.deferred_maintenance_estimate', 'asset.remaining_useful_life_years'],
    projectionKeys: [],
    documentTypes: ['fixed_asset_schedule'],
    stage: 'loi',
    weight: 3,
  },
  {
    id: 'fi-wc',
    section: 'financial',
    question: 'What is normalized working capital, and what is the seasonal peak and trough?',
    whyAsked: 'The peg is negotiated in the LOI and rarely reopened.',
    factKeys: ['wc.normalized_working_capital', 'seasonality.cash_low_point_month', 'seasonality.cash_low_point_balance'],
    projectionKeys: ['seasonality.calendar'],
    documentTypes: ['working_capital_analysis'],
    stage: 'loi',
    weight: 2,
  },
  {
    id: 'fi-offbooks',
    section: 'financial',
    question: 'Is any revenue received or recorded outside the books?',
    whyAsked: 'Unreported cash cannot be bought, cannot be financed, and taints everything near it.',
    factKeys: ['financials.cash_reported_offbooks_exists'],
    projectionKeys: ['financial.hygiene'],
    documentTypes: [],
    stage: 'loi',
    weight: 1,
  },

  // -- Commercial ---------------------------------------------------------
  {
    id: 'cu-top',
    section: 'commercial',
    question: 'Revenue by customer for the trailing twelve months, top 20 named.',
    whyAsked: 'Concentration is the second thing a buyer calculates, after earnings.',
    factKeys: ['customer.name', 'customer.revenue.ttm', 'customers.top1_revenue_pct', 'customers.top3_revenue_pct', 'customers.top5_revenue_pct'],
    projectionKeys: ['customer.concentration'],
    documentTypes: ['customer_revenue_report'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'cu-contracts',
    section: 'commercial',
    question: 'Which customers are on written contracts, and are those contracts assignable?',
    whyAsked: 'Revenue that does not transfer is not revenue the buyer is paying for.',
    factKeys: ['customer.contract_in_place', 'customer.contract_assignable', 'customer.contract_end_date', 'legal.contracts_change_of_control_pct'],
    projectionKeys: ['customer.concentration', 'relationship.transferability'],
    documentTypes: ['customer_contract'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'cu-owner-held',
    section: 'commercial',
    question: 'Which customer relationships are held personally by the owner?',
    whyAsked: 'A strategic buyer prices this as revenue at risk, not revenue.',
    factKeys: ['customer.relationship_owner_person', 'owner.customer_relationships_pct_revenue', 'owner.customers_ask_for_owner_by_name'],
    projectionKeys: ['relationship.transferability', 'owner.dependency'],
    documentTypes: [],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'cu-retention',
    section: 'commercial',
    question: 'What is customer retention, and how many customers were lost in the last year?',
    whyAsked: 'Churn is the growth rate a buyer has to overcome before growing at all.',
    factKeys: ['customers.revenue_retention_pct', 'customers.count_lost_ttm', 'customers.count_new_ttm', 'customers.count_active_ttm'],
    projectionKeys: ['revenue.predictability'],
    documentTypes: ['churn_analysis'],
    stage: 'nda',
    weight: 2,
  },
  {
    id: 'cu-recurring',
    section: 'commercial',
    question: 'How much revenue is recurring or under contract?',
    whyAsked: 'Recurring revenue is the difference between a multiple of two and a multiple of four.',
    factKeys: ['revenue.recurring_pct', 'revenue.contracted_pct', 'revenue.avg_contract_length_months', 'revenue.backlog_value'],
    projectionKeys: ['revenue.predictability'],
    documentTypes: ['recurring_revenue_schedule'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'cu-pricing',
    section: 'commercial',
    question: 'How is pricing set, who approves it, and when did prices last rise?',
    whyAsked: 'Pricing held in one person\'s head is a transfer risk and an unexploited opportunity at once.',
    factKeys: ['revenue.pricing_model', 'revenue.pricing_authority', 'revenue.rate_card_documented', 'revenue.last_price_increase_date', 'revenue.last_price_increase_pct'],
    projectionKeys: ['owner.dependency', 'growth.story'],
    documentTypes: ['price_book'],
    stage: 'loi',
    weight: 2,
  },
  {
    id: 'cu-pipeline',
    section: 'commercial',
    question: 'What is in the pipeline, and where do leads come from?',
    whyAsked: 'A buyer needs to know whether growth continues without the seller.',
    factKeys: ['sales.pipeline_value', 'sales.lead_source_mix', 'sales.lead_volume_monthly', 'sales.close_rate_pct', 'sales.referral_pct_of_new_business'],
    projectionKeys: ['growth.story'],
    documentTypes: ['pipeline_report'],
    stage: 'loi',
    weight: 3,
  },
  {
    id: 'cu-risk',
    section: 'commercial',
    question: 'Is any significant customer at risk, in dispute, or past due?',
    whyAsked: 'Disclosing it is survivable. Having it discovered is not.',
    factKeys: ['customer.at_risk_flag', 'wc.ar_over_90_days_pct', 'wc.bad_debt_writeoff_ttm'],
    projectionKeys: ['customer.concentration'],
    documentTypes: ['ar_aging'],
    stage: 'loi',
    weight: 2,
  },

  // -- Operations ---------------------------------------------------------
  {
    id: 'op-process',
    section: 'operations',
    question: 'What are the core operating processes, and which are written down?',
    whyAsked: 'Undocumented processes are the reason a buyer demands a long transition.',
    factKeys: ['ops.core_process.name', 'ops.core_process.documented', 'ops.core_process.owner_role', 'ops.sop_coverage_pct', 'ops.sop_location'],
    projectionKeys: ['documentation.coverage'],
    documentTypes: ['sop', 'process_map'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'op-sop-tested',
    section: 'operations',
    question: 'When was each written procedure last used by someone other than its author?',
    whyAsked: 'A procedure nobody has tested is a document, not a control.',
    factKeys: ['ops.sop.tested_within_12m'],
    projectionKeys: ['documentation.coverage'],
    documentTypes: ['sop'],
    stage: 'loi',
    weight: 3,
  },
  {
    id: 'op-systems',
    section: 'operations',
    question: 'What software runs the business, who owns each account, and can the data be exported?',
    whyAsked: 'A system in a personal account is an asset that does not convey.',
    factKeys: ['system.name', 'system.is_business_critical', 'system.account_owner_person', 'system.data_export_available', 'system.transferable_at_close', 'system.annual_cost'],
    projectionKeys: ['documentation.coverage'],
    documentTypes: ['system_inventory', 'vendor_agreement'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'op-access',
    section: 'operations',
    question: 'Is there a written procedure for transferring system access at closing?',
    whyAsked: 'Access transfer is the most commonly forgotten closing condition. Never share the credentials themselves.',
    factKeys: ['system.access_transfer_procedure_documented', 'system.access_transfer_procedure_summary', 'system.admin_contact_name'],
    projectionKeys: ['documentation.coverage'],
    documentTypes: ['access_transfer_plan'],
    stage: 'buyer_only',
    weight: 2,
  },
  {
    id: 'op-suppliers',
    section: 'operations',
    question: 'Who are the main suppliers, what share of cost do they carry, and are the agreements assignable?',
    whyAsked: 'Relationship pricing from a sole-source supplier often does not survive a sale.',
    factKeys: ['supplier.name', 'supplier.spend_ttm', 'supplier.pct_of_direct_cost', 'supplier.contract_assignable', 'supplier.is_sole_source', 'supplier.pricing_is_relationship_based', 'suppliers.top1_spend_pct'],
    projectionKeys: ['legal.cleanliness'],
    documentTypes: ['supplier_agreement'],
    stage: 'loi',
    weight: 2,
  },
  {
    id: 'op-assets',
    section: 'operations',
    question: 'An equipment and vehicle schedule with age, condition and any liens.',
    whyAsked: 'It determines what the buyer has to replace in year one.',
    factKeys: ['asset.name', 'asset.category', 'asset.condition', 'asset.year_acquired', 'asset.lien_holder', 'asset.included_in_sale', 'asset.estimated_market_value'],
    projectionKeys: [],
    documentTypes: ['fixed_asset_schedule', 'vehicle_title'],
    stage: 'loi',
    weight: 2,
  },
  {
    id: 'op-premises',
    section: 'operations',
    question: 'What is the premises arrangement, and can the lease be assigned?',
    whyAsked: 'A lease that will not assign can end a deal in the last week.',
    factKeys: ['lease.monthly_rent', 'lease.end_date', 'lease.assignability', 'lease.renewal_options_years', 'realestate.occupancy_status'],
    projectionKeys: ['legal.cleanliness'],
    documentTypes: ['lease'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'op-seasonality',
    section: 'operations',
    question: 'What does the seasonal cycle look like, and what breaks in the worst month?',
    whyAsked: 'A first-time buyer who does not plan for the trough runs out of cash in it.',
    factKeys: ['seasonality.peak_months', 'seasonality.trough_months', 'seasonality.peak_to_trough_ratio', 'seasonality.staffing_flex_model', 'seasonality.line_of_credit_used_seasonally'],
    projectionKeys: ['seasonality.calendar'],
    documentTypes: ['monthly_revenue_detail'],
    stage: 'nda',
    weight: 2,
  },
  {
    id: 'op-quality',
    section: 'operations',
    question: 'What is the quality record — rework, warranty claims, on-time performance?',
    whyAsked: 'Unreserved warranty obligations transfer with the business.',
    factKeys: ['ops.rework_or_warranty_cost_pct', 'ops.on_time_or_quality_metric_pct', 'ops.job_costing_in_place'],
    projectionKeys: [],
    documentTypes: ['warranty_register'],
    stage: 'loi',
    weight: 3,
  },
  {
    id: 'op-capacity',
    section: 'operations',
    question: 'What is current capacity utilisation, and what would it take to add more?',
    whyAsked: 'Growth that requires immediate capital is a different investment case.',
    factKeys: ['ops.capacity_utilization_pct', 'ops.subcontractor_dependency_pct', 'ops.locations_count'],
    projectionKeys: ['growth.story'],
    documentTypes: [],
    stage: 'loi',
    weight: 4,
  },

  // -- People -------------------------------------------------------------
  {
    id: 'pe-roster',
    section: 'people',
    question: 'A full roster: role, tenure, compensation, full or part time.',
    whyAsked: 'Payroll is the largest cost and the largest transition risk in one table.',
    factKeys: ['employee.name', 'employee.role', 'employee.tenure_years', 'employee.annual_compensation', 'people.headcount_fte', 'people.headcount_pt'],
    projectionKeys: ['team.succession'],
    documentTypes: ['payroll_register', 'org_chart'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'pe-key',
    section: 'people',
    question: 'Who are the key people, and what happens if each of them leaves?',
    whyAsked: 'Key-person risk is priced as a holdback, if it is priced at all.',
    factKeys: ['employee.is_key_person', 'employee.key_person_reason', 'employee.expected_to_stay_post_close', 'employee.stay_bonus_contemplated'],
    projectionKeys: ['team.succession'],
    documentTypes: ['retention_agreement'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'pe-agreements',
    section: 'people',
    question: 'Which employees have written agreements, non-solicits, or IP assignments?',
    whyAsked: 'Nothing written means nothing binding on the day after closing.',
    factKeys: ['employee.has_written_agreement', 'employee.has_noncompete_or_nonsolicit', 'employee.ip_assignment_signed', 'people.handbook_and_job_descriptions_exist'],
    projectionKeys: ['legal.cleanliness', 'team.succession'],
    documentTypes: ['employment_agreement', 'employee_handbook'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'pe-succession',
    section: 'people',
    question: 'Is there a second-in-command, and what can they run without the owner?',
    whyAsked: 'This is the difference between buying a business and buying a job.',
    factKeys: ['owner.second_in_command_exists', 'owner.second_in_command_person', 'owner.decision_authority_delegated', 'transition.internal_successor_identified'],
    projectionKeys: ['owner.dependency', 'team.succession'],
    documentTypes: ['org_chart'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'pe-turnover',
    section: 'people',
    question: 'What is annual turnover, and how does pay compare to the local market?',
    whyAsked: 'Under-market pay is a cost increase the buyer inherits on day one.',
    factKeys: ['people.turnover_rate_annual', 'people.wage_vs_market', 'people.open_roles_count', 'people.benefits_offered'],
    projectionKeys: ['team.succession'],
    documentTypes: ['payroll_register'],
    stage: 'loi',
    weight: 2,
  },
  {
    id: 'pe-classification',
    section: 'people',
    question: 'Are any workers treated as contractors, and has that been reviewed?',
    whyAsked: 'A misclassified worker is a retroactive payroll-tax liability with interest.',
    factKeys: ['people.contractor_1099_count', 'people.classification_review_done'],
    projectionKeys: ['legal.cleanliness'],
    documentTypes: ['contractor_agreement'],
    stage: 'loi',
    weight: 2,
  },
  {
    id: 'pe-owner-load',
    section: 'people',
    question: 'How many hours does the owner work, on what, and what only they can do?',
    whyAsked: 'It is the whole owner-dependency question, and it sets the transition length.',
    factKeys: ['owner.hours_per_week', 'owner.task.name', 'owner.task.hours_per_week', 'owner.task.criticality', 'owner.task.delegable_today', 'owner.longest_consecutive_days_away_12m'],
    projectionKeys: ['owner.dependency'],
    documentTypes: [],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'pe-transition',
    section: 'people',
    question: 'How long will the owner stay after closing, in what role, and at what cost?',
    whyAsked: 'The gap between what a seller offers and what a buyer needs is where deals stall.',
    factKeys: ['transition.months_willing_to_stay', 'transition.post_close_role', 'transition.post_close_compensation_expectation', 'transition.noncompete_years_acceptable'],
    projectionKeys: ['owner.dependency'],
    documentTypes: [],
    stage: 'loi',
    weight: 1,
  },

  // -- Legal --------------------------------------------------------------
  {
    id: 'le-licenses',
    section: 'legal',
    question: 'What licences and permits does the business hold, who are they issued to, and do they transfer?',
    whyAsked: 'A licence in the owner\'s personal name can mean the buyer cannot legally operate on day one.',
    factKeys: ['license.name', 'license.held_by', 'license.transferability', 'license.expiration_date', 'owner.is_sole_licensed_professional'],
    projectionKeys: ['legal.cleanliness', 'owner.dependency'],
    documentTypes: ['license', 'permit'],
    stage: 'nda',
    weight: 1,
  },
  {
    id: 'le-litigation',
    section: 'legal',
    question: 'Any open or recent litigation, claims, or regulatory actions?',
    whyAsked: 'Undisclosed claims are the classic reason an indemnity escrow doubles.',
    factKeys: ['legal.litigation_open_count', 'legal.litigation_last_5y_count', 'legal.litigation_summary'],
    projectionKeys: ['legal.cleanliness'],
    documentTypes: ['litigation_file', 'settlement_agreement'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'le-liens',
    section: 'legal',
    question: 'Are there liens, judgments, or UCC filings against the business or its assets?',
    whyAsked: 'Liens have to be released at closing, and finding them late moves the date.',
    factKeys: ['legal.liens_or_judgments_outstanding', 'legal.liens_or_judgments_count', 'asset.lien_holder'],
    projectionKeys: ['legal.cleanliness'],
    documentTypes: ['ucc_search', 'lien_release'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'le-insurance',
    section: 'legal',
    question: 'What insurance is in force, at what limits, and what is the claims history?',
    whyAsked: 'A sublimit below a customer contract requirement is a breach nobody has noticed.',
    factKeys: ['insurance.policy_type', 'insurance.coverage_limit', 'insurance.annual_premium', 'insurance.claims_last_5y_count', 'insurance.workers_comp_emr'],
    projectionKeys: ['legal.cleanliness'],
    documentTypes: ['insurance_policy', 'loss_run'],
    stage: 'loi',
    weight: 2,
  },
  {
    id: 'le-change-control',
    section: 'legal',
    question: 'Which agreements contain change-of-control or consent provisions?',
    whyAsked: 'Each one is a third party who gets a vote on the closing.',
    factKeys: ['legal.contracts_change_of_control_pct', 'customer.contract_assignable', 'supplier.contract_assignable', 'lease.assignability'],
    projectionKeys: ['legal.cleanliness', 'relationship.transferability'],
    documentTypes: ['customer_contract', 'supplier_agreement', 'lease'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'le-tax',
    section: 'legal',
    question: 'Are all payroll, sales, and income taxes current?',
    whyAsked: 'Tax arrears follow the assets in most states regardless of the deal structure.',
    factKeys: ['legal.taxes_current', 'legal.good_standing_current'],
    projectionKeys: ['legal.cleanliness'],
    documentTypes: ['tax_clearance_certificate', 'payroll_tax_filing'],
    stage: 'loi',
    weight: 1,
  },
  {
    id: 'le-ip',
    section: 'legal',
    question: 'Who owns the name, the website, the domain, the phone number, and the review profiles?',
    whyAsked: 'These are frequently in a personal account and are frequently forgotten until after closing.',
    factKeys: ['marketing.website_and_domain_owned_by_business', 'marketing.brand_assets_convey', 'marketing.online_rating_and_review_count', 'owner.business_name_contains_owner_name'],
    projectionKeys: ['legal.cleanliness', 'growth.story'],
    documentTypes: ['trademark_registration', 'domain_registration'],
    stage: 'loi',
    weight: 2,
  },
  {
    id: 'le-environmental',
    section: 'legal',
    question: 'Is there any environmental exposure at the premises or in the work performed?',
    whyAsked: 'A lender will require a Phase I before funding against real property.',
    factKeys: ['risk.environmental_exposure'],
    projectionKeys: ['legal.cleanliness'],
    documentTypes: ['environmental_assessment'],
    stage: 'loi',
    weight: 3,
  },
  {
    id: 'le-cyber',
    section: 'legal',
    question: 'Has there been a data or security incident in the last 24 months?',
    whyAsked: 'It is now a standard representation in every purchase agreement.',
    factKeys: ['risk.cyber_or_data_incident_last_24m'],
    projectionKeys: ['legal.cleanliness'],
    documentTypes: ['incident_report'],
    stage: 'loi',
    weight: 4,
  },
];

// ---------------------------------------------------------------------------
// Deterministic pre-fill
// ---------------------------------------------------------------------------

export type DiligenceAnswerState =
  | 'answered'
  | 'partial'
  | 'gap'
  | 'restricted';

export interface DiligenceAnswer {
  question: DiligenceQuestion;
  state: DiligenceAnswerState;
  /** Facts in the packet that answer this question. */
  supportingFactIds: string[];
  supportingFactKeys: string[];
  missingFactKeys: string[];
  /** Documents in the register that would satisfy the request. */
  documents: Array<{ id: string; name: string; status: string }>;
  projectionKeys: readonly ProjectionKey[];
  /** Highest evidence grade behind the answer, for the badge. */
  bestQuote: { quote: string; source: string | null; date: string | null } | null;
}

export interface DiligenceCoverage {
  answers: DiligenceAnswer[];
  answered: number;
  partial: number;
  gaps: number;
  restricted: number;
  /** 0–100, weighted by question weight so the critical ones dominate. */
  weightedCoveragePct: number;
}

const STAGE_ORDER: Record<DisclosureStage, number> = {
  teaser: 0,
  nda: 1,
  loi: 2,
  buyer_only: 3,
};

/**
 * Answer the standard list from the fact store, with no model involved.
 * A question is `answered` when every fact key it needs is present, `partial`
 * when some are, and a `gap` when none are.
 */
export function buildDiligenceCoverage(
  packet: GenerationPacket,
  options: { maxStage?: DisclosureStage } = {},
): DiligenceCoverage {
  const maxStage = options.maxStage ?? 'buyer_only';
  const factsByKey = new Map<string, typeof packet.facts>();

  for (const fact of packet.facts) {
    const bucket = factsByKey.get(fact.key);
    if (bucket) bucket.push(fact);
    else factsByKey.set(fact.key, [fact]);
  }

  const answers: DiligenceAnswer[] = DILIGENCE_QUESTIONS.map((question) => {
    const present = question.factKeys.filter((key) => factsByKey.has(key));
    const missing = question.factKeys.filter((key) => !factsByKey.has(key));

    const supportingFacts = present.flatMap(
      (key) => factsByKey.get(key) ?? [],
    );

    const documents = packet.documents
      .filter((document) =>
        question.documentTypes.includes(document.documentType),
      )
      .map((document) => ({
        id: document.id,
        name: document.name,
        status: document.status,
      }));

    const quoted = supportingFacts.find((fact) => Boolean(fact.quote));

    const restricted =
      STAGE_ORDER[question.stage] > STAGE_ORDER[maxStage];

    const state: DiligenceAnswerState = restricted
      ? 'restricted'
      : present.length === 0 && documents.length === 0
        ? 'gap'
        : missing.length === 0
          ? 'answered'
          : 'partial';

    return {
      question,
      state,
      supportingFactIds: supportingFacts.map((fact) => fact.id),
      supportingFactKeys: present,
      missingFactKeys: missing,
      documents,
      projectionKeys: question.projectionKeys,
      bestQuote: quoted
        ? {
            quote: quoted.quote as string,
            source: quoted.quoteSource,
            date: quoted.quoteDate,
          }
        : null,
    };
  });

  const scoreable = answers.filter((answer) => answer.state !== 'restricted');
  const totalWeight = scoreable.reduce(
    (sum, answer) => sum + (6 - answer.question.weight),
    0,
  );
  const earned = scoreable.reduce((sum, answer) => {
    const weight = 6 - answer.question.weight;
    if (answer.state === 'answered') return sum + weight;
    if (answer.state === 'partial') return sum + weight * 0.5;
    return sum;
  }, 0);

  return {
    answers,
    answered: answers.filter((a) => a.state === 'answered').length,
    partial: answers.filter((a) => a.state === 'partial').length,
    gaps: answers.filter((a) => a.state === 'gap').length,
    restricted: answers.filter((a) => a.state === 'restricted').length,
    weightedCoveragePct: totalWeight === 0 ? 0 : (earned / totalWeight) * 100,
  };
}

export function diligenceAnswersBySection(
  coverage: DiligenceCoverage,
): Array<{ key: DiligenceSectionKey; title: string; answers: DiligenceAnswer[] }> {
  const order: DiligenceSectionKey[] = [
    'company',
    'financial',
    'commercial',
    'operations',
    'people',
    'legal',
  ];

  return order.map((key) => ({
    key,
    title: DILIGENCE_SECTION_TITLE[key],
    answers: coverage.answers.filter(
      (answer) => answer.question.section === key,
    ),
  }));
}
