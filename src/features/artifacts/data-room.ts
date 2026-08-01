/**
 * The data-room checklist and document register.
 *
 * Handover hosts no files. This is a register: what a buyer will ask for, what
 * state it is in, who is fetching it, and — when the owner has one — a link to
 * wherever the document already lives. Storing the documents themselves would
 * make us a custodian of a business's tax returns, and that is a different
 * product with a different security posture.
 */

import type { DisclosureStage } from '@/contracts/domain';

import { DILIGENCE_QUESTIONS } from './diligence';
import type { PacketDocument } from './types';

export type DataRoomCategory =
  | 'corporate'
  | 'financial'
  | 'tax'
  | 'commercial'
  | 'operations'
  | 'people'
  | 'legal'
  | 'assets';

export interface DataRoomItem {
  documentType: string;
  label: string;
  category: DataRoomCategory;
  /** Why a buyer wants it, in plain language. */
  purpose: string;
  stage: DisclosureStage;
  /** Requests that block a lender file rather than merely slow diligence. */
  critical: boolean;
}

export const DATA_ROOM_CATEGORY_LABEL: Record<DataRoomCategory, string> = {
  corporate: 'Corporate and ownership',
  financial: 'Financial statements',
  tax: 'Tax',
  commercial: 'Customers and revenue',
  operations: 'Operations',
  people: 'People and payroll',
  legal: 'Legal, insurance and licences',
  assets: 'Assets and premises',
};

