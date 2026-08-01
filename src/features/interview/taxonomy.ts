import 'server-only';

import { cache } from 'react';

import type { EvidenceGrade, InterviewArc } from '@/contracts/domain';
import type { Json } from '@/contracts/database';
import { SCORE_ELIGIBLE_FACT_KEYS } from '@/contracts/facts';
import type { FactValue } from '@/contracts/facts';
import {
  formatDate,
  formatMoney,
  formatNumber,
  formatPct,
  humanizeKey,
} from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

/**
 * The 55 keys extraction is allowed to emit as canonical facts. Everything
 * else in the 271-key taxonomy is a free-form observation and is
 * score-ineligible by construction.
 */
export const SCORE_INPUT_FACT_KEYS: ReadonlySet<string> = new Set(
  SCORE_ELIGIBLE_FACT_KEYS,
);

export interface FactDefinitionRow {
  id: string;
  key: string;
  domain: string;
  label: string;
  dataType: string;
  unit: string | null;
  scoreEligible: boolean;
  sensitivity: string;
  subjectEntityKind: string | null;
  buyerReason: string | null;
}

export interface CoverageRequirementRow {
  id: string;
  intentKey: string;
  arc: InterviewArc;
  domain: string;
  label: string;
  entityType: string;
  importance: 1 | 2 | 3 | 4 | 5;
  minimumEvidenceGrade: EvidenceGrade;
  questionPrompt: string;
  buyerReason: string | null;
  requiredFactKeys: string[];
  applicabilityRule: { kind: string; expression?: string };
}

export interface TaxonomyCatalog {
  factDefinitions: FactDefinitionRow[];
  byFactKey: Map<string, FactDefinitionRow>;
  byFactId: Map<string, FactDefinitionRow>;
  requirements: CoverageRequirementRow[];
  byIntentKey: Map<string, CoverageRequirementRow>;
}

function clampImportance(value: number): 1 | 2 | 3 | 4 | 5 {
  const rounded = Math.min(5, Math.max(1, Math.round(value)));
  return rounded as 1 | 2 | 3 | 4 | 5;
}

const EVIDENCE_GRADES: ReadonlySet<string> = new Set([
  'owner_stated',
  'collaborator_stated',
  'document_supported',
  'third_party_verified',
]);

function asEvidenceGrade(value: string | null): EvidenceGrade {
  return EVIDENCE_GRADES.has(value ?? '')
    ? (value as EvidenceGrade)
    : 'owner_stated';
}

const ARCS: ReadonlySet<string> = new Set([
  'transferability',
  'diligence',
  'transaction',
]);

function asArc(value: string): InterviewArc {
  return ARCS.has(value) ? (value as InterviewArc) : 'transferability';
}

/** `er_coverage_requirement.applicability_rule` is `jsonb`, so it arrives as `Json`. */
function asApplicabilityRule(value: Json): {
  kind?: string;
  expression?: string;
} {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  const kind = value.kind;
  const expression = value.expression;

  return {
    kind: typeof kind === 'string' ? kind : undefined,
    expression: typeof expression === 'string' ? expression : undefined,
  };
}

/**
 * `er_fact_definition` and `er_coverage_requirement` are global reference data
 * (`using (true)` select policies) and change only with a migration, so one
 * read per request is enough.
 */
export const loadTaxonomy = cache(async (): Promise<TaxonomyCatalog> => {
  const supabase = await createClient();

  const [definitionsResult, requirementsResult] = await Promise.all([
    supabase
      .from('er_fact_definition')
      .select(
        'id,key,domain,label,data_type,unit,score_eligible,sensitivity,subject_entity_kind,buyer_reason',
      )
      .eq('active', true)
      .limit(600),
    supabase
      .from('er_coverage_requirement')
      .select(
        'id,intent_key,arc,domain,label,entity_type,importance,minimum_evidence_grade,question_prompt,buyer_reason,required_fact_keys,applicability_rule',
      )
      .eq('active', true)
      .limit(300),
  ]);

  if (definitionsResult.error) throw new Error(definitionsResult.error.message);
  if (requirementsResult.error) {
    throw new Error(requirementsResult.error.message);
  }

  const definitions = definitionsResult.data ?? [];
  const requirements = requirementsResult.data ?? [];

  const factDefinitions: FactDefinitionRow[] = definitions.map((row) => ({
    id: row.id,
    key: row.key,
    domain: row.domain,
    label: row.label,
    dataType: row.data_type,
    unit: row.unit,
    scoreEligible: row.score_eligible,
    sensitivity: row.sensitivity,
    subjectEntityKind: row.subject_entity_kind ?? null,
    buyerReason: row.buyer_reason ?? null,
  }));

  const requirementRows: CoverageRequirementRow[] = requirements.map((row) => {
    const applicabilityRule = asApplicabilityRule(row.applicability_rule);

    return {
      id: row.id,
      intentKey: row.intent_key,
      arc: asArc(row.arc),
      domain: row.domain,
      label: row.label ?? row.question_prompt,
      entityType: row.entity_type,
      importance: clampImportance(row.importance),
      minimumEvidenceGrade: asEvidenceGrade(row.minimum_evidence_grade),
      questionPrompt: row.question_prompt,
      buyerReason: row.buyer_reason ?? null,
      requiredFactKeys: row.required_fact_keys ?? [],
      applicabilityRule: {
        kind: applicabilityRule.kind ?? 'always',
        expression: applicabilityRule.expression,
      },
    };
  });

  return {
    factDefinitions,
    byFactKey: new Map(factDefinitions.map((row) => [row.key, row])),
    byFactId: new Map(factDefinitions.map((row) => [row.id, row])),
    requirements: requirementRows,
    byIntentKey: new Map(requirementRows.map((row) => [row.intentKey, row])),
  };
});

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

/**
 * Render one canonical fact value for the "captured this session" list.
 * Formatting only — no arithmetic, no derived figures.
 */
export function displayFactValue(
  value: FactValue,
  definition?: Pick<FactDefinitionRow, 'dataType' | 'unit' | 'label'>,
): string {
  if (value === null || value === undefined) return 'Not established';

  if (typeof value === 'boolean') return value ? 'Yes' : 'No';

  if (Array.isArray(value)) {
    if (value.length === 0) return 'None recorded';
    return value
      .map((entry) =>
        typeof entry === 'object' && entry !== null
          ? JSON.stringify(entry)
          : String(entry),
      )
      .join(', ');
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return 'None recorded';
    return entries.map(([key, nested]) => `${key}: ${nested}`).join(', ');
  }

  if (typeof value === 'number') {
    switch (definition?.dataType) {
      case 'money':
        return formatMoney(value);
      case 'percentage':
        return formatPct(value);
      default:
        return definition?.unit
          ? `${formatNumber(value, { decimals: value % 1 === 0 ? 0 : 1 })} ${definition.unit}`
          : formatNumber(value, { decimals: value % 1 === 0 ? 0 : 1 });
    }
  }

  if (definition?.dataType === 'date') return formatDate(value);

  return value;
}

export function factLabel(
  key: string,
  definition?: Pick<FactDefinitionRow, 'label'>,
): string {
  return definition?.label ?? humanizeKey(key);
}
