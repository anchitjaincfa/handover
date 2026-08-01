/**
 * Deterministic, owner-facing phrasing for every intent the selector can
 * produce.
 *
 * This is the complete `AI_ENABLED=false` interview. It is also the text the
 * model is asked to reword when the model IS on, which is what keeps a phrased
 * question from drifting off the selected intent.
 */

import {
  DOMAIN_META,
  SCRIPTED_QUESTIONS,
  domainLabel,
} from '@/features/interview/constants';
import type { NextIntent } from '@/features/interview/next-intent';
import { truncate } from '@/lib/format';

export interface ScriptContext {
  /** True the first time the interview enters this domain. */
  entersNewDomain: boolean;
  /** Alternates the two opening questions across sittings. */
  openerIndex: 0 | 1;
  /** Fallback label from `er_coverage_requirement`, in case a key is new. */
  requirementLabel?: string | null;
  conflict?: {
    entityName: string;
    factLabel: string;
    currentDisplay: string;
    proposedDisplay: string;
  };
  /** Free-text bridge from the previous answer. Kept to one short clause. */
  acknowledgement?: string | null;
}

const OPENER_LEAD_IN: Readonly<Record<string, string>> = {
  owner_dependency:
    'Let’s start with your week.',
  customers: 'Now let’s talk about your customers.',
  revenue_model: 'Let’s talk about what you sell.',
  people: 'Let’s talk about your crew.',
  operations: 'Let’s walk through how the work gets done.',
  financials: 'Now the numbers.',
  suppliers: 'Let’s talk about who you buy from.',
  systems: 'Let’s go through the software and accounts.',
  assets: 'Let’s cover the equipment and the building.',
  legal: 'Now the paperwork side.',
  seasonality: 'Let’s look at the shape of your year.',
  sales_marketing: 'Let’s talk about where work comes from.',
  risks: 'Now the part nobody enjoys.',
  transition: 'Last stretch. Let’s talk about you.',
};

function requirementQuestion(
  intentKey: string,
  fallbackLabel?: string | null,
): string {
  const scripted = SCRIPTED_QUESTIONS[intentKey];
  if (scripted) return scripted;

  if (fallbackLabel && fallbackLabel.trim().length > 0) {
    return `Tell me about this: ${fallbackLabel.trim().replace(/\.$/, '')}.`;
  }

  return 'Tell me a bit more about that.';
}

/**
 * The exact words shown to the owner. Never contains jargon the taxonomy
 * forbids, never asks for a credential, and always ends in one question.
 */
export function scriptQuestion(
  intent: NextIntent,
  context: ScriptContext,
): string {
  const acknowledgement = context.acknowledgement?.trim();
  const prefix = acknowledgement ? `${acknowledgement} ` : '';

  switch (intent.kind) {
    case 'requirement': {
      const question = requirementQuestion(
        intent.intentKey,
        context.requirementLabel,
      );

      if (context.entersNewDomain) {
        const meta = DOMAIN_META[intent.domain];
        const lead = OPENER_LEAD_IN[intent.domain] ?? '';
        const opener = meta?.openers[context.openerIndex];

        // The opener carries the domain change; the requirement question
        // follows only if the opener does not already cover it.
        if (opener && opener !== question) {
          return `${prefix}${lead} ${opener}`.trim();
        }

        return `${prefix}${lead} ${question}`.trim();
      }

      return `${prefix}${question}`.trim();
    }

    case 'conflict': {
      const detail = context.conflict;

      if (!detail) {
        return `${prefix}I have two different answers on file for the same thing. Which one is right as of today?`.trim();
      }

      return [
        prefix,
        `Earlier I recorded ${detail.factLabel.toLowerCase()} for ${detail.entityName} as ${detail.currentDisplay}.`,
        `Just now it came out as ${detail.proposedDisplay}.`,
        'Which one is right as of today? Or are those two different dates or two different things?',
      ]
        .filter(Boolean)
        .join(' ')
        .trim();
    }

    case 'offer_domain_switch': {
      const from = domainLabel(intent.fromDomain).toLowerCase();
      const to = domainLabel(intent.suggestedDomain).toLowerCase();

      return `${prefix}We have covered a good stretch on ${from}. Would you rather move on to ${to} for a while, or keep going here? Either is fine.`.trim();
    }

    case 'complete': {
      switch (intent.reason) {
        case 'turn_cap':
          return 'That is a solid sitting. We have hit the limit for one session, so I will save everything here. When you are ready, start a new sitting and we will pick up where we left off.';
        case 'coverage_complete':
          return 'That is everything I needed for this pass. Nice work — a lot of what was in your head is now written down. Let’s look at what we captured.';
        case 'probe_budget_exhausted':
        default:
          return 'We have gone as far as we usefully can today. A few things are still open, and I have written them down rather than pushing you on them. Let’s look at where things stand.';
      }
    }
  }
}

/**
 * One short clause summarising the owner's last answer, used as the bridge
 * into the next question. Never restates a number, so it cannot invent one.
 */
export function acknowledgeAnswer(answer: string): string | null {
  const trimmed = answer.trim();

  if (trimmed.length === 0) return null;
  if (/^(i don'?t know|not sure|no idea|dunno)\b/i.test(trimmed)) {
    return 'Understood — I have noted that as something to come back to.';
  }
  if (trimmed.length < 25) return 'Got it.';

  return 'Thanks.';
}

/** A trimmed version of the previous answer, handed to the phrasing model. */
export function previousAnswerSummary(answer: string | null): string | null {
  if (!answer) return null;
  return truncate(answer.replace(/\s+/g, ' ').trim(), 400);
}

const UNKNOWN_PATTERNS: readonly RegExp[] = [
  /\bi (?:really )?(?:don'?t|do not) know\b/i,
  /\bno idea\b/i,
  /\bnot sure\b/i,
  /\bcouldn'?t (?:tell|say)\b/i,
  /\bi'?d have to (?:look|check|ask)\b/i,
  /\bnobody (?:tracks|knows)\b/i,
];

/** True when the answer is an honest "I don't know". Recorded, never nagged. */
export function isUnknownAnswer(answer: string): boolean {
  const trimmed = answer.trim();
  if (trimmed.length === 0) return true;

  return UNKNOWN_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * A thin answer is eligible for one probe. Two sentences of substance is
 * enough to move on; the probe budget in the selector caps this at two.
 */
export function isWeakAnswer(answer: string): boolean {
  const trimmed = answer.trim();
  if (isUnknownAnswer(trimmed)) return false;

  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const hasFigure = /\d/.test(trimmed);

  return words < 12 && !hasFigure;
}
