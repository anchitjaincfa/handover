'use client';

/**
 * "Grill me."
 *
 * The persona asks a question drawn from this business's own evidence and
 * gaps, the owner answers in a box, and the persona scores it and drafts a
 * stronger answer from the same facts.
 *
 * The session is deliberately ephemeral. A rehearsal transcript is not
 * canonical truth, and the only thing worth keeping out of it — the objection
 * and its prepared answer — belongs in the objection pack, which is a real
 * versioned artifact.
 */

import { useState } from 'react';

import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui';

import type { GrillEvaluation, GrillQuestion } from './objections';
import {
  OBJECTION_SEVERITY_LABEL,
  OBJECTION_SEVERITY_TONE,
  type ObjectionSeverity,
} from './personas';

export interface GrillPersonaOption {
  id: string;
  name: string;
  summary: string;
}

export interface GrillSessionProps {
  personas: readonly GrillPersonaOption[];
  enabled: boolean;
  disabledReason: string | null;
}

interface CompletedRound {
  question: GrillQuestion;
  answer: string;
  evaluation: GrillEvaluation;
}

const VERDICT_TONE: Record<
  GrillEvaluation['verdict'],
  'positive' | 'caution' | 'critical'
> = {
  convincing: 'positive',
  partial: 'caution',
  weak: 'critical',
  harmful: 'critical',
};

const VERDICT_LABEL: Record<GrillEvaluation['verdict'], string> = {
  convincing: 'They would move on',
  partial: 'They would push back',
  weak: 'That did not answer it',
  harmful: 'That made it worse',
};

export function GrillSession({
  personas,
  enabled,
  disabledReason,
}: GrillSessionProps) {
  const [personaId, setPersonaId] = useState(personas[0]?.id ?? '');
  const [question, setQuestion] = useState<GrillQuestion | null>(null);
  const [answer, setAnswer] = useState('');
  const [rounds, setRounds] = useState<CompletedRound[]>([]);
  const [busy, setBusy] = useState<'ask' | 'score' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const persona = personas.find((entry) => entry.id === personaId);

  if (!enabled) {
    return (
      <Alert tone="neutral" title="The buyer simulator is turned off">
        {disabledReason ??
          'Your saved objection pack still opens, prints and shares as it is.'}
      </Alert>
    );
  }

  const ask = async () => {
    setBusy('ask');
    setError(null);

    try {
      const response = await fetch('/api/artifacts/grill', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'ask',
          personaId,
          asked: rounds.map((round) => round.question.question),
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        question?: GrillQuestion;
      };

      if (!payload.ok || !payload.question) {
        setError(payload.error ?? 'No question came back. Try again.');
      } else {
        setQuestion(payload.question);
        setAnswer('');
      }
    } catch {
      setError('No question came back. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const score = async () => {
    if (!question) return;

    setBusy('score');
    setError(null);

    try {
      const response = await fetch('/api/artifacts/grill', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: 'score', personaId, question, answer }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        evaluation?: GrillEvaluation;
      };

      if (!payload.ok || !payload.evaluation) {
        setError(payload.error ?? 'No response came back. Try again.');
      } else {
        setRounds((previous) => [
          ...previous,
          { question, answer, evaluation: payload.evaluation as GrillEvaluation },
        ]);
        setQuestion(null);
        setAnswer('');
      }
    } catch {
      setError('No response came back. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const averageScore =
    rounds.length === 0
      ? null
      : rounds.reduce((sum, round) => sum + round.evaluation.score, 0) /
        rounds.length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Practise with a buyer"
          description="Nothing here is saved. It is a rehearsal, so you can be wrong without it costing anything."
        />
        <CardBody className="space-y-4">
          <Select
            aria-label="Which buyer"
            value={personaId}
            onChange={(event) => {
              setPersonaId(event.target.value);
              setQuestion(null);
              setRounds([]);
            }}
            options={personas.map((entry) => ({
              value: entry.id,
              label: entry.name,
            }))}
          />

          {persona ? (
            <p className="text-sm text-ink-muted">{persona.summary}</p>
          ) : null}

          {averageScore !== null ? (
            <ProgressBar
              value={averageScore}
              label={`Average across ${rounds.length} question${rounds.length === 1 ? '' : 's'}`}
              valueLabel={`${Math.round(averageScore)} / 100`}
              tone={
                averageScore >= 70
                  ? 'positive'
                  : averageScore >= 45
                    ? 'caution'
                    : 'critical'
              }
            />
          ) : null}

          {question ? null : (
            <Button type="button" onClick={() => void ask()} loading={busy === 'ask'}>
              {rounds.length === 0 ? 'Start' : 'Next question'}
            </Button>
          )}

          {error ? <Alert tone="critical">{error}</Alert> : null}
        </CardBody>
      </Card>

      {question ? (
        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="max-w-prose text-base leading-relaxed text-ink-strong">
                {question.question}
              </p>
              <Badge
                tone={
                  OBJECTION_SEVERITY_TONE[
                    question.severity as ObjectionSeverity
                  ] ?? 'neutral'
                }
                size="sm"
              >
                {OBJECTION_SEVERITY_LABEL[
                  question.severity as ObjectionSeverity
                ] ?? question.severity}
              </Badge>
            </div>

            {question.triggeredBy.length > 0 ? (
              <div className="rounded-md bg-surface-sunken px-3 py-2 text-2xs text-ink-muted">
                <p className="font-medium text-ink">What made them ask</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {question.triggeredBy.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <Textarea
              rows={7}
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="Answer the way you would say it out loud."
              aria-label="Your answer"
            />

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => void score()}
                loading={busy === 'score'}
                disabled={answer.trim().length < 2}
              >
                See how that landed
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setQuestion(null);
                  setAnswer('');
                }}
              >
                Skip this one
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : null}

      {[...rounds].reverse().map((round, index) => (
        <Card key={`${round.question.question}-${index}`}>
          <CardHeader
            title={round.question.question}
            level={3}
            actions={
              <Badge tone={VERDICT_TONE[round.evaluation.verdict]} size="sm">
                {VERDICT_LABEL[round.evaluation.verdict]} ·{' '}
                {Math.round(round.evaluation.score)}/100
              </Badge>
            }
          />
          <CardBody className="space-y-4">
            <div>
              <p className="text-2xs font-medium text-ink-muted">
                What you said
              </p>
              <p className="mt-1 max-w-prose text-sm text-ink italic">
                {round.answer}
              </p>
            </div>

            {round.evaluation.weaknesses.length > 0 ? (
              <div>
                <p className="text-2xs font-medium text-ink-muted">
                  What they would push on
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-ink">
                  {round.evaluation.weaknesses.map((item, itemIndex) => (
                    <li key={itemIndex}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {round.evaluation.missingEvidence.length > 0 ? (
              <div>
                <p className="text-2xs font-medium text-ink-muted">
                  Evidence you should have had to hand
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-ink">
                  {round.evaluation.missingEvidence.map((item, itemIndex) => (
                    <li key={itemIndex}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="rounded-md border-l-2 border-accent/50 bg-surface-sunken px-4 py-3">
              <p className="text-2xs font-medium text-ink-muted">
                A stronger answer, from the same facts
              </p>
              <p className="mt-1 max-w-prose text-sm leading-relaxed text-ink">
                {round.evaluation.strongerAnswer}
              </p>
            </div>

            {round.evaluation.fix ? (
              <p className="text-sm text-ink-muted">
                <span className="font-medium text-ink-strong">
                  What removes this objection:
                </span>{' '}
                {round.evaluation.fix}
              </p>
            ) : null}
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
