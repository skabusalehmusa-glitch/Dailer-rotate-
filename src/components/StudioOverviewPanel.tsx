import React from 'react';
import { Phone, PhoneIncoming, Layers, CheckCircle2, Smartphone } from 'lucide-react';
import { APP_ID, APP_NAME, SIM_LINES, formatPhoneDisplay } from '../data/seed';
import { Contact, RingtoneId, SimSlotId } from '../types';

interface StudioOverviewPanelProps {
  contacts: Contact[];
  defaultSim: SimSlotId;
  askSimEveryCall: boolean;
  onCall: (phone: string, name?: string, ringtone?: RingtoneId) => void;
  onSimulateIncoming: () => void;
  onSelectDefaultSim: (sim: SimSlotId) => void;
  onNavigateTab: (tab: 'contacts' | 'recents' | 'settings') => void;
}

export const StudioOverviewPanel: React.FC<StudioOverviewPanelProps> = ({
  contacts,
  defaultSim,
  askSimEveryCall,
  onCall,
  onSimulateIncoming,
  onSelectDefaultSim,
  onNavigateTab,
}) => {
  const favorites = contacts.filter((c) => c.favorite).slice(0, 4);

  return (
    <div className="flex h-full flex-col justify-between px-7 py-6">
      <div className="space-y-6">
        {/* Title Lockup */}
        <div className="border-b border-[var(--line-hairline)] pb-5">
          <p className="font-mono-tech text-[11px] tracking-[0.14em] text-[var(--ink-brass)]">
            {APP_ID}
          </p>
          <h1 className="font-display mt-1 text-4xl font-bold leading-none text-[var(--ink-primary)]">
            {APP_NAME}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)] max-w-[46ch]">
            A 1930s–1950s phenolic Bakelite and brushed brass rotary telephone dialer. Rotate the wheel clockwise to the finger stop, release for spring-governed pulse clicks, or test incoming and active calls below.
          </p>
        </div>

        {/* Active Dual-SIM Selector */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              SIM Line Preview
            </h2>
            <span className="text-xs text-[var(--ink-secondary)]">
              {askSimEveryCall ? 'Prompts each call' : 'Direct line'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {SIM_LINES.map((sim) => {
              const active = defaultSim === sim.id;
              return (
                <button
                  key={sim.id}
                  onClick={() => onSelectDefaultSim(sim.id)}
                  className={`flex flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--line-brass)] bg-[var(--surface-ledger-alt)]'
                      : 'border-[var(--line-hairline)] hover:border-[var(--line-brass)]/50'
                  }`}
                >
                  <span className="font-display text-lg font-semibold leading-tight text-[var(--ink-primary)]">
                    {sim.slotLabel} · {sim.carrierName}
                  </span>
                  <span className="font-mono-tech mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    {sim.number}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Dial Favorites */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              Pinned Directory
            </h2>
            <button
              onClick={() => onNavigateTab('contacts')}
              className="text-xs text-[var(--ink-brass)] hover:underline cursor-pointer"
            >
              View all ({contacts.length})
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {favorites.map((c) => (
              <button
                key={c.id}
                onClick={() => onCall(c.phone, c.name, c.ringtone)}
                className="flex min-h-[56px] items-center justify-between gap-2 rounded-lg border border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)]/55 px-3 py-2 text-left transition-colors hover:border-[var(--line-brass)] cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="font-display text-base font-semibold leading-tight text-[var(--ink-primary)] truncate">
                    {c.name}
                  </div>
                  <div className="font-mono-tech mt-0.5 text-[11px] text-[var(--ink-secondary)] truncate">
                    {formatPhoneDisplay(c.phone)}
                  </div>
                </div>
                <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--ink-brass)]" />
              </button>
            ))}
          </div>
        </div>

        {/* Honest Feature Boundary Ledger */}
        <div className="border-t border-[var(--line-hairline)] pt-4">
          <div className="flex items-center gap-2 mb-2.5">
            <Layers className="h-4 w-4 text-[var(--ink-brass)]" />
            <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              Android Integration Matrix
            </h2>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-start gap-2.5 text-[var(--ink-secondary)]">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>
                <strong className="font-medium text-[var(--ink-primary)]">Live in preview:</strong>{' '}
                Rotary dial physics, Web Audio clicks &amp; brass bells, Contacts CRUD, Recents log &amp; blocking, active call controls, DTMF tones, themes &amp; wallpapers.
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-[var(--ink-secondary)]">
              <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-brass)]" />
              <span>
                <strong className="font-medium text-[var(--ink-primary)]">Native Kotlin source in <span className="font-mono-tech">/android/</span>:</strong>{' '}
                Jetpack Compose dialer, <span className="font-mono-tech">InCallService</span>, <span className="font-mono-tech">CallScreeningService</span>, dual-SIM <span className="font-mono-tech">TelecomManager</span>, <span className="font-mono-tech">ContactsContract</span>, and GitHub APK updater. Compile in Android Studio for live SIM calling.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Test Strip */}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--line-hairline)] pt-4">
        <button
          onClick={onSimulateIncoming}
          className="copper-control flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-xs font-medium text-amber-100 cursor-pointer whitespace-nowrap"
        >
          <PhoneIncoming className="h-4 w-4 text-amber-300" />
          Simulate Incoming Ring
        </button>
        <button
          onClick={() => onNavigateTab('settings')}
          className="text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer whitespace-nowrap"
        >
          Adjust Acoustics &amp; Updates
        </button>
      </div>
    </div>
  );
};
