import {
  AppSettings,
  BackdropId,
  CallRecord,
  Contact,
  IndianCarrier,
  RingtoneId,
  ScreeningDecision,
  SmsTemplate,
} from '../types';

export const APP_ID = 'com.rotarydail.app';
export const APP_NAME = 'Rotary dail';
export const APP_VERSION = '2.2.0';

export const INDIAN_CARRIERS: IndianCarrier[] = ['Jio', 'Airtel', 'Vi', 'BSNL'];

export const EMERGENCY_NUMBERS: { number: string; label: string }[] = [
  { number: '112', label: 'National Emergency' },
  { number: '100', label: 'Police' },
  { number: '108', label: 'Ambulance' },
  { number: '101', label: 'Fire' },
];

export const RINGTONES: { id: RingtoneId; name: string }[] = [
  { id: 'double-brass-bell', name: 'Double Brass Bell' },
  { id: 'parlor-chime', name: 'Parlor Chime' },
  { id: 'london-exchange', name: 'Exchange Twin Pulse' },
  { id: 'continental-tremolo', name: 'Classic Tremolo' },
  { id: 'whisper-gong', name: 'Subtle Brass Gong' },
];

export const BACKDROPS: { id: BackdropId; name: string; image: string }[] = [
  {
    id: 'obsidian-glass',
    name: 'Obsidian Glass',
    image: '',
  },
  {
    id: 'bakelite-noir',
    name: 'Black Bakelite',
    image: '/src/assets/images/bakelite_chassis_texture_1798723490233.jpg',
  },
  {
    id: 'teak-wood',
    name: 'Teak Wood',
    image: '/src/assets/images/teak_wood_grain_1798740375050.jpg',
  },
  {
    id: 'dark-tan-leather',
    name: 'Tan Leather',
    image: '/src/assets/images/dark_tan_leather_1798740374759.jpg',
  },
];

export const SMS_TEMPLATES: SmsTemplate[] = [
  { id: 'en-1', lang: 'EN', text: "Can't talk right now. I'll call you back shortly." },
  { id: 'en-2', lang: 'EN', text: 'In a meeting. Please send a message.' },
  { id: 'en-3', lang: 'EN', text: 'Driving right now. Will call once I stop.' },
  { id: 'hi-1', lang: 'HI', text: 'अभी बात नहीं कर सकता। थोड़ी देर में कॉल करता हूँ।' },
  { id: 'hi-2', lang: 'HI', text: 'मीटिंग में हूँ। कृपया मैसेज भेज दें।' },
  { id: 'hi-3', lang: 'HI', text: 'अभी ड्राइव कर रहा हूँ। पहुँचकर कॉल करूँगा।' },
];

export const INITIAL_CONTACTS: Contact[] = [
  {
    id: 'c-1',
    name: 'Rajesh Sharma',
    phone: '+91 98201 44120',
    city: 'Mumbai',
    notes: 'Home landline backup after 9 PM.',
    ringtone: 'double-brass-bell',
    allowlisted: true,
  },
  {
    id: 'c-2',
    name: 'Ananya Nair',
    phone: '+91 98450 77812',
    city: 'Bengaluru',
    notes: 'Always allow during DND hours.',
    ringtone: 'parlor-chime',
    allowlisted: true,
  },
  {
    id: 'c-3',
    name: 'Vikram Deshmukh',
    phone: '+91 99100 62341',
    city: 'New Delhi',
    notes: 'Office desk line.',
    ringtone: 'london-exchange',
    allowlisted: false,
  },
  {
    id: 'c-4',
    name: 'Priya Chatterjee',
    phone: '+91 98301 51904',
    city: 'Kolkata',
    notes: 'Prefer calls before 8 PM IST.',
    ringtone: 'double-brass-bell',
    allowlisted: false,
  },
  {
    id: 'c-5',
    name: 'Arjun Reddy',
    phone: '+91 98490 33178',
    city: 'Hyderabad',
    notes: 'Work contact — Jio line preferred.',
    ringtone: 'continental-tremolo',
    allowlisted: false,
  },
  {
    id: 'c-6',
    name: 'Meera Iyer',
    phone: '+91 94440 28911',
    city: 'Chennai',
    notes: 'Family contact.',
    ringtone: 'whisper-gong',
    allowlisted: true,
  },
];

const now = Date.now();
const min = 60_000;
const hr = 60 * min;

