import { AppSettings, CallRecord, Contact, RingtoneId, SimLine, WallpaperId } from '../types';

export const APP_ID = 'com.rotarydail.app';
export const APP_NAME = 'Rotary dail';
export const APP_VERSION = '1.0.0';

export const RINGTONES: { id: RingtoneId; name: string; description: string }[] = [
  { id: 'double-brass-bell', name: 'Double Brass Bell', description: 'Classic 1930s twin-gong mechanical striker' },
  { id: 'parlor-chime', name: 'Parlor Chime', description: 'Warm alternating bronze bell tones' },
  { id: 'london-exchange', name: 'London Exchange', description: 'Paired cadence pulse ring (British style)' },
  { id: 'continental-tremolo', name: 'Continental Tremolo', description: 'Measured single-bell longEuropean ring' },
  { id: 'whisper-gong', name: 'Whisper Gong', description: 'Subdued single-strike brass desk bell' },
];

export const WALLPAPERS: { id: WallpaperId; name: string; preview: string; note: string }[] = [
  {
    id: 'walnut-study',
    name: 'Polished Walnut',
    preview: '/src/assets/images/walnut_desk_backdrop_1798723489786.jpg',
    note: 'American dark walnut desk grain',
  },
  {
    id: 'bankers-leather',
    name: 'Banker’s Leather',
    preview: '/src/assets/images/mahogany_leather_backdrop_1798723491768.jpg',
    note: 'Forest calfskin framed in mahogany',
  },
  {
    id: 'obsidian-bakelite',
    name: 'Obsidian Bakelite',
    preview: '/src/assets/images/bakelite_chassis_texture_1798723490233.jpg',
    note: 'Glossy phenolic resin finish',
  },
  {
    id: 'aged-parchment',
    name: 'Aged Parchment',
    preview: '',
    note: 'Warm linen stationery surface',
  },
];

export const SIM_LINES: SimLine[] = [
  { id: 'sim1', slotLabel: 'SIM 1', carrierName: 'Primary Cellular', number: '+1 415 555 0101' },
  { id: 'sim2', slotLabel: 'SIM 2', carrierName: 'Business Line', number: '+1 415 555 0198' },
];

export const INITIAL_CONTACTS: Contact[] = [
  {
    id: 'c-1',
    name: 'Arthur Pendelton',
    phone: '+1 415 555 0142',
    role: 'Horologist & Brass Restorer',
    city: 'San Francisco',
    notes: 'Dial spring calibration and bronze housing repairs.',
    ringtone: 'double-brass-bell',
    favorite: true,
  },
  {
    id: 'c-2',
    name: 'Eleanor Vance',
    phone: '+1 212 555 0187',
    role: 'Managing Editor',
    city: 'New York',
    notes: 'Prefers calls after 10:00 AM Eastern.',
    ringtone: 'london-exchange',
    favorite: true,
  },
  {
    id: 'c-3',
    name: 'Henrik Lindholm',
    phone: '+44 20 7946 0219',
    role: 'Industrial Designer',
    city: 'London',
    notes: 'Bakelite mold specification archive.',
    ringtone: 'continental-tremolo',
    favorite: true,
  },
  {
    id: 'c-4',
    name: 'Margaret O’Sullivan',
    phone: '+1 312 555 0164',
    role: 'Archivist',
    city: 'Chicago',
    notes: 'Hold 1938 Western Electric service diagrams.',
    ringtone: 'parlor-chime',
  },
  {
    id: 'c-5',
    name: 'Dr. Julian Mercer',
    phone: '+1 617 555 0128',
    role: 'Private Practice',
    city: 'Boston',
    notes: 'After-hours exchange desk.',
    ringtone: 'whisper-gong',
  },
  {
    id: 'c-6',
    name: 'Clara Ashford',
    phone: '+1 206 555 0193',
    role: 'Estate Attorney',
    city: 'Seattle',
    notes: 'Confirm delivery prior to Thursday.',
    ringtone: 'double-brass-bell',
  },
];

const now = Date.now();
const min = 60_000;
const hour = 60 * min;

export const INITIAL_RECENTS: CallRecord[] = [
  {
    id: 'r-1',
    name: 'Arthur Pendelton',
    phone: '+1 415 555 0142',
    direction: 'incoming',
    timestamp: now - 18 * min,
    durationSec: 264,
    simSlot: 'sim1',
  },
  {
    id: 'r-2',
    name: 'Eleanor Vance',
    phone: '+1 212 555 0187',
    direction: 'outgoing',
    timestamp: now - 2 * hour,
    durationSec: 512,
    simSlot: 'sim2',
  },
  {
    id: 'r-3',
    phone: '+1 800 555 0175',
    direction: 'missed',
    timestamp: now - 4 * hour,
    durationSec: 0,
    simSlot: 'sim1',
  },
  {
    id: 'r-4',
    name: 'Henrik Lindholm',
    phone: '+44 20 7946 0219',
    direction: 'missed',
    timestamp: now - 9 * hour,
    durationSec: 0,
    simSlot: 'sim2',
  },
  {
    id: 'r-5',
    name: 'Clara Ashford',
    phone: '+1 206 555 0193',
    direction: 'outgoing',
    timestamp: now - 27 * hour,
    durationSec: 185,
    simSlot: 'sim1',
  },
  {
    id: 'r-6',
    name: 'Margaret O’Sullivan',
    phone: '+1 312 555 0164',
    direction: 'incoming',
    timestamp: now - 49 * hour,
    durationSec: 408,
    simSlot: 'sim1',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  rotaryVolume: 0.78,
  ringingVolume: 0.72,
  defaultRingtone: 'double-brass-bell',
  wallpaper: 'walnut-study',
  dialSpeed: 1.0,
  vibrateOnDial: true,
  hapticFeedback: true,
  theme: 'dark',
  batterySaver: false,
  askSimEveryCall: true,
  defaultSim: 'sim1',
};

export function formatPhoneDisplay(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';
  if (cleaned.startsWith('+') || /[^0-9]/.test(cleaned)) return cleaned;
  if (cleaned.length <= 3) return cleaned;
  if (cleaned.length <= 6) return `${cleaned.slice(0, 3)} ${cleaned.slice(3)}`;
  if (cleaned.length <= 10) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
  }
  return cleaned;
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatTimestamp(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'Just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  const d = new Date(ts);
  const today = new Date();
  const isToday =
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear();
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (isToday) return `Today, ${timeStr}`;
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
}