export const DATA_ROOM_CHECKLIST: readonly DataRoomItem[] = [
  // Corporate
  { documentType: 'formation_document', label: 'Articles of incorporation or organization', category: 'corporate', purpose: 'Proves the entity exists and names it correctly in the purchase agreement.', stage: 'nda', critical: true },
  { documentType: 'operating_agreement', label: 'Operating agreement or bylaws', category: 'corporate', purpose: 'Sets out who can sign a sale.', stage: 'nda', critical: true },
  { documentType: 'good_standing_certificate', label: 'Certificate of good standing', category: 'corporate', purpose: 'Confirms the entity is current with the state.', stage: 'nda', critical: true },
  { documentType: 'cap_table', label: 'Ownership and capitalization table', category: 'corporate', purpose: 'Shows every person whose signature the closing needs.', stage: 'nda', critical: true },
  { documentType: 'buy_sell_agreement', label: 'Buy-sell or shareholder agreement', category: 'corporate', purpose: 'May give another owner a right of first refusal.', stage: 'nda', critical: false },
  { documentType: 'corporate_minutes', label: 'Corporate minutes and resolutions', category: 'corporate', purpose: 'A lender checks that the company has been maintained as a company.', stage: 'loi', critical: false },

  // Financial
  { documentType: 'profit_and_loss', label: 'Profit and loss, last three fiscal years', category: 'financial', purpose: 'The first request in every process.', stage: 'nda', critical: true },
  { documentType: 'balance_sheet', label: 'Balance sheet, last three fiscal years', category: 'financial', purpose: 'Sets the working-capital peg.', stage: 'nda', critical: true },
  { documentType: 'interim_financials', label: 'Year-to-date interim financials', category: 'financial', purpose: 'Shows the current year is not falling apart.', stage: 'nda', critical: true },
  { documentType: 'monthly_revenue_detail', label: 'Monthly revenue, last 24 to 36 months', category: 'financial', purpose: 'Reveals seasonality and predictability.', stage: 'nda', critical: true },
  { documentType: 'general_ledger', label: 'General ledger detail', category: 'financial', purpose: 'How a quality-of-earnings review tests an add-back.', stage: 'loi', critical: false },
  { documentType: 'addback_schedule', label: 'Add-back schedule with support', category: 'financial', purpose: 'Every add-back is tested individually.', stage: 'nda', critical: true },
  { documentType: 'bank_statement', label: 'Bank statements, last 12 months', category: 'financial', purpose: 'Confirms deposits match reported revenue.', stage: 'loi', critical: true },
  { documentType: 'bank_reconciliation', label: 'Bank reconciliations', category: 'financial', purpose: 'Evidence the books were actually closed.', stage: 'loi', critical: false },
  { documentType: 'ar_aging', label: 'Accounts receivable aging', category: 'financial', purpose: 'Shows collection quality and bad-debt risk.', stage: 'nda', critical: true },
  { documentType: 'ap_aging', label: 'Accounts payable aging', category: 'financial', purpose: 'Shows whether the business is stretching suppliers.', stage: 'nda', critical: false },
  { documentType: 'debt_schedule', label: 'Debt schedule', category: 'financial', purpose: 'Debt is retired out of the seller\'s proceeds.', stage: 'nda', critical: true },
  { documentType: 'loan_agreement', label: 'Loan agreements and personal guarantees', category: 'financial', purpose: 'Reveals prepayment penalties and guarantees.', stage: 'loi', critical: false },
  { documentType: 'working_capital_analysis', label: 'Working capital analysis', category: 'financial', purpose: 'Negotiated in the LOI and rarely reopened.', stage: 'loi', critical: false },
  { documentType: 'quality_of_earnings', label: 'Sell-side quality of earnings report', category: 'financial', purpose: 'Pre-litigates the add-backs before a buyer challenges them.', stage: 'nda', critical: false },

  // Tax
  { documentType: 'tax_return', label: 'Business tax returns, last three years', category: 'tax', purpose: 'A lender will not underwrite without them.', stage: 'nda', critical: true },
  { documentType: 'payroll_tax_filing', label: 'Payroll tax filings, last eight quarters', category: 'tax', purpose: 'Payroll tax arrears follow the assets.', stage: 'loi', critical: true },
  { documentType: 'sales_tax_filing', label: 'Sales tax filings', category: 'tax', purpose: 'A common source of successor liability.', stage: 'loi', critical: false },
  { documentType: 'tax_clearance_certificate', label: 'State tax clearance certificate', category: 'tax', purpose: 'Frequently a condition of closing.', stage: 'loi', critical: false },

  // Commercial
  { documentType: 'customer_revenue_report', label: 'Revenue by customer, trailing twelve months', category: 'commercial', purpose: 'The concentration calculation.', stage: 'loi', critical: true },
  { documentType: 'customer_contract', label: 'Customer contracts and master agreements', category: 'commercial', purpose: 'Establishes what revenue actually transfers.', stage: 'loi', critical: true },
  { documentType: 'recurring_revenue_schedule', label: 'Recurring revenue and renewal schedule', category: 'commercial', purpose: 'Drives the multiple more than any other single document.', stage: 'nda', critical: true },
  { documentType: 'churn_analysis', label: 'Customer retention and churn analysis', category: 'commercial', purpose: 'Shows the growth rate a buyer must overcome first.', stage: 'loi', critical: false },
  { documentType: 'price_book', label: 'Price book or rate card', category: 'commercial', purpose: 'Proves pricing is not held in one person\'s head.', stage: 'loi', critical: false },
  { documentType: 'pipeline_report', label: 'Sales pipeline and lead source report', category: 'commercial', purpose: 'Shows whether growth continues without the seller.', stage: 'loi', critical: false },

  // Operations
  { documentType: 'sop', label: 'Standard operating procedures', category: 'operations', purpose: 'Determines how long a transition has to be.', stage: 'loi', critical: false },
  { documentType: 'process_map', label: 'Core process map', category: 'operations', purpose: 'Shows a buyer how work actually flows.', stage: 'loi', critical: false },
  { documentType: 'system_inventory', label: 'Software and systems inventory', category: 'operations', purpose: 'Identifies anything held in a personal account.', stage: 'loi', critical: true },
  { documentType: 'access_transfer_plan', label: 'System access transfer plan', category: 'operations', purpose: 'The most commonly forgotten closing condition. Never attach credentials.', stage: 'buyer_only', critical: false },
  { documentType: 'supplier_agreement', label: 'Supplier and vendor agreements', category: 'operations', purpose: 'Relationship pricing often does not survive a sale.', stage: 'loi', critical: false },
  { documentType: 'job_costing_report', label: 'Job costing or margin by service line', category: 'operations', purpose: 'Shows which revenue is worth keeping.', stage: 'loi', critical: false },
  { documentType: 'warranty_register', label: 'Open warranty and callback register', category: 'operations', purpose: 'Unreserved warranty obligations transfer with the business.', stage: 'loi', critical: false },

  // People
  { documentType: 'payroll_register', label: 'Payroll register with roles and tenure', category: 'people', purpose: 'The largest cost and the largest transition risk.', stage: 'loi', critical: true },
  { documentType: 'org_chart', label: 'Organization chart', category: 'people', purpose: 'Shows whether anyone but the owner makes decisions.', stage: 'nda', critical: false },
  { documentType: 'employment_agreement', label: 'Employment agreements', category: 'people', purpose: 'Nothing written means nothing binding after closing.', stage: 'loi', critical: true },
  { documentType: 'contractor_agreement', label: 'Contractor agreements and 1099s', category: 'people', purpose: 'Misclassification is a retroactive tax liability.', stage: 'loi', critical: false },
  { documentType: 'employee_handbook', label: 'Employee handbook and policies', category: 'people', purpose: 'A written break policy is the cheapest wage-and-hour defence there is.', stage: 'loi', critical: false },
  { documentType: 'retention_agreement', label: 'Retention or stay-bonus agreements', category: 'people', purpose: 'Key-person risk is priced as a holdback without them.', stage: 'loi', critical: false },
  { documentType: 'benefit_plan', label: 'Benefit plan documents', category: 'people', purpose: 'Plan liabilities can follow the business.', stage: 'loi', critical: false },

  // Legal
  { documentType: 'license', label: 'Operating licences', category: 'legal', purpose: 'A licence in a personal name can stop the buyer operating on day one.', stage: 'nda', critical: true },
  { documentType: 'permit', label: 'Permits and registrations', category: 'legal', purpose: 'Each one may need re-issuing to a new owner.', stage: 'loi', critical: false },
  { documentType: 'insurance_policy', label: 'Insurance policies, all lines', category: 'legal', purpose: 'A sublimit below a contract requirement is an unnoticed breach.', stage: 'loi', critical: true },
  { documentType: 'loss_run', label: 'Insurance loss runs, five years', category: 'legal', purpose: 'Shows the real claims history, not the remembered one.', stage: 'loi', critical: false },
  { documentType: 'litigation_file', label: 'Open and closed litigation files', category: 'legal', purpose: 'Undisclosed claims double the indemnity escrow.', stage: 'loi', critical: true },
  { documentType: 'settlement_agreement', label: 'Settlement agreements', category: 'legal', purpose: 'Reveals ongoing obligations that survive the settlement.', stage: 'loi', critical: false },
  { documentType: 'ucc_search', label: 'UCC and lien search', category: 'legal', purpose: 'Liens must be released at closing.', stage: 'loi', critical: true },
  { documentType: 'lien_release', label: 'Lien releases', category: 'legal', purpose: 'Evidence the encumbrances are actually gone.', stage: 'loi', critical: false },
  { documentType: 'trademark_registration', label: 'Trademark and brand registrations', category: 'legal', purpose: 'The name is often the most valuable transferable asset.', stage: 'loi', critical: false },
  { documentType: 'domain_registration', label: 'Domain, website and review profile ownership', category: 'legal', purpose: 'Frequently sitting in a personal account.', stage: 'loi', critical: false },
  { documentType: 'environmental_assessment', label: 'Phase I environmental assessment', category: 'legal', purpose: 'A lender will require one before funding against real property.', stage: 'loi', critical: false },
  { documentType: 'incident_report', label: 'Security or data incident reports', category: 'legal', purpose: 'Now a standard representation in the purchase agreement.', stage: 'loi', critical: false },

  // Assets
  { documentType: 'fixed_asset_schedule', label: 'Equipment and fixed asset schedule', category: 'assets', purpose: 'Determines what the buyer replaces in year one.', stage: 'loi', critical: true },
  { documentType: 'vehicle_title', label: 'Vehicle titles and registrations', category: 'assets', purpose: 'Titles have to be transferred individually.', stage: 'loi', critical: false },
  { documentType: 'lease', label: 'Premises lease and amendments', category: 'assets', purpose: 'A lease that will not assign can end a deal in the last week.', stage: 'loi', critical: true },
  { documentType: 'vendor_agreement', label: 'Software and equipment lease agreements', category: 'assets', purpose: 'Some do not assign, and some carry termination fees.', stage: 'loi', critical: false },
];

