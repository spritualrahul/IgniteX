'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Send } from 'lucide-react';

interface SendPillProps {
  id?: string;
  label: string;
  placeholder?: string;
  type?: 'email' | 'text';
  maxLength?: number;
  submitLabel?: string;
  onSend: (value: string) => Promise<string | void> | string | void;
}

type SendPhase = 'idle' | 'launching' | 'sent';

/**
 * One-line pill input whose submit launches a paper plane from the input's
 * left edge, collapses into an accent-tinted pill, mechanically flips the
 * send icon into a check tick, holds briefly, then resets smoothly.
 */
export default function SendPill({
  id = 'send-pill-input',
  label,
  placeholder = 'Your email',
  type = 'email',
  maxLength = 255,
  submitLabel = 'Send',
  onSend,
}: SendPillProps) {
  const [value, setValue] = useState('');
  const [phase, setPhase] = useState<SendPhase>('idle');
  const [statusMsg, setStatusMsg] = useState('');

  const flightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (flightTimerRef.current) {
      clearTimeout(flightTimerRef.current);
      flightTimerRef.current = null;
    }
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || phase !== 'idle') return;

    clearTimers();
    setStatusMsg('');

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setPhase(reduced ? 'sent' : 'launching');

    const flightDelay = reduced ? Promise.resolve() : new Promise((r) => {
      flightTimerRef.current = setTimeout(r, 620);
    });

    try {
      const [msg] = await Promise.all([Promise.resolve(onSend(trimmed)), flightDelay]);
      setPhase('sent');
      setValue('');
      setStatusMsg(typeof msg === 'string' && msg ? msg : 'Sent.');

      resetTimerRef.current = setTimeout(() => {
        setPhase('idle');
      }, 1900);
    } catch (err) {
      clearTimers();
      setPhase('idle');
      setStatusMsg(err instanceof Error ? err.message : 'Unable to send.');
    }
  };

  const pillClass =
    'ix-send-pill' +
    (phase === 'launching' ? ' is-launching' : '') +
    (phase === 'sent' ? ' is-sent' : '');

  return (
    <form className="ix-send-form" onSubmit={handleSubmit}>
      <label htmlFor={id}>{label}</label>
      <div className={pillClass}>
        <span className="ix-send-pill__plane" aria-hidden="true">
          <Send size={15} strokeWidth={1.9} />
        </span>
        <input
          id={id}
          type={type}
          required
          maxLength={maxLength}
          placeholder={placeholder}
          value={value}
          disabled={phase !== 'idle'}
          onChange={(e) => setValue(e.target.value)}
        />
        <button
          type="submit"
          className="ix-send-pill__btn"
          disabled={phase !== 'idle'}
          aria-label={submitLabel}
        >
          <span className="ix-send-pill__icon ix-send-pill__icon--plane" aria-hidden="true">
            <Send size={14} strokeWidth={2} />
          </span>
          <span className="ix-send-pill__icon ix-send-pill__icon--tick" aria-hidden="true">
            <Check size={15} strokeWidth={2.5} />
          </span>
        </button>
      </div>
      <small role="status">{statusMsg}</small>
    </form>
  );
}
