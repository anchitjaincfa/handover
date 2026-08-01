/** Choices available when the owner resolves a contradictory answer. */
export type ConflictResolution =
  | 'keep_current'
  | 'accept_proposed'
  | 'dismiss';

export const CONFLICT_RESOLUTION_LABEL: Record<ConflictResolution, string> = {
  keep_current: 'The first answer is right',
  accept_proposed: 'The new answer is right',
  dismiss: 'These are two different things',
};
