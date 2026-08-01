import { z } from 'zod';

import {
  EVIDENCE_GRADE,
  OBSERVATION_STATUS,
  REQUIREMENT_STATE,
} from '@/contracts/domain';
import {
  SCORE_ELIGIBLE_FACT_KEYS,
  type FactValue,
} from '@/contracts/facts';

// Integration deviation from the frozen spec: the explicit cast below is
// required to compile. `FactValue`'s object branch is
// `{ readonly [key: string]: JsonValue }` and its array branch is
// `readonly JsonValue[]`; Zod infers the mutable `Record<string, FactValue>` /
// `FactValue[]`, which are not mutually assignable through the recursive
// `z.lazy` self-reference. The runtime schema is unchanged.
export const factValueSchema: z.ZodType<FactValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
    z.array(factValueSchema),
    z.record(z.string(), factValueSchema),
  ]),
) as z.ZodType<FactValue>;

const evidenceGradeSchema = z.enum(
  Object.values(EVIDENCE_GRADE),
);

const entityReferenceSchema = z.object({
  entityId: z.uuid().nullable(),
  externalKey: z.string().min(1).max(160).nullable(),
  entityType: z.enum([
    'business',
    'person',
    'customer',
    'vendor',
    'referrer',
    'advisor',
    'process',
    'system',
    'asset',
    'location',
    'contract',
    'initiative',
  ]),
  displayName: z.string().min(1).max(200),
}).refine(
  (value) => value.entityId !== null || value.externalKey !== null,
  'An existing entityId or stable externalKey is required',
);

export const interviewExtractionSchema = z.object({
  answerQuality: z.object({
    responsive: z.boolean(),
    uncertaintyExpressed: z.boolean(),
    followUpRecommended: z.boolean(),
    notes: z.string().max(500).nullable(),
  }),

  observations: z.array(
    z.object({
      entity: entityReferenceSchema,
      factKey: z.enum(SCORE_ELIGIBLE_FACT_KEYS).nullable(),
      freeformKey: z
        .string()
        .regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/)
        .nullable(),
      value: factValueSchema,
      confidence: z.number().min(0).max(1),
      evidenceGrade: evidenceGradeSchema,
      status: z.enum(Object.values(OBSERVATION_STATUS)),
      exactQuote: z.string().min(1).max(1_500),
      asOfDate: z.iso.date().nullable(),
    }).refine(
      (value) =>
        (value.factKey === null) !==
        (value.freeformKey === null),
      'Exactly one of factKey or freeformKey is required',
    ),
  ).max(30),

  canonicalFactProposals: z.array(
    z.object({
      entity: entityReferenceSchema,
      factKey: z.enum(SCORE_ELIGIBLE_FACT_KEYS),
      value: factValueSchema,
      confidence: z.number().min(0).max(1),
      evidenceGrade: evidenceGradeSchema,
      exactQuote: z.string().min(1).max(1_500),
      asOfDate: z.iso.date().nullable(),
      disposition: z.enum([
        'upsert_if_uncontested',
        'create_conflict',
        'do_not_promote',
      ]),
      currentFactId: z.uuid().nullable(),
      currentValue: factValueSchema.optional(),
      conflictReason: z.string().max(500).nullable(),
    }),
  ).max(20),

  requirementUpdates: z.array(
    z.object({
      intentKey: z
        .string()
        .regex(/^[a-z][a-z0-9_.-]+$/),
      entity: entityReferenceSchema,
      state: z.enum(Object.values(REQUIREMENT_STATE)),
      coverage: z.number().min(0).max(1),
      bestEvidenceGrade: evidenceGradeSchema.nullable(),
      notes: z.string().max(500).nullable(),
    }),
  ).max(20),

  redactions: z.array(
    z.object({
      category: z.enum([
        'password',
        'api_key',
        'access_token',
        'private_key',
        'security_code',
        'recovery_phrase',
        'bank_credential',
        'other_secret',
      ]),
      exactSensitiveText: z.string().min(1).max(500),
      replacement: z.literal('[REDACTED CREDENTIAL]'),
    }),
  ).max(20),

  suggestedFreeformNotes: z.array(
    z.object({
      entity: entityReferenceSchema,
      key: z
        .string()
        .regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/),
      value: factValueSchema,
      exactQuote: z.string().min(1).max(1_500),
    }),
  ).max(20),
}).strict();

export type InterviewExtraction = z.infer<
  typeof interviewExtractionSchema
>;
