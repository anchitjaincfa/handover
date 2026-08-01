'use client';

import { DefaultChatTransport, type UIMessage } from 'ai';
import { useChat } from '@ai-sdk/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';

import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  EvidenceBadge,
  Stack,
  Textarea,
  buttonClasses,
} from '@/components/ui';
import { formatPct } from '@/lib/format';
import {
  SESSION_PHASE,
  SESSION_PHASE_LABEL,
  domainLabel,
  formatElapsed,
  formatMinutesRemaining,
  type CapturedItemView,
  type ConflictCardView,
  type CoverageSnapshot,
  type InterviewBundle,
  type InterviewDataParts,
  type PendingQuestionView,
  type SessionPhase,
  type TurnCommittedData,
  type TurnNoticeData,
} from '@/features/interview/client';

import { AgendaPanel } from '../components/agenda-panel';
import { CapturedPanel } from '../components/captured-panel';
import { ConflictCard } from '../components/conflict-card';
import { SessionSummary } from '../components/session-summary';
import { VoiceInput } from '../components/voice-input';
import { WhyBuyersAsk } from '../components/why-buyers-ask';

type InterviewUIMessage = UIMessage<never, InterviewDataParts>;

function textOf(message: InterviewUIMessage): string {
  return message.parts
    .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
    .map((part) => part.text)
    .join('')
    .trim();
}

function toUiMessages(bundle: InterviewBundle): InterviewUIMessage[] {
  const messages: InterviewUIMessage[] = bundle.messages.map((message) => ({
    id: message.id,
    role: message.role,
    parts: [{ type: 'text', text: message.content }],
  }));

  // A question that was selected but never delivered — the "answer saved,
  // question lost" case — is shown here so the owner is never left staring at
  // a dead screen.
  if (bundle.pendingQuestion?.recovered) {
    messages.push({
      id: `recovered:${bundle.pendingQuestion.intentKey}`,
      role: 'assistant',
      parts: [{ type: 'text', text: bundle.pendingQuestion.text }],
    });
  }

  return messages;
}

/**
 * `HttpChatTransport` rejects with the raw response body when the route
 * returns a non-2xx status, so the JSON problem document arrives as an error
 * message. Unwrap it rather than showing an owner a stringified object.
 */
function friendlyError(error: Error | undefined): string | null {
  if (!error) return null;

  const raw = error.message?.trim() ?? '';
  if (raw.length === 0) return 'Your answer did not go through.';

  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (typeof parsed.error?.message === 'string') return parsed.error.message;
  } catch {
    // Not a problem document; fall through to the raw text.
  }

  return raw.startsWith('{') ? 'Your answer did not go through.' : raw;
}

interface InterviewRoomProps {
  bundle: InterviewBundle;
}

