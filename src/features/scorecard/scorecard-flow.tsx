'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  Button,
  Card,
  CardBody,
  ProgressBar,
  RadioGroup,
  TextButton,
  buttonClasses,
  cx,
} from '@/components/ui';

import { SCORECARD_QUESTIONS } from './questions';
import { ScorecardResultPanel } from './result-panel';
import { isComplete, scoreScorecard, type ScorecardAnswers } from './scoring';
import { clearAnswers, loadAnswers, saveAnswers } from './storage';

/**
 * The free scorecard, one question per screen.
 *
 * The only interactive part of the public surface, and the only place outside
 * the theme toggle that ships JavaScript. It calls nothing: no model, no API,
 * no database. Answers live in this browser's `localStorage` and are scored
 * locally by `scoring.ts`.
 */

const TOTAL = SCORECARD_QUESTIONS.length;

/** `TOTAL` means "showing the result". */
type Step = number;

export function ScorecardFlow() {
  const [answers, setAnswers] = useState<ScorecardAnswers>({});
  const [step, setStep] = useState<Step>(0);
  const [restored, setRestored] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);
  /** Suppresses focus movement on the very first render. */
  const movedOnce = useRef(false);

  // Restore a part-finished scorecard from this browser.
  useEffect(() => {
    setHydrated(true);

    const stored = loadAnswers();
    const answeredKeys = Object.keys(stored);

    if (answeredKeys.length === 0) return;

    setAnswers(stored);
    setRestored(true);

    if (isComplete(stored)) {
      setStep(TOTAL);
      return;
    }

    const firstUnanswered = SCORECARD_QUESTIONS.findIndex(
      (question) => stored[question.id] === undefined,
    );

    setStep(firstUnanswered === -1 ? 0 : firstUnanswered);
  }, []);

  // Move focus to the new question so a keyboard or screen-reader user is not
  // left at the bottom of the page.
  useEffect(() => {
    if (!movedOnce.current) {
      movedOnce.current = true;
      return;
    }

    headingRef.current?.focus();
  }, [step]);

  const setAnswer = useCallback((questionId: string, value: string) => {
    setAnswers((current) => {
      const next = { ...current, [questionId]: value };
      saveAnswers(next);
      return next;
    });
  }, []);

  const startOver = useCallback(() => {
    clearAnswers();
    setAnswers({});
    setRestored(false);
    setStep(0);
  }, []);

  const result = useMemo(() => scoreScorecard(answers), [answers]);

  if (step >= TOTAL) {
    return (
      <ScorecardResultPanel
        result={result}
        onReview={() => setStep(TOTAL - 1)}
        onStartOver={startOver}
      />
    );
  }

  const question = SCORECARD_QUESTIONS[step];
  const chosen = answers[question.id];
  const answeredHere = chosen !== undefined;
  const isLast = step === TOTAL - 1;

  const goNext = () => {
    if (!answeredHere) return;
    setStep(step + 1);
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-6">
        <ProgressBar
          value={(step / TOTAL) * 100}
          size="sm"
          tone="info"
          label={`Question ${step + 1} of ${TOTAL}`}
          valueLabel={`${step + 1} / ${TOTAL}`}
        />
        <p className="sr-only" aria-live="polite">
          Question {step + 1} of {TOTAL}. {question.prompt}
        </p>
      </div>

      {restored && step === 0 ? (
        <p className="mb-4 rounded-md border border-line bg-surface-sunken px-3 py-2 text-xs text-ink-muted">
          Your earlier answers were still in this browser, so they have been
          filled back in.{' '}
          <TextButton onClick={startOver} className="text-xs">
            Start over
          </TextButton>
        </p>
      ) : null}

      <Card elevation="raised">
        <CardBody padding="roomy">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              goNext();
            }}
          >
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="text-xl leading-snug outline-none"
            >
              {question.prompt}
            </h2>

            {question.hint ? (
              <p className="mt-2 text-sm text-ink-muted">{question.hint}</p>
            ) : null}

            <div className="mt-5">
              <RadioGroup
                name={question.id}
                legend={question.prompt}
                variant="card"
                value={chosen ?? ''}
                onChange={(value) => setAnswer(question.id, value)}
                options={question.options.map((option) => ({
                  value: option.value,
                  label: option.label,
                }))}
              />
            </div>

            <details className="mt-5 border-t border-line pt-4">
              <summary className="cursor-pointer text-xs font-medium text-accent">
                Why a buyer asks this
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                {question.whyBuyersAsk}
              </p>
            </details>

            <div className="mt-6 flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep(Math.max(0, step - 1))}
                disabled={step === 0}
              >
                Back
              </Button>

              <Button type="submit" variant="primary" disabled={!answeredHere}>
                {isLast ? 'See my result' : 'Next question'}
              </Button>
            </div>

            {!answeredHere ? (
              <p className="mt-3 text-right text-xs text-ink-faint">
                Choose an answer to continue. &ldquo;I am not sure&rdquo; is a
                real answer — it is recorded as a gap, not as a zero.
              </p>
            ) : null}
          </form>
        </CardBody>
      </Card>

      <div
        className={cx(
          'mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-faint',
          !hydrated && 'invisible',
        )}
      >
        <p>
          Nothing here is sent anywhere. Your answers stay in this browser.
        </p>
        <Link
          href="/demo"
          className={buttonClasses({ variant: 'ghost', size: 'sm' })}
        >
          See a finished example instead
        </Link>
      </div>
    </div>
  );
}
