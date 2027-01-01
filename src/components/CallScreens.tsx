import React, { useEffect, useState } from 'react';
import {
  Circle,
  Grid3X3,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneOff,
  Play,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Volume2,
  X,
} from 'lucide-react';
import { SMS_TEMPLATES, formatDuration, formatIndianPhone } from '../data/seed';
import { rotaryAudio } from '../audio/rotaryAudio';
import { ActiveCallState } from '../types';

interface CallScreensProps {
  call: ActiveCallState;
  rotaryVolume: number;
  onAnswer: () => void;
  onEnd: () => void;
  onDeclineWithSms: (text: string) => void;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onToggleHold: () => void;
  onToggleDtmf: () => void;
  onDtmfDigit: (d: string) => void;
  onAddSecondCall: (phone: string) => void;
}

const DTMF_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export const CallScreens: React.FC<CallScreensProps> = ({
  call,
  rotaryVolume,
  onAnswer,
  onEnd,
  onDeclineWithSms,
  onToggleMute,
  onToggleSpeaker,
  onToggleHold,
  onToggleDtmf,
  onDtmfDigit,
  onAddSecondCall,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [smsOpen, setSmsOpen] = useState(false);
  const [smsLang, setSmsLang] = useState<'EN' | 'HI'>('EN');
  const [addingCall, setAddingCall] = useState(false);
  const [secondNumber, setSecondNumber] = useState('+91 ');
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    if (call.phase !== 'active' || !call.connectedAt) {
      setElapsedSec(0);
      return;
    }
    const tick = () => setElapsedSec(Math.floor((Date.now() - call.connectedAt!) / 1000));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [call]);

  useEffect(() => {
    if (call.phase !== 'incoming') setSmsOpen(false);
    if (call.phase !== 'active') {
      setAddingCall(false);
      setRecording(false);
    }
  }, [call.phase]);

  if (call.phase === 'idle') return null;

  const statusText =
    call.phase === 'incoming'
      ? 'Incoming Call'
      : call.phase === 'outgoing'
        ? 'Calling…'
        : call.phase === 'ended'
          ? call.endReason || 'Call Ended'
          : call.held
            ? 'On Hold'
            : formatDuration(elapsedSec);

  const visibleTemplates = SMS_TEMPLATES.filter((t) => t.lang === smsLang);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!secondNumber.trim()) return;
    onAddSecondCall(secondNumber.trim());
    setSecondNumber('+91 ');
    setAddingCall(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center leather-surface p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Call screen"
    >
      <div className="flex h-full w-full max-w-[410px] flex-col justify-between py-6">
        {/* Top Caller Display Card */}
        <div className="text-center">
          <div className="text-xs tracking-[0.16em] text-[var(--ink-sand)]">
            {call.simSlot === 'sim1' ? 'SIM 1' : 'SIM 2'}
          </div>

          <div className="glass-plate mx-auto mt-4 rounded-[24px] px-5 py-6">
            <p className="text-xs font-medium tracking-[0.1em] text-[var(--ink-sand)]">
              {statusText}
            </p>
            <h1 className="engraved-ink mt-2 font-display text-4xl font-bold leading-tight truncate">
              {call.name || formatIndianPhone(call.phone)}
            </h1>
            {call.name && (
              <p className="mt-1 font-mono-tech text-sm text-[var(--ink-sand)]">
                {formatIndianPhone(call.phone)}
              </p>
            )}
            {call.isAllowlisted && (
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Allowlist Caller
              </p>
            )}
            {call.isSpam && (
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-red-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                Possible Spam (+91 140/160)
              </p>
            )}
            {call.isEmergency && (
              <p className="mt-2 text-xs font-semibold text-red-300">
                Emergency Service
              </p>
            )}
            {recording && (
              <p className="mt-2 inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-semibold text-red-300">
                <Circle className="h-2.5 w-2.5 fill-red-400 text-red-400" />
                REC (Preview)
              </p>
            )}
            {call.secondCallPhone && (
              <p className="mt-2 border-t border-white/15 pt-2 text-xs text-[var(--ink-sand)] tabular-nums">
                Second call held: {formatIndianPhone(call.secondCallPhone)}
              </p>
            )}
            {call.smsSentText && (
              <p className="mt-2 border-t border-white/15 pt-2 text-xs text-white/85">
                SMS sent: “{call.smsSentText}”
              </p>
            )}
          </div>
        </div>

        {/* Center Dynamic Section */}
        <div className="my-6 flex flex-1 flex-col justify-center">
          {call.phase === 'incoming' && smsOpen ? (
            <div className="glass-panel rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setSmsLang('EN')}
                    className={`min-h-[32px] rounded-lg px-3 text-xs font-medium cursor-pointer ${
                      smsLang === 'EN' ? 'bg-white text-zinc-950' : 'glass-btn text-[var(--ink-sand)]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    onClick={() => setSmsLang('HI')}
                    className={`min-h-[32px] rounded-lg px-3 text-xs font-medium cursor-pointer ${
                      smsLang === 'HI' ? 'bg-white text-zinc-950' : 'glass-btn text-[var(--ink-sand)]'
                    }`}
                  >
                    हिन्दी
                  </button>
                </div>
                <button
                  onClick={() => setSmsOpen(false)}
                  className="glass-btn flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-ivory)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2">
                {visibleTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => onDeclineWithSms(tpl.text)}
                    className="glass-btn w-full rounded-xl px-3.5 py-3 text-left text-xs leading-relaxed text-[var(--ink-ivory)] cursor-pointer"
                  >
                    {tpl.text}
                  </button>
                ))}
              </div>
            </div>
          ) : addingCall ? (
            <form onSubmit={handleAddSubmit} className="glass-panel rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-xl font-bold text-[var(--ink-ivory)]">
                  Add Second Call
                </span>
                <button
                  type="button"
                  onClick={() => setAddingCall(false)}
                  className="glass-btn flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-ivory)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <input
                autoFocus
                value={secondNumber}
                onChange={(e) => setSecondNumber(e.target.value)}
                className="font-mono-tech w-full rounded-lg border border-[var(--line-subtle)] bg-black/30 px-3 py-2.5 text-sm text-[var(--ink-ivory)]"
              />
              <button
                type="submit"
                className="brass-call-btn min-h-[44px] w-full rounded-xl text-sm font-medium text-amber-50 cursor-pointer"
              >
                Dial Line
              </button>
            </form>
          ) : call.phase === 'active' && call.dtmfOpen ? (
            <div className="glass-panel rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--line-subtle)] pb-2">
                <span className="font-mono-tech text-sm tracking-widest text-[var(--ink-ivory)] min-h-[20px]">
                  {call.dtmfDigits || 'DTMF'}
                </span>
                <button onClick={onToggleDtmf} className="text-xs text-[var(--ink-brass)] cursor-pointer">
                  Hide
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {DTMF_KEYS.map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      rotaryAudio.playDTMF(key, Math.max(0.35, rotaryVolume));
                      onDtmfDigit(key);
                    }}
                    className="glass-btn flex h-12 items-center justify-center rounded-xl font-display text-2xl font-bold text-[var(--ink-ivory)] cursor-pointer"
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
          ) : call.phase === 'active' || call.phase === 'outgoing' ? (
            <div className="grid grid-cols-3 gap-3">
              <CallCtrl
                icon={call.muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                label={call.muted ? 'Muted' : 'Mute'}
                active={call.muted}
                onClick={onToggleMute}
              />
              <CallCtrl
                icon={<Volume2 className="h-5 w-5" />}
                label="Speaker"
                active={call.speaker}
                onClick={onToggleSpeaker}
              />
              <CallCtrl
                icon={call.held ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
                label={call.held ? 'Resume' : 'Hold'}
                active={call.held}
                disabled={call.phase !== 'active'}
                onClick={onToggleHold}
              />
              <CallCtrl
                icon={<UserPlus className="h-5 w-5" />}
                label="Add Call"
                disabled={call.phase !== 'active'}
                onClick={() => setAddingCall(true)}
              />
              <CallCtrl
                icon={<Grid3X3 className="h-5 w-5" />}
                label="Keypad"
                active={call.dtmfOpen}
                disabled={call.phase !== 'active'}
                onClick={onToggleDtmf}
              />
              <CallCtrl
                icon={
                  <Circle
                    className={`h-5 w-5 ${recording ? 'fill-red-400 text-red-400' : ''}`}
                  />
                }
                label={recording ? 'Recording' : 'Record'}
                active={recording}
                activeClassName="border-red-400/50 bg-red-500/15 text-red-300"
                onClick={() => setRecording((r) => !r)}
              />
            </div>
          ) : null}
        </div>

        {/* Bottom Action Controls */}
        <div className="space-y-4">
          {call.phase === 'incoming' && !smsOpen && (
            <div className="flex justify-center">
              <button
                onClick={() => setSmsOpen(true)}
                className="glass-btn flex min-h-[42px] items-center gap-2 rounded-full px-5 text-xs font-medium text-[var(--ink-ivory)] cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-[var(--ink-brass)]" />
                Decline with SMS (EN / हिं)
              </button>
            </div>
          )}

          <div className="flex items-center justify-center gap-8">
            {call.phase === 'incoming' ? (
              <>
                <button
                  onClick={onEnd}
                  className="crimson-end-btn flex h-17 w-17 items-center justify-center rounded-full text-amber-50 cursor-pointer"
                  aria-label="Decline call"
                >
                  <PhoneOff className="h-7 w-7" />
                </button>
                <button
                  onClick={onAnswer}
                  className="brass-call-btn animate-ring-subtle flex h-17 w-17 items-center justify-center rounded-full text-amber-50 cursor-pointer"
                  aria-label="Answer call"
                >
                  <Phone className="h-7 w-7" />
                </button>
              </>
            ) : call.phase !== 'ended' ? (
              <button
                onClick={onEnd}
                className="crimson-end-btn flex h-16 w-32 items-center justify-center gap-2 rounded-full text-sm font-medium text-amber-50 cursor-pointer"
                aria-label="End call"
              >
                <PhoneOff className="h-5 w-5" />
                End Call
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

const CallCtrl: React.FC<{
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  activeClassName?: string;
  disabled?: boolean;
  onClick: () => void;
}> = ({ icon, label, active, activeClassName, disabled, onClick }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2 text-xs cursor-pointer disabled:opacity-40 ${
      active
        ? activeClassName || 'border-white/40 bg-white/20 text-white'
        : 'glass-btn text-[var(--ink-sand)]'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);
