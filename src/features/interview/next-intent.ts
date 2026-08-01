import type {
  EvidenceGrade,
  InterviewArc,
  RequirementState,
} from '@/contracts/domain';
import { EVIDENCE_GRADE_WEIGHT } from '@/contracts/facts';

export interface RequirementCandidate {
  id: string;
  intentKey: string;
  arc: InterviewArc;
  domain: string;
  topicKey: string;
  entityId: string;
  importance: 1 | 2 | 3 | 4 | 5;
  minimumEvidenceGrade: EvidenceGrade;
  questionPrompt: string;
  state: RequirementState;
  coverage: number;
  bestEvidenceGrade: EvidenceGrade | null;
}

export interface QuestionLedgerEntry {
  intentKey: string;
  timesAsked: number;
  answered: boolean;
}

export interface OpenConflictCandidate {
  id: string;
  entityId: string;
  factKey: string;
  currentValue: unknown;
  proposedValue: unknown;
  createdAt: string;
  attempts: number;
}

export interface NextIntentInput {
  turnCount: number;
  currentArc: InterviewArc;
  currentDomain: string | null;
  turnsInCurrentDomain: number;
  lastIntentKey: string | null;
  offeredDomainSwitchAtTurn: number | null;
  requirements: RequirementCandidate[];
  ledger: QuestionLedgerEntry[];
  openConflicts: OpenConflictCandidate[];
  probesByTopic: Readonly<Record<string, number>>;
  domainTurnCounts: Readonly<Record<string, number>>;
}

export type NextIntent =
  | {
      kind: 'requirement';
      intentKey: string;
      requirementId: string;
      entityId: string;
      arc: InterviewArc;
      domain: string;
      prompt: string;
    }
  | {
      kind: 'conflict';
      intentKey: string;
      conflictId: string;
      entityId: string;
      prompt: string;
    }
  | {
      kind: 'offer_domain_switch';
      intentKey: 'control.offer_domain_switch';
      fromDomain: string;
      suggestedDomain: string;
      prompt: string;
    }
  | {
      kind: 'complete';
      intentKey: 'control.complete';
      reason: 'turn_cap' | 'coverage_complete' | 'probe_budget_exhausted';
      prompt: string;
    };

interface QueueItem {
  stableKey: string;
  score: number;
  intent: NextIntent;
}

class MaxPriorityQueue {
  private readonly heap: QueueItem[] = [];

  get size(): number {
    return this.heap.length;
  }

  push(item: QueueItem): void {
    this.heap.push(item);
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): QueueItem | undefined {
    if (this.heap.length === 0) return undefined;

    const first = this.heap[0];
    const last = this.heap.pop()!;

    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.bubbleDown(0);
    }

    return first;
  }

  private isHigher(a: QueueItem, b: QueueItem): boolean {
    if (a.score !== b.score) return a.score > b.score;
    return a.stableKey.localeCompare(b.stableKey) < 0;
  }

  private bubbleUp(index: number): void {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (!this.isHigher(this.heap[index], this.heap[parent])) return;
      [this.heap[index], this.heap[parent]] = [
        this.heap[parent],
        this.heap[index],
      ];
      index = parent;
    }
  }

  private bubbleDown(index: number): void {
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let best = index;

      if (
        left < this.heap.length &&
        this.isHigher(this.heap[left], this.heap[best])
      ) {
        best = left;
      }

      if (
        right < this.heap.length &&
        this.isHigher(this.heap[right], this.heap[best])
      ) {
        best = right;
      }

      if (best === index) return;

      [this.heap[index], this.heap[best]] = [
        this.heap[best],
        this.heap[index],
      ];
      index = best;
    }
  }
}

const ARC_ORDER: readonly InterviewArc[] = [
  'transferability',
  'diligence',
  'transaction',
];

const STATE_PRIORITY: Record<RequirementState, number> = {
  disputed: 500,
  missing: 400,
  partial: 250,
  satisfied: 0,
  not_applicable: 0,
};

function evidenceDeficit(candidate: RequirementCandidate): number {
  if (!candidate.bestEvidenceGrade) return 100;

  const actual = EVIDENCE_GRADE_WEIGHT[candidate.bestEvidenceGrade];
  const required =
    EVIDENCE_GRADE_WEIGHT[candidate.minimumEvidenceGrade];

  return Math.max(0, required - actual) * 100;
}

function arcDistance(
  current: InterviewArc,
  candidate: InterviewArc,
): number {
  const currentIndex = ARC_ORDER.indexOf(current);
  const candidateIndex = ARC_ORDER.indexOf(candidate);

  if (candidateIndex >= currentIndex) {
    return candidateIndex - currentIndex;
  }

  return ARC_ORDER.length + candidateIndex - currentIndex;
}

function eligibleRequirements(
  input: NextIntentInput,
): RequirementCandidate[] {
  const ledger = new Map(
    input.ledger.map((entry) => [entry.intentKey, entry]),
  );

  return input.requirements.filter((requirement) => {
    if (
      requirement.state === 'satisfied' ||
      requirement.state === 'not_applicable'
    ) {
      return false;
    }

    const timesAsked = ledger.get(requirement.intentKey)?.timesAsked ?? 0;
    if (timesAsked >= 2) return false;

    const topicProbes =
      input.probesByTopic[requirement.topicKey] ?? 0;
    if (topicProbes >= 2) return false;

    return true;
  });
}

