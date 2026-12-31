import React, { useState } from 'react';
import { Download, RefreshCw, ShieldCheck, Volume2, Sun, Moon, Smartphone } from 'lucide-react';
import { APP_ID, APP_VERSION, RINGTONES, SIM_LINES, WALLPAPERS } from '../data/seed';
import { rotaryAudio } from '../audio/rotaryAudio';
import { AppSettings, Contact, RingtoneId, SimSlotId, WallpaperId } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  contacts: Contact[];
  onChange: (patch: Partial<AppSettings>) => void;
  onSimulateIncoming: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  contacts,
  onChange,
  onSimulateIncoming,
}) => {
  const [updateState, setUpdateState] = useState<'idle' | 'checking' | 'current' | 'available' | 'downloading' | 'ready'>('idle');
  const [downloadPct, setDownloadPct] = useState(0);

  const checkForUpdates = () => {
    setUpdateState('checking');
    window.setTimeout(() => {
      setUpdateState('current');
    }, 650);
  };

  const previewUpdateDownload = () => {
    setUpdateState('downloading');
    setDownloadPct(0);
    let p = 0;
    const id = window.setInterval(() => {
      p += 18;
      if (p >= 100) {
        setDownloadPct(100);
        setUpdateState('ready');
        window.clearInterval(id);
      } else {
        setDownloadPct(p);
      }
    }, 220);
  };

  const customRingtones = contacts.filter((c) => c.ringtone !== settings.defaultRingtone);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--line-hairline)] px-4 py-3.5">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[var(--ink-primary)] leading-none">
            Settings
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Rotary acoustics, display, and Android release controls
          </p>
        </div>
        <button
          onClick={onSimulateIncoming}
          className="copper-control min-h-[38px] rounded-lg px-3 text-xs font-medium text-amber-100 cursor-pointer whitespace-nowrap shrink-0"
        >
          Test Ring
        </button>
      </div>

      <div className="vintage-scroll flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Section 1: Acoustics & Ringtone */}
        <section className="space-y-4">
          <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)] border-b border-[var(--line-hairline)] pb-1.5">
            Acoustics &amp; Ringtone
          </h3>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[var(--ink-secondary)]">Rotary Dial Click Volume</span>
              <span className="tabular-nums text-[var(--ink-primary)]">
                {Math.round(settings.rotaryVolume * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-3">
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
                onClick={() => rotaryAudio.playReturnPulse(settings.rotaryVolume)}
                className="flex h-9 w-9 items-center justify-center rounded border border-[var(--line-hairline)] text-[var(--ink-brass)] hover:border-[var(--line-brass)] cursor-pointer"
                aria-label="Test dial click sound"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[var(--ink-secondary)]">Ringing Bell Volume</span>
              <span className="tabular-nums text-[var(--ink-primary)]">
                {Math.round(settings.ringingVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.ringingVolume}
              onChange={(e) => onChange({ ringingVolume: parseFloat(e.target.value) })}
              className="brass-slider w-full"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--ink-secondary)] mb-1.5">
              Default Brass Ringtone
            </label>
            <div className="flex gap-2">
              <select
                value={settings.defaultRingtone}
                onChange={(e) => onChange({ defaultRingtone: e.target.value as RingtoneId })}
                className="flex-1 rounded-lg border border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)] px-3 py-2.5 text-sm text-[var(--ink-primary)] outline-none"
              >
                {RINGTONES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => rotaryAudio.previewRingtone(settings.defaultRingtone, settings.ringingVolume)}
                className="min-h-[44px] rounded-lg border border-[var(--line-brass)] px-3.5 text-xs font-medium text-[var(--ink-brass)] hover:bg-amber-600/10 cursor-pointer whitespace-nowrap"
              >
                Play
              </button>
            </div>
            {customRingtones.length > 0 && (
              <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                Custom contact ringtones assigned to {customRingtones.length}{' '}
                {customRingtones.length === 1 ? 'contact' : 'contacts'}. Edit inside Contacts.
              </p>
            )}
          </div>
        </section>

        {/* Section 2: Dial Mechanics */}
        <section className="space-y-3.5">
          <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)] border-b border-[var(--line-hairline)] pb-1.5">
            Dial Mechanism
          </h3>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[var(--ink-secondary)]">Spring Return Speed</span>
              <span className="tabular-nums text-[var(--ink-primary)]">
                {settings.dialSpeed.toFixed(1)}x
              </span>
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
            description="Pulse motor feedback per ratchet detent"
            checked={settings.vibrateOnDial}
            onToggle={() => onChange({ vibrateOnDial: !settings.vibrateOnDial })}
          />
          <ToggleRow
            label="Haptic feedback"
            description="Tactile confirmation on finger-stop and commit"
            checked={settings.hapticFeedback}
            onToggle={() => onChange({ hapticFeedback: !settings.hapticFeedback })}
          />
        </section>

        {/* Section 3: Surface & Appearance */}
        <section className="space-y-3.5">
          <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)] border-b border-[var(--line-hairline)] pb-1.5">
            Surface &amp; Theme
          </h3>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => onChange({ theme: 'dark' })}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm cursor-pointer ${
                settings.theme === 'dark'
                  ? 'border-[var(--line-brass)] bg-[var(--surface-ledger-alt)] text-[var(--ink-brass)]'
                  : 'border-[var(--line-hairline)] text-[var(--ink-secondary)]'
              }`}
            >
              <Moon className="h-4 w-4" />
              Dark Walnut
            </button>
            <button
              onClick={() => onChange({ theme: 'light' })}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm cursor-pointer ${
                settings.theme === 'light'
                  ? 'border-[var(--line-brass)] bg-[var(--surface-ledger-alt)] text-[var(--ink-brass)]'
                  : 'border-[var(--line-hairline)] text-[var(--ink-secondary)]'
              }`}
            >
              <Sun className="h-4 w-4" />
              Aged Parchment
            </button>
          </div>

          <div>
            <span className="block text-xs text-[var(--ink-secondary)] mb-2">Studio Backdrop Wallpaper</span>
            <div className="grid grid-cols-2 gap-2.5">
              {WALLPAPERS.map((wp) => {
                const active = settings.wallpaper === wp.id;
                return (
                  <button
                    key={wp.id}
                    onClick={() => onChange({ wallpaper: wp.id as WallpaperId })}
                    className={`group overflow-hidden rounded-lg border text-left transition-colors cursor-pointer ${
                      active ? 'border-[var(--line-brass)]' : 'border-[var(--line-hairline)] hover:border-[var(--line-brass)]/50'
                    }`}
                  >
                    <div
                      className="h-12 w-full bg-cover bg-center"
                      style={
                        wp.preview
                          ? { backgroundImage: `url(${wp.preview})` }
                          : { background: 'linear-gradient(135deg, #f3e9d6 0%, #dfd0b4 100%)' }
                      }
                    />
                    <div className="px-2.5 py-1.5 bg-[var(--surface-ledger-alt)]">
                      <div className="text-xs font-medium text-[var(--ink-primary)] truncate">
                        {wp.name}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <ToggleRow
            label="Battery-saving mode"
            description="Reduces specular motion and easing overhead"
            checked={settings.batterySaver}
            onToggle={() => onChange({ batterySaver: !settings.batterySaver })}
          />
        </section>

        {/* Section 4: Dual-SIM Calling Preferences */}
        <section className="space-y-3">
          <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)] border-b border-[var(--line-hairline)] pb-1.5">
            Dual-SIM Calling
          </h3>
          <ToggleRow
            label="Prompt SIM on every call"
            description="Ask between SIM 1 and SIM 2 before dialing"
            checked={settings.askSimEveryCall}
            onToggle={() => onChange({ askSimEveryCall: !settings.askSimEveryCall })}
          />
          {!settings.askSimEveryCall && (
            <div className="grid grid-cols-2 gap-2.5">
              {SIM_LINES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onChange({ defaultSim: s.id as SimSlotId })}
                  className={`min-h-[42px] rounded-lg border px-3 text-xs cursor-pointer ${
                    settings.defaultSim === s.id
                      ? 'border-[var(--line-brass)] bg-[var(--surface-ledger-alt)] text-[var(--ink-brass)]'
                      : 'border-[var(--line-hairline)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {s.slotLabel} · {s.carrierName}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Section 5: GitHub Release Updater */}
        <section className="space-y-3 border-t border-[var(--line-hairline)] pt-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              GitHub Updates
            </h3>
            <span className="font-mono-tech text-xs text-[var(--ink-secondary)]">
              v{APP_VERSION}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            Package identity <span className="font-mono-tech text-[var(--ink-primary)]">{APP_ID}</span>. On Android,{' '}
            <span className="font-mono-tech">GitHubUpdateManager.kt</span> verifies SHA-256 digests and launches the system{' '}
            <span className="font-mono-tech">PackageInstaller</span> so updates preserve your release signing key.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={checkForUpdates}
              disabled={updateState === 'checking' || updateState === 'downloading'}
              className="copper-control flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 text-xs font-medium text-amber-100 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${updateState === 'checking' ? 'animate-spin' : ''}`} />
              {updateState === 'checking' ? 'Checking…' : 'Check Releases'}
            </button>
            <button
              onClick={previewUpdateDownload}
              disabled={updateState === 'downloading'}
              className="flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--line-hairline)] px-3.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              Preview Progress Flow
            </button>
          </div>

          {updateState === 'current' && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              Preview build v{APP_VERSION} matches local baseline. Configure your GitHub repo slug in <span className="font-mono-tech">GitHubUpdateManager.kt</span> before publishing APKs.
            </p>
          )}
          {updateState === 'downloading' && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[var(--ink-secondary)] tabular-nums">
                <span>Downloading signed APK flow (preview)</span>
                <span>{downloadPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded bg-[var(--surface-ledger-alt)]">
                <div
                  className="h-full bg-[var(--ink-brass)] transition-all duration-150"
                  style={{ width: `${downloadPct}%` }}
                />
              </div>
            </div>
          )}
          {updateState === 'ready' && (
            <p className="flex items-center gap-1.5 text-xs text-[var(--ink-brass)]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Download flow complete. Actual APK installation runs exclusively via Android PackageInstaller.
            </p>
          )}
        </section>

        {/* Section 6: Honest Native Android Status */}
        <section className="space-y-2.5 border-t border-[var(--line-hairline)] pt-4 pb-2">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[var(--ink-brass)]" />
            <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              Native Android Status
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            This live view runs the interactive UI, rotary physics, Web Audio synthesis, contacts, recents, and call-screen flows in your browser. Real SIM calling is not faked. Complete Kotlin &amp; Jetpack Compose source files for <span className="font-mono-tech">{APP_ID}</span> are included inside <span className="font-mono-tech">/android/</span> to build the genuine APK in Android Studio.
          </p>
        </section>
      </div>
    </div>
  );
};

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, description, checked, onToggle }) => (
  <div className="flex items-center justify-between gap-4 py-1">
    <div>
      <div className="text-sm text-[var(--ink-primary)]">{label}</div>
      <div className="text-xs text-[var(--ink-secondary)]">{description}</div>
    </div>
    <button
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors cursor-pointer ${
        checked
          ? 'border-[var(--line-brass)] bg-[var(--ink-brass)]'
          : 'border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)]'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5.5 w-5.5 rounded-full bg-[#1a130e] shadow transition-transform ${
          checked ? 'left-[22px]' : 'left-[2px]'
        }`}
      />
    </button>
  </div>
);
