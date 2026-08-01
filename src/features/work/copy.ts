import type {
  WorkItemEffort,
  WorkItemHorizon,
  WorkItemStatus,
  WorkItemType,
} from '@/contracts/domain';
import { PILLAR_WEIGHT, type PillarKey } from '@/contracts/projections';
import type { Tone } from '@/components/ui';
import type { KnowledgeDomain } from '@/features/collaboration';

/**
 * Plain language for the work surface. Written for a 63-year-old owner reading
 * this on a Sunday, not for an analyst.
 *
 * Nothing here invents a number. Every sentence is either a definition of a
 * category or a statement about what "finished" means for that category.
 */

export const WORK_TYPE_LABEL: Record<WorkItemType, string> = {
  gap: 'Missing answer',
  cleanup: 'Clean-up',
  data_room: 'Document to produce',
  conflict: 'Two answers disagree',
  refresh: 'Needs updating',
  objection_fix: 'Buyer objection to remove',
};

export const WORK_TYPE_BLURB: Record<WorkItemType, string> = {
  gap: 'Something a buyer will ask about that we do not have an answer for yet.',
  cleanup:
    'Something already true about the business that will read badly in diligence.',
  data_room:
    'A document a buyer, a lender or their accountant will ask you to produce.',
  conflict:
    'Two different answers were given for the same thing. Until one wins, the figure cannot be relied on.',
  refresh:
    'An answer that has gone stale. Buyers date-check everything they are given.',
  objection_fix:
    'A specific objection a buyer is going to raise. Fixing it removes the objection before it is made.',
};

/** What "done" means. Used on the detail page when the item has no `Fix:` line. */
export const WORK_TYPE_DONE_MEANS: Record<WorkItemType, string> = {
  gap: 'Done means the answer is recorded in Handover with something behind it — a document, a statement, or a filing — not just a recollection.',
  cleanup:
    'Done means the underlying fact about the business has actually changed, and the new state is recorded with evidence.',
  data_room:
    'Done means the document exists, someone owns it, and there is a link a buyer’s accountant can open. Handover does not store files.',
  conflict:
    'Done means one value has been chosen and the other has been superseded, so every page in this product shows the same figure.',
  refresh:
    'Done means the answer has been reconfirmed as of today, so its date is inside a buyer’s comfort window.',
  objection_fix:
    'Done means the objection can no longer be made — the fact that triggers it has changed, and the evidence for the change is on file.',
};

export const WORK_TYPE_TONE: Record<WorkItemType, Tone> = {
  gap: 'caution',
  cleanup: 'info',
  data_room: 'neutral',
  conflict: 'critical',
  refresh: 'caution',
  objection_fix: 'critical',
};

export const WORK_STATUS_LABEL: Record<WorkItemStatus, string> = {
  open: 'Not started',
  in_progress: 'In progress',
  blocked: 'Blocked',
  done: 'Done',
  dismissed: 'Set aside',
};

export const WORK_STATUS_TONE: Record<WorkItemStatus, Tone> = {
  open: 'neutral',
  in_progress: 'info',
  blocked: 'critical',
  done: 'positive',
  dismissed: 'neutral',
};

/** Board columns, left to right. `dismissed` is deliberately not a column. */
export const BOARD_COLUMNS: readonly WorkItemStatus[] = [
  'open',
  'in_progress',
  'blocked',
  'done',
];

export const SEVERITY_LABEL: Record<number, string> = {
  1: 'Critical',
  2: 'High',
  3: 'Medium',
  4: 'Low',
  5: 'Optional',
};

export const SEVERITY_TONE: Record<number, Tone> = {
  1: 'critical',
  2: 'caution',
  3: 'info',
  4: 'neutral',
  5: 'neutral',
};

export function severityLabel(priority: number): string {
  return SEVERITY_LABEL[priority] ?? 'Unrated';
}

export function severityTone(priority: number): Tone {
  return SEVERITY_TONE[priority] ?? 'neutral';
}

export const EFFORT_LABEL: Record<WorkItemEffort, string> = {
  small: 'An afternoon',
  medium: 'A few weeks',
  large: 'A project',
};

export const HORIZON_LABEL: Record<WorkItemHorizon, string> = {
  '90d': 'Next 90 days',
  '6mo': 'Within 6 months',
  '12mo': 'Within 12 months',
};

export const HORIZON_ORDER: readonly WorkItemHorizon[] = [
  '90d',
  '6mo',
  '12mo',
];

export const PILLAR_LABEL: Record<PillarKey, string> = {
  owner_dependency: 'Owner dependency',
  financial_hygiene: 'Financial hygiene',
  revenue_quality: 'Revenue quality',
  customer_concentration: 'Customer concentration',
  team_succession: 'Team and succession',
  documentation: 'Documentation and systems',
  growth_story: 'Growth story',
  legal_cleanup: 'Legal and clean-up',
};

/**
 * Which of the eight scored pillars a knowledge domain feeds. This mapping is
 * for navigation and explanation only — it never changes a score. The score
 * itself comes from `src/projections/**`.
 */
export const DOMAIN_TO_PILLAR: Record<KnowledgeDomain, PillarKey | null> = {
  owner_dependency: 'owner_dependency',
  customers: 'customer_concentration',
  revenue_model: 'revenue_quality',
  seasonality: 'revenue_quality',
  financials: 'financial_hygiene',
  people: 'team_succession',
  suppliers: null,
  operations: 'documentation',
  systems: 'documentation',
  assets: null,
  legal: 'legal_cleanup',
  sales_marketing: 'growth_story',
  risks: 'legal_cleanup',
  transition: null,
};

export function pillarWeightSentence(pillar: PillarKey | null): string | null {
  if (!pillar) return null;
  return `This sits in ${PILLAR_LABEL[pillar]}, which carries ${PILLAR_WEIGHT[pillar]} of the 100 points in the readiness score.`;
}

/**
 * Owners write freely, so a work-item description may or may not be labelled.
 * When it is, we split it into the panels the detail page shows. When it is
 * not, the whole description is the buyer view and the other panels say so.
 */
export interface ParsedDescription {
  buyerView: string | null;
  cost: string | null;
  fix: string | null;
  evidence: string | null;
  rest: string | null;
}

const LABELS: Array<[keyof ParsedDescription, RegExp]> = [
  ['buyerView', /^(buyer view|what a buyer sees|buyer sees)\s*:\s*/i],
  ['cost', /^(cost|why it costs money|impact)\s*:\s*/i],
  ['fix', /^(fix|the fix|what to do)\s*:\s*/i],
  ['evidence', /^(evidence|source)\s*:\s*/i],
];

export function parseDescription(
  description: string | null,
): ParsedDescription {
  const empty: ParsedDescription = {
    buyerView: null,
    cost: null,
    fix: null,
    evidence: null,
    rest: null,
  };

  if (!description || description.trim().length === 0) return empty;

  const blocks = description
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);

  const unlabelled: string[] = [];
  const out = { ...empty };

  for (const block of blocks) {
    let matched = false;

    for (const [key, pattern] of LABELS) {
      if (pattern.test(block)) {
        out[key] = block.replace(pattern, '').trim();
        matched = true;
        break;
      }
    }

    if (!matched) unlabelled.push(block);
  }

  if (unlabelled.length > 0) {
    if (!out.buyerView) {
      out.buyerView = unlabelled[0];
      if (unlabelled.length > 1) out.rest = unlabelled.slice(1).join('\n\n');
    } else {
      out.rest = unlabelled.join('\n\n');
    }
  }

  return out;
}
