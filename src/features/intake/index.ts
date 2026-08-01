/**
 * The business profile wizard.
 *
 * Six steps that turn what an owner already knows into canonical facts. Import
 * from `@/features/intake`.
 *
 * Three things govern everything in here:
 *   1. **Only taxonomy keys.** Every question maps to a `fact_key` that exists
 *      in `docs/taxonomy.md`. The handful of useful answers with no key
 *      (industry, years personally owned) are entity attributes, not facts.
 *   2. **`er_commit_turn` is the only writer.** Since migration 0005 it
 *      accepts `period_key` for the three-year revenue series and
 *      `is_unknown` + `unknown_reason` for a declared unknown.
 *   3. **"I don't know" never blocks.** It is stored as an answer with a
 *      reason and reported as a gap, and it is never counted as coverage.
 *
 * Money is dollars. Percentages are 0–100.
 */

export {
  INTAKE_FACT_KEYS,
  INTAKE_REQUIREMENT_KEYS,
  INTAKE_STEPS,
  INTAKE_STEP_IDS,
  INTAKE_SUBJECT,
  REVENUE_YEARS,
  findStep,
  stepIndex,
  type IntakeField,
  type IntakeFieldKind,
  type IntakeStep,
  type IntakeSubject,
} from './steps';

export {
  DEFAULT_UNKNOWN_REASON,
  parseStepForm,
  stepIdSchema,
} from './schemas';

export {
  coverageForStep,
  loadCoverage,
  loadIntakeState,
  resumeStep,
} from './queries';

export { saveIntakeStepAction } from './actions';

export type {
  CoverageContribution,
  IntakeAnswer,
  IntakeDraft,
  IntakeSaveState,
  IntakeState,
  IntakeStepProgress,
} from './types';

export { CoveragePanel } from './components/coverage-panel';
export { StepForm } from './components/step-form';
export { StepRail, overallProgress } from './components/step-rail';
