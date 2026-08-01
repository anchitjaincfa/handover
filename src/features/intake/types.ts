import type { RequirementState } from '@/contracts/domain';

/**
 * One saved answer.
 *
 * `unknown` is a real state, not the absence of a state. It is written to
 * `er_fact` with `is_unknown = true` and a reason, so the gap register can
 * report "the owner does not know their top-customer share" rather than
 * silently treating it as a question we never asked.
 */
export type IntakeAnswer =
  | { kind: 'value'; value: string | number }
  | { kind: 'unknown'; reason: string };

export type IntakeDraft = Record<string, IntakeAnswer>;

export interface IntakeStepProgress {
  stepId: string;
  /** True once the step has been submitted at least once. */
  visited: boolean;
  /** Answers with a real value. */
  answered: number;
  /** Answers explicitly marked "I don't know". */
  unknown: number;
  /** Questions in the step. */
  total: number;
  /** ISO timestamp of the last save, or null. */
  savedAt: string | null;
}

export interface CoverageContribution {
  intentKey: string;
  label: string;
  importance: number;
  /** Fact keys the requirement needs. */
  requiredKeys: readonly string[];
  /** Of those, how many now have a fact with a real value. */
  known: number;
  /** Of those, how many are recorded as "the owner does not know". */
  declaredUnknown: number;
  /** `known / requiredKeys.length`, 0–1. */
  coverage: number;
  state: RequirementState;
}

export interface IntakeState {
  orgId: string;
  /** The `business` entity id. Created on first save. */
  businessEntityId: string | null;
  /** The owner `person` entity id. Created on first save. */
  ownerEntityId: string | null;
  /** The intake session. Created on first save. */
  sessionId: string | null;
  draft: IntakeDraft;
  progress: Record<string, IntakeStepProgress>;
  /** Requirements intake touches, with live counts read from the database. */
  coverage: CoverageContribution[];
  /** Step to resume on. */
  resumeStepId: string;
  /** True when every step has been submitted. */
  complete: boolean;
}

export interface IntakeSaveState {
  status: 'idle' | 'success' | 'error';
  message: string | null;
  fieldErrors: Record<string, string>;
  /** Step the save applied to, echoed back for the client. */
  stepId: string | null;
}
