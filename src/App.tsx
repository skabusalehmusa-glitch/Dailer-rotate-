import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookUser, Clock, Delete, MoreVertical, Phone, RotateCcw } from 'lucide-react';
import {
  BACKDROPS,
  EMERGENCY_NUMBERS,
  INITIAL_CONTACTS,
  INITIAL_RECENTS,
  DEFAULT_SETTINGS,
  evaluateIncomingCall,
  formatIndianPhone,
  getEmergencyLabel,
  isEmergencyNumber,
  isTraiSpamPrefix,
  normalizeIndianKey,
} from './data/seed';
import { rotaryAudio } from './audio/rotaryAudio';
import {
  ActiveCallState,
  AppSettings,
  AppTab,
  CallRecord,
  Contact,
  IndianCarrier,
  RingtoneId,
  SimSlotId,
} from './types';
import { RotaryDial } from './components/RotaryDial';
import { RecentsView } from './components/RecentsView';
import { ContactsView } from './components/ContactsView';
import { OverflowMenuSheet } from './components/OverflowMenuSheet';
import { SimSelectModal } from './components/SimSelectModal';
import { CallScreens } from './components/CallScreens';

const KEYS = {
  contacts: 'rotary_dail_in_contacts_v2',
  recents: 'rotary_dail_in_recents_v2',
  settings: 'rotary_dail_in_settings_v3',
  blocked: 'rotary_dail_in_blocked_v2',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [tab, setTab] = useState<AppTab>('dial');
  const [dialed, setDialed] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const [contacts, setContacts] = useState<Contact[]>(() => loadJson(KEYS.contacts, INITIAL_CONTACTS));
  const [recents, setRecents] = useState<CallRecord[]>(() => loadJson(KEYS.recents, INITIAL_RECENTS));
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = loadJson<Partial<AppSettings>>(KEYS.settings, {});
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      rules: { ...DEFAULT_SETTINGS.rules, ...(saved.rules || {}) },
    };
  });
  const [blockedNumbers, setBlockedNumbers] = useState<string[]>(() => loadJson(KEYS.blocked, []));

  const [pendingSimCall, setPendingSimCall] = useState<{
    phone: string;
    name?: string;
    ringtone: RingtoneId;
  } | null>(null);
  const [callState, setCallState] = useState<ActiveCallState>({ phase: 'idle' });
  const [toast, setToast] = useState<string | null>(null);

  const outgoingTimerRef = useRef<number | null>(null);
  const endedTimerRef = useRef<number | null>(null);

  useEffect(() => localStorage.setItem(KEYS.contacts, JSON.stringify(contacts)), [contacts]);
  useEffect(() => localStorage.setItem(KEYS.recents, JSON.stringify(recents)), [recents]);
  useEffect(() => localStorage.setItem(KEYS.settings, JSON.stringify(settings)), [settings]);
  useEffect(() => localStorage.setItem(KEYS.blocked, JSON.stringify(blockedNumbers)), [blockedNumbers]);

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
    window.setTimeout(() => setToast((p) => (p === msg ? null : p)), 2800);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateRules = useCallback((patch: Partial<AppSettings['rules']>) => {
    setSettings((prev) => ({ ...prev, rules: { ...prev.rules, ...patch } }));
  }, []);

  const blockedKeys = useMemo(
    () => new Set(blockedNumbers.map((n) => normalizeIndianKey(n))),
    [blockedNumbers]
  );

  const allowlistKeys = useMemo(
    () => new Set(contacts.filter((c) => c.allowlisted).map((c) => normalizeIndianKey(c.phone))),
    [contacts]
  );

  const missedCount = useMemo(
    () => recents.filter((r) => r.direction === 'missed' && r.unreadMissed).length,
    [recents]
  );

  const findContact = useCallback(
    (phone: string) => {
      const k = normalizeIndianKey(phone);
      if (!k) return undefined;
      return contacts.find((c) => normalizeIndianKey(c.phone) === k);
    },
    [contacts]
  );

  const matchedDialContact = useMemo(() => (dialed ? findContact(dialed) : undefined), [dialed, findContact]);
  const emergencyLabel = useMemo(() => (dialed ? getEmergencyLabel(dialed) : undefined), [dialed]);
  const spamWarning = useMemo(() => (dialed ? isTraiSpamPrefix(dialed) : false), [dialed]);

  const activeCarrier: IndianCarrier =
    settings.rules.defaultSim === 'sim1' ? settings.rules.sim1Carrier : settings.rules.sim2Carrier;
  const activeSimLabel = settings.rules.defaultSim === 'sim1' ? 'SIM 1' : 'SIM 2';

  const beginOutgoingCall = useCallback(
    (phone: string, simSlot: SimSlotId, carrier: IndianCarrier, name?: string, ringtone?: RingtoneId) => {
      setPendingSimCall(null);
      rotaryAudio.stopRinging();
      if (!settings.muteEffects) rotaryAudio.playReceiverPickup(settings.receiverVolume);
      rotaryAudio.startRingback(settings.muteEffects ? 0 : settings.rotaryVolume);

      const isEmergency = isEmergencyNumber(phone);
      const formatted = isEmergency ? phone : formatIndianPhone(phone);

      setCallState({
        phase: 'outgoing',
        phone: formatted,
        name: name || findContact(phone)?.name || getEmergencyLabel(phone),
        simSlot,
        carrier,
        startedAt: Date.now(),
        muted: false,
        speaker: false,
        held: false,
        dtmfOpen: false,
        dtmfDigits: '',
        ringtone: ringtone || settings.defaultRingtone,
        isEmergency,
        isSpam: isTraiSpamPrefix(phone),
      });

      if (outgoingTimerRef.current) window.clearTimeout(outgoingTimerRef.current);
      outgoingTimerRef.current = window.setTimeout(() => {
        rotaryAudio.stopRingback();
        setCallState((prev) =>
          prev.phase === 'outgoing' ? { ...prev, phase: 'active', connectedAt: Date.now() } : prev
        );
      }, 2200);
    },
    [findContact, settings.defaultRingtone, settings.muteEffects, settings.receiverVolume, settings.rotaryVolume]
  );

  const initiateCall = useCallback(
    (rawPhone?: string, name?: string, ringtone?: RingtoneId) => {
      const target = (rawPhone ?? dialed).trim();
      if (!target) {
        const lastOut = recents.find((r) => r.direction === 'outgoing');
        if (lastOut) {
          setDialed(normalizeIndianKey(lastOut.phone));
          showToast(`Redial ready: ${lastOut.name || formatIndianPhone(lastOut.phone)}`);
        } else {
          showToast('Dial a number first');
        }
        return;
      }

      const contact = findContact(target);
      const resolvedName = name || contact?.name || getEmergencyLabel(target);
      const resolvedTone = ringtone || contact?.ringtone || settings.defaultRingtone;

      if (isEmergencyNumber(target) || !settings.rules.askSimEveryCall) {
        beginOutgoingCall(target, settings.rules.defaultSim, activeCarrier, resolvedName, resolvedTone);
      } else {
        setPendingSimCall({ phone: target, name: resolvedName, ringtone: resolvedTone });
      }
    },
    [
      activeCarrier,
      beginOutgoingCall,
      dialed,
      findContact,
      recents,
      settings.defaultRingtone,
      settings.rules.askSimEveryCall,
      settings.rules.defaultSim,
      showToast,
    ]
  );

  const handleSimulateIncoming = useCallback(
    (mode: 'contact' | 'allowlist' | 'spam140' | 'unknown' | 'private') => {
      let phone = '+91 98301 51904';
      let name: string | undefined;
      let tone: RingtoneId = settings.defaultRingtone;

      if (mode === 'allowlist') {
        const allowed = contacts.find((c) => c.allowlisted) || contacts[0];
        phone = allowed.phone;
        name = allowed.name;
        tone = allowed.ringtone;
      } else if (mode === 'contact') {
        const reg = contacts.find((c) => !c.allowlisted) || contacts[0];
        phone = reg.phone;
        name = reg.name;
        tone = reg.ringtone;
      } else if (mode === 'spam140') {
        phone = '+91 14088 55210';
      } else if (mode === 'unknown') {
        phone = '+91 97112 44019';
      } else {
        phone = 'Private';
      }

      const decision = evaluateIncomingCall(phone, contacts, blockedNumbers, settings.rules);
      if (!decision.allowed) {
        const entry: CallRecord = {
          id: `r-${Date.now()}`,
          name,
          phone,
          direction: 'missed',
          unreadMissed: true,
          timestamp: Date.now(),
          durationSec: 0,
          simSlot: settings.rules.defaultSim,
          carrier: activeCarrier,
          spamFlag: decision.isSpam,
          blockedReason: decision.reason,
        };
        setRecents((prev) => [entry, ...prev].slice(0, 120));
        showToast(decision.reason || 'Call screened');
        return;
      }

      rotaryAudio.stopRingback();
      rotaryAudio.startRinging(tone, settings.ringingVolume);
      setCallState({
        phase: 'incoming',
        phone,
        name,
        simSlot: settings.rules.defaultSim,
        carrier: activeCarrier,
        startedAt: Date.now(),
        muted: false,
        speaker: false,
        held: false,
        dtmfOpen: false,
        dtmfDigits: '',
        ringtone: tone,
        isAllowlisted: decision.isAllowlisted,
        isSpam: decision.isSpam,
      });
    },
    [activeCarrier, blockedNumbers, contacts, settings.defaultRingtone, settings.ringingVolume, settings.rules, showToast]
  );

  const handleAnswer = useCallback(() => {
    rotaryAudio.stopRinging();
    if (!settings.muteEffects) rotaryAudio.playReceiverPickup(settings.receiverVolume);
    setCallState((prev) =>
      prev.phase === 'incoming' ? { ...prev, phase: 'active', connectedAt: Date.now() } : prev
    );
  }, [settings.muteEffects, settings.receiverVolume]);

  const finishCall = useCallback(
    (endReason?: string, smsSentText?: string) => {
      rotaryAudio.stopRinging();
      rotaryAudio.stopRingback();
      if (!settings.muteEffects) rotaryAudio.playReceiverHangup(settings.receiverVolume);
      if (outgoingTimerRef.current) window.clearTimeout(outgoingTimerRef.current);

      setCallState((prev) => {
        if (prev.phase === 'idle' || prev.phase === 'ended') return prev;
        const durationSec =
          prev.phase === 'active' && prev.connectedAt
            ? Math.max(1, Math.floor((Date.now() - prev.connectedAt) / 1000))
            : 0;
        const isMissed = prev.phase === 'incoming';

        const rec: CallRecord = {
          id: `r-${Date.now()}`,
          name: prev.name,
          phone: prev.phone,
          direction: isMissed ? 'missed' : prev.connectedAt ? 'outgoing' : 'outgoing',
          unreadMissed: isMissed,
          timestamp: Date.now(),
          durationSec,
          simSlot: prev.simSlot,
          carrier: prev.carrier,
          spamFlag: prev.isSpam,
        };
        setRecents((old) => [rec, ...old].slice(0, 120));

        return {
          ...prev,
          phase: 'ended',
          endReason: endReason || (isMissed ? 'Declined' : 'Call Ended'),
          smsSentText,
        };
      });

      if (endedTimerRef.current) window.clearTimeout(endedTimerRef.current);
      endedTimerRef.current = window.setTimeout(() => setCallState({ phase: 'idle' }), 1100);
    },
    [settings.muteEffects, settings.receiverVolume]
  );

  const handleToggleBlock = useCallback(
    (phone: string) => {
      const k = normalizeIndianKey(phone);
      setBlockedNumbers((prev) => {
        const exists = prev.some((n) => normalizeIndianKey(n) === k);
        if (exists) {
          showToast('Number unblocked');
          return prev.filter((n) => normalizeIndianKey(n) !== k);
        }
        showToast('Number blocked');
        return [...prev, formatIndianPhone(phone)];
      });
    },
    [showToast]
  );

  const handleToggleAllowlist = useCallback(
    (phone: string, name?: string) => {
      const k = normalizeIndianKey(phone);
      const existing = contacts.find((c) => normalizeIndianKey(c.phone) === k);
      if (existing) {
        setContacts((prev) =>
          prev.map((c) => (c.id === existing.id ? { ...c, allowlisted: !c.allowlisted } : c))
        );
        showToast(existing.allowlisted ? 'Removed from Allowlist' : 'Added to Allowlist (bypasses DND)');
      } else {
        setContacts((prev) => [
          {
            id: `c-${Date.now()}`,
            name: name || `Caller ${k.slice(-4)}`,
            phone: formatIndianPhone(phone),
            ringtone: settings.defaultRingtone,
            allowlisted: true,
          },
          ...prev,
        ]);
        showToast('Saved to Allowlist');
      }
    },
    [contacts, settings.defaultRingtone, showToast]
  );

  const handleSaveUnknown = useCallback(
    (phone: string) => {
      const formatted = formatIndianPhone(phone);
      const label = `Contact ${normalizeIndianKey(phone).slice(-4)}`;
      setContacts((prev) => [
        { id: `c-${Date.now()}`, name: label, phone: formatted, ringtone: settings.defaultRingtone },
        ...prev,
      ]);
      setRecents((prev) =>
        prev.map((r) => (normalizeIndianKey(r.phone) === normalizeIndianKey(phone) && !r.name ? { ...r, name: label } : r))
      );
      showToast('Saved to Contacts');
      setTab('contacts');
    },
    [settings.defaultRingtone, showToast]
  );

  const handleMissedOpened = useCallback(() => {
    setRecents((prev) => prev.map((r) => (r.direction === 'missed' && r.unreadMissed ? { ...r, unreadMissed: false } : r)));
  }, []);

  const backdrop = BACKDROPS.find((b) => b.id === settings.backdrop) || BACKDROPS[0];

  const backdropStyle: React.CSSProperties = backdrop.image
    ? {
        backgroundImage: `linear-gradient(180deg, rgba(6,6,8,0.68) 0%, rgba(4,4,6,0.88) 100%), url(${backdrop.image})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : {
        background:
          'radial-gradient(ellipse 95% 55% at 50% 0%, rgba(255,255,255,0.09) 0%, rgba(24,24,30,0.45) 38%, rgba(5,5,7,1) 78%), radial-gradient(circle at 85% 88%, rgba(160,170,190,0.08) 0%, transparent 50%), #050507',
      };

  return (
    <div
      className={`min-h-screen w-full flex justify-center ${settings.batterySaver ? 'battery-saver' : ''}`}
      style={backdropStyle}
    >
      {/* Subtle transient confirmation */}
      {toast && (
        <div
          role="status"
          className="glass-panel fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-xs text-[var(--ink-ivory)] whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Clean Full-Screen Mobile App Column (Zero desktop side panel) */}
      <div className="relative flex min-h-screen w-full max-w-[440px] flex-col">
        {tab === 'dial' && (
          <div className="flex flex-1 flex-col justify-between px-4 pt-4 pb-24">
            {/* Minimal Top Row: +91 & Active Carrier · 3-dot Menu (⋮) */}
            <header className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs tracking-[0.1em] text-[var(--ink-sand)]">
                <span className="font-mono-tech text-[var(--ink-brass)]">+91</span>
                <span>·</span>
                <span>{settings.rules.askSimEveryCall ? 'Ask SIM' : activeSimLabel}</span>
                {settings.rules.dndEnabled && <span>· DND</span>}
              </div>
              <button
                onClick={() => setMenuOpen(true)}
                className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-brass)] cursor-pointer"
                aria-label="More options"
              >
                <MoreVertical className="h-5 w-5" />
              </button>
            </header>

            {/* Frosted Black Glass +91 Number Display Plate */}
            <div className="mt-2">
              <div className="glass-plate rounded-[22px] px-4 py-3.5 text-center">
                <div className="min-h-[16px] text-[11px] tracking-[0.06em] text-[var(--ink-sand)] truncate">
                  {matchedDialContact
                    ? matchedDialContact.name
                    : emergencyLabel
                      ? emergencyLabel
                      : spamWarning
                        ? 'TRAI 140/160 Telemarketer Prefix'
                        : 'India (+91)'}
                </div>
                <div
                  className="engraved-ink mt-0.5 min-h-[42px] overflow-x-auto font-display text-[34px] font-bold leading-tight tracking-[0.04em] tabular-nums whitespace-nowrap"
                  aria-live="polite"
                >
                  {dialed ? formatIndianPhone(dialed) : '+91'}
                </div>
              </div>

              {/* Quick Emergency Strip when dial plate is empty */}
              {!dialed && (
                <div className="mt-2.5 flex items-center justify-center gap-2">
                  {EMERGENCY_NUMBERS.map((e) => (
                    <button
                      key={e.number}
                      onClick={() => initiateCall(e.number, e.label)}
                      className="glass-btn min-h-[30px] rounded-full px-2.5 font-mono-tech text-[11px] text-[var(--ink-sand)] hover:text-[var(--ink-ivory)] cursor-pointer"
                      title={e.label}
                    >
                      {e.number}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Center Mechanical Antique Rotary Dial */}
            <div className="my-2 flex items-center justify-center">
              <RotaryDial
                onDigitDialed={(d) => setDialed((prev) => (prev.length >= 12 ? prev : prev + d))}
                volume={settings.rotaryVolume}
                muteEffects={settings.muteEffects}
                dialSpeed={settings.dialSpeed}
                vibrateOnDial={settings.vibrateOnDial}
                hapticFeedback={settings.hapticFeedback}
                batterySaver={settings.batterySaver}
                carrierLabel={activeSimLabel}
              />
            </div>

            {/* Classic Action Row: Clear · Receiver Call · Delete */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-2">
              <button
                onClick={() => setDialed('')}
                disabled={!dialed}
                className="glass-btn flex h-12 items-center justify-center gap-1.5 rounded-2xl text-xs font-medium text-[var(--ink-ivory)] cursor-pointer disabled:opacity-35"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>

              <button
                onClick={() => initiateCall()}
                className="brass-call-btn flex h-[70px] w-[70px] items-center justify-center rounded-full text-amber-50 cursor-pointer"
                aria-label="Place call"
              >
                <Phone className="h-7 w-7" />
              </button>

              <button
                onClick={() => setDialed((prev) => prev.slice(0, -1))}
                disabled={!dialed}
                className="glass-btn flex h-12 items-center justify-center gap-1.5 rounded-2xl text-xs font-medium text-[var(--ink-ivory)] cursor-pointer disabled:opacity-35"
              >
                <Delete className="h-4 w-4" />
                Delete
              </button>
            </div>
          </div>
        )}

        {tab === 'recents' && (
          <RecentsView
            recents={recents}
            missedCount={missedCount}
            allowlistKeys={allowlistKeys}
            blockedKeys={blockedKeys}
            onOpenMenu={() => setMenuOpen(true)}
            onMissedOpened={handleMissedOpened}
            onCall={initiateCall}
            onToggleBlock={handleToggleBlock}
            onToggleAllowlist={handleToggleAllowlist}
            onSaveUnknown={handleSaveUnknown}
            onClearRecents={() => {
              setRecents([]);
              showToast('Call log cleared');
            }}
          />
        )}

        {tab === 'contacts' && (
          <ContactsView
            contacts={contacts}
            ringingVolume={settings.ringingVolume}
            blockedKeys={blockedKeys}
            onOpenMenu={() => setMenuOpen(true)}
            onCall={initiateCall}
            onAddContact={(c) => {
              setContacts((prev) => [{ ...c, id: `c-${Date.now()}` }, ...prev]);
              showToast(`Saved ${c.name}`);
            }}
            onUpdateContact={(c) => {
              setContacts((prev) => prev.map((x) => (x.id === c.id ? c : x)));
              showToast(`Updated ${c.name}`);
            }}
            onDeleteContact={(id) => {
              setContacts((prev) => prev.filter((x) => x.id !== id));
              showToast('Contact deleted');
            }}
            onToggleBlock={handleToggleBlock}
          />
        )}

        {/* EXACT 3-BUTTON BOTTOM BAR: 1. Dial  2. Recents  3. Contacts */}
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-3 left-1/2 z-40 grid w-[calc(100%-24px)] max-w-[416px] -translate-x-1/2 grid-cols-3 rounded-[22px] p-1.5 glass-panel"
        >
          {(
            [
              { id: 'dial', label: 'Dial', icon: <Phone className="h-5 w-5" /> },
              {
                id: 'recents',
                label: missedCount > 0 ? `Recents (${missedCount})` : 'Recents',
                icon: <Clock className="h-5 w-5" />,
              },
              { id: 'contacts', label: 'Contacts', icon: <BookUser className="h-5 w-5" /> },
            ] as { id: AppTab; label: string; icon: React.ReactNode }[]
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[16px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/14 text-white border border-white/25'
                    : 'text-[var(--ink-sand)] border border-transparent hover:text-white'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-medium whitespace-nowrap tabular-nums">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* 3-Dot Overflow Controls Sheet */}
      {menuOpen && (
        <OverflowMenuSheet
          settings={settings}
          contacts={contacts}
          blockedCount={blockedNumbers.length}
          onChange={updateSettings}
          onUpdateRules={updateRules}
          onSimulateIncoming={handleSimulateIncoming}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {/* Dual-SIM India Carrier Picker */}
      {pendingSimCall && (
        <SimSelectModal
          phone={pendingSimCall.phone}
          contactName={pendingSimCall.name}
          sim1Carrier={settings.rules.sim1Carrier}
          sim2Carrier={settings.rules.sim2Carrier}
          onSelect={(sim, carrier) =>
            beginOutgoingCall(
              pendingSimCall.phone,
              sim,
              carrier,
              pendingSimCall.name,
              pendingSimCall.ringtone
            )
          }
          onClose={() => setPendingSimCall(null)}
        />
      )}

      {/* Vintage Call Screen Overlay */}
      <CallScreens
        call={callState}
        rotaryVolume={settings.muteEffects ? 0 : settings.rotaryVolume}
        onAnswer={handleAnswer}
        onEnd={() => finishCall()}
        onDeclineWithSms={(text) => {
          showToast('SMS reply sent (preview)');
          finishCall('Declined with SMS', text);
        }}
        onToggleMute={() =>
          setCallState((p) => (p.phase === 'active' || p.phase === 'outgoing' ? { ...p, muted: !p.muted } : p))
        }
        onToggleSpeaker={() =>
          setCallState((p) => (p.phase === 'active' || p.phase === 'outgoing' ? { ...p, speaker: !p.speaker } : p))
        }
        onToggleHold={() =>
          setCallState((p) => (p.phase === 'active' ? { ...p, held: !p.held } : p))
        }
        onToggleDtmf={() =>
          setCallState((p) => (p.phase === 'active' ? { ...p, dtmfOpen: !p.dtmfOpen } : p))
        }
        onDtmfDigit={(d) =>
          setCallState((p) => (p.phase === 'active' ? { ...p, dtmfDigits: (p.dtmfDigits + d).slice(-14) } : p))
        }
        onAddSecondCall={(phone) => {
          setCallState((p) => (p.phase === 'active' ? { ...p, held: true, secondCallPhone: phone } : p));
          showToast(`Holding line · dialed ${formatIndianPhone(phone)}`);
        }}
      />
    </div>
  );
}
