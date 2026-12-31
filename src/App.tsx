import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookUser, Clock, Delete, Phone, RotateCcw, Settings } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  INITIAL_CONTACTS,
  INITIAL_RECENTS,
  WALLPAPERS,
  formatPhoneDisplay,
} from './data/seed';
import { rotaryAudio } from './audio/rotaryAudio';
import {
  ActiveCallState,
  AppSettings,
  AppTab,
  CallRecord,
  Contact,
  RingtoneId,
  SimSlotId,
} from './types';
import { RotaryDial } from './components/RotaryDial';
import { VintageHandsetHeader } from './components/VintageHandsetHeader';
import { ContactsView } from './components/ContactsView';
import { RecentsView } from './components/RecentsView';
import { SettingsView } from './components/SettingsView';
import { CallScreens } from './components/CallScreens';
import { SimSelectModal } from './components/SimSelectModal';
import { StudioOverviewPanel } from './components/StudioOverviewPanel';

const STORAGE_KEYS = {
  contacts: 'rotary_dail_contacts_v1',
  recents: 'rotary_dail_recents_v1',
  settings: 'rotary_dail_settings_v1',
  blocked: 'rotary_dail_blocked_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [tab, setTab] = useState<AppTab>('dial');
  const [dialedNumber, setDialedNumber] = useState('');
  const [contacts, setContacts] = useState<Contact[]>(() => loadJson(STORAGE_KEYS.contacts, INITIAL_CONTACTS));
  const [recents, setRecents] = useState<CallRecord[]>(() => loadJson(STORAGE_KEYS.recents, INITIAL_RECENTS));
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [blockedNumbers, setBlockedNumbers] = useState<string[]>(() => loadJson(STORAGE_KEYS.blocked, []));

  const [pendingSimCall, setPendingSimCall] = useState<{
    phone: string;
    name?: string;
    ringtone: RingtoneId;
  } | null>(null);

  const [callState, setCallState] = useState<ActiveCallState>({ phase: 'idle' });
  const [toast, setToast] = useState<string | null>(null);
  const outgoingTimerRef = useRef<number | null>(null);
  const endedTimerRef = useRef<number | null>(null);

  // Sync light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Persist locally
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.contacts, JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.recents, JSON.stringify(recents));
  }, [recents]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.blocked, JSON.stringify(blockedNumbers));
  }, [blockedNumbers]);

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      rotaryAudio.stopRinging();
      rotaryAudio.stopRingback();
      if (outgoingTimerRef.current) window.clearTimeout(outgoingTimerRef.current);
      if (endedTimerRef.current) window.clearTimeout(endedTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const findContactByPhone = useCallback(
    (phone: string) => {
      const normalized = phone.replace(/[^0-9+]/g, '');
      return contacts.find((c) => c.phone.replace(/[^0-9+]/g, '') === normalized);
    },
    [contacts]
  );

  const matchedDialContact = useMemo(() => {
    if (!dialedNumber) return undefined;
    return findContactByPhone(dialedNumber);
  }, [dialedNumber, findContactByPhone]);

  const beginOutgoingCall = useCallback(
    (phone: string, simSlot: SimSlotId, name?: string, ringtone?: RingtoneId) => {
      setPendingSimCall(null);
      rotaryAudio.stopRinging();
      rotaryAudio.startRingback(settings.rotaryVolume);

      setCallState({
        phase: 'outgoing',
        phone,
        name: name || findContactByPhone(phone)?.name,
        simSlot,
        startedAt: Date.now(),
        muted: false,
        speaker: false,
        held: false,
        dtmfOpen: false,
        dtmfDigits: '',
        ringtone: ringtone || settings.defaultRingtone,
      });

      if (outgoingTimerRef.current) window.clearTimeout(outgoingTimerRef.current);
      // Realistic preview connection after 2.4s so active call controls can be tested
      outgoingTimerRef.current = window.setTimeout(() => {
        rotaryAudio.stopRingback();
        setCallState((prev) => {
          if (prev.phase !== 'outgoing') return prev;
          return { ...prev, phase: 'active', connectedAt: Date.now() };
        });
      }, 2400);
    },
    [findContactByPhone, settings.defaultRingtone, settings.rotaryVolume]
  );

  const initiateCall = useCallback(
    (rawPhone?: string, name?: string, ringtone?: RingtoneId) => {
      const targetPhone = (rawPhone ?? dialedNumber).trim();
      if (!targetPhone) {
        // Redial most recent outgoing if dial field is empty
        const lastOut = recents.find((r) => r.direction === 'outgoing');
        if (lastOut) {
          setDialedNumber(lastOut.phone);
          showToast(`Loaded last dialed: ${lastOut.name || formatPhoneDisplay(lastOut.phone)}`);
        } else {
          showToast('Dial a number first');
        }
        return;
      }

      const contact = findContactByPhone(targetPhone);
      const resolvedName = name || contact?.name;
      const resolvedTone = ringtone || contact?.ringtone || settings.defaultRingtone;

      if (settings.askSimEveryCall) {
        setPendingSimCall({ phone: targetPhone, name: resolvedName, ringtone: resolvedTone });
      } else {
        beginOutgoingCall(targetPhone, settings.defaultSim, resolvedName, resolvedTone);
      }
    },
    [
      beginOutgoingCall,
      dialedNumber,
      findContactByPhone,
      recents,
      settings.askSimEveryCall,
      settings.defaultRingtone,
      settings.defaultSim,
      showToast,
    ]
  );

  const simulateIncoming = useCallback(() => {
    const sample = contacts[Math.floor(Math.random() * Math.min(3, contacts.length))] || INITIAL_CONTACTS[0];
    if (blockedNumbers.includes(sample.phone)) {
      showToast(`Call screened & blocked from ${sample.name}`);
      return;
    }
    rotaryAudio.stopRingback();
    rotaryAudio.startRinging(sample.ringtone || settings.defaultRingtone, settings.ringingVolume);
    setCallState({
      phase: 'incoming',
      phone: sample.phone,
      name: sample.name,
      simSlot: settings.defaultSim,
      startedAt: Date.now(),
      muted: false,
      speaker: false,
      held: false,
      dtmfOpen: false,
      dtmfDigits: '',
      ringtone: sample.ringtone || settings.defaultRingtone,
    });
  }, [blockedNumbers, contacts, settings.defaultRingtone, settings.defaultSim, settings.ringingVolume, showToast]);

  const handleAnswerCall = useCallback(() => {
    rotaryAudio.stopRinging();
    setCallState((prev) => {
      if (prev.phase !== 'incoming') return prev;
      return { ...prev, phase: 'active', connectedAt: Date.now() };
    });
  }, []);

  const handleEndCall = useCallback(() => {
    rotaryAudio.stopRinging();
    rotaryAudio.stopRingback();
    if (outgoingTimerRef.current) window.clearTimeout(outgoingTimerRef.current);

    setCallState((prev) => {
      if (prev.phase === 'idle' || prev.phase === 'ended') return prev;
      const durationSec =
        prev.phase === 'active' && prev.connectedAt
          ? Math.max(1, Math.floor((Date.now() - prev.connectedAt) / 1000))
          : 0;

      const direction =
        prev.phase === 'incoming'
          ? 'missed'
          : prev.phase === 'outgoing'
            ? 'outgoing'
            : prev.connectedAt && prev.ringtone
              ? 'outgoing'
              : 'incoming';

      const newRecord: CallRecord = {
        id: `r-${Date.now()}`,
        name: prev.name,
        phone: prev.phone,
        direction: prev.phase === 'incoming' ? 'missed' : direction,
        timestamp: Date.now(),
        durationSec,
        simSlot: prev.simSlot,
      };
      setRecents((old) => [newRecord, ...old].slice(0, 100));

      return { ...prev, phase: 'ended', endReason: prev.phase === 'incoming' ? 'Call Declined' : 'Call Ended' };
    });

    if (endedTimerRef.current) window.clearTimeout(endedTimerRef.current);
    endedTimerRef.current = window.setTimeout(() => {
      setCallState({ phase: 'idle' });
    }, 900);
  }, []);

  const handleDigitDialed = useCallback((digit: string) => {
    setDialedNumber((prev) => (prev.length >= 16 ? prev : prev + digit));
  }, []);

  const handleDeleteDigit = useCallback(() => {
    setDialedNumber((prev) => prev.slice(0, -1));
  }, []);

  const handleClearDigits = useCallback(() => {
    setDialedNumber('');
  }, []);

  const handleAddContact = useCallback(
    (contact: Omit<Contact, 'id'>) => {
      setContacts((prev) => [{ ...contact, id: `c-${Date.now()}` }, ...prev]);
      showToast(`Saved ${contact.name}`);
    },
    [showToast]
  );

  const handleUpdateContact = useCallback(
    (updated: Contact) => {
      setContacts((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      showToast(`Updated ${updated.name}`);
    },
    [showToast]
  );

  const handleDeleteContact = useCallback(
    (id: string) => {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      showToast('Contact removed');
    },
    [showToast]
  );

  const handleToggleBlock = useCallback(
    (phone: string) => {
      setBlockedNumbers((prev) => {
        if (prev.includes(phone)) {
          showToast('Number unblocked');
          return prev.filter((n) => n !== phone);
        }
        showToast('Number blocked via screening list');
        return [...prev, phone];
      });
    },
    [showToast]
  );

  const handleSaveUnknown = useCallback(
    (phone: string) => {
      setContacts((prev) => [
        {
          id: `c-${Date.now()}`,
          name: `Desk ${formatPhoneDisplay(phone).slice(-4)}`,
          phone,
          ringtone: settings.defaultRingtone,
        },
        ...prev,
      ]);
      setRecents((prev) =>
        prev.map((r) => (r.phone === phone && !r.name ? { ...r, name: `Desk ${formatPhoneDisplay(phone).slice(-4)}` } : r))
      );
      showToast('Added to Contacts');
      setTab('contacts');
    },
    [settings.defaultRingtone, showToast]
  );

  // Active wallpaper style
  const selectedWallpaper = WALLPAPERS.find((w) => w.id === settings.wallpaper) || WALLPAPERS[0];
  const backdropStyle: React.CSSProperties = selectedWallpaper.preview
    ? {
        backgroundImage:
          settings.theme === 'dark'
            ? `linear-gradient(180deg, rgba(18,12,8,0.52) 0%, rgba(12,8,5,0.72) 100%), url(${selectedWallpaper.preview})`
            : `linear-gradient(180deg, rgba(242,231,210,0.68) 0%, rgba(226,210,182,0.82) 100%), url(${selectedWallpaper.preview})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : {
        background:
          settings.theme === 'dark'
            ? 'radial-gradient(circle at 30% 20%, #2d2116 0%, #140e0a 100%)'
            : 'radial-gradient(circle at 30% 20%, #f8f1e4 0%, #e1d2b6 100%)',
      };

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'contacts', label: 'Contacts', icon: <BookUser className="h-5 w-5" /> },
    { id: 'recents', label: 'Recents', icon: <Clock className="h-5 w-5" /> },
    { id: 'dial', label: 'Dial', icon: <Phone className="h-5 w-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-5 w-5" /> },
  ];

  const renderLedgerPanel = () => {
    if (tab === 'contacts') {
      return (
        <ContactsView
          contacts={contacts}
          ringingVolume={settings.ringingVolume}
          onCall={initiateCall}
          onAddContact={handleAddContact}
          onUpdateContact={handleUpdateContact}
          onDeleteContact={handleDeleteContact}
          blockedNumbers={blockedNumbers}
          onToggleBlock={handleToggleBlock}
        />
      );
    }
    if (tab === 'recents') {
      return (
        <RecentsView
          recents={recents}
          blockedNumbers={blockedNumbers}
          onCall={initiateCall}
          onToggleBlock={handleToggleBlock}
          onSaveUnknown={handleSaveUnknown}
          onClearRecents={() => {
            setRecents([]);
            showToast('Call log cleared');
          }}
        />
      );
    }
    if (tab === 'settings') {
      return (
        <SettingsView
          settings={settings}
          contacts={contacts}
          onChange={updateSettings}
          onSimulateIncoming={simulateIncoming}
        />
      );
    }
    return (
      <StudioOverviewPanel
        contacts={contacts}
        defaultSim={settings.defaultSim}
        askSimEveryCall={settings.askSimEveryCall}
        onCall={initiateCall}
        onSimulateIncoming={simulateIncoming}
        onSelectDefaultSim={(sim) => updateSettings({ defaultSim: sim })}
        onNavigateTab={(t) => setTab(t)}
      />
    );
  };

  return (
    <div
      className={`min-h-screen w-full transition-colors ${settings.batterySaver ? 'battery-saver' : ''}`}
      style={backdropStyle}
    >
      {/* Subtle toast notification */}
      {toast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-amber-500/45 bg-[#1b130d]/95 px-4 py-2 text-xs text-amber-100 shadow-xl backdrop-blur-sm whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Main Responsive Layout */}
      <div className="mx-auto flex min-h-screen w-full max-w-[1140px] flex-col items-center justify-center px-0 py-0 lg:flex-row lg:items-stretch lg:gap-7 lg:px-8 lg:py-8">
        {/* PRIMARY DEVICE: Glossy Black Bakelite Rotary Telephone */}
        <section
          className={`bakelite-shell relative flex w-full flex-col justify-between lg:w-[412px] lg:shrink-0 lg:rounded-[34px] lg:border lg:border-amber-500/28 ${
            tab !== 'dial' ? 'hidden lg:flex' : 'flex min-h-screen lg:min-h-[760px]'
          }`}
          aria-label="Rotary dail telephone chassis"
        >
          <div className="flex flex-1 flex-col items-center justify-between px-5 pt-4 pb-20 lg:pb-5">
            {/* Classic Curved Handset & Title */}
            <div className="w-full">
              <VintageHandsetHeader />

              {/* Engraved Brass & Cream Number Plate */}
              <div className="brass-bezel mx-auto mt-1 w-full rounded-[14px] p-[2.5px]">
                <div className="ivory-plate flex min-h-[78px] flex-col items-center justify-center rounded-[11px] px-4 py-2.5">
                  <div className="flex w-full items-center justify-between text-[10px] tracking-[0.14em] text-[#6d4f24]">
                    <span>{settings.defaultSim === 'sim1' ? 'SIM 1' : 'SIM 2'}</span>
                    <span>{matchedDialContact ? matchedDialContact.name : 'READY'}</span>
                  </div>
                  <div
                    className="engraved-dark mt-0.5 w-full overflow-x-auto text-center font-display text-[32px] font-bold leading-tight tracking-[0.06em] tabular-nums whitespace-nowrap"
                    aria-live="polite"
                  >
                    {dialedNumber ? formatPhoneDisplay(dialedNumber) : '—'}
                  </div>
                </div>
              </div>
            </div>

            {/* Authentic Rotating Mechanical Brass Dial */}
            <div className="my-3 flex items-center justify-center">
              <RotaryDial
                onDigitDialed={handleDigitDialed}
                volume={settings.rotaryVolume}
                dialSpeed={settings.dialSpeed}
                vibrateOnDial={settings.vibrateOnDial}
                hapticFeedback={settings.hapticFeedback}
                batterySaver={settings.batterySaver}
                lineLabel="Rotary dail"
              />
            </div>

            {/* Classic Action Row: Clear · Receiver Call Button · Delete */}
            <div className="grid w-full max-w-[330px] grid-cols-[1fr_auto_1fr] items-center gap-4 pt-1">
              <button
                onClick={handleClearDigits}
                disabled={!dialedNumber}
                className="copper-control flex h-12 items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-amber-100/90 cursor-pointer disabled:opacity-40"
                aria-label="Clear number"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>

              <button
                onClick={() => initiateCall()}
                className="handset-call-btn flex h-[68px] w-[68px] items-center justify-center rounded-full text-amber-50 cursor-pointer"
                aria-label={dialedNumber ? `Call ${dialedNumber}` : 'Redial last number'}
                title={dialedNumber ? 'Place Call' : 'Tap to load last dialed number'}
              >
                <Phone className="h-7 w-7" />
              </button>

              <button
                onClick={handleDeleteDigit}
                disabled={!dialedNumber}
                className="copper-control flex h-12 items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-amber-100/90 cursor-pointer disabled:opacity-40"
                aria-label="Delete last digit"
              >
                <Delete className="h-4 w-4" />
                Delete
              </button>
            </div>
          </div>

          {/* Desktop Integrated Bottom Rail inside Phone Chassis */}
          <nav
            className="hidden lg:grid grid-cols-4 border-t border-amber-500/20 bg-black/55 px-2 py-1.5 rounded-b-[34px]"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-lg transition-colors cursor-pointer ${
                    active ? 'text-amber-300' : 'text-amber-100/55 hover:text-amber-100/90'
                  }`}
                >
                  {item.icon}
                  <span className="text-[10px] font-medium tracking-[0.04em]">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </section>

        {/* SECONDARY PANEL: Luxury Antique Ledger (Desktop always visible, Mobile when tab != dial) */}
        <main
          className={`w-full flex-1 flex-col overflow-hidden bg-[var(--surface-ledger)] text-[var(--ink-primary)] border-[var(--line-hairline)] lg:flex lg:max-h-[790px] lg:rounded-[26px] lg:border lg:shadow-2xl ${
            tab === 'dial' ? 'hidden lg:flex' : 'flex min-h-screen pb-[68px] lg:min-h-0 lg:pb-0'
          }`}
        >
          {renderLedgerPanel()}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (Compact 64px <= 15% cap) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 border-t border-amber-500/25 bg-[#120d09]/95 backdrop-blur-md lg:hidden"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 cursor-pointer ${
                active ? 'text-amber-300' : 'text-amber-100/60'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-medium tracking-[0.04em]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Dual-SIM Selection Modal */}
      {pendingSimCall && (
        <SimSelectModal
          phone={pendingSimCall.phone}
          contactName={pendingSimCall.name}
          onSelect={(sim) =>
            beginOutgoingCall(
              pendingSimCall.phone,
              sim,
              pendingSimCall.name,
              pendingSimCall.ringtone
            )
          }
          onClose={() => setPendingSimCall(null)}
        />
      )}

      {/* Full-Screen Vintage Call Interface */}
      <CallScreens
        call={callState}
        rotaryVolume={settings.rotaryVolume}
        onAnswer={handleAnswerCall}
        onEnd={handleEndCall}
        onToggleMute={() =>
          setCallState((prev) =>
            prev.phase === 'active' || prev.phase === 'outgoing'
              ? { ...prev, muted: !prev.muted }
              : prev
          )
        }
        onToggleSpeaker={() =>
          setCallState((prev) =>
            prev.phase === 'active' || prev.phase === 'outgoing'
              ? { ...prev, speaker: !prev.speaker }
              : prev
          )
        }
        onToggleHold={() =>
          setCallState((prev) =>
            prev.phase === 'active' ? { ...prev, held: !prev.held } : prev
          )
        }
        onToggleDtmf={() =>
          setCallState((prev) =>
            prev.phase === 'active' ? { ...prev, dtmfOpen: !prev.dtmfOpen } : prev
          )
        }
        onDtmfDigit={(d) =>
          setCallState((prev) =>
            prev.phase === 'active' ? { ...prev, dtmfDigits: (prev.dtmfDigits + d).slice(-14) } : prev
          )
        }
        onAddSecondCall={(phone) => {
          setCallState((prev) =>
            prev.phase === 'active'
              ? { ...prev, held: true, secondCallPhone: phone }
              : prev
          );
          showToast(`Holding current line · dialed ${formatPhoneDisplay(phone)}`);
        }}
      />
    </div>
  );
}
