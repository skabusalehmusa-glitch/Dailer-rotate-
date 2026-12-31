export type AppTab = 'dial' | 'recents' | 'contacts';

export type CallDirection = 'incoming' | 'outgoing' | 'missed';

export type IndianCarrier = 'Jio' | 'Airtel' | 'Vi' | 'BSNL';

export type SimSlotId = 'sim1' | 'sim2';

export type RingtoneId =
  | 'double-brass-bell'
  | 'parlor-chime'
  | 'london-exchange'
  | 'continental-tremolo'
  | 'whisper-gong';

export type BackdropId = 'obsidian-glass' | 'bakelite-noir' | 'teak-wood' | 'dark-tan-leather';

export interface SimLine {
  id: SimSlotId;
  slotLabel: string;
  carrier: IndianCarrier;
  number: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;        // Stored in +91 or raw digits format
  city?: string;
  notes?: string;
  ringtone: RingtoneId;
  allowlisted?: boolean; // Wish list / Allowlist — bypasses Block Unknown & DND
}

export interface CallRecord {
  id: string;
  name?: string;
  phone: string;
  direction: CallDirection;
  unreadMissed?: boolean;
  timestamp: number;
  durationSec: number;
  simSlot: SimSlotId;
  carrier: IndianCarrier;
  spamFlag?: boolean;
  blockedReason?: string;
}

export interface IndiaCallingRules {
  blockUnknown: boolean;
  blockPrivate: boolean;
  blockSpamPrefixes: boolean; // +91 140 / 160 TRAI telemarketing series
  dndEnabled: boolean;
  dndStart: string;           // "22:00"
  dndEnd: string;             // "07:00"
  sim1Carrier: IndianCarrier;
  sim2Carrier: IndianCarrier;
  askSimEveryCall: boolean;
  defaultSim: SimSlotId;
}

export interface AppSettings {
  rotaryVolume: number;       // 0 - 1
  receiverVolume: number;     // 0 - 1
  ringingVolume: number;      // 0 - 1
  muteEffects: boolean;
  defaultRingtone: RingtoneId;
  backdrop: BackdropId;
  dialSpeed: number;          // 0.6 - 1.5
  vibrateOnDial: boolean;
  hapticFeedback: boolean;
  batterySaver: boolean;
  rules: IndiaCallingRules;
}

export interface SmsTemplate {
  id: string;
  lang: 'EN' | 'HI';
  text: string;
}

export type ActiveCallState =
  | { phase: 'idle' }
  | {
      phase: 'incoming' | 'outgoing' | 'active' | 'ended';
      phone: string;
      name?: string;
      simSlot: SimSlotId;
      carrier: IndianCarrier;
      startedAt: number;
      connectedAt?: number;
      muted: boolean;
      speaker: boolean;
      held: boolean;
      secondCallPhone?: string;
      dtmfOpen: boolean;
      dtmfDigits: string;
      endReason?: string;
      ringtone: RingtoneId;
      isEmergency?: boolean;
      isAllowlisted?: boolean;
      isSpam?: boolean;
      smsSentText?: string;
    };

export type ScreeningDecision = {
  allowed: boolean;
  reason?: string;
  isAllowlisted?: boolean;
  isEmergency?: boolean;
  isSpam?: boolean;
};
