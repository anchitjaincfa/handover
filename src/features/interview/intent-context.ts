import 'server-only';

import {
  selectNextIntent,
  type NextIntent,
  type NextIntentInput,
  type OpenConflictCandidate,
  type QuestionLedgerEntry,
  type RequirementCandidate,
} from '@/features/interview/next-intent';
import {
  DOMAIN_META,
  INTERVIEW_CAPS,
  SCRIPTED_QUESTIONS,
  topicKeyForIntent,
} from '@/features/interview/constants';
import { scriptQuestion } from '@/features/interview/scripted';
import type { SessionContext } from '@/features/interview/session-repository';
import { buildRequirementViews } from '@/features/interview/session-repository';
import type {
  RequirementView,
  SelectedIntent,
} from '@/features/interview/types';

/**
 * Turn the loaded session into the frozen selector's input.
 *
 * Every requirement is tracked against the primary business entity. The
 * seeded `entity_type` names the subject of the requirement's primary fact
 * (`customer`, `person`, `process`), but the requirement itself is always a
 * business-level obligation — "we have a customer roster" — so there are 88
 * requirement states per organization, not 88 per entity.
 */
export function buildNextIntentInput(
  context: SessionContext,
  businessEntityId: string,
  requirements: RequirementView[],
): NextIntentInput {
  const metadata = context.session.metadata;

  const candidates: RequirementCandidate[] = requirements.map(
    (requirement) => ({
      id: requirement.id,
      intentKey: requirement.intentKey,
      arc: requirement.arc,
      domain: requirement.domain,
      topicKey: topicKeyForIntent(requirement.intentKey),
      entityId: businessEntityId,
      importance: requirement.importance,
      minimumEvidenceGrade: requirement.minimumEvidenceGrade,
      questionPrompt:
        SCRIPTED_QUESTIONS[requirement.intentKey] ?? requirement.label,
      state: requirement.state,
      coverage: requirement.coverage,
      bestEvidenceGrade: requirement.bestEvidenceGrade,
    }),
  );

  const ledger: QuestionLedgerEntry[] = [...context.ledger.entries()].map(
    ([intentKey, entry]) => ({
      intentKey,
      timesAsked: entry.timesAsked,
      answered: entry.answered,
    }),
  );

  const openConflicts: OpenConflictCandidate[] = context.conflicts.map(
    (conflict) => ({
      id: conflict.id,
      entityId: conflict.entityId,
      factKey: conflict.factLabel,
      currentValue: conflict.currentValue,
      proposedValue: conflict.proposedValue,
      createdAt: conflict.createdAt,
      attempts:
        context.ledger.get(`conflict.resolve.${conflict.id}`)?.timesAsked ?? 0,
    }),
  );

  return {
    turnCount: context.session.turnCount,
    currentArc: context.session.arc,
    currentDomain: metadata.currentDomain,
    turnsInCurrentDomain: metadata.turnsInCurrentDomain,
    lastIntentKey: metadata.lastIntentKey,
    offeredDomainSwitchAtTurn: metadata.offeredDomainSwitchAtTurn,
    requirements: candidates,
    ledger,
    openConflicts,
    probesByTopic: metadata.probesByTopic,
    domainTurnCounts: metadata.domainTurnCounts,
  };
}

export interface SelectionOptions {
  /** Force this intent instead of running the selector (lost-question recovery). */
  forceIntentKey?: string | null;
  /** Bridge clause from the previous answer. */
  acknowledgement?: string | null;
}

/**
 * Pick the next question deterministically, then phrase it deterministically.
 * The model is never consulted here — it only rewords `text` afterwards.
 */
export function selectAndScript(
  context: SessionContext,
  businessEntityId: string,
  options: SelectionOptions = {},
): SelectedIntent {
  const requirements = buildRequirementViews(context);
  const input = buildNextIntentInput(context, businessEntityId, requirements);

  let intent: NextIntent | null = null;

  if (options.forceIntentKey) {
    intent = rebuildIntent(context, input, options.forceIntentKey);
  }

  if (!intent) intent = selectNextIntent(input);

  // `er_question_ledger.times_asked` is capped at 2 in SQL, and the offer to
  // change subject shares one intent key for the whole session. Once it has
  // been made twice, force the selector past it by zeroing the clock that
  // triggers it — otherwise `er_append_assistant_question` would start
  // rejecting the question and the sitting would stall.
  if (
    intent.kind === 'offer_domain_switch' &&
    (context.ledger.get('control.offer_domain_switch')?.timesAsked ?? 0) >=
      INTERVIEW_CAPS.maxAsksPerIntent
  ) {
    intent = selectNextIntent({ ...input, turnsInCurrentDomain: 0 });
  }

  return scriptSelected(context, intent, options.acknowledgement ?? null);
}

/**
 * Reconstruct a previously selected intent from its key. Used when a turn
 * committed a `next_intent_key` but the question was never delivered.
 */
