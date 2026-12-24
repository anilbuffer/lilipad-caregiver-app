// Mock data only. No real patient or caregiver details belong in this file.
import { serviceLabel, type ServiceLine, type VitalKey, type Waiver, services } from '@/data/services';
import type { Tone } from '@/theme';

export type VisitStatus =
  | 'scheduled'
  | 'in_progress'
  | 'evv_verified'
  | 'missing_clock_out'
  | 'no_clock_in'
  | 'correction_pending'
  | 'corrected'
  | 'exception'
  | 'logged';

export const statusLabel: Record<VisitStatus, string> = {
  scheduled: 'Scheduled',
  in_progress: 'In progress',
  evv_verified: 'EVV verified',
  missing_clock_out: 'Missing clock-out',
  no_clock_in: 'No clock-in',
  correction_pending: 'Correction pending',
  corrected: 'Corrected',
  exception: 'Exception',
  logged: 'Log submitted',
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
  logged: 'green',
};

export type Visit = {
  id: string;
  client: string;
  service: string;
  /** Which of the agency's service lines this visit belongs to. It decides what the visit asks for. */
  line: ServiceLine;
  /** The Medicaid waiver or benefit paying for it, when known. */
  waiver?: Waiver;
  /** A day's log, not a visit with clock in and out. */
  daily?: boolean;
  /** Local midnight of the visit's day. */
  day: Date;
  /** Minutes from midnight. */
  start: number;
  end: number;
  status: VisitStatus;
  clockIn?: string;
  clockOut?: string;
  needsNote: boolean;
  /** The client's home, where the visit takes place. */
  address: string;
  /** Only some clients can be called from the app. */
  phone?: string;

  // What the caregiver enters for the visit.
  adls?: string[];
  note?: string;
  breaks?: VisitBreak[];
  /** Set while a break timer is running: when it started, in milliseconds. */
  breakStartedAt?: number;
  /** The kind of break the running timer is for. */
  breakType?: BreakType;
  miles?: number;
  expenses?: number;
  /** Minutes spent traveling to this visit from the one before. */
  travelMinutes?: number;
  /** Set while the travel timer is running: when it started, in milliseconds. */
  travelStartedAt?: number;
  /** Vital signs, typed as text. */
  vitals?: Partial<Record<VitalKey, string>>;
  /** Each medication due, and whether it was given. */
  meds?: Record<string, string>;
  /** Service plan goals worked on during the visit. */
  goals?: string[];
  /** A change-in-condition or incident report, and whether it was sent. */
  report?: string;
  reportSent?: boolean;
  /** Who signed off the visit: the client or their authorized representative. */
  signedBy?: string;
  /** Things ticked on the checklist before clocking in. */
  preChecks?: string[];
  /** Photos and files added to the visit note. */
  attachments?: Attachment[];
  /** Changed while the phone was offline, and not sent yet. */
  pendingSync?: boolean;
};

/** A photo or file the caregiver added to a visit note. It stays on the phone in this demo. */
export type Attachment = { kind: 'photo' | 'document'; name: string; uri: string };

export type BreakType = 'Meal break' | 'Rest break';
export const breakTypes: BreakType[] = ['Meal break', 'Rest break'];
export type VisitBreak = { type: BreakType; minutes: number };

/** Activities of daily living a caregiver can tick off for a visit. */
export const adlList = [
  'Bathing',
  'Dressing',
  'Grooming',
  'Toileting',
  'Moving and transfers',
  'Meal preparation',
  'Eating',
  'Medication reminder',
  'Light housekeeping',
];

/** A visit nobody is assigned to yet, offered to this caregiver. */
export type OpenVisit = Pick<Visit, 'id' | 'client' | 'service' | 'line' | 'day' | 'start' | 'end' | 'address'> & {
  why: string;
  /** The agency gives this visit to whoever asks first. Others wait for the agency to confirm. */
  auto?: boolean;
};

// Made-up people, addresses and phone numbers (555-01xx numbers are never real).
type Place = { client: string; home: string; phone?: string };
const EMMA: Place = {
  client: 'Emma Rodriguez',
  home: '1420 Maple Street, Missoula, MT 59801',
  phone: '(406) 555-0142',
};
const WALTER: Place = { client: 'Walter Brooks', home: '88 Cedar Lane, Missoula, MT 59802', phone: '(406) 555-0155' };
const GRACE: Place = { client: 'Grace Nolan', home: '51 Willow Bend, Missoula, MT 59803' };
const LEO: Place = { client: 'Leo Tran', home: '764 Sage Court, Missoula, MT 59804', phone: '(406) 555-0134' };
const NOAH: Place = { client: 'Noah Bennett', home: '19 Ridgeview Drive, Missoula, MT 59808', phone: '(406) 555-0109' };

/**
 * What the schedule of each role looks like. A caregiver only ever sees visits of their own service
 * line, so every role gets its own people and its own kinds of visit.
 */
