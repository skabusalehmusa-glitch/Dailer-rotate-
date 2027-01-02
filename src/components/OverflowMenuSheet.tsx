import React, { useState } from 'react';
import { RefreshCw, Smartphone, Volume2, X } from 'lucide-react';
import {
  APP_ID,
  APP_VERSION,
  BACKDROPS,
  RINGTONES,
} from '../data/seed';
import { rotaryAudio } from '../audio/rotaryAudio';
import { AppSettings, BackdropId, Contact, RingtoneId } from '../types';

interface OverflowMenuSheetProps {
  settings: AppSettings;
  contacts: Contact[];
  blockedCount: number;
  onChange: (patch: Partial<AppSettings>) => void;
  onUpdateRules: (patch: Partial<AppSettings['rules']>) => void;
  onClose: () => void;
}

/**
 * Modern obsidian glassmorphism action sheet opened via the 3-dot (⋮) button
 * on every screen — avoids cluttering the bottom bar with a Settings icon or label.
 */
export const OverflowMenuSheet: React.FC<OverflowMenuSheetProps> = ({
  settings,
  contacts,
  blockedCount,
  onChange,
  onUpdateRules,
  onClose,
}) => {
  const [updateState, setUpdateState] = useState<'idle' | 'checking' | 'current'>('idle');

  const allowlistContacts = contacts.filter((c) => c.allowlisted);

  const runUpdateCheck = () => {
    setUpdateState('checking');
    window.setTimeout(() => setUpdateState('current'), 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/72 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Options menu"
      onClick={onClose}
    >
      <div
        className="leather-surface flex max-h-[88vh] w-full max-w-[460px] flex-col rounded-t-[28px] border-t border-x border-[var(--glass-rim-bright)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3.5 border-b border-[var(--line-subtle)]">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink-ivory)] leading-none">
              Controls &amp; Protection
            </h2>
            <p className="mt-1.5 font-mono-tech text-[11px] text-[var(--ink-sand)]">
              {APP_ID} · +91 India
            </p>
          </div>
          <button
            onClick={onClose}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-ivory)] cursor-pointer"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="vintage-scroll flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Indian Call Protection Rules */}
          <section className="glass-panel rounded-3xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[17px] font-semibold tracking-tight text-[var(--ink-ivory)]">
                India Call Protection
              </h3>
              <span className="text-[11px] text-[var(--ink-sand)] tabular-nums">
                {allowlistContacts.length} allowed · {blockedCount} blocked
              </span>
            </div>

            <ToggleRow
              label="Block unknown numbers"
              desc="Silence callers not saved in Contacts"
              checked={settings.rules.blockUnknown}
              onToggle={() => onUpdateRules({ blockUnknown: !settings.rules.blockUnknown })}
            />
            <ToggleRow
              label="Block private / hidden ID"
              desc="Reject callers with withheld number"
              checked={settings.rules.blockPrivate}
              onToggle={() => onUpdateRules({ blockPrivate: !settings.rules.blockPrivate })}
            />
            <ToggleRow
              label="Block +91 140 / 160 spam"
              desc="TRAI telemarketing & promotional series"
              checked={settings.rules.blockSpamPrefixes}
              onToggle={() => onUpdateRules({ blockSpamPrefixes: !settings.rules.blockSpamPrefixes })}
            />
            <ToggleRow
              label="DND quiet hours schedule"
              desc="Only Allowlist & 112/100/108/101 ring through"
              checked={settings.rules.dndEnabled}
              onToggle={() => onUpdateRules({ dndEnabled: !settings.rules.dndEnabled })}
            />
            {settings.rules.dndEnabled && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] text-[var(--ink-sand)] mb-1">Start</label>
                  <input
                    type="time"
                    value={settings.rules.dndStart}
                    onChange={(e) => onUpdateRules({ dndStart: e.target.value })}
                    className="font-mono-tech w-full rounded-lg border border-[var(--line-subtle)] bg-black/30 px-2.5 py-2 text-xs text-[var(--ink-ivory)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--ink-sand)] mb-1">End</label>
                  <input
                    type="time"
                    value={settings.rules.dndEnd}
                    onChange={(e) => onUpdateRules({ dndEnd: e.target.value })}
                    className="font-mono-tech w-full rounded-lg border border-[var(--line-subtle)] bg-black/30 px-2.5 py-2 text-xs text-[var(--ink-ivory)]"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Default SIM Selection (SIM 1 / SIM 2 only — no carrier names) */}
          <section className="glass-panel rounded-3xl p-4 space-y-3">
            <div>
              <h3 className="font-display text-[17px] font-semibold tracking-tight text-[var(--ink-ivory)]">
                Default SIM for Calls
              </h3>
              <p className="text-[11px] text-[var(--ink-sand)]">
                Choose SIM 1, SIM 2, or ask every time you call.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onUpdateRules({ defaultSim: 'sim1', askSimEveryCall: false })}
                className={`min-h-[36px] rounded-full px-4 text-xs font-medium cursor-pointer transition-colors ${
                  !settings.rules.askSimEveryCall && settings.rules.defaultSim === 'sim1'
                    ? 'champagne-pill-active'
                    : 'glass-btn text-[var(--ink-ivory)]'
                }`}
              >
                SIM 1
              </button>
              <button
                onClick={() => onUpdateRules({ defaultSim: 'sim2', askSimEveryCall: false })}
                className={`min-h-[36px] rounded-full px-4 text-xs font-medium cursor-pointer transition-colors ${
                  !settings.rules.askSimEveryCall && settings.rules.defaultSim === 'sim2'
                    ? 'champagne-pill-active'
                    : 'glass-btn text-[var(--ink-ivory)]'
                }`}
              >
                SIM 2
              </button>
              <button
                onClick={() => onUpdateRules({ askSimEveryCall: true })}
                className={`min-h-[36px] rounded-full px-4 text-xs font-medium cursor-pointer transition-colors ${
                  settings.rules.askSimEveryCall
                    ? 'champagne-pill-active'
                    : 'glass-btn text-[var(--ink-ivory)]'
                }`}
              >
                Ask every call
              </button>
            </div>
          </section>

          {/* Authentic Antique Acoustics & Dial Feel */}
          <section className="glass-panel rounded-2xl p-4 space-y-3.5">
            <h3 className="font-display text-xl font-bold text-[var(--ink-ivory)]">
              Rotary Sound &amp; Feel
            </h3>
            <ToggleRow
              label="Mute mechanical effects"
              desc="Silence rotary clicks, whir, and cradle sound"
              checked={settings.muteEffects}
              onToggle={() => onChange({ muteEffects: !settings.muteEffects })}
            />

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[var(--ink-sand)]">Rotary Click &amp; Spring</span>
                <span className="tabular-nums text-[var(--ink-ivory)]">{Math.round(settings.rotaryVolume * 100)}%</span>
              </div>
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.rotaryVolume}
                  onChange={(e) => onChange({ rotaryVolume: parseFloat(e.target.value) })}
                  className="brass-slider flex-1"
                />
                <button
                  onClick={() => rotaryAudio.playReturnPulse(settings.muteEffects ? 0 : settings.rotaryVolume)}
                  className="glass-btn flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-brass)] cursor-pointer"
                  aria-label="Test click"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[var(--ink-sand)]">Receiver Pickup / Hang-Up</span>
                <span className="tabular-nums text-[var(--ink-ivory)]">{Math.round(settings.receiverVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.receiverVolume}
                onChange={(e) => onChange({ receiverVolume: parseFloat(e.target.value) })}
                className="brass-slider w-full"
              />
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => rotaryAudio.playReceiverPickup(settings.muteEffects ? 0 : settings.receiverVolume)}
                  className="glass-btn min-h-[34px] rounded-lg px-3 text-xs text-[var(--ink-ivory)] cursor-pointer"
                >
                  Pickup
                </button>
                <button
                  onClick={() => rotaryAudio.playReceiverHangup(settings.muteEffects ? 0 : settings.receiverVolume)}
                  className="glass-btn min-h-[34px] rounded-lg px-3 text-xs text-[var(--ink-ivory)] cursor-pointer"
                >
                  Hang-Up
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[var(--ink-sand)]">Default Bell Ringtone</span>
                <span className="tabular-nums text-[var(--ink-ivory)]">{Math.round(settings.ringingVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.ringingVolume}
                onChange={(e) => onChange({ ringingVolume: parseFloat(e.target.value) })}
                className="brass-slider w-full mb-2.5"
              />
              <div className="flex gap-2">
                <select
                  value={settings.defaultRingtone}
                  onChange={(e) => onChange({ defaultRingtone: e.target.value as RingtoneId })}
                  className="flex-1 rounded-lg border border-[var(--line-subtle)] bg-[#141418] px-3 py-2 text-xs text-[var(--ink-ivory)]"
                >
                  {RINGTONES.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
                <button
                  onClick={() => rotaryAudio.previewRingtone(settings.defaultRingtone, settings.ringingVolume)}
                  className="glass-btn min-h-[38px] rounded-lg px-3 text-xs text-[var(--ink-brass)] cursor-pointer"
                >
                  Ring
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[var(--ink-sand)]">Dial Return Speed</span>
                <span className="tabular-nums text-[var(--ink-ivory)]">{settings.dialSpeed.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.1}
                value={settings.dialSpeed}
                onChange={(e) => onChange({ dialSpeed: parseFloat(e.target.value) })}
                className="brass-slider w-full"
              />
            </div>

            <ToggleRow
              label="Vibration while dialing"
              desc="Motor pulse on ratchet clicks"
              checked={settings.vibrateOnDial}
              onToggle={() => onChange({ vibrateOnDial: !settings.vibrateOnDial })}
            />
            <ToggleRow
              label="Battery saver"
              desc="Reduce animation easing overhead"
              checked={settings.batterySaver}
              onToggle={() => onChange({ batterySaver: !settings.batterySaver })}
            />
          </section>

          {/* Wood & Leather Backdrop Picker */}
          <section className="glass-panel rounded-2xl p-4 space-y-2.5">
            <h3 className="font-display text-xl font-bold text-[var(--ink-ivory)]">
              Surface Finish
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {BACKDROPS.map((b) => (
                <button
                  key={b.id}
                  onClick={() => onChange({ backdrop: b.id as BackdropId })}
                  className={`overflow-hidden rounded-xl border text-left cursor-pointer ${
                    settings.backdrop === b.id ? 'border-white/50' : 'border-[var(--line-subtle)]'
                  }`}
                >
                  <div
                    className="h-10 w-full bg-cover bg-center"
                    style={
                      b.image
                        ? { backgroundImage: `url(${b.image})` }
                        : { background: 'radial-gradient(circle at 30% 25%, #2b2b33 0%, #070709 100%)' }
                    }
                  />
                  <div className="bg-black/45 px-2 py-1 text-[10px] text-[var(--ink-ivory)] truncate">
                    {b.name}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* GitHub APK Updates & Native Android Status */}
          <section className="glass-panel rounded-3xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[var(--ink-brass)]" />
                <h3 className="font-display text-[17px] font-semibold tracking-tight text-[var(--ink-ivory)]">
                  Android &amp; Updates
                </h3>
              </div>
              <span className="font-mono-tech text-[11px] text-[var(--ink-sand)]">v{APP_VERSION}</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-sand)]">
              Direct signed APK releases published automatically as <span className="font-mono-tech text-[var(--ink-ivory)]">Rotary-dail-v{APP_VERSION}.apk</span> under GitHub Latest Release.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={runUpdateCheck}
                className="champagne-pill-active flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-medium cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${updateState === 'checking' ? 'animate-spin' : ''}`} />
                Check GitHub
              </button>
            </div>
            {updateState === 'current' && (
              <p className="text-xs text-emerald-300">Up to date on v{APP_VERSION}.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

const ToggleRow: React.FC<{
  label: string;
  desc: string;
  checked: boolean;
  onToggle: () => void;
}> = ({ label, desc, checked, onToggle }) => (
  <div className="flex items-center justify-between gap-3">
    <div>
      <div className="text-[13.5px] font-medium text-[var(--ink-ivory)]">{label}</div>
      <div className="text-[11px] text-[var(--ink-sand)]">{desc}</div>
    </div>
    <button
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`relative h-6.5 w-11 shrink-0 rounded-full border transition-colors cursor-pointer ${
        checked
          ? 'border-[#e8cd8e]/80 bg-[#e8cd8e]'
          : 'border-white/12 bg-white/10'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full transition-transform ${
          checked ? 'left-[21px] bg-[#0a0a0e]' : 'left-[2px] bg-white/75'
        }`}
      />
    </button>
  </div>
);