export const DATA_ROOM_ITEM_BY_TYPE = new Map(
  DATA_ROOM_CHECKLIST.map((item) => [item.documentType, item]),
);

export type DataRoomStatus =
  | 'missing'
  | 'requested'
  | 'listed'
  | 'reviewed'
  | 'verified';

export const DATA_ROOM_STATUS_LABEL: Record<DataRoomStatus, string> = {
  missing: 'Not started',
  requested: 'Asked for',
  listed: 'Located',
  reviewed: 'Read through',
  verified: 'Verified',
};

export const DATA_ROOM_STATUS_TONE: Record<
  DataRoomStatus,
  'critical' | 'caution' | 'info' | 'neutral' | 'positive'
> = {
  missing: 'critical',
  requested: 'caution',
  listed: 'info',
  reviewed: 'info',
  verified: 'positive',
};

export interface DataRoomRow {
  item: DataRoomItem;
  status: DataRoomStatus;
  documents: PacketDocument[];
  /** Diligence questions this document would answer. */
  answersQuestionIds: string[];
}

export interface DataRoomRegister {
  rows: DataRoomRow[];
  /** Documents the owner registered that are not on the standard checklist. */
  additional: PacketDocument[];
  total: number;
  present: number;
  criticalMissing: number;
  completionPct: number;
}