type Scene = {
  /** The main person supported, and the waiver or benefit that pays. */
  who: Place;
  waiver?: Waiver;
  /** The usual visit. */
  service: string;
  /** A second kind of visit: yesterday afternoon's, and every other open visit. */
  other: string;
  /** A second visit later today, when this role has one. */
  later?: Place & { service: string };
};
const SCENES: Record<ServiceLine, Scene> = {
  CFC: {
    who: EMMA,
    waiver: 'CFC',
    service: serviceLabel('CFC', 'Personal Care'),
    other: serviceLabel('CFC', 'Homemaker'),
    later: { ...WALTER, service: serviceLabel('CFC', 'Homemaker') },
  },
  IHSS: {
    who: WALTER,
    waiver: 'EBD',
    service: serviceLabel('IHSS', 'Attendant'),
    other: serviceLabel('IHSS', 'Homemaker'),
  },
  CNA: {
    who: EMMA,
    waiver: 'EBD',
    service: serviceLabel('CNA'),
    other: serviceLabel('CNA', 'Bath visit'),
    later: { ...WALTER, service: serviceLabel('CNA', 'Bath visit') },
  },
  HCBS: {
    who: LEO,
    waiver: 'SLS',
    service: serviceLabel('HCBS', 'Supported Community Living'),
    other: serviceLabel('HCBS', 'Community Connector'),
    later: { ...LEO, service: serviceLabel('HCBS', 'Community Connector') },
  },
  PDN: {
    who: NOAH,
    waiver: 'CHCBS',
    service: serviceLabel('PDN'),
    other: serviceLabel('PDN', 'Evening shift'),
  },
  IRSS: {
    who: GRACE,
    waiver: 'DD',
    service: serviceLabel('IRSS', 'Daily log'),
    other: serviceLabel('IRSS', 'Daily log'),
  },
};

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
 * Builds the demo visits of one role around the given day, so the prototype always has a visit in
 * progress today, one clock-out to fix yesterday and notes to write. A role with daily logs gets
 * one log for each day instead.
 */
