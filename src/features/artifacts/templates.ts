import type {
  ArtifactType,
  DisclosureStage,
} from '@/contracts/domain';
import type { ProjectionKey } from '@/contracts/projections';

export interface ArtifactSectionTemplate {
  key: string;
  title: string;
  purpose: string;
}

export interface ArtifactTemplateManifest {
  type: ArtifactType;
  label: string;
  defaultDisclosureStage: DisclosureStage;
  sourceProjections: readonly ProjectionKey[];
  sections: readonly ArtifactSectionTemplate[];
  generationPrompt: string;
}

export const ARTIFACT_TEMPLATES = {
  playbook: {
    type: 'playbook',
    label: 'Business Handover Playbook',
    defaultDisclosureStage: 'buyer_only',
    sourceProjections: [
      'owner.dependency',
      'customer.concentration',
      'revenue.predictability',
      'financial.hygiene',
      'team.succession',
      'documentation.coverage',
      'legal.cleanliness',
      'growth.story',
      'relationship.transferability',
      'seasonality.calendar',
      'gap.ranking',
    ],
    sections: [
      { key: 'executive_overview', title: 'Executive overview', purpose: 'What the business does, how it earns money, and what must transfer.' },
      { key: 'operating_rhythm', title: 'Operating rhythm', purpose: 'Daily, weekly, monthly, and seasonal management cadence.' },
      { key: 'owner_responsibilities', title: 'Owner responsibilities', purpose: 'Owner-held work, successors, and transfer actions.' },
      { key: 'customers_revenue', title: 'Customers and revenue', purpose: 'Revenue model, concentration, contracts, retention, and relationship ownership.' },
      { key: 'people_organization', title: 'People and organization', purpose: 'Roles, key people, succession, retention, and decision rights.' },
      { key: 'processes_systems', title: 'Processes and systems', purpose: 'Critical processes, SOP coverage, system ownership, and safe access handoff.' },
      { key: 'vendors_assets', title: 'Vendors and assets', purpose: 'Critical suppliers, physical assets, facilities, and dependencies.' },
      { key: 'financial_management', title: 'Financial management', purpose: 'Close process, reporting cadence, working capital, and financial controls.' },
      { key: 'risk_compliance', title: 'Risk and compliance', purpose: 'Licenses, insurance, contracts, liens, and unresolved matters.' },
      { key: 'transition_plan', title: 'Transition plan', purpose: 'Sequenced pre-close and post-close handover actions.' },
    ],
    generationPrompt: `
Write an operational handover playbook from the supplied projection packet.
Use only supplied facts and projection conclusions. Distinguish verified facts,
owner statements, missing information, and open conflicts. Give each critical
responsibility an owner, successor, cadence, input, output, failure mode, and
handoff action. Never include credentials. Describe only the approved access
transfer procedure and responsible people. Do not calculate metrics.
`.trim(),
  },

  sop: {
    type: 'sop',
    label: 'Standard Operating Procedure',
    defaultDisclosureStage: 'buyer_only',
    sourceProjections: [
      'documentation.coverage',
      'owner.dependency',
      'team.succession',
    ],
    sections: [
      { key: 'purpose_scope', title: 'Purpose and scope', purpose: 'Boundary and expected outcome of the procedure.' },
      { key: 'roles', title: 'Roles and responsibilities', purpose: 'Executor, approver, backup, and escalation owner.' },
      { key: 'inputs', title: 'Required inputs', purpose: 'Documents, systems, approvals, and prerequisites.' },
      { key: 'procedure', title: 'Procedure', purpose: 'Numbered operational steps.' },
      { key: 'controls', title: 'Controls and exceptions', purpose: 'Checks, failure cases, approvals, and escalation.' },
      { key: 'outputs', title: 'Outputs and records', purpose: 'Expected deliverables and retained evidence.' },
      { key: 'testing', title: 'Testing and maintenance', purpose: 'Last test, tester, update cadence, and owner.' },
    ],
    generationPrompt: `
Draft one executable SOP for the selected process. Use numbered steps and name
roles rather than inventing people. Preserve missing inputs as explicit TODOs.
Include control points, exception handling, evidence retained, backup coverage,
and a test procedure. Do not invent software actions or credentials.
`.trim(),
  },

  objection_pack: {
    type: 'objection_pack',
    label: 'Buyer Objection Pack',
    defaultDisclosureStage: 'nda',
    sourceProjections: [
      'score.readiness',
      'gap.ranking',
      'valuation.range',
      'sde.normalized',
      'customer.concentration',
      'owner.dependency',
      'team.succession',
      'legal.cleanliness',
    ],
    sections: [
      { key: 'overview', title: 'Objection overview', purpose: 'Material themes and evidence posture.' },
      { key: 'owner_operator', title: 'Owner-operator buyer', purpose: 'Workload, financing, income, and transition objections.' },
      { key: 'strategic_buyer', title: 'Strategic buyer', purpose: 'Synergy, integration, customer, systems, and talent objections.' },
      { key: 'financial_buyer', title: 'Financial buyer', purpose: 'Earnings quality, management depth, leverage, and scalability objections.' },
      { key: 'response_matrix', title: 'Response matrix', purpose: 'Evidence-backed response, owner, and remediation for each objection.' },
      { key: 'unresolved', title: 'Unresolved objections', purpose: 'Questions that cannot yet be answered credibly.' },
    ],
    generationPrompt: `
Create a prioritized buyer-objection pack for the selected persona or all three
personas. For every objection provide severity, triggering evidence, likely buyer
question, defensible response, missing support, and remediation owner. Never
write a response stronger than the evidence packet supports. Do not invent
benchmarks, concessions, or valuation impact.
`.trim(),
  },

  diligence_qa: {
    type: 'diligence_qa',
    label: 'Diligence Q&A Pack',
    defaultDisclosureStage: 'loi',
    sourceProjections: [
      'financial.hygiene',
      'sde.normalized',
      'customer.concentration',
      'revenue.predictability',
      'team.succession',
      'documentation.coverage',
      'legal.cleanliness',
      'seasonality.calendar',
      'relationship.transferability',
    ],
    sections: [
      { key: 'company', title: 'Company and ownership', purpose: 'Entity, ownership, history, and transaction perimeter.' },
      { key: 'financial', title: 'Financial information', purpose: 'Statements, earnings bridge, working capital, debt, and controls.' },
      { key: 'commercial', title: 'Customers and commercial model', purpose: 'Concentration, pricing, contracts, retention, and pipeline.' },
      { key: 'operations', title: 'Operations and systems', purpose: 'Delivery model, SOPs, capacity, technology, and facilities.' },
      { key: 'people', title: 'People', purpose: 'Organization, compensation, key people, retention, and succession.' },
      { key: 'legal', title: 'Legal and compliance', purpose: 'Contracts, permits, insurance, disputes, liens, and IP.' },
      { key: 'open_requests', title: 'Open requests', purpose: 'Missing documents, unresolved questions, and responsible owner.' },
    ],
    generationPrompt: `
Produce a diligence Q&A table with question, concise answer, disclosure stage,
evidence citations, confidence, responsible reviewer, and open follow-up. Use
"Not yet established" when the packet does not answer a question. Never fill a
diligence gap with plausible prose. Flag restricted facts for buyer-only release.
`.trim(),
  },

  teaser: {
    type: 'teaser',
    label: 'Anonymous Buyer Teaser',
    defaultDisclosureStage: 'teaser',
    sourceProjections: [
      'revenue.predictability',
      'growth.story',
      'seasonality.calendar',
      'valuation.range',
    ],
    sections: [
      { key: 'headline', title: 'Investment headline', purpose: 'Anonymous one-sentence description.' },
      { key: 'business_profile', title: 'Business profile', purpose: 'Industry, region, operating history, and model without identifying details.' },
      { key: 'highlights', title: 'Investment highlights', purpose: 'Evidence-supported transferable strengths.' },
      { key: 'financial_summary', title: 'Financial summary', purpose: 'Approved high-level revenue and earnings ranges.' },
      { key: 'growth_opportunities', title: 'Growth opportunities', purpose: 'Validated opportunities only.' },
      { key: 'transaction', title: 'Transaction overview', purpose: 'High-level seller objective and next step.' },
    ],
    generationPrompt: `
Write a one-page anonymous teaser using only teaser-stage information. Remove
company, customer, employee, vendor, owner, location, and other identifying
details unless explicitly approved. Use ranges when the source packet requires
them. Do not expose customer concentration details, compensation, contracts, or
restricted evidence. Avoid hype and unsupported superlatives.
`.trim(),
  },

  cim: {
    type: 'cim',
    label: 'Confidential Information Memorandum',
    defaultDisclosureStage: 'nda',
    sourceProjections: [
      'score.readiness',
      'revenue.predictability',
      'customer.concentration',
      'owner.dependency',
      'team.succession',
      'documentation.coverage',
      'growth.story',
      'sde.normalized',
      'valuation.range',
      'seasonality.calendar',
      'relationship.transferability',
      'legal.cleanliness',
    ],
    sections: [
      { key: 'executive_summary', title: 'Executive summary', purpose: 'Business and transaction overview.' },
      { key: 'company_overview', title: 'Company overview', purpose: 'History, offerings, markets, facilities, and ownership.' },
      { key: 'products_services', title: 'Products and services', purpose: 'Revenue streams, pricing, and delivery.' },
      { key: 'customers_market', title: 'Customers and market', purpose: 'Customer mix, concentration, retention, and market position.' },
      { key: 'operations', title: 'Operations', purpose: 'Processes, capacity, systems, suppliers, assets, and seasonality.' },
      { key: 'management_people', title: 'Management and people', purpose: 'Organization, succession, retention, and owner transition.' },
      { key: 'financial_performance', title: 'Financial performance', purpose: 'Historical results, normalized earnings, and working capital.' },
      { key: 'growth', title: 'Growth opportunities', purpose: 'Evidence-backed growth initiatives.' },
      { key: 'risks', title: 'Risks and mitigants', purpose: 'Balanced material risks and remediation.' },
      { key: 'transaction', title: 'Transaction considerations', purpose: 'Expected structure, transition, and diligence notes.' },
    ],
    generationPrompt: `
Draft a balanced NDA-stage CIM. Every quantitative statement must originate in
the supplied packet and retain its period and units. Separate historical fact,
management statement, projection, and illustrative scenario. Include material
risks rather than hiding them. Do not imply an audit, fairness opinion, guarantee,
or legal/tax advice. Respect disclosure-stage restrictions.
`.trim(),
  },

  action_plan: {
    type: 'action_plan',
    label: 'Exit Readiness Action Plan',
    defaultDisclosureStage: 'buyer_only',
    sourceProjections: [
      'score.readiness',
      'gap.ranking',
      'valuation.range',
      'owner.dependency',
      'financial.hygiene',
      'team.succession',
      'documentation.coverage',
      'legal.cleanliness',
      'growth.story',
    ],
    sections: [
      { key: 'baseline', title: 'Current baseline', purpose: 'Current score, evidence completeness, and limiting pillars.' },
      { key: 'days_90', title: 'Next 90 days', purpose: 'Small, urgent, high-confidence actions.' },
      { key: 'months_6', title: 'Next 6 months', purpose: 'Medium-term transferability and diligence improvements.' },
      { key: 'months_12', title: 'Next 12 months', purpose: 'Structural management, growth, and legal work.' },
      { key: 'score_scenarios', title: 'Score-lift scenarios', purpose: 'Deterministic metric changes and resulting score scenarios.' },
      { key: 'value_scenarios', title: 'Illustrative value scenarios', purpose: 'Normalized SDE times configured multiple deltas.' },
      { key: 'ownership', title: 'Owners and review cadence', purpose: 'Assignees, evidence required, dates, and review rhythm.' },
    ],
    generationPrompt: `
Turn the ranked gap projection into an executable action plan. Preserve supplied
priority, effort, horizon, score-lift, and value-scenario calculations. Every
action needs an owner role, due horizon, completion evidence, dependency, and
definition of done. Label dollar impact as illustrative scenario analysis, never
as a promise of sale price.
`.trim(),
  },

  refresh_changelog: {
    type: 'refresh_changelog',
    label: 'Refresh Changelog',
    defaultDisclosureStage: 'buyer_only',
    sourceProjections: [
      'score.readiness',
      'evidence.completeness',
      'gap.ranking',
      'valuation.range',
      'net_proceeds',
    ],
    sections: [
      { key: 'period', title: 'Refresh period', purpose: 'Old and new snapshot identifiers and dates.' },
      { key: 'fact_changes', title: 'Canonical fact changes', purpose: 'Added, changed, disputed, and stale facts.' },
      { key: 'score_changes', title: 'Readiness changes', purpose: 'Overall and pillar movements with causes.' },
      { key: 'evidence_changes', title: 'Evidence changes', purpose: 'New support, expired support, and unresolved coverage.' },
      { key: 'artifact_impact', title: 'Artifact impact', purpose: 'Sections needing regeneration or review.' },
      { key: 'new_actions', title: 'New actions', purpose: 'Work items created or reprioritized by the refresh.' },
    ],
    generationPrompt: `
Compare exactly two supplied snapshots. Report only evidenced changes and their
downstream effects. Distinguish changed facts from changed projections. Do not
describe unchanged data as new. State which artifact sections are stale and why.
Include unresolved conflicts and evidence that aged beyond freshness thresholds.
`.trim(),
  },

  net_proceeds: {
    type: 'net_proceeds',
    label: 'Illustrative Net Proceeds Analysis',
    defaultDisclosureStage: 'buyer_only',
    sourceProjections: [
      'sde.normalized',
      'valuation.range',
      'net_proceeds',
    ],
    sections: [
      { key: 'valuation_basis', title: 'Valuation basis', purpose: 'Method, earnings base, multiples, and benchmark provenance.' },
      { key: 'enterprise_value', title: 'Enterprise value range', purpose: 'Low/high illustrative enterprise value.' },
      { key: 'debt_cash', title: 'Debt and excess cash', purpose: 'Debt payoff and excess-cash assumptions.' },
      { key: 'transaction_costs', title: 'Transaction costs', purpose: 'Configured fees and cost assumptions.' },
      { key: 'taxes', title: 'Illustrative taxes', purpose: 'Configured tax assumption, clearly not tax advice.' },
      { key: 'waterfall', title: 'Net proceeds waterfall', purpose: 'Low/high bridge to estimated owner proceeds.' },
      { key: 'sensitivity', title: 'Sensitivity cases', purpose: 'Permitted multiple, cost, and tax-rate scenarios.' },
      { key: 'disclaimer', title: 'Important limitations', purpose: 'Illustrative status and required professional review.' },
    ],
    generationPrompt: `
Explain the deterministic net-proceeds projection without changing any number.
Show low and high waterfalls separately. Identify every assumption and missing
input. Never characterize the result as a quote, appraisal, fairness opinion, tax
advice, legal advice, or guaranteed proceeds. Recommend CPA, attorney, and deal
advisor review.
`.trim(),
  },
} as const satisfies Record<ArtifactType, ArtifactTemplateManifest>;

export const ARTIFACT_TEMPLATE_LIST =
  Object.values(ARTIFACT_TEMPLATES);