function bestAlternateDomain(
  input: NextIntentInput,
  candidates: RequirementCandidate[],
): string | null {
  const domains = [...new Set(
    candidates
      .filter((candidate) => candidate.domain !== input.currentDomain)
      .map((candidate) => candidate.domain),
  )];

  domains.sort((a, b) => {
    const aTurns = input.domainTurnCounts[a] ?? 0;
    const bTurns = input.domainTurnCounts[b] ?? 0;
    if (aTurns !== bTurns) return aTurns - bTurns;
    return a.localeCompare(b);
  });

  return domains[0] ?? null;
}

export function selectNextIntent(
  input: NextIntentInput,
): NextIntent {
  if (input.turnCount >= 60) {
    return {
      kind: 'complete',
      intentKey: 'control.complete',
      reason: 'turn_cap',
      prompt:
        'We have reached this session’s turn limit. Save progress and offer to continue in a new session.',
    };
  }

  const queue = new MaxPriorityQueue();

  for (const conflict of input.openConflicts) {
    if (conflict.attempts >= 2) continue;

    queue.push({
      stableKey: `0-conflict-${conflict.createdAt}-${conflict.id}`,
      score: 10_000 - conflict.attempts * 500,
      intent: {
        kind: 'conflict',
        intentKey: `conflict.resolve.${conflict.id}`,
        conflictId: conflict.id,
        entityId: conflict.entityId,
        prompt: [
          `Resolve the conflicting value for ${conflict.factKey}.`,
          `The current value is ${JSON.stringify(conflict.currentValue)}.`,
          `The newly stated value is ${JSON.stringify(conflict.proposedValue)}.`,
          'Ask which is correct as of now, or whether the difference reflects different dates or scopes.',
        ].join(' '),
      },
    });
  }

  const requirements = eligibleRequirements(input);

  if (
    input.currentDomain &&
    input.turnsInCurrentDomain >= 6 &&
    input.offeredDomainSwitchAtTurn !== input.turnCount
  ) {
    const alternate = bestAlternateDomain(input, requirements);

    if (alternate) {
      return {
        kind: 'offer_domain_switch',
        intentKey: 'control.offer_domain_switch',
        fromDomain: input.currentDomain,
        suggestedDomain: alternate,
        prompt: `Offer to pause ${input.currentDomain} and move to ${alternate}. The owner may continue the current topic instead.`,
      };
    }
  }

  const ledger = new Map(
    input.ledger.map((entry) => [entry.intentKey, entry]),
  );

  for (const requirement of requirements) {
    const timesAsked =
      ledger.get(requirement.intentKey)?.timesAsked ?? 0;
    const topicProbes =
      input.probesByTopic[requirement.topicKey] ?? 0;
    const domainTurns =
      input.domainTurnCounts[requirement.domain] ?? 0;

    const currentDomainBonus =
      requirement.domain === input.currentDomain ? 30 : 0;
    const breadthBonus = Math.max(0, 40 - domainTurns * 5);
    const arcBonus =
      Math.max(0, 3 - arcDistance(input.currentArc, requirement.arc)) *
      25;
    const unansweredBonus = timesAsked === 0 ? 75 : 0;
    const coverageDeficit = (1 - requirement.coverage) * 100;
    const repeatPenalty = timesAsked * 80 + topicProbes * 60;
    const immediateRepeatPenalty =
      requirement.intentKey === input.lastIntentKey ? 500 : 0;

    const score =
      STATE_PRIORITY[requirement.state] +
      requirement.importance * 100 +
      evidenceDeficit(requirement) +
      coverageDeficit +
      breadthBonus +
      arcBonus +
      currentDomainBonus +
      unansweredBonus -
      repeatPenalty -
      immediateRepeatPenalty;

    queue.push({
      stableKey: `1-requirement-${requirement.intentKey}-${requirement.entityId}`,
      score,
      intent: {
        kind: 'requirement',
        intentKey: requirement.intentKey,
        requirementId: requirement.id,
        entityId: requirement.entityId,
        arc: requirement.arc,
        domain: requirement.domain,
        prompt: requirement.questionPrompt,
      },
    });
  }

  const next = queue.pop()?.intent;
  if (next) return next;

  const incompleteExists = input.requirements.some(
    (requirement) =>
      requirement.state !== 'satisfied' &&
      requirement.state !== 'not_applicable',
  );

  return {
    kind: 'complete',
    intentKey: 'control.complete',
    reason: incompleteExists
      ? 'probe_budget_exhausted'
      : 'coverage_complete',
    prompt: incompleteExists
      ? 'The remaining topics have reached their probe budgets. Summarize what remains unresolved and offer to revisit it later.'
      : 'The active interview requirements are covered. Congratulate the owner and offer to review the readiness results.',
  };
}
