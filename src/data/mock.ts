// Mock data only. No real patient or caregiver details belong in this file.
import type { Tone } from '@/theme';

export type VisitStatus =
  | 'scheduled'
  | 'in_progress'
  | 'evv_verified'
  | 'missing_clock_out'
  | 'no_clock_in'
  | 'correction_pending'
  | 'corrected'
  | 'exception';

export const statusLabel: Record<VisitStatus, string> = {
  scheduled: 'Scheduled',
  in_progress: 'In progress',
  evv_verified: 'EVV verified',
  missing_clock_out: 'Missing clock-out',
  no_clock_in: 'No clock-in',
  correction_pending: 'Correction pending',
  corrected: 'Corrected',
  exception: 'Exception',
};

export const statusTone: Record<VisitStatus, Tone> = {
  scheduled: 'grey',
  in_progress: 'blue',
  evv_verified: 'green',
  missing_clock_out: 'red',
  no_clock_in: 'red',
  correction_pending: 'amber',
  corrected: 'teal',
  exception: 'red',
};

export type Visit = {
  id: string;
  client: string;
  service: string;
  /** Local midnight of the visit's day. */
  day: Date;
  /** Minutes from midnight. */
  start: number;
  end: number;
  status: VisitStatus;
  clockIn?: string;
  clockOut?: string;
  needsNote: boolean;
};

export const caregiver = {
  firstName: 'Maria',
  name: 'Maria Santos, CNA',
  role: 'Caregiver',
  initials: 'MS',
  email: 'maria@lilipados.com',
};

const CLIENT = 'Emma Rodriguez';
const PERSONAL_CARE = 'CFC – Personal Care';
const HOMEMAKER = 'CFC – Homemaker';

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Monday of the week that holds the given day. */
export function startOfWeek(d: Date) {
  const offset = (d.getDay() + 6) % 7;
  return addDays(startOfDay(d), -offset);
}

export function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * Builds the demo visits around the given day, so the prototype always has
 * a visit in progress today, one clock-out to fix yesterday and notes to write.
 */
export function buildVisits(today: Date): Visit[] {
  const t = startOfDay(today);
  const monday = startOfWeek(t);
  const first = addDays(t, -3) < monday ? addDays(t, -3) : monday;
  const last = addDays(monday, 13);
  const visits: Visit[] = [];

  for (let day = first; day <= last; day = addDays(day, 1)) {
    const diff = Math.round((day.getTime() - t.getTime()) / 86400000);
    const key = `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;

    visits.push({
      id: `${key}-am`,
      client: CLIENT,
      service: PERSONAL_CARE,
      day,
      start: 8 * 60,
      end: 12 * 60,
      status: diff < 0 ? 'evv_verified' : diff === 0 ? 'in_progress' : 'scheduled',
      clockIn: diff < 0 ? '8:00 AM' : diff === 0 ? '8:02 AM' : undefined,
      clockOut: diff < 0 ? '12:00 PM' : undefined,
      needsNote: diff === -3 || diff === 0,
    });

    if (diff === -1) {
      visits.push({
        id: `${key}-pm`,
        client: CLIENT,
        service: HOMEMAKER,
        day,
        start: 15 * 60,
        end: 19 * 60,
        status: 'missing_clock_out',
        clockIn: '3:01 PM',
        needsNote: true,
      });
    }
  }
  return visits;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Wed, Dec 23" */
export function formatDay(d: Date) {
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Dec 23" */
export function formatShortDay(d: Date) {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "8:00 AM" */
export function formatTime(minutes: number) {
  const h24 = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${m < 10 ? '0' : ''}${m} ${h24 < 12 ? 'AM' : 'PM'}`;
}

export function formatRange(v: Pick<Visit, 'start' | 'end'>) {
  return `${formatTime(v.start)} – ${formatTime(v.end)}`;
}

export function formatClock(d: Date) {
  return formatTime(d.getHours() * 60 + d.getMinutes());
}

export function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export type Credential = {
  id: string;
  name: string;
  detail: string;
  status: string;
  tone: Tone;
};

export function buildCredentials(today: Date): Credential[] {
  const year = today.getFullYear();
  return [
    { id: 'cna', name: 'CNA license', detail: `Expires Aug 31, ${year + 1}`, status: 'Valid', tone: 'green' },
    { id: 'cpr', name: 'CPR', detail: `Expires Jun 14, ${year + 1}`, status: 'Valid', tone: 'green' },
    { id: 'first-aid', name: 'First Aid', detail: `Expires Jun 14, ${year + 1}`, status: 'Valid', tone: 'green' },
    {
      id: 'tb',
      name: 'TB test',
      detail: `Expires ${formatShortDay(addDays(today, 21))}, ${addDays(today, 21).getFullYear()}`,
      status: 'Renew soon',
      tone: 'amber',
    },
  ];
}

export const inService = { done: 8, required: 12 };

/** Sample text used by the mock "Tap to dictate" button. */
export const sampleDictation =
  'Helped Emma with her bath and getting dressed. Made breakfast and she ate most of it. Reminded her about her morning pills. She was fine today.';

export type CoachFlag = { phrase: string; why: string; better: string };

/**
 * Stand-in for the AI coach. These wording checks are examples for the
 * prototype, not the state's real rules.
 */
const coachRules: CoachFlag[] = [
  {
    phrase: 'Reminded her about her morning pills',
    why: 'Say what you did with the medication.',
    better: 'Gave a verbal reminder for her morning medication; she took it herself',
  },
  {
    phrase: 'She was fine today',
    why: '"Fine" does not say what you saw.',
    better: 'She was alert and in a good mood, with no new complaints',
  },
  {
    phrase: 'ate most of it',
    why: 'Give an amount.',
    better: 'ate about three quarters of the meal',
  },
];

export function coachCheck(text: string): CoachFlag[] {
  const lower = text.toLowerCase();
  return coachRules.filter((r) => lower.includes(r.phrase.toLowerCase()));
}

export function applyFlag(text: string, flag: CoachFlag) {
  const at = text.toLowerCase().indexOf(flag.phrase.toLowerCase());
  if (at < 0) return text;
  return text.slice(0, at) + flag.better + text.slice(at + flag.phrase.length);
}