export function buildVisits(today: Date, now = new Date(), line: ServiceLine = 'CFC'): Visit[] {
  const t = startOfDay(today);
  const scene = SCENES[line];
  const { who } = scene;
  // Today's visits are placed around the current time, so the demo always has one visit that can be
  // clocked out of now and a later one whose clock-in window has not opened yet.
  const minute = Math.round((now.getHours() * 60 + now.getMinutes()) / 5) * 5;
  const endsSoon = Math.min(minute + 10, 24 * 60 - 5);
  const startedAt = Math.max(0, endsSoon - 4 * 60);
  const monday = startOfWeek(t);
  const first = addDays(t, -3) < monday ? addDays(t, -3) : monday;
  const last = addDays(monday, 13);
  const visits: Visit[] = [];

  for (let day = first; day <= last; day = addDays(day, 1)) {
    const diff = Math.round((day.getTime() - t.getTime()) / 86400000);
    const key = `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;

    // A daily log has no clock in or out: one for each day, handed in once.
    if (services[line].daily) {
      visits.push({
        id: `${key}-log`,
        client: who.client,
        service: scene.service,
        line,
        waiver: scene.waiver,
        daily: true,
        day,
        start: 0,
        end: 24 * 60 - 1,
        status: diff < 0 ? 'logged' : 'scheduled',
        needsNote: diff === -1,
        address: who.home,
        phone: who.phone,
      });
      continue;
    }

    visits.push({
      id: `${key}-am`,
      client: who.client,
      service: scene.service,
      line,
      waiver: scene.waiver,
      day,
      start: diff === 0 ? startedAt : 8 * 60,
      end: diff === 0 ? endsSoon : 12 * 60,
      status: diff < 0 ? 'evv_verified' : diff === 0 ? 'in_progress' : 'scheduled',
      clockIn: diff < 0 ? '8:00 AM' : diff === 0 ? formatTime(startedAt + 2) : undefined,
      clockOut: diff < 0 ? '12:00 PM' : undefined,
      needsNote: diff === -3 || diff === 0,
      address: who.home,
      phone: who.phone,
    });

    // A second visit later today, to travel to after the first one.
    if (diff === 0 && scene.later && minute + 30 + 120 < 24 * 60) {
      visits.push({
        id: `${key}-next`,
        client: scene.later.client,
        service: scene.later.service,
        line,
        waiver: scene.waiver,
        day,
        start: minute + 30,
        end: minute + 30 + 120,
        status: 'scheduled',
        needsNote: false,
        address: scene.later.home,
        phone: scene.later.phone,
      });
    }

    if (diff === -1) {
      visits.push({
        id: `${key}-pm`,
        client: who.client,
        service: scene.other,
        line,
        waiver: scene.waiver,
        day,
        start: 15 * 60,
        end: 19 * 60,
        status: 'missing_clock_out',
        clockIn: '3:01 PM',
        needsNote: true,
        address: who.home,
        phone: who.phone,
      });
    }
  }
  return visits;
}

/**
 * Visits without a caregiver yet that suit this one. Only visits of the caregiver's own service
 * line are offered. A role with daily logs has none. Made up for the demo.
 */
export function buildOpenVisits(today: Date, line: ServiceLine = 'CFC'): OpenVisit[] {
  if (services[line].daily) return [];
  const t = startOfDay(today);
  const scene = SCENES[line];
  const open: (Omit<OpenVisit, 'service' | 'line' | 'day'> & { in: number })[] = [
    {
      id: 'open-1',
      client: 'Rosa Delgado',
      in: 1,
      start: 13 * 60,
      end: 16 * 60,
      address: '305 Orchard Avenue, Missoula, MT 59801',
      why: 'Close to your morning visit',
      auto: true,
    },
    {
      id: 'open-2',
      client: 'Harold Finch',
      in: 2,
      start: 14 * 60,
      end: 17 * 60,
      address: '17 Birchwood Court, Missoula, MT 59803',
      why: 'Fits a free afternoon',
    },
    {
      id: 'open-3',
      client: 'June Whitaker',
      in: 3,
      start: 9 * 60,
      end: 12 * 60,
      address: '88 Larkspur Lane, Missoula, MT 59802',
      why: 'A client you have cared for before',
    },
    {
      id: 'open-4',
      client: 'Samuel Ortiz',
      in: 4,
      start: 10 * 60,
      end: 12 * 60,
      address: '412 Cedar Street, Missoula, MT 59801',
      why: 'Short visit near your home',
      auto: true,
    },
    {
      id: 'open-5',
      client: 'Agnes Miller',
      in: 5,
      start: 15 * 60,
      end: 18 * 60,
      address: '9 Juniper Way, Missoula, MT 59803',
      why: 'Fits a free afternoon',
    },
    {
      id: 'open-6',
      client: 'Theo Barnes',
      in: 6,
      start: 8 * 60,
      end: 11 * 60,
      address: '230 Aspen Drive, Missoula, MT 59804',
      why: 'Weekend hours',
    },
  ];
  return open.map(({ in: days, ...o }, i) => ({
    ...o,
    service: i % 2 === 0 ? scene.service : scene.other,
    line,
    day: addDays(t, days),
  }));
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

export function formatRange(v: Pick<Visit, 'start' | 'end'> & { daily?: boolean }) {
  if (v.daily) return 'All day';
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

/** What each role must hold to do its work. Made up for the demo. */
const ROLE_CREDENTIALS: Record<ServiceLine, { id: string; name: string }[]> = {
  CFC: [{ id: 'attendant', name: 'Attendant training certificate' }],
  IHSS: [{ id: 'attendant', name: 'Attendant training certificate' }],
  CNA: [{ id: 'cna', name: 'CNA certification' }],
  HCBS: [{ id: 'dsp', name: 'Direct support training' }],
  PDN: [
    { id: 'rn', name: 'RN license' },
    { id: 'bls', name: 'BLS for healthcare providers' },
  ],
  IRSS: [
    { id: 'host', name: 'Host home provider approval' },
    { id: 'qmap', name: 'Medication administration (QMAP)' },
  ],
};

export function buildCredentials(today: Date, line: ServiceLine = 'CFC'): Credential[] {
  const year = today.getFullYear();
  return [
    ...ROLE_CREDENTIALS[line].map((c) => ({
      ...c,
      detail: `Expires Aug 31, ${year + 1}`,
      status: 'Valid',
      tone: 'green' as const,
    })),
    { id: 'cpr', name: 'CPR', detail: `Expires Jun 14, ${year + 1}`, status: 'Valid', tone: 'green' },
    { id: 'first-aid', name: 'First Aid', detail: `Expires Jun 14, ${year + 1}`, status: 'Valid', tone: 'green' },
    {
      id: 'tb',
      name: 'TB test',
      detail: `Expires ${formatShortDay(addDays(today, 21))}, ${addDays(today, 21).getFullYear()}`,
      status: 'Renew soon',
      tone: 'amber',
    },
    {
      id: 'evaluation',
      name: 'Annual evaluation',
      detail: `Due ${formatShortDay(addDays(today, 14))}, ${addDays(today, 14).getFullYear()}`,
      status: 'Due soon',
      tone: 'amber',
    },
  ];
}

export const inService = { done: 8, required: 12 };

/** A made-up office number for the demo (555-01xx numbers are never real). */
export const officePhone = '(406) 555-0100';

/** Sample text used by the mock "Tap to dictate" button, about the person the note is for. */
export const sampleDictation = (client: string) => {
  const first = client.split(' ')[0];
  return `Helped ${first} with a bath and getting dressed. Made breakfast and ${first} ate most of it. Gave a reminder about the morning pills. ${first} was fine today.`;
};

export type CoachFlag = { phrase: string; why: string; better: string };

/**
 * Stand-in for the AI coach. These wording checks are examples for the
 * prototype, not the state's real rules.
 */
const coachRules: CoachFlag[] = [
  {
    phrase: 'Gave a reminder about the morning pills',
    why: 'Say what you did with the medication.',
    better: 'Gave a verbal reminder for the morning medication, which was taken without help',
  },
  {
    phrase: 'was fine today',
    why: '"Fine" does not say what you saw.',
    better: 'was alert and in a good mood, with no new complaints',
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
