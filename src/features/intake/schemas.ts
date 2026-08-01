import { z } from 'zod';

import { INTAKE_STEP_IDS, type IntakeField, type IntakeStep } from './steps';
import type { IntakeAnswer, IntakeDraft } from './types';

/**
 * Turning a submitted wizard step into validated answers.
 *
 * Every value is Zod-checked against the shape its taxonomy key declares, so
 * a bad number never reaches `er_commit_turn` and comes back as
 * "invalid value for fact business.revenue.ttm".
 *
 * Two deliberate leniencies, both because of who is typing:
 *   - money accepts `$1,420,300`, `1420300`, `1,420,300.00`
 *   - a blank field is *not* an error. It means "not answered yet", which is
 *     different from "I don't know" and different from zero.
 */

export const stepIdSchema = z.enum(
  INTAKE_STEP_IDS as [string, ...string[]],
);

/** Why an owner does not know. Free text, kept short. */
export const unknownReasonSchema = z
  .string()
  .trim()
  .max(240, 'Keep that under 240 characters.');

export const DEFAULT_UNKNOWN_REASON = 'The owner does not know this yet.';

const MAX_MONEY = 1_000_000_000_000;

function stripMoney(raw: string): string {
  return raw.replace(/[$,\s]/g, '');
}

/**
 * A number typed by a human.
 *
 * Written as one transform rather than `z.coerce.number()` in a pipe so the
 * message is ours at every step: `z.coerce` reports "expected number, received
 * NaN", which tells an owner nothing about what to do.
 */
function numericField(
  clean: (raw: string) => string,
  notANumber: string,
  validate: (value: number) => string | null,
): z.ZodType<number> {
  return z.string().transform((raw, ctx) => {
    const cleaned = clean(raw);
    const value = Number(cleaned);

    if (cleaned.length === 0 || !Number.isFinite(value)) {
      ctx.addIssue({ code: 'custom', message: notANumber });
      return z.NEVER;
    }

    const problem = validate(value);

    if (problem) {
      ctx.addIssue({ code: 'custom', message: problem });
      return z.NEVER;
    }

    return value;
  });
}

function fieldSchema(field: IntakeField): z.ZodType<string | number> {
  switch (field.kind) {
    case 'money':
      return numericField(
        stripMoney,
        'Enter this as a number, with no letters.',
        (value) => {
          if (value < (field.min ?? -MAX_MONEY)) return 'That amount is too small.';
          if (value > (field.max ?? MAX_MONEY)) return 'That amount is too large.';
          return null;
        },
      );

    case 'percent':
      return numericField(
        (raw) => raw.replace(/[%,\s]/g, ''),
        'Enter a percentage, for example 42.',
        (value) => {
          if (value < (field.min ?? 0)) return 'A percentage cannot be below 0.';
          if (value > (field.max ?? 100)) return 'A percentage cannot be above 100.';
          return null;
        },
      );

    case 'integer':
    case 'year':
      return numericField(
        (raw) => raw.replace(/[,\s]/g, ''),
        'Enter a whole number.',
        (value) => {
          if (!Number.isInteger(value)) {
            return 'Enter a whole number, with no decimal point.';
          }
          if (value < (field.min ?? 0)) {
            return 'That is below the lowest sensible answer.';
          }
          if (value > (field.max ?? Number.MAX_SAFE_INTEGER)) {
            return 'That is higher than we can use.';
          }
          return null;
        },
      );

    case 'enum': {
      const values = (field.options ?? []).map((option) => option.value);

      if (values.length === 0) {
        return z.string().min(1, 'Choose one of the options.');
      }

      return z
        .string()
        .refine(
          (value) => values.includes(value),
          'Choose one of the options.',
        );
    }

    case 'month':
      // `<input type="month">` gives YYYY-MM. Some browsers fall back to a
      // text box, so a full YYYY-MM-DD is accepted too.
      return z
        .string()
        .trim()
        .regex(
          /^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/,
          'Enter a month and a year, like 2027-06.',
        )
        .transform((value) => (value.length === 7 ? `${value}-01` : value));

    case 'text':
    default:
      return z
        .string()
        .trim()
        .min(1, 'Type an answer, or tick "I don’t know".')
        .max(field.max ?? 240, 'That is longer than we can store.');
  }
}

export interface ParsedStep {
  answers: IntakeDraft;
  fieldErrors: Record<string, string>;
  /** Fields the person left completely alone. */
  untouched: string[];
}

/**
 * Read one wizard step out of a `FormData`.
 *
 * Field `x` posts its value as `x` and its "I don't know" tick as
 * `x__unknown`. The tick wins: if it is set we never look at the value, which
 * is what lets someone type half an answer, realise they are guessing, and
 * mark it unknown without clearing the box first.
 */
export function parseStepForm(
  step: IntakeStep,
  formData: FormData,
): ParsedStep {
  const answers: IntakeDraft = {};
  const fieldErrors: Record<string, string> = {};
  const untouched: string[] = [];

  for (const field of step.fields) {
    const unknownTicked = formData.get(`${field.name}__unknown`) !== null;
    const rawValue = formData.get(field.name);
    const raw = typeof rawValue === 'string' ? rawValue : '';

    if (unknownTicked) {
      if (field.allowUnknown === false) {
        fieldErrors[field.name] =
          'This one we do have to have. It is the name every document is written in.';
        continue;
      }

      const reasonRaw = formData.get(`${field.name}__reason`);
      const parsedReason = unknownReasonSchema.safeParse(
        typeof reasonRaw === 'string' ? reasonRaw : '',
      );

      answers[field.name] = {
        kind: 'unknown',
        reason:
          parsedReason.success && parsedReason.data.length > 0
            ? parsedReason.data
            : DEFAULT_UNKNOWN_REASON,
      };
      continue;
    }

    if (raw.trim().length === 0) {
      if (field.hard) {
        fieldErrors[field.name] = 'This one is needed before we can go on.';
        continue;
      }

      untouched.push(field.name);
      continue;
    }

    const parsed = fieldSchema(field).safeParse(raw);

    if (!parsed.success) {
      fieldErrors[field.name] =
        parsed.error.issues[0]?.message ?? 'Check that answer.';
      continue;
    }

    answers[field.name] = { kind: 'value', value: parsed.data };
  }

  return { answers, fieldErrors, untouched };
}

/**
 * The JSON value written to `er_fact.value`, in the shape the fact's
 * `data_type` demands. Money is dollars; percentages are 0–100.
 */
export function factValueFor(
  field: IntakeField,
  answer: Extract<IntakeAnswer, { kind: 'value' }>,
  currentYear: number,
): string | number {
  if (field.name === 'foundedYear' && typeof answer.value === 'number') {
    // `legal.years_in_operation` is years, not a year. Calendar subtraction,
    // not a business metric — nothing in src/projections depends on it.
    return Math.max(0, currentYear - answer.value);
  }

  return answer.value;
}
