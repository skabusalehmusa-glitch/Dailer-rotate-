export type AppTab = 'dial' | 'contacts' | 'recents' | 'settings';

export type CallDirection = 'incoming' | 'outgoing' | 'missed';

export type RingtoneId =
  | 'double-brass-bell'
  | 'parlor-chime'
  | 'london-exchange'
  | 'continental-tremolo'
  | 'whisper-gong';

export type WallpaperId = 'walnut-study' | 'bankers-leather' | 'obsidian-bakelite' | 'aged-parchment';

export type SimSlotId = 'sim1' | 'sim2';

export interface SimLine {
  id: SimSlotId;
  slotLabel: string;
  carrierName: string;
  number: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  role?: string;
  city?: string;
  notes?: string;
  ringtone: RingtoneId;
  favorite?: boolean;
}

export interface CallRecord {
  id: string;
  name?: string;
  phone: string;
  direction: CallDirection;
  timestamp: number;
  durationSec: number;
  simSlot: SimSlotId;
}

export interface AppSettings {
  rotaryVolume: number;       // 0 - 1
  ringingVolume: number;      // 0 - 1
  defaultRingtone: RingtoneId;
  wallpaper: WallpaperId;
  dialSpeed: number;          // 0.6 (slow heavy spring) - 1.5 (brisk modern spring)
  vibrateOnDial: boolean;
  hapticFeedback: boolean;
  theme: 'dark' | 'light';
  batterySaver: boolean;
  askSimEveryCall: boolean;
  defaultSim: SimSlotId;
}

export type ActiveCallState =
  | { phase: 'idle' }
  | {
      phase: 'incoming' | 'outgoing' | 'active' | 'ended';
      phone: string;
      name?: string;
      simSlot: SimSlotId;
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
    };

export interface UpdateReleaseInfo {
  currentVersion: string;
  latestVersion: string;
  publishedDate: string;
  packageId: string;
  signingFingerprint: string;
  apkSizeMb: number;
  notes: string[];
  githubRepo: string;
}