function rebuildIntent(
  context: SessionContext,
  input: NextIntentInput,
  intentKey: string,
): NextIntent | null {
  if (
    intentKey === 'control.complete' ||
    intentKey === 'control.offer_domain_switch'
  ) {
    // Control intents carry a reason and a suggested domain that must stay
    // accurate, so they are re-derived rather than reconstructed. Keep the
    // result only if it still agrees with the committed key — otherwise the
    // world moved on and a fresh selection is the honest answer.
    const fresh = selectNextIntent(input);
    return fresh.intentKey === intentKey ? fresh : null;
  }

  if (intentKey.startsWith('conflict.resolve.')) {
    const conflictId = intentKey.slice('conflict.resolve.'.length);
    const conflict = context.conflicts.find((entry) => entry.id === conflictId);

    if (!conflict) return null;

    return {
      kind: 'conflict',
      intentKey,
      conflictId,
      entityId: conflict.entityId,
      prompt: `Resolve the conflicting value for ${conflict.factKey}.`,
    };
  }

  const candidate = input.requirements.find(
    (requirement) => requirement.intentKey === intentKey,
  );

  if (!candidate) return null;

  return {
    kind: 'requirement',
    intentKey: candidate.intentKey,
    requirementId: candidate.id,
    entityId: candidate.entityId,
    arc: candidate.arc,
    domain: candidate.domain,
    prompt: candidate.questionPrompt,
  };
}

export function scriptSelected(
  context: SessionContext,
  intent: NextIntent,
  acknowledgement: string | null,
): SelectedIntent {
  const metadata = context.session.metadata;

  const domain =
    intent.kind === 'requirement'
      ? intent.domain
      : intent.kind === 'offer_domain_switch'
        ? intent.fromDomain
        : null;

  const requirement =
    intent.kind === 'requirement'
      ? context.taxonomy.byIntentKey.get(intent.intentKey)
      : undefined;

  const conflictDetail =
    intent.kind === 'conflict'
      ? context.conflicts.find((entry) => entry.id === intent.conflictId)
      : undefined;

  const entersNewDomain =
    intent.kind === 'requirement' &&
    (metadata.domainTurnCounts[intent.domain] ?? 0) === 0;

  const text = scriptQuestion(intent, {
    entersNewDomain,
    openerIndex: metadata.sittings % 2 === 0 ? 1 : 0,
    requirementLabel: requirement?.label ?? null,
    acknowledgement,
    conflict: conflictDetail
      ? {
          entityName: conflictDetail.entityName,
          factLabel: conflictDetail.factLabel,
          currentDisplay: conflictDetail.currentDisplay,
          proposedDisplay: conflictDetail.proposedDisplay,
        }
      : undefined,
  });

  return {
    intent,
    text,
    domain,
    arc:
      intent.kind === 'requirement'
        ? intent.arc
        : domain
          ? (DOMAIN_META[domain]?.arc ?? null)
          : null,
    buyerReason: requirement?.buyerReason ?? null,
    requirementId: requirement?.id ?? null,
  };
}

/**
 * Roll the per-domain and per-topic counters forward after a turn. These feed
 * the breadth bonus, the domain-switch offer and the probe budget on the next
 * pass through the selector.
 */
export function advanceCounters(
  metadata: {
    currentDomain: string | null;
    turnsInCurrentDomain: number;
    domainTurnCounts: Record<string, number>;
    probesByTopic: Record<string, number>;
    lastIntentKey: string | null;
    offeredDomainSwitchAtTurn: number | null;
  },
  input: {
    answeredIntentKey: string;
    answeredDomain: string | null;
    wasProbe: boolean;
    turnCount: number;
    nextIntent: NextIntent;
  },
): void {
  // Answering a domain-switch offer restarts the six-turn clock, whichever way
  // the owner answered it. Without this the selector would keep re-offering:
  // `turnsInCurrentDomain` never falls on its own, and the frozen guard only
  // suppresses a second offer on the SAME turn. The ledger's two-ask cap would
  // then start rejecting the question outright.
  if (input.answeredIntentKey === 'control.offer_domain_switch') {
    metadata.turnsInCurrentDomain = 0;
    metadata.offeredDomainSwitchAtTurn = input.turnCount;
    metadata.lastIntentKey = input.answeredIntentKey;
    return;
  }

  if (input.answeredDomain) {
    metadata.domainTurnCounts[input.answeredDomain] =
      (metadata.domainTurnCounts[input.answeredDomain] ?? 0) + 1;

    if (metadata.currentDomain === input.answeredDomain) {
      metadata.turnsInCurrentDomain += 1;
    } else {
      metadata.currentDomain = input.answeredDomain;
      metadata.turnsInCurrentDomain = 1;
    }
  }

  if (input.wasProbe) {
    const topic = topicKeyForIntent(input.answeredIntentKey);
    metadata.probesByTopic[topic] = (metadata.probesByTopic[topic] ?? 0) + 1;
  }

  metadata.lastIntentKey = input.answeredIntentKey;

  if (input.nextIntent.kind === 'offer_domain_switch') {
    metadata.offeredDomainSwitchAtTurn = input.turnCount;
  }
}
