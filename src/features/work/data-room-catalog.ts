import type { DisclosureStage } from '@/contracts/domain';
import type { KnowledgeDomain } from '@/features/collaboration';

/**
 * The standard small-business diligence document list.
 *
 * Handover does not host files. Each row records what the document is, who
 * owns producing it, when it is due, and a link to wherever it actually lives
 * — the owner's drive, their CPA's portal, a state filing site. That is a
 * deliberate product decision, not a missing feature, and the UI says so.
 */

export const DATA_ROOM_SECTIONS = [
  'corporate',
  'financial',
  'tax',
  'revenue',
  'people',
  'operations',
  'legal',
  'insurance',
  'systems',
] as const;

export type DataRoomSection = (typeof DATA_ROOM_SECTIONS)[number];

export const DATA_ROOM_SECTION_LABEL: Record<DataRoomSection, string> = {
  corporate: 'The company itself',
  financial: 'Financial statements',
  tax: 'Tax',
  revenue: 'Customers and revenue',
  people: 'People',
  operations: 'Operations, equipment and property',
  legal: 'Contracts and legal',
  insurance: 'Insurance',
  systems: 'Software and data',
};

export interface DataRoomCatalogItem {
  /** Stable identifier stored on `er_document.metadata.checklist_key`. */
  key: string;
  section: DataRoomSection;
  name: string;
  /** Written into `er_document.document_type`. */
  documentType: string;
  /** Why a buyer or a lender asks for it. One sentence, no jargon. */
  why: string;
  /** Earliest stage at which it is normally released. */
  stage: DisclosureStage;
  domain: KnowledgeDomain;
  /** Marked true for the handful an SBA lender will not proceed without. */
  lenderCritical: boolean;
}

