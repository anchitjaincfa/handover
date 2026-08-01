/**
 * Work — the one to-do abstraction behind gaps, clean-ups, document requests,
 * conflicts, refreshes and objection fixes. Everything is a row in
 * `er_work_item`; there is no second table and no second screen.
 *
 * Score lift and dollar impact are READ from Agent D's projections and from
 * the columns those projections write. Nothing in this feature calculates a
 * business metric.
 */

export {
  DEFAULT_WORK_FILTERS,
  WORK_SORTS,
  WORK_SORT_LABEL,
  WORK_VIEWS,
  type WorkFilters,
  type WorkItemRecord,
  type WorkSort,
  type WorkSummary,
  type WorkView,
} from './types';

export {
  BOARD_COLUMNS,
  DOMAIN_TO_PILLAR,
  EFFORT_LABEL,
  HORIZON_LABEL,
  HORIZON_ORDER,
  PILLAR_LABEL,
  SEVERITY_LABEL,
  SEVERITY_TONE,
  WORK_STATUS_LABEL,
  WORK_STATUS_TONE,
  WORK_TYPE_BLURB,
  WORK_TYPE_DONE_MEANS,
  WORK_TYPE_LABEL,
  WORK_TYPE_TONE,
  parseDescription,
  pillarWeightSentence,
  severityLabel,
  severityTone,
  type ParsedDescription,
} from './copy';

export {
  DATA_ROOM_BY_KEY,
  DATA_ROOM_BY_TYPE,
  DATA_ROOM_CATALOG,
  DATA_ROOM_SECTIONS,
  DATA_ROOM_SECTION_LABEL,
  DOCUMENT_STATUSES,
  DOCUMENT_STATUS_LABEL,
  DOCUMENT_STATUS_TONE,
  isDocumentStatus,
  type DataRoomCatalogItem,
  type DataRoomSection,
  type DocumentStatus,
} from './data-room-catalog';

export {
  loadDataRoom,
  loadGapRegister,
  loadScoreTrajectory,
  loadWorkBoard,
  loadWorkItem,
  parseWorkFilters,
  workFiltersToQuery,
  type DataRoomBoard,
  type DataRoomRow,
  type DollarScenario,
  type EvidenceLine,
  type GapRegister,
  type GapRegisterRow,
  type ScoreTrajectory,
  type TrajectoryPoint,
  type WorkBoardData,
  type WorkItemDetail,
} from './queries';

export {
  bulkUpdateWorkItems,
  createWorkItem,
  saveDataRoomRow,
  trackGapAsWorkItem,
  updateWorkItem,
} from './actions';

export {
  IDLE_WORK_RESULT,
  type WorkActionResult,
} from './action-state';

export { ScoreTrajectoryCard, WorkSummaryStats } from './work-summary';
export { WorkToolbar } from './work-toolbar';
export { WorkList, type WorkListProps } from './work-list';
export { WorkBoard } from './work-board';
export { WorkItemDetailView } from './work-item-detail';
export { GapRegisterView } from './gap-register';
export { DataRoomView } from './data-room-view';
export { DataRoomTableRow } from './data-room-row';
export { ActionPlan } from './action-plan';
export { CreateWorkItemForm } from './create-work-item-form';
