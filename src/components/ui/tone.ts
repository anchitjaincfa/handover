import type { EvidenceGrade } from '@/contracts/domain';

/**
 * The product's one semantic colour vocabulary. Everything visual — badges,
 * alerts, dials, bars, charts — maps onto these five tones, so a green never
 * means two different things on two different screens.
 */
export const TONES = [
  'neutral',
  'positive',
  'caution',
  'critical',
  'info',
] as const;

export type Tone = (typeof TONES)[number];

/** Soft filled chip: tinted ground, darker ink, hairline edge. */
export const TONE_SOFT: Record<Tone, string> = {
  neutral: 'bg-neutral-soft text-neutral-ink border-line',
  positive: 'bg-accent-soft text-accent-ink border-accent/25',
  caution: 'bg-caution-soft text-caution-ink border-caution/25',
  critical: 'bg-critical-soft text-critical-ink border-critical/25',
  info: 'bg-info-soft text-info-ink border-info/25',
};

/** Text-only tone, for inline emphasis inside prose. */
export const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-ink-muted',
  positive: 'text-accent',
  caution: 'text-caution',
  critical: 'text-critical',
  info: 'text-info',
};

/** Solid fill, used sparingly: primary buttons and filled meters. */
export const TONE_SOLID: Record<Tone, string> = {
  neutral: 'bg-ink text-ink-inverse',
  positive: 'bg-accent text-ink-inverse',
  caution: 'bg-caution text-ink-inverse',
  critical: 'bg-critical text-ink-inverse',
  info: 'bg-info text-ink-inverse',
};

/** Background-only fill for meters and chart marks. */
export const TONE_FILL: Record<Tone, string> = {
  neutral: 'bg-line-strong',
  positive: 'bg-accent',
  caution: 'bg-caution',
  critical: 'bg-critical',
  info: 'bg-info',
};

/** The CSS custom property behind each tone, for inline SVG `fill`/`stroke`. */
export const TONE_VAR: Record<Tone, string> = {
  neutral: 'var(--line-strong)',
  positive: 'var(--accent)',
  caution: 'var(--caution)',
  critical: 'var(--critical)',
  info: 'var(--info)',
};

/** Ordered categorical ramp for charts. Never rainbow, never random. */
export const VIZ_SERIES_VARS = [
  'var(--viz-1)',
  'var(--viz-2)',
  'var(--viz-3)',
  'var(--viz-4)',
  'var(--viz-5)',
  'var(--viz-6)',
] as const;

export function vizColor(index: number): string {
  return VIZ_SERIES_VARS[index % VIZ_SERIES_VARS.length];
}

// ---------------------------------------------------------------------------
// Score → tone / grade
// ---------------------------------------------------------------------------

/**
 * A 0–100 readiness figure to a tone. The thresholds are deliberately harsh:
 * this product exists to tell owners the truth early.
 */
export function scoreTone(score: number | null | undefined): Tone {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return 'neutral';
  }

  if (score >= 75) return 'positive';
  if (score >= 55) return 'info';
  if (score >= 35) return 'caution';

  return 'critical';
}

export type ScoreGrade = 'A' | 'B' | 'C' | 'D' | 'F';

export function scoreGrade(
  score: number | null | undefined,
): ScoreGrade | null {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return null;
  }

  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 55) return 'C';
  if (score >= 40) return 'D';

  return 'F';
}

/** Plain-language reading of the score, written for the owner, not an analyst. */
export function scoreLabel(score: number | null | undefined): string {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return 'Not yet scored';
  }

  if (score >= 85) return 'Sale ready';
  if (score >= 70) return 'Close to ready';
  if (score >= 55) return 'Work to do';
  if (score >= 40) return 'Significant work to do';

  return 'Not ready to sell';
}

// ---------------------------------------------------------------------------
// Evidence grades
// ---------------------------------------------------------------------------

export const EVIDENCE_GRADE_LABEL: Record<EvidenceGrade, string> = {
  owner_stated: 'Owner stated',
  collaborator_stated: 'Confirmed by staff',
  document_supported: 'Document supported',
  third_party_verified: 'Third-party verified',
};

export const EVIDENCE_GRADE_DESCRIPTION: Record<EvidenceGrade, string> = {
  owner_stated:
    'You told us. A buyer will want something behind it before they rely on it.',
  collaborator_stated:
    'Someone else in the business confirmed it independently of you.',
  document_supported:
    'A document you uploaded supports this figure.',
  third_party_verified:
    'An outside party — your CPA, a lender, an insurer, a filing — supports it.',
};

/** Rank order, weakest to strongest. Matches EVIDENCE_GRADE_WEIGHT. */
export const EVIDENCE_GRADE_ORDER: readonly EvidenceGrade[] = [
  'owner_stated',
  'collaborator_stated',
  'document_supported',
  'third_party_verified',
];