export const DATA_ROOM_CATALOG: readonly DataRoomCatalogItem[] = [
  // Corporate -------------------------------------------------------------
  {
    key: 'corp.formation',
    section: 'corporate',
    name: 'Formation documents and amendments',
    documentType: 'corporate_formation',
    why: 'Proves the business is what you say it is and that you can sell it.',
    stage: 'nda',
    domain: 'legal',
    lenderCritical: true,
  },
  {
    key: 'corp.good_standing',
    section: 'corporate',
    name: 'Certificate of good standing',
    documentType: 'corporate_good_standing',
    why: 'A lapsed registration stops a closing dead.',
    stage: 'nda',
    domain: 'legal',
    lenderCritical: true,
  },
  {
    key: 'corp.cap_table',
    section: 'corporate',
    name: 'Ownership record and any buy-sell agreement',
    documentType: 'corporate_ownership',
    why: 'The buyer needs to know every person whose signature is required.',
    stage: 'nda',
    domain: 'legal',
    lenderCritical: true,
  },
  {
    key: 'corp.minutes',
    section: 'corporate',
    name: 'Corporate minutes and resolutions',
    documentType: 'corporate_minutes',
    why: 'Gaps here are the most common reason a clean company looks sloppy.',
    stage: 'loi',
    domain: 'legal',
    lenderCritical: false,
  },

  // Financial -------------------------------------------------------------
  {
    key: 'fin.pl_3y',
    section: 'financial',
    name: 'Profit and loss, last three full years',
    documentType: 'financial_pl_annual',
    why: 'The first thing every buyer and every lender opens.',
    stage: 'nda',
    domain: 'financials',
    lenderCritical: true,
  },
  {
    key: 'fin.pl_monthly',
    section: 'financial',
    name: 'Monthly profit and loss, trailing 24 months',
    documentType: 'financial_pl_monthly',
    why: 'Shows the seasonality and whether the trend is real.',
    stage: 'nda',
    domain: 'financials',
    lenderCritical: true,
  },
  {
    key: 'fin.balance_sheet',
    section: 'financial',
    name: 'Balance sheet, last three years and current',
    documentType: 'financial_balance_sheet',
    why: 'Sets the working capital the buyer must leave in the business.',
    stage: 'nda',
    domain: 'financials',
    lenderCritical: true,
  },
  {
    key: 'fin.ar_aging',
    section: 'financial',
    name: 'Accounts receivable ageing',
    documentType: 'financial_ar_aging',
    why: 'Old receivables are treated as a price reduction, not as an asset.',
    stage: 'loi',
    domain: 'financials',
    lenderCritical: true,
  },
  {
    key: 'fin.ap_aging',
    section: 'financial',
    name: 'Accounts payable ageing',
    documentType: 'financial_ap_aging',
    why: 'Stretched payables tell the buyer how tight the cash really is.',
    stage: 'loi',
    domain: 'financials',
    lenderCritical: false,
  },
  {
    key: 'fin.addbacks',
    section: 'financial',
    name: 'Add-back schedule with support for each line',
    documentType: 'financial_addbacks',
    why: 'Every add-back you cannot document comes straight off the price.',
    stage: 'loi',
    domain: 'financials',
    lenderCritical: true,
  },
  {
    key: 'fin.debt_schedule',
    section: 'financial',
    name: 'Debt schedule with payoff figures',
    documentType: 'financial_debt_schedule',
    why: 'Determines what you actually walk away with at closing.',
    stage: 'loi',
    domain: 'financials',
    lenderCritical: true,
  },
  {
    key: 'fin.bank_statements',
    section: 'financial',
    name: 'Bank statements, trailing 12 months',
    documentType: 'financial_bank_statements',
    why: 'A lender ties the deposits to the revenue you reported.',
    stage: 'buyer_only',
    domain: 'financials',
    lenderCritical: true,
  },

  // Tax -------------------------------------------------------------------
  {
    key: 'tax.returns_3y',
    section: 'tax',
    name: 'Business tax returns, last three years',
    documentType: 'tax_return_business',
    why: 'The number a lender believes. It has to tie to your P&L.',
    stage: 'loi',
    domain: 'financials',
    lenderCritical: true,
  },
  {
    key: 'tax.payroll_filings',
    section: 'tax',
    name: 'Payroll tax filings, last eight quarters',
    documentType: 'tax_payroll',
    why: 'Unpaid payroll tax follows the business, not the seller.',
    stage: 'loi',
    domain: 'financials',
    lenderCritical: true,
  },
  {
    key: 'tax.sales_tax',
    section: 'tax',
    name: 'Sales and use tax filings',
    documentType: 'tax_sales',
    why: 'A missed nexus filing is a liability the buyer inherits.',
    stage: 'loi',
    domain: 'legal',
    lenderCritical: false,
  },

  // Revenue ---------------------------------------------------------------
  {
    key: 'rev.customer_list',
    section: 'revenue',
    name: 'Customer list with revenue by year',
    documentType: 'revenue_customer_list',
    why: 'Concentration is tested from this list, and it decides the structure.',
    stage: 'buyer_only',
    domain: 'customers',
    lenderCritical: true,
  },
  {
    key: 'rev.top_contracts',
    section: 'revenue',
    name: 'Signed contracts for the largest accounts',
    documentType: 'revenue_contracts',
    why: 'Contracted revenue is worth materially more than a handshake.',
    stage: 'buyer_only',
    domain: 'customers',
    lenderCritical: true,
  },
  {
    key: 'rev.pricing',
    section: 'revenue',
    name: 'Current price list or rate card',
    documentType: 'revenue_pricing',
    why: 'Shows whether pricing lives on paper or only in your head.',
    stage: 'loi',
    domain: 'revenue_model',
    lenderCritical: false,
  },
  {
    key: 'rev.backlog',
    section: 'revenue',
    name: 'Backlog, pipeline or renewal calendar',
    documentType: 'revenue_backlog',
    why: 'Tells the buyer what is already sold for next year.',
    stage: 'loi',
    domain: 'sales_marketing',
    lenderCritical: false,
  },

  // People ----------------------------------------------------------------
  {
    key: 'ppl.roster',
    section: 'people',
    name: 'Employee roster with role, start date and pay',
    documentType: 'people_roster',
    why: 'Every buyer rebuilds your payroll from scratch.',
    stage: 'buyer_only',
    domain: 'people',
    lenderCritical: true,
  },
  {
    key: 'ppl.agreements',
    section: 'people',
    name: 'Employment, non-compete and non-solicit agreements',
    documentType: 'people_agreements',
    why: 'Without them, nothing stops a key person leaving the week after close.',
    stage: 'buyer_only',
    domain: 'people',
    lenderCritical: false,
  },
  {
    key: 'ppl.contractors',
    section: 'people',
    name: '1099 contractor agreements and 1099 filings',
    documentType: 'people_contractors',
    why: 'A misclassified contractor is a liability the buyer inherits.',
    stage: 'buyer_only',
    domain: 'people',
    lenderCritical: false,
  },
  {
    key: 'ppl.benefits',
    section: 'people',
    name: 'Benefit plan documents and current census',
    documentType: 'people_benefits',
    why: 'Sets the true cost per employee after the sale.',
    stage: 'buyer_only',
    domain: 'people',
    lenderCritical: false,
  },
  {
    key: 'ppl.handbook',
    section: 'people',
    name: 'Employee handbook and written policies',
    documentType: 'people_handbook',
    why: 'A written break and overtime policy is the cheapest wage-claim defence.',
    stage: 'loi',
    domain: 'people',
    lenderCritical: false,
  },

  // Operations ------------------------------------------------------------
  {
    key: 'ops.sops',
    section: 'operations',
    name: 'Written procedures for the critical jobs',
    documentType: 'ops_sop',
    why: 'This is what lets a stranger run the business on the Monday after.',
    stage: 'loi',
    domain: 'operations',
    lenderCritical: false,
  },
  {
    key: 'ops.equipment',
    section: 'operations',
    name: 'Equipment and vehicle list with condition and liens',
    documentType: 'ops_equipment',
    why: 'Sets the asset allocation, which sets your tax bill.',
    stage: 'loi',
    domain: 'assets',
    lenderCritical: true,
  },
  {
    key: 'ops.lease',
    section: 'operations',
    name: 'Premises lease and any assignment consent',
    documentType: 'ops_lease',
    why: 'A landlord who can refuse the assignment can hold up the whole deal.',
    stage: 'loi',
    domain: 'assets',
    lenderCritical: true,
  },
  {
    key: 'ops.supplier_terms',
    section: 'operations',
    name: 'Key supplier agreements and current pricing',
    documentType: 'ops_supplier',
    why: 'Buyers check whether your input costs survive the change of owner.',
    stage: 'buyer_only',
    domain: 'suppliers',
    lenderCritical: false,
  },
  {
    key: 'ops.environmental',
    section: 'operations',
    name: 'Environmental report on any owned or leased site',
    documentType: 'ops_environmental',
    why: 'A lender will not fund real property without one.',
    stage: 'buyer_only',
    domain: 'risks',
    lenderCritical: false,
  },

  // Legal -----------------------------------------------------------------
  {
    key: 'legal.licences',
    section: 'legal',
    name: 'Operating licences and permits with renewal dates',
    documentType: 'legal_licences',
    why: 'If a licence is personal to you, the buyer cannot legally trade on day one.',
    stage: 'nda',
    domain: 'legal',
    lenderCritical: true,
  },
  {
    key: 'legal.litigation',
    section: 'legal',
    name: 'Open and closed disputes, last five years',
    documentType: 'legal_litigation',
    why: 'A settled claim with nothing changed afterwards is a live risk.',
    stage: 'buyer_only',
    domain: 'legal',
    lenderCritical: false,
  },
  {
    key: 'legal.liens',
    section: 'legal',
    name: 'UCC and lien search results',
    documentType: 'legal_liens',
    why: 'Anything unreleased has to be cleared before the money moves.',
    stage: 'loi',
    domain: 'legal',
    lenderCritical: true,
  },
  {
    key: 'legal.ip',
    section: 'legal',
    name: 'Trade names, marks and IP assignments',
    documentType: 'legal_ip',
    why: 'Without assignments the buyer may not own what your team built.',
    stage: 'loi',
    domain: 'legal',
    lenderCritical: false,
  },

  // Insurance -------------------------------------------------------------
  {
    key: 'ins.policies',
    section: 'insurance',
    name: 'Current insurance policies and declarations',
    documentType: 'insurance_policies',
    why: 'Shows what is covered, and at what limit, against what customers require.',
    stage: 'loi',
    domain: 'legal',
    lenderCritical: true,
  },
  {
    key: 'ins.loss_runs',
    section: 'insurance',
    name: 'Loss runs, last five years',
    documentType: 'insurance_loss_runs',
    why: 'An unreported incident makes every other disclosure look unreliable.',
    stage: 'buyer_only',
    domain: 'risks',
    lenderCritical: false,
  },

  // Systems ---------------------------------------------------------------
  {
    key: 'sys.inventory',
    section: 'systems',
    name: 'List of software and online accounts, with who owns each',
    documentType: 'systems_inventory',
    why: 'A subscription on your personal card cancels itself after closing.',
    stage: 'loi',
    domain: 'systems',
    lenderCritical: false,
  },
  {
    key: 'sys.data_export',
    section: 'systems',
    name: 'Sample data export from the main operating system',
    documentType: 'systems_data_export',
    why: 'If nothing can be exported, the buyer cannot underwrite the revenue.',
    stage: 'buyer_only',
    domain: 'systems',
    lenderCritical: false,
  },
  {
    key: 'sys.access_transfer',
    section: 'systems',
    name: 'Written plan for transferring account access at closing',
    documentType: 'systems_access_transfer',
    why: 'Names the process for each account. Never record passwords or codes.',
    stage: 'buyer_only',
    domain: 'systems',
    lenderCritical: false,
  },
];