export const INITIAL_RECENTS: CallRecord[] = [
  {
    id: 'r-1',
    name: 'Rajesh Sharma',
    phone: '+91 98201 44120',
    direction: 'incoming',
    timestamp: now - 16 * min,
    durationSec: 214,
    simSlot: 'sim1',
    carrier: 'Jio',
  },
  {
    id: 'r-2',
    name: 'Vikram Deshmukh',
    phone: '+91 99100 62341',
    direction: 'missed',
    unreadMissed: true,
    timestamp: now - 52 * min,
    durationSec: 0,
    simSlot: 'sim2',
    carrier: 'Airtel',
  },
  {
    id: 'r-3',
    phone: '+91 14088 12345',
    direction: 'missed',
    unreadMissed: false,
    timestamp: now - 3 * hr,
    durationSec: 0,
    simSlot: 'sim1',
    carrier: 'Jio',
    spamFlag: true,
    blockedReason: 'Blocked · TRAI 140 Telemarketer',
  },
  {
    id: 'r-4',
    name: 'Ananya Nair',
    phone: '+91 98450 77812',
    direction: 'outgoing',
    timestamp: now - 5 * hr,
    durationSec: 448,
    simSlot: 'sim1',
    carrier: 'Jio',
  },
  {
    id: 'r-5',
    phone: '+91 97112 88450',
    direction: 'missed',
    unreadMissed: true,
    timestamp: now - 9 * hr,
    durationSec: 0,
    simSlot: 'sim2',
    carrier: 'Airtel',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  rotaryVolume: 0.85,
  receiverVolume: 0.78,
  ringingVolume: 0.75,
  muteEffects: false,
  defaultRingtone: 'double-brass-bell',
  backdrop: 'obsidian-glass',
  dialSpeed: 1.0,
  vibrateOnDial: true,
  hapticFeedback: true,
  batterySaver: false,
  rules: {
    blockUnknown: false,
    blockPrivate: true,
    blockSpamPrefixes: true,
    dndEnabled: false,
    dndStart: '22:00',
    dndEnd: '07:00',
    sim1Carrier: 'Jio',
    sim2Carrier: 'Airtel',
    askSimEveryCall: true,
    defaultSim: 'sim1',
  },
};

export function digitsOnly(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

/** Normalize Indian numbers for consistent matching */
export function normalizeIndianKey(phone: string): string {
  const base = phone.split(/[,;]/)[0] || phone;
  const d = digitsOnly(base);
  if (d.length === 12 && d.startsWith('91')) return d.slice(2);
  if (d.length === 11 && d.startsWith('0')) return d.slice(1);
  return d;
}

const DATE_LIKE_RE = /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/;
const PHONE_CANDIDATE_RE = /(?:\+?\d[\d\s\-().,;]{5,24}\d|\*[\d*#]{1,18}#)/g;

/** Clean a raw tel: URI or copied number while preserving +, *, #, , and ; */
export function sanitizeDialInput(raw: string): string {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  const stripped = decoded.trim().replace(/^tel:/i, '').trim();
  let out = '';
  for (const ch of stripped) {
    if ((ch >= '0' && ch <= '9') || ch === '*' || ch === '#' || ch === ',' || ch === ';') {
      out += ch;
    } else if (ch === '+' && out.length === 0) {
      out += ch;
    }
  }
  return out;
}

/** Detect a dialable phone number inside copied clipboard text (matching native IndiaFormat.kt) */
export function extractDialableNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 240) return null;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('www.')) {
    return null;
  }

  const cleanedDirect = sanitizeDialInput(trimmed);
  if (isEmergencyNumber(cleanedDirect)) return cleanedDirect;
  if (cleanedDirect.startsWith('*') && cleanedDirect.endsWith('#') && cleanedDirect.length >= 3) {
    return cleanedDirect;
  }

  const stripped = trimmed.replace(/^tel:/i, '');
  const onlyPhoneChars = /^[0-9+\-().,;*\s#]+$/.test(stripped);
  if (onlyPhoneChars && !DATE_LIKE_RE.test(trimmed)) {
    const dCount = digitsOnly(cleanedDirect).length;
    if (dCount >= 7 && dCount <= 15) return cleanedDirect;
  }

  const matches = trimmed.match(PHONE_CANDIDATE_RE);
  if (!matches) return null;
  for (const candidate of matches) {
    const c = candidate.trim();
    if (DATE_LIKE_RE.test(c)) continue;
    const sanitized = sanitizeDialInput(c);
    const dCount = digitsOnly(sanitized).length;
    if ((dCount >= 8 && dCount <= 15) || (sanitized.startsWith('*') && sanitized.endsWith('#'))) {
      return sanitized;
    }
  }
  return null;
}

export function isEmergencyNumber(raw: string): boolean {
  const d = digitsOnly(raw);
  return EMERGENCY_NUMBERS.some((e) => e.number === d);
}

export function getEmergencyLabel(raw: string): string | undefined {
  const d = digitsOnly(raw);
  return EMERGENCY_NUMBERS.find((e) => e.number === d)?.label;
}

/** TRAI India telemarketing & promotional series detection (+91 140 / +91 160) */
export function isTraiSpamPrefix(raw: string): boolean {
  const key = normalizeIndianKey(raw);
  return key.startsWith('140') || key.startsWith('160');
}

/** Format Indian mobile, landline, toll-free, international, and DTMF-extension numbers cleanly */
export function formatIndianPhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase() === 'private') return 'Private Number';

  if (trimmed.includes('*') || trimmed.includes('#')) {
    return sanitizeDialInput(trimmed) || trimmed;
  }

  const sepIdx = trimmed.search(/[,;]/);
  const mainPart = sepIdx >= 0 ? trimmed.slice(0, sepIdx) : trimmed;
  const extPart = sepIdx >= 0 ? trimmed.slice(sepIdx) : '';

  const d = digitsOnly(mainPart);
  if (!d) return trimmed;
  if (isEmergencyNumber(d) && !extPart) return d;

  // Toll-free 1800 / 1860 numbers
  if ((d.startsWith('1800') || d.startsWith('1860')) && d.length >= 8) {
    const formatted =
      d.length >= 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : d;
    return `${formatted}${extPart}`;
  }

  // Explicit non-Indian international number (+1..., +44..., etc.)
  if (mainPart.trimStart().startsWith('+') && !d.startsWith('91') && d.length >= 7) {
    return `+${d}${extPart}`;
  }

  // Already prefixed with 91
  if (d.startsWith('91') && d.length > 2 && d.length <= 12) {
    const rest = d.slice(2);
    const formatted = rest.length <= 5 ? `+91 ${rest}` : `+91 ${rest.slice(0, 5)} ${rest.slice(5)}`;
    return `${formatted}${extPart}`;
  }

  // Leading 0 landline / 11-digit mobile
  if (d.startsWith('0') && d.length === 11) {
    const rest = d.slice(1);
    return `+91 ${rest.slice(0, 5)} ${rest.slice(5)}${extPart}`;
  }

  // Standard 10-digit Indian mobile input
  if (d.length <= 5) return `+91 ${d}${extPart}`;
  if (d.length <= 10) return `+91 ${d.slice(0, 5)} ${d.slice(5)}${extPart}`;
  return `+${d}${extPart}`;
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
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
  const timeStr = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  if (isToday) return `Today, ${timeStr}`;
  return `${d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}, ${timeStr}`;
}

