import React, { useEffect, useState } from 'react';
import {
  Grid3X3,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneOff,
  Play,
  UserPlus,
  Volume2,
  X,
} from 'lucide-react';
import { formatDuration, formatPhoneDisplay } from '../data/seed';
import { rotaryAudio } from '../audio/rotaryAudio';
import { ActiveCallState } from '../types';
import { VintageHandsetHeader } from './VintageHandsetHeader';

interface CallScreensProps {
  call: ActiveCallState;
  rotaryVolume: number;
  onAnswer: () => void;
  onEnd: () => void;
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
  onToggleMute,
  onToggleSpeaker,
  onToggleHold,
  onToggleDtmf,
  onDtmfDigit,
  onAddSecondCall,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [addingCall, setAddingCall] = useState(false);
  const [secondNumber, setSecondNumber] = useState('');

  useEffect(() => {
    if (call.phase !== 'active' || !call.connectedAt) {
      setElapsedSec(0);
      return;
    }
    const tick = () => {
      setElapsedSec(Math.floor((Date.now() - call.connectedAt!) / 1000));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [call]);

  if (call.phase === 'idle') return null;

  const isRinging = call.phase === 'incoming';
  const simLabel = call.simSlot === 'sim1' ? 'SIM 1 · Primary' : 'SIM 2 · Business';

  const statusText =
    call.phase === 'incoming'
      ? 'Incoming Call'
      : call.phase === 'outgoing'
        ? 'Calling (Simulated Preview)…'
        : call.phase === 'ended'
          ? call.endReason || 'Call Ended'
          : call.held
            ? 'On Hold'
            : `Connected · ${formatDuration(elapsedSec)}`;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!secondNumber.trim()) return;
    onAddSecondCall(secondNumber.trim());
    setSecondNumber('');
    setAddingCall(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Call screen"
    >
      <div className="bakelite-shell relative flex w-full max-w-[400px] flex-col justify-between overflow-hidden rounded-[28px] border border-amber-500/35 px-6 py-7 text-amber-50 min-h-[610px]">
        {/* Top Handset & Line Info */}
        <div className="text-center">
          <VintageHandsetHeader ringing={isRinging} />
          <p className="mt-2 font-mono-tech text-[11px] tracking-[0.14em] text-amber-200/70">
            {simLabel}
          </p>

          <div className="ivory-plate mx-auto mt-5 rounded-xl border-2 border-[#7b5822] px-5 py-5">
            <p className="text-xs font-medium tracking-[0.1em] text-[#6d4f22]">
              {statusText}
            </p>
            <h2 className="engraved-dark mt-2 font-display text-3xl font-bold leading-tight truncate">
              {call.name || formatPhoneDisplay(call.phone)}
            </h2>
            {call.name && (
              <p className="mt-1 font-mono-tech text-sm text-[#4e3819]">
                {formatPhoneDisplay(call.phone)}
              </p>
            )}
            {call.secondCallPhone && (
              <p className="mt-2 border-t border-[#8b6a35]/30 pt-2 text-xs text-[#5d4219] tabular-nums">
                Second line held: {formatPhoneDisplay(call.secondCallPhone)}
              </p>
            )}
          </div>
        </div>

        {/* Middle Dynamic Area: DTMF Keypad or Add Call Form */}
        <div className="my-5 flex-1 flex flex-col justify-center">
          {addingCall ? (
            <form onSubmit={handleAddSubmit} className="space-y-3 rounded-xl border border-amber-500/30 bg-[#17110c]/90 p-4">
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-semibold text-amber-100">
                  Add Second Call
                </span>
                <button
                  type="button"
                  onClick={() => setAddingCall(false)}
                  className="flex h-8 w-8 items-center justify-center rounded border border-amber-500/25 text-amber-200 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <input
                autoFocus
                value={secondNumber}
                onChange={(e) => setSecondNumber(e.target.value)}
                placeholder="Enter number to dial"
                className="font-mono-tech w-full rounded-lg border border-amber-500/35 bg-[#231912] px-3 py-2.5 text-sm text-amber-50 outline-none"
              />
              <button
                type="submit"
                className="handset-call-btn min-h-[42px] w-full rounded-lg text-sm font-medium text-amber-50 cursor-pointer"
              >
                Dial Second Line
              </button>
            </form>
          ) : call.phase === 'active' && call.dtmfOpen ? (
            <div className="space-y-3 rounded-xl border border-amber-500/30 bg-[#140e0a]/90 p-4">
              <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
                <span className="font-mono-tech text-sm tracking-widest text-amber-100 min-h-[20px]">
                  {call.dtmfDigits || 'DTMF Keypad'}
                </span>
                <button
                  onClick={onToggleDtmf}
                  className="text-xs text-amber-300/85 hover:text-amber-100 cursor-pointer"
                >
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
                    className="copper-control flex h-12 items-center justify-center rounded-lg font-display text-2xl font-bold text-amber-100 cursor-pointer"
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
          ) : (call.phase === 'active' || call.phase === 'outgoing') ? (
            <div className="grid grid-cols-3 gap-3">
              <ControlButton
                icon={call.muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                label={call.muted ? 'Muted' : 'Mute'}
                active={call.muted}
                onClick={onToggleMute}
              />
              <ControlButton
                icon={<Volume2 className="h-5 w-5" />}
                label="Speaker"
                active={call.speaker}
                onClick={onToggleSpeaker}
              />
              <ControlButton
                icon={call.held ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
                label={call.held ? 'Resume' : 'Hold'}
                active={call.held}
                disabled={call.phase !== 'active'}
                onClick={onToggleHold}
              />
              <ControlButton
                icon={<UserPlus className="h-5 w-5" />}
                label="Add Call"
                disabled={call.phase !== 'active'}
                onClick={() => setAddingCall(true)}
              />
              <ControlButton
                icon={<Grid3X3 className="h-5 w-5" />}
                label="Keypad"
                active={call.dtmfOpen}
                disabled={call.phase !== 'active'}
                onClick={onToggleDtmf}
              />
              <div className="flex flex-col items-center justify-center rounded-xl border border-amber-500/15 bg-black/25 p-2 text-center">
                <span className="text-[11px] text-amber-200/60 leading-tight">
                  Preview mode
                </span>
                <span className="text-[10px] text-amber-200/45 mt-0.5 leading-tight">
                  No cellular SIM
                </span>
              </div>
            </div>
          ) : (
            <p className="text-center text-xs leading-relaxed text-amber-200/65 px-4">
              {call.phase === 'incoming'
                ? 'Accept to test active call controls, hold, mute, and brass DTMF keypad.'
                : 'Returned to cradle.'}
            </p>
          )}
        </div>

        {/* Bottom Primary Call Action Buttons */}
        <div className="flex items-center justify-center gap-6 pt-2">
          {call.phase === 'incoming' ? (
            <>
              <button
                onClick={onEnd}
                className="handset-end-btn flex h-16 w-16 items-center justify-center rounded-full text-amber-50 cursor-pointer"
                aria-label="Decline call"
              >
                <PhoneOff className="h-6 w-6" />
              </button>
              <button
                onClick={onAnswer}
                className="handset-call-btn flex h-16 w-16 items-center justify-center rounded-full text-amber-50 cursor-pointer"
                aria-label="Answer call"
              >
                <Phone className="h-6 w-6" />
              </button>
            </>
          ) : call.phase !== 'ended' ? (
            <button
              onClick={onEnd}
              className="handset-end-btn flex h-16 w-28 items-center justify-center gap-2 rounded-full text-sm font-medium text-amber-50 cursor-pointer"
              aria-label="End call"
            >
              <PhoneOff className="h-5 w-5" />
              End Call
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

interface ControlButtonProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

const ControlButton: React.FC<ControlButtonProps> = ({
  icon,
  label,
  active = false,
  disabled = false,
  onClick,
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
      active
        ? 'border-amber-400/80 bg-amber-600/28 text-amber-50'
        : 'copper-control text-amber-100/85'
    }`}
  >
    {icon}
    <span className="whitespace-nowrap">{label}</span>
  </button>
);