export const DATA_ROOM_BY_KEY: Record<string, DataRoomCatalogItem> =
  Object.fromEntries(DATA_ROOM_CATALOG.map((item) => [item.key, item]));

export const DATA_ROOM_BY_TYPE: Record<string, DataRoomCatalogItem> =
  Object.fromEntries(DATA_ROOM_CATALOG.map((item) => [item.documentType, item]));

/** Document register statuses, in the order they progress. */
export const DOCUMENT_STATUSES = [
  'missing',
  'requested',
  'listed',
  'reviewed',
  'verified',
] as const;

export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const DOCUMENT_STATUS_LABEL: Record<DocumentStatus, string> = {
  missing: 'Not started',
  requested: 'Asked for',
  listed: 'Located',
  reviewed: 'Checked by us',
  verified: 'Verified by a third party',
};

export const DOCUMENT_STATUS_TONE: Record<
  DocumentStatus,
  'neutral' | 'info' | 'caution' | 'positive'
> = {
  missing: 'neutral',
  requested: 'caution',
  listed: 'info',
  reviewed: 'info',
  verified: 'positive',
};

export function isDocumentStatus(value: unknown): value is DocumentStatus {
  return (
    typeof value === 'string' &&
    (DOCUMENT_STATUSES as readonly string[]).includes(value)
  );
}