export function InterviewRoom({ bundle }: InterviewRoomProps) {
  const router = useRouter();

  const [input, setInput] = useState('');
  const [inputMode, setInputMode] = useState<'text' | 'voice'>('text');
  const [phase, setPhase] = useState<SessionPhase>(bundle.session.phase);
  const [version, setVersion] = useState(bundle.session.version);
  const [coverage, setCoverage] = useState<CoverageSnapshot>(bundle.coverage);
  const [captured, setCaptured] = useState<CapturedItemView[]>(
    bundle.captured,
  );
  const [conflicts, setConflicts] = useState<ConflictCardView[]>(
    bundle.conflicts,
  );
  const [question, setQuestion] = useState<PendingQuestionView | null>(
    bundle.pendingQuestion,
  );
  const [notices, setNotices] = useState<TurnNoticeData[]>([]);
  const [minutesLeft, setMinutesLeft] = useState(
    bundle.estimatedMinutesRemaining,
  );
  const [lifecycleBusy, setLifecycleBusy] = useState(false);
  const [lifecycleError, setLifecycleError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(bundle.session.elapsedSeconds);

  const transcriptRef = useRef<HTMLDivElement>(null);
  const openedRef = useRef(false);

  const transport = useMemo(
    () => new DefaultChatTransport<InterviewUIMessage>({
      api: '/api/interview/turn',
    }),
    [],
  );

  const { messages, sendMessage, status, error, stop, clearError } =
    useChat<InterviewUIMessage>({
      id: bundle.session.id,
      messages: toUiMessages(bundle),
      transport,
      onData: (part) => {
        if (part.type === 'data-turn') {
          const data = part.data as TurnCommittedData;

          setVersion(data.version);
          setPhase(data.phase);
          setCoverage(data.coverage);
          setQuestion(data.question);
          setMinutesLeft(data.estimatedMinutesRemaining);
          setCaptured((current) => [...current, ...data.captured]);

          if (data.newConflicts.length > 0) {
            setConflicts((current) => [...current, ...data.newConflicts]);
          }
        }

        if (part.type === 'data-notice') {
          const notice = part.data as TurnNoticeData;
          setNotices((current) => [...current, notice]);
        }
      },
    });

  const busy = status === 'submitted' || status === 'streaming';

  // `review` still allows writes at the database level — the session row stays
  // `active` so a conflict can be settled — but the interview has nothing left
  // to ask, so the composer closes and the summary takes its place.
  const readOnly =
    phase === SESSION_PHASE.COMPLETE ||
    phase === SESSION_PHASE.PAUSED ||
    phase === SESSION_PHASE.REVIEW ||
    phase === SESSION_PHASE.ABANDONED;

  // -- Sitting timer --------------------------------------------------------
  useEffect(() => {
    if (readOnly) return;

    const started = Date.now();
    const base = bundle.session.elapsedSeconds;

    const timer = window.setInterval(() => {
      setElapsed(base + Math.round((Date.now() - started) / 1000));
    }, 1_000);

    return () => window.clearInterval(timer);
  }, [bundle.session.elapsedSeconds, readOnly]);

  // -- Keep the newest turn in view -----------------------------------------
  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages.length, status]);

  const requestQuestion = useCallback(() => {
    void sendMessage(undefined, {
      body: {
        sessionId: bundle.session.id,
        idempotencyKey: `open:${bundle.session.id}:${version}`,
        clientMessageId: `open:${bundle.session.id}:${version}`,
        answer: '',
        expectedVersion: version,
        answeredIntentKey: question?.intentKey ?? '',
        mode: 'resume_question',
        inputMode: 'text',
      },
    });
  }, [bundle.session.id, question?.intentKey, sendMessage, version]);

  // -- Ask the opening question once ----------------------------------------
  useEffect(() => {
    if (openedRef.current) return;
    if (readOnly) return;
    if (bundle.messages.length > 0) return;
    if (!bundle.pendingQuestion) return;

    openedRef.current = true;
    requestQuestion();
  }, [
    bundle.messages.length,
    bundle.pendingQuestion,
    readOnly,
    requestQuestion,
  ]);

  async function lifecycle(
    action: 'pause' | 'resume' | 'complete',
  ): Promise<void> {
    setLifecycleBusy(true);
    setLifecycleError(null);

    try {
      const response = await fetch('/api/interview/session', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sessionId: bundle.session.id,
          action,
          expectedVersion: version,
        }),
      });

      const payload = (await response.json()) as {
        session?: { phase: SessionPhase };
        error?: { message: string };
      };

      if (!response.ok || !payload.session) {
        setLifecycleError(
          payload.error?.message ?? 'That change could not be saved.',
        );
        return;
      }

      setPhase(payload.session.phase);
      router.refresh();
    } catch {
      setLifecycleError('That change could not be saved. Check your connection.');
    } finally {
      setLifecycleBusy(false);
    }
  }

  function submit(event: FormEvent): void {
    event.preventDefault();

    const answer = input.trim();
    if (answer.length === 0 || busy || readOnly) return;

    const clientMessageId = `a:${bundle.session.id}:${version}:${crypto.randomUUID()}`;

    setInput('');
    setNotices([]);
    clearError();

    void sendMessage(
      { text: answer },
      {
        body: {
          sessionId: bundle.session.id,
          // Stable across retries of this same answer, so a repeat is a no-op
          // inside `er_commit_turn` rather than a duplicate turn.
          idempotencyKey: clientMessageId,
          clientMessageId,
          answer,
          expectedVersion: version,
          answeredIntentKey: question?.intentKey ?? '',
          mode: 'answer',
          inputMode,
        },
      },
    );

    setInputMode('text');
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  const errorMessage = friendlyError(error);
  const versionConflict =
    errorMessage !== null && /moved on in another window/i.test(errorMessage);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Stack gap="md">
        {/* -- Sitting bar ------------------------------------------------- */}
        <Card>
          <CardBody padding="tight">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Badge
                  tone={
                    phase === SESSION_PHASE.PAUSED
                      ? 'caution'
                      : phase === SESSION_PHASE.COMPLETE
                        ? 'positive'
                        : 'info'
                  }
                >
                  {SESSION_PHASE_LABEL[phase]}
                </Badge>
                <span className="text-xs text-ink-muted">
                  <span className="sr-only">Time in this sitting: </span>
                  <span aria-live="off">{formatElapsed(elapsed)}</span>
                </span>
                <span className="text-xs text-ink-muted">
                  {formatMinutesRemaining(minutesLeft)}
                </span>
                <span className="text-xs text-ink-muted">
                  {formatPct(coverage.coveragePct, { decimals: 0 })} covered
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {busy ? (
                  <Button size="sm" variant="ghost" onClick={() => stop()}>
                    Stop
                  </Button>
                ) : null}

                {phase === SESSION_PHASE.PAUSED ? (
                  <Button
                    size="sm"
                    variant="primary"
                    loading={lifecycleBusy}
                    onClick={() => void lifecycle('resume')}
                  >
                    Pick up again
                  </Button>
                ) : phase === SESSION_PHASE.COMPLETE ? null : (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={lifecycleBusy}
                    onClick={() => void lifecycle('pause')}
                  >
                    Pause for now
                  </Button>
                )}

                {phase === SESSION_PHASE.REVIEW ? (
                  <Button
                    size="sm"
                    variant="primary"
                    loading={lifecycleBusy}
                    onClick={() => void lifecycle('complete')}
                  >
                    Finish this sitting
                  </Button>
                ) : null}
              </div>
            </div>
          </CardBody>
        </Card>

        {lifecycleError ? (
          <Alert tone="critical" live="assertive" title="Not saved">
            {lifecycleError}
          </Alert>
        ) : null}

        {notices.map((notice, index) => (
          <Alert
            key={`${notice.title}-${index}`}
            tone={notice.tone === 'info' ? 'info' : notice.tone}
            title={notice.title}
            live="polite"
          >
            {notice.body}
          </Alert>
        ))}

        {versionConflict ? (
          <Alert
            tone="caution"
            title="This interview moved on somewhere else"
            live="assertive"
            actions={
              <Button size="sm" onClick={() => router.refresh()}>
                Reload this sitting
              </Button>
            }
          >
            Another window or another person answered a question in this
            interview. Nothing was lost. Reload to see where it got to.
          </Alert>
        ) : errorMessage ? (
          <Alert
            tone="critical"
            title="That did not go through"
            live="assertive"
            actions={
              <Button size="sm" onClick={() => clearError()}>
                Try again
              </Button>
            }
          >
            {errorMessage}{' '}
            Nothing was saved, so you can send the same answer again.
          </Alert>
        ) : null}

        {/* -- Transcript --------------------------------------------------- */}
        <Card>
          <CardHeader
            title={bundle.session.title}
            description={
              bundle.aiEnabled
                ? undefined
                : 'Running on the written question list. Every question here is the same one a buyer asks.'
            }
          />
          <CardBody padding="none">
            <div
              ref={transcriptRef}
              role="log"
              aria-live="polite"
              aria-label="Interview transcript"
              tabIndex={0}
              className="max-h-[28rem] overflow-y-auto px-5 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
              {messages.length === 0 ? (
                <EmptyState
                  bare
                  size="sm"
                  title="Ready when you are"
                  description="The first question is on its way. Answer in your own words — there is no wrong way to say it."
                />
              ) : (
                <ol className="space-y-4">
                  {messages.map((message) => {
                    const text = textOf(message);
                    if (text.length === 0) return null;

                    const isOwner = message.role === 'user';

                    return (
                      <li
                        key={message.id}
                        className={
                          isOwner
                            ? 'ml-auto max-w-[85%] rounded-lg bg-accent-soft px-4 py-3'
                            : 'max-w-[92%] rounded-lg bg-surface-sunken px-4 py-3'
                        }
                      >
                        <p className="text-2xs uppercase tracking-wide text-ink-muted">
                          {isOwner ? 'You' : 'Handover'}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                          {text}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}

              {busy ? (
                <p className="mt-3 text-xs text-ink-muted" aria-live="polite">
                  {status === 'submitted'
                    ? 'Saving your answer…'
                    : 'Writing the next question…'}
                </p>
              ) : null}
            </div>
          </CardBody>
        </Card>

        {/* -- Composer ----------------------------------------------------- */}
        {readOnly ? (
          <Card>
            <CardBody>
              {phase === SESSION_PHASE.PAUSED ? (
                <EmptyState
                  bare
                  size="sm"
                  title="Paused"
                  description="Nothing is lost. Pick up again whenever you have twenty minutes."
                  action={
                    <Button
                      loading={lifecycleBusy}
                      onClick={() => void lifecycle('resume')}
                    >
                      Pick up again
                    </Button>
                  }
                />
              ) : phase === SESSION_PHASE.REVIEW ? (
                <EmptyState
                  bare
                  size="sm"
                  title="Nothing left to ask today"
                  description="Have a look at what this sitting captured, then close it out. Anything still open stays on the list for next time."
                  action={
                    <Button
                      loading={lifecycleBusy}
                      onClick={() => void lifecycle('complete')}
                    >
                      Finish this sitting
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  bare
                  size="sm"
                  title="This sitting is finished"
                  description="Everything you said is saved and can be seen on the coverage page."
                  action={
                    <Link
                      href="/interview"
                      className={buttonClasses({ variant: 'secondary' })}
                    >
                      Back to the interview
                    </Link>
                  }
                />
              )}
            </CardBody>
          </Card>
        ) : (
          <Card>
            <CardBody>
              <form onSubmit={submit}>
                <label
                  htmlFor="interview-answer"
                  className="block text-sm font-medium"
                >
                  Your answer
                </label>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Plain words are fine. If you do not know, say so — it is
                  written down as something to find later, and you will not be
                  asked twice.
                </p>

                <Textarea
                  id="interview-answer"
                  className="mt-2"
                  rows={4}
                  value={input}
                  disabled={busy}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={onComposerKeyDown}
                  placeholder="Type your answer"
                />

                <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                  <VoiceInput
                    disabled={busy}
                    onStart={() => setInputMode('voice')}
                    onTranscript={(text) => setInput(text)}
                  />

                  <div className="flex items-center gap-2">
                    <span className="text-2xs text-ink-muted">
                      Ctrl or Cmd + Enter sends
                    </span>
                    <Button
                      type="submit"
                      variant="primary"
                      loading={busy}
                      disabled={input.trim().length === 0}
                    >
                      Send answer
                    </Button>
                  </div>
                </div>
              </form>
            </CardBody>
          </Card>
        )}

        {/* -- Contradictions ------------------------------------------------ */}
        {conflicts.length > 0 ? (
          <Stack gap="sm">
            {conflicts.slice(0, 3).map((conflict) => (
              <ConflictCard
                key={conflict.id}
                conflict={conflict}
                onResolved={(id) =>
                  setConflicts((current) =>
                    current.filter((entry) => entry.id !== id),
                  )
                }
              />
            ))}
          </Stack>
        ) : null}

        {phase === SESSION_PHASE.REVIEW || phase === SESSION_PHASE.COMPLETE ? (
          <SessionSummary
            captured={captured}
            coverage={coverage}
            gaps={bundle.gaps}
            elapsedSeconds={elapsed}
            turns={version}
            openConflicts={conflicts.length}
          />
        ) : null}
      </Stack>

      {/* -- Side rail ------------------------------------------------------ */}
      <Stack gap="md">
        {question ? (
          <WhyBuyersAsk
            domain={question.domain}
            domainName={domainLabel(question.domain)}
            buyerReason={question.buyerReason}
          />
        ) : null}

        <AgendaPanel coverage={coverage} currentDomain={question?.domain ?? null} />

        <CapturedPanel items={captured} />

        <EvidenceFootnote />
      </Stack>
    </div>
  );
}

function EvidenceFootnote() {
  return (
    <Card>
      <CardBody padding="tight">
        <p className="text-xs text-ink-muted">
          Everything you say is recorded as{' '}
          <EvidenceBadge grade="owner_stated" variant="full" explain={false} />.
          A document or a third party raises that later; nothing is upgraded on
          your say-so.
        </p>
      </CardBody>
    </Card>
  );
}
