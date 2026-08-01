'use client';

import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui';

/**
 * Minimal typings for the Web Speech API. It is not in `lib.dom.d.ts`, and the
 * dependency set is fixed, so the three members actually used are declared
 * here rather than pulling in a package.
 */
interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly length: number;
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;

  const candidate = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };

  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
}

export type VoiceSupport = 'unknown' | 'supported' | 'unsupported';

interface VoiceInputProps {
  /** Called with the full transcript so far, replacing the dictated portion. */
  onTranscript: (text: string) => void;
  onStart?: () => void;
  disabled?: boolean;
}

/**
 * Dictation for an owner who would rather talk than type.
 *
 * Everything here is optional: typing is always available, and where the
 * browser has no speech recognition the control says so plainly instead of
 * failing silently or disappearing.
 */
export function VoiceInput({
  onTranscript,
  onStart,
  disabled = false,
}: VoiceInputProps) {
  const [support, setSupport] = useState<VoiceSupport>('unknown');
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseTextRef = useRef('');

  useEffect(() => {
    setSupport(getRecognitionConstructor() ? 'supported' : 'unsupported');

    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  if (support === 'unsupported') {
    return (
      <p className="text-xs text-ink-muted">
        This browser cannot take dictation. Type your answer instead — Chrome
        and Safari support talking.
      </p>
    );
  }

  const stop = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const start = () => {
    const Recognition = getRecognitionConstructor();
    if (!Recognition) return;

    setProblem(null);
    onStart?.();

    const recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    baseTextRef.current = '';

    recognition.onresult = (event) => {
      let transcript = '';

      for (let index = 0; index < event.results.length; index += 1) {
        transcript += event.results[index][0]?.transcript ?? '';
      }

      baseTextRef.current = transcript;
      onTranscript(transcript.trim());
    };

    recognition.onerror = (event) => {
      setProblem(
        event.error === 'not-allowed'
          ? 'Your browser blocked the microphone. Allow it in the address bar, or type instead.'
          : 'Dictation stopped unexpectedly. You can type the rest.',
      );
      setListening(false);
    };

    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        variant={listening ? 'danger' : 'secondary'}
        size="sm"
        disabled={disabled}
        aria-pressed={listening}
        onClick={() => (listening ? stop() : start())}
      >
        {listening ? 'Stop talking' : 'Talk instead of typing'}
      </Button>

      <span aria-live="polite" className="text-xs text-ink-muted">
        {listening ? 'Listening. Say your answer, then press stop.' : null}
        {problem}
      </span>
    </div>
  );
}
