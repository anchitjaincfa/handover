/**
 * SOP mining.
 *
 * The owner never sits down and lists their procedures. What the fact store
 * has instead is process entities, the owner's own task inventory, and the
 * systems those tasks run on. This turns that into a ranked list of procedures
 * that ought to exist, worst first — the ones that are critical, undocumented,
 * and currently only in one person's head.
 */

import type { EvidenceGrade } from '@/contracts/domain';

import type { GenerationPacket, PacketEntity, PacketFact } from './types';

export type SopSourceKind = 'process' | 'owner_task' | 'system';

export interface SopCandidate {
  /** Stable id: the entity id it was mined from. */
  entityId: string;
  source: SopSourceKind;
  name: string;
  /** Who performs it today, when we know. */
  performedBy: string | null;
  /** Suggested successor, from the task inventory. */
  successorRole: string | null;
  criticality: 'critical' | 'important' | 'routine' | 'unknown';
  hoursPerWeek: number | null;
  documented: boolean | null;
  testedWithin12Months: boolean | null;
  delegableToday: boolean | null;
  /** Systems this procedure touches, by name. */
  systems: string[];
  factIds: string[];
  evidenceGrade: EvidenceGrade | null;
  quote: string | null;
  quoteSource: string | null;
  quoteDate: string | null;
  /** 0–100. Higher means write this one first. */
  urgency: number;
  urgencyReason: string;
  /** An existing `er_artifact` of type `sop` for this process, if any. */
  artifactId: string | null;
}

export interface SopLibrary {
  candidates: SopCandidate[];
  documented: number;
  undocumented: number;
  criticalUndocumented: number;
  /** 0–100 coverage across critical procedures only. */
  criticalCoveragePct: number;
}

function factsFor(
  facts: readonly PacketFact[],
  entityId: string,
): PacketFact[] {
  return facts.filter((fact) => fact.entityId === entityId);
}

function pick(facts: readonly PacketFact[], key: string): PacketFact | undefined {
  return facts.find((fact) => fact.key === key);
}

function boolValue(fact: PacketFact | undefined): boolean | null {
  if (!fact) return null;
  return typeof fact.value === 'boolean' ? fact.value : null;
}

function numberValue(fact: PacketFact | undefined): number | null {
  if (!fact) return null;
  return typeof fact.value === 'number' && Number.isFinite(fact.value)
    ? fact.value
    : null;
}

function stringValue(fact: PacketFact | undefined): string | null {
  if (!fact) return null;
  return typeof fact.value === 'string' && fact.value.trim() !== ''
    ? fact.value.trim()
    : null;
}

function criticalityFrom(
  raw: string | null,
): SopCandidate['criticality'] {
  if (!raw) return 'unknown';

  const value = raw.toLowerCase();
  if (value.includes('critical') || value === '5' || value === '4') {
    return 'critical';
  }
  if (value.includes('important') || value === '3') return 'important';
  if (value.includes('routine') || value === '1' || value === '2') {
    return 'routine';
  }

  return 'unknown';
}

/**
 * Urgency is deliberate and deterministic: criticality first, then whether it
 * is written down at all, then how much of the owner's week it eats, then
 * whether anyone else could do it today.
 */
function scoreUrgency(candidate: Omit<SopCandidate, 'urgency' | 'urgencyReason'>): {
  urgency: number;
  urgencyReason: string;
} {
  let score = 0;
  const reasons: string[] = [];

  if (candidate.criticality === 'critical') {
    score += 40;
    reasons.push('the business stops without it');
  } else if (candidate.criticality === 'important') {
    score += 22;
  } else if (candidate.criticality === 'unknown') {
    score += 10;
    reasons.push('nobody has said how critical it is');
  }

  if (candidate.documented === false) {
    score += 30;
    reasons.push('nothing is written down');
  } else if (candidate.documented === null) {
    score += 15;
    reasons.push('we do not know whether it is written down');
  } else if (candidate.testedWithin12Months === false) {
    score += 12;
    reasons.push('the written procedure has not been used by anyone else in a year');
  }

  if (candidate.delegableToday === false) {
    score += 18;
    reasons.push('nobody else can do it today');
  }

  const hours = candidate.hoursPerWeek ?? 0;
  if (hours >= 8) {
    score += 12;
    reasons.push('it takes most of a day every week');
  } else if (hours >= 3) {
    score += 6;
  }

  if (candidate.source === 'owner_task') {
    score += 8;
    reasons.push('it sits with the owner');
  }

  return {
    urgency: Math.min(100, score),
    urgencyReason:
      reasons.length > 0
        ? `Write this one first because ${reasons.join(', and ')}.`
        : 'Worth writing down, but not before the others.',
  };
}