const STATUS_RANK: Record<DataRoomStatus, number> = {
  missing: 0,
  requested: 1,
  listed: 2,
  reviewed: 3,
  verified: 4,
};

function asStatus(value: string): DataRoomStatus {
  return value in STATUS_RANK ? (value as DataRoomStatus) : 'missing';
}

export function buildDataRoomRegister(
  documents: readonly PacketDocument[],
): DataRoomRegister {
  const byType = new Map<string, PacketDocument[]>();

  for (const document of documents) {
    const bucket = byType.get(document.documentType);
    if (bucket) bucket.push(document);
    else byType.set(document.documentType, [document]);
  }

  const questionsByType = new Map<string, string[]>();
  for (const question of DILIGENCE_QUESTIONS) {
    for (const type of question.documentTypes) {
      const bucket = questionsByType.get(type);
      if (bucket) bucket.push(question.id);
      else questionsByType.set(type, [question.id]);
    }
  }

  const rows: DataRoomRow[] = DATA_ROOM_CHECKLIST.map((item) => {
    const matched = byType.get(item.documentType) ?? [];

    const status = matched.reduce<DataRoomStatus>((best, document) => {
      const candidate = asStatus(document.status);
      return STATUS_RANK[candidate] > STATUS_RANK[best] ? candidate : best;
    }, 'missing');

    return {
      item,
      status,
      documents: matched,
      answersQuestionIds: questionsByType.get(item.documentType) ?? [],
    };
  });

  const known = new Set(DATA_ROOM_CHECKLIST.map((item) => item.documentType));
  const additional = documents.filter(
    (document) => !known.has(document.documentType),
  );

  const present = rows.filter(
    (row) => STATUS_RANK[row.status] >= STATUS_RANK.listed,
  ).length;

  const criticalMissing = rows.filter(
    (row) => row.item.critical && STATUS_RANK[row.status] < STATUS_RANK.listed,
  ).length;

  return {
    rows,
    additional,
    total: rows.length,
    present,
    criticalMissing,
    completionPct: rows.length === 0 ? 0 : (present / rows.length) * 100,
  };
}

export function dataRoomByCategory(
  register: DataRoomRegister,
): Array<{ key: DataRoomCategory; title: string; rows: DataRoomRow[] }> {
  const order: DataRoomCategory[] = [
    'financial',
    'tax',
    'commercial',
    'people',
    'legal',
    'operations',
    'assets',
    'corporate',
  ];

  return order
    .map((key) => ({
      key,
      title: DATA_ROOM_CATEGORY_LABEL[key],
      rows: register.rows.filter((row) => row.item.category === key),
    }))
    .filter((group) => group.rows.length > 0);
}