/** Check if current time falls within DND quiet hours window */
export function isWithinDndWindow(startHHMM: string, endHHMM: string): boolean {
  const nowDate = new Date();
  const cur = nowDate.getHours() * 60 + nowDate.getMinutes();
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  const start = (sh || 0) * 60 + (sm || 0);
  const end = (eh || 0) * 60 + (em || 0);
  if (start <= end) return cur >= start && cur < end;
  // Overnight window (e.g. 22:00 -> 07:00)
  return cur >= start || cur < end;
}

/** Priority call-screening engine matching native RotaryCallScreeningService.kt */
export function evaluateIncomingCall(
  phone: string,
  contacts: Contact[],
  blockedNumbers: string[],
  rules: AppSettings['rules']
): ScreeningDecision {
  if (isEmergencyNumber(phone)) {
    return { allowed: true, isEmergency: true };
  }

  const isPrivate = phone.toLowerCase() === 'private' || !digitsOnly(phone);
  const key = normalizeIndianKey(phone);
  const contact = isPrivate
    ? undefined
    : contacts.find((c) => normalizeIndianKey(c.phone) === key);

  // 1. Allowlist (Wish List) ALWAYS rings through — bypasses Block Unknown, Spam & DND
  if (contact?.allowlisted) {
    return { allowed: true, isAllowlisted: true };
  }

  // 2. Explicit blocklist
  if (!isPrivate && blockedNumbers.some((b) => normalizeIndianKey(b) === key)) {
    return { allowed: false, reason: 'Blocked · Number in blocklist' };
  }

  // 3. Private / withheld caller ID
  if (isPrivate && rules.blockPrivate) {
    return { allowed: false, reason: 'Blocked · Private caller' };
  }

  // 4. TRAI spam prefix (+91 140 / +91 160)
  if (!isPrivate && rules.blockSpamPrefixes && isTraiSpamPrefix(phone)) {
    return { allowed: false, isSpam: true, reason: 'Blocked · TRAI 140/160 Spam' };
  }

  // 5. Block unknown (not saved in contacts)
  if (!contact && rules.blockUnknown) {
    return { allowed: false, reason: 'Blocked · Unknown caller' };
  }

  // 6. DND Schedule (Allowlist already passed above)
  if (rules.dndEnabled && isWithinDndWindow(rules.dndStart, rules.dndEnd)) {
    return { allowed: false, reason: `Silenced · DND (${rules.dndStart}–${rules.dndEnd})` };
  }

  return {
    allowed: true,
    isSpam: !isPrivate && isTraiSpamPrefix(phone),
  };
}
