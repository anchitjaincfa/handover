import type {
  WorkItemEffort,
  WorkItemHorizon,
  WorkItemStatus,
  WorkItemType,
} from '@/contracts/domain';
import type { PillarKey } from '@/contracts/projections';
import type { FreshnessResult, KnowledgeDomain } from '@/features/collaboration';

/**
 * ONE work-item abstraction. `gap`, `cleanup`, `data_room`, `conflict`,
 * `refresh` and `objection_fix` are all rows in `er_work_item` — there is no
 * second table and no second screen. Everything below is either a column on
 * that table or something derived on read.
 */
export interface WorkItemRecord {
  id: string;
  orgId: string;
  workType: WorkItemType;
  title: string;
  description: string | null;
  status: WorkItemStatus;
  /** 1 = most severe. Matches the `er_work_item.priority` CHECK (1–5). */
  priority: number;
  effort: WorkItemEffort | null;
  horizon: WorkItemHorizon | null;

  /** From Agent D's projections. Never computed in this feature. */
  scoreLift: number | null;
  impactLow: number | null;
  impactHigh: number | null;

  assigneeUserId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  sourceType: string | null;
  sourceId: string | null;

  completedAt: string | null;
  createdAt: string;
  updatedAt: string;

  // Derived on read
  domain: KnowledgeDomain | null;
  pillarKey: PillarKey | null;
  openComments: number;
  freshness: FreshnessResult;
  overdue: boolean;
  daysUntilDue: number | null;
}

export const WORK_SORTS = [
  'value',
  'severity',
  'due',
  'recent',
  'effort',
] as const;

export type WorkSort = (typeof WORK_SORTS)[number];

export const WORK_SORT_LABEL: Record<WorkSort, string> = {
  value: 'Biggest value impact first',
  severity: 'Most serious first',
  due: 'Soonest due date first',
  recent: 'Most recently changed first',
  effort: 'Quickest first',
};

export const WORK_VIEWS = ['list', 'board'] as const;
export type WorkView = (typeof WORK_VIEWS)[number];

export interface WorkFilters {
  type: WorkItemType | 'all';
  severity: number | 'all';
  owner: string | 'all' | 'unassigned';
  horizon: WorkItemHorizon | 'all';
  status: WorkItemStatus | 'all' | 'open_only';
  sort: WorkSort;
  view: WorkView;
}

export const DEFAULT_WORK_FILTERS: WorkFilters = {
  type: 'all',
  severity: 'all',
  owner: 'all',
  horizon: 'all',
  status: 'open_only',
  sort: 'value',
  view: 'list',
};

export interface WorkSummary {
  total: number;
  open: number;
  inProgress: number;
  blocked: number;
  done: number;
  dismissed: number;
  overdue: number;
  /** Sum of `score_lift` across everything still to do. */
  scoreLiftAvailable: number | null;
  impactLowAvailable: number | null;
  impactHighAvailable: number | null;
  /** Sum of `score_lift` across everything already completed. */
  scoreLiftBanked: number | null;
  byType: Record<WorkItemType, number>;
  byHorizon: Record<WorkItemHorizon, number>;
}