export interface MineOptions {
  /** Existing sop artifacts, keyed by the entity id they document. */
  existingByEntityId?: ReadonlyMap<string, string>;
}

export function mineSopCandidates(
  packet: GenerationPacket,
  options: MineOptions = {},
): SopLibrary {
  const existing = options.existingByEntityId ?? new Map<string, string>();

  const systemNameById = new Map(
    packet.entities
      .filter((entity) => entity.type === 'system')
      .map((entity) => [entity.id, entity.name]),
  );

  const criticalSystems = packet.facts
    .filter(
      (fact) =>
        fact.key === 'system.is_business_critical' && fact.value === true,
    )
    .map((fact) => systemNameById.get(fact.entityId))
    .filter((name): name is string => Boolean(name));

  const candidates: SopCandidate[] = [];

  const build = (
    entity: PacketEntity,
    source: SopSourceKind,
  ): SopCandidate | null => {
    const entityFacts = factsFor(packet.facts, entity.id);
    if (entityFacts.length === 0 && source !== 'process') return null;

    const documented =
      boolValue(pick(entityFacts, 'ops.core_process.documented')) ??
      boolValue(pick(entityFacts, 'owner.task.documented'));

    const criticality = criticalityFrom(
      stringValue(pick(entityFacts, 'owner.task.criticality')) ??
        (typeof pick(entityFacts, 'owner.task.criticality')?.value === 'number'
          ? String(pick(entityFacts, 'owner.task.criticality')?.value)
          : null),
    );

    const quoted = entityFacts.find((fact) => Boolean(fact.quote));

    const base: Omit<SopCandidate, 'urgency' | 'urgencyReason'> = {
      entityId: entity.id,
      source,
      name: entity.name,
      performedBy:
        stringValue(pick(entityFacts, 'ops.core_process.owner_role')) ??
        (source === 'owner_task' ? 'Owner' : null),
      successorRole: stringValue(pick(entityFacts, 'owner.task.successor_role')),
      criticality,
      hoursPerWeek: numberValue(pick(entityFacts, 'owner.task.hours_per_week')),
      documented,
      testedWithin12Months: boolValue(
        pick(entityFacts, 'ops.sop.tested_within_12m'),
      ),
      delegableToday: boolValue(pick(entityFacts, 'owner.task.delegable_today')),
      systems: criticalSystems,
      factIds: entityFacts.map((fact) => fact.id),
      evidenceGrade: entityFacts[0]?.evidenceGrade ?? null,
      quote: quoted?.quote ?? null,
      quoteSource: quoted?.quoteSource ?? null,
      quoteDate: quoted?.quoteDate ?? null,
      artifactId: existing.get(entity.id) ?? null,
    };

    return { ...base, ...scoreUrgency(base) };
  };

  for (const entity of packet.entities) {
    if (entity.type !== 'process') continue;

    // The owner's own task inventory is recorded as a process entity whose
    // facts are `owner.task.*`; anything else is a business process.
    const entityFacts = factsFor(packet.facts, entity.id);
    const isOwnerTask = entityFacts.some((fact) =>
      fact.key.startsWith('owner.task.'),
    );

    const candidate = build(entity, isOwnerTask ? 'owner_task' : 'process');
    if (candidate) candidates.push(candidate);
  }

  candidates.sort((a, b) => b.urgency - a.urgency || a.name.localeCompare(b.name));

  const documented = candidates.filter((c) => c.documented === true).length;
  const undocumented = candidates.length - documented;
  const critical = candidates.filter((c) => c.criticality === 'critical');
  const criticalDocumented = critical.filter((c) => c.documented === true);

  return {
    candidates,
    documented,
    undocumented,
    criticalUndocumented: critical.length - criticalDocumented.length,
    criticalCoveragePct:
      critical.length === 0
        ? 0
        : (criticalDocumented.length / critical.length) * 100,
  };
}

/**
 * The SOP shape a printed one-pager has to carry. The template's section keys
 * are frozen; this is the checklist the generation prompt has to satisfy for
 * the page to be usable by somebody who has never done the job.
 */
export const SOP_REQUIRED_ELEMENTS: readonly string[] = [
  'What triggers it (an event, a date, a request)',
  'How often it happens',
  'Who performs it and who covers when they are away',
  'What has to be in hand before starting',
  'Numbered steps in the order they are actually done',
  'The systems and paperwork each step touches',
  'What goes wrong most often, and what to do about it',
  'When to escalate, and to whom',
  'What the finished job looks like and what record is kept',
];
