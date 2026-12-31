// Mock data only. No real patient or caregiver details belong in this file.
import { careTasks, noteRule } from '@/data/careConfig';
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
  | 'logged'
  | 'called_off'
  | 'client_cancelled';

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
  called_off: 'Called off',
  client_cancelled: 'Client cancelled',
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
  called_off: 'amber',
  client_cancelled: 'grey',
};

/**
 * A visit that will not happen: the caregiver cannot make it, or the client cancelled. The agency
 * is told, so it can find cover or take the visit off the schedule.
 */
export type CallOff = {
  by: 'caregiver' | 'client';
  reason: string;
  note?: string;
  /** The time it was sent, for example "3:21 PM". */
  sentAt: string;
};
export const unscheduledReasons = [
  'Client asked for extra help',
  'Covering for another caregiver',
  'Urgent need',
  'Schedule was not updated',
  'Other',
];
export const callOffReasons: Record<CallOff['by'], string[]> = {
  caregiver: ['Sick', 'Family emergency', 'Car trouble', 'Bad weather', 'Other'],
  client: ['Client cancelled', 'Not at home', 'In hospital', 'Refused the visit', 'Other'],
};

/** How a care task went on a visit. */
export type TaskStatus = 'done' | 'refused' | 'not_needed';
/** How much help the client needed with a task that was done. */
export type HelpLevel = 'independent' | 'some' | 'full';
export type TaskMark = {
  status: TaskStatus;
  help?: HelpLevel;
  /** Why the client refused, or anything worth noting about the task. */
  reason?: string;
};

export type IncidentSeverity = 'low' | 'serious' | 'emergency';
/** Something unexpected that harmed, or could have harmed, someone. Once sent it cannot be changed. */
export type Incident = {
  type: string;
  severity: IncidentSeverity;
  /** The facts: what the caregiver saw. */
  what: string;
  /** What the caregiver did about it. */
  did: string;
  /** Who was told, and when. */
  told: string;
  photo?: Attachment;
  /** The time it was sent, for example "3:21 PM". */
  sentAt: string;
};

/** A signature as the lines drawn, with the size of the box they were drawn in. */
export type Signature = {
  path: string;
  width: number;
  height: number;
  /** How much line was drawn, to tell a signature from a stray touch. */
  ink: number;
};

/** The check made at clock-out: the client, or their representative, agrees the visit took place. */
export type VisitConfirmation = {
  /** 'remote' is the client's responsible party signing from their own phone, after the visit. */
  by: 'client' | 'representative' | 'remote' | 'nobody';
  /** Set for a remote sign-off: who was asked, and how it stands. */
  remote?: {
    status: 'requested' | 'signed' | 'disputed';
    relation: string;
    phone: string;
    /** When the request went out, and how many reminders followed. */
    sentAt: string;
    reminders?: number;
    /** What the responsible party wrote when they did not agree. */
    note?: string;
  };
  /** Who confirmed. */
  name?: string;
  signature?: Signature;
  /** Why nobody could confirm. */
  reason?: string;
  /** The time it was given, for example "3:21 PM". */
  at: string;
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
  /** The names of the care tasks marked done. Kept in step with `tasks`. */
  adls?: string[];
  /** Every care task that has been marked, by name: done, refused or not needed. */
  tasks?: Record<string, TaskMark>;
  /**
   * Set on a visit that was not on the schedule: the caregiver started it themselves. The agency
   * is told and decides whether to approve it.
   */
  unscheduled?: { reason: string; note?: string; approval: 'pending' | 'approved'; sentAt: string };
  /** Set when the visit was called off, by the caregiver or the client. */
  callOff?: CallOff;
  /** An incident reported during the visit. */
  incident?: Incident;
  note?: string;
  breaks?: VisitBreak[];
  /** Set while a break timer is running: when it started, in milliseconds. */
  breakStartedAt?: number;
  /** The kind of break the running timer is for. */
  breakType?: BreakType;
  miles?: number;
  /** Minutes spent traveling to this visit from the one before. */
  travelMinutes?: number;
  /** Set while the travel timer is running: when it started, in milliseconds. */
  travelStartedAt?: number;
  /** Vital signs, typed as text. */
  vitals?: Partial<Record<VitalKey, string>>;
  /** Medication reminders the caregiver confirmed, by dose. */
  meds?: Record<string, string>;
  /** Medications given (or not), by dose, each with the time or the reason. */
  medLog?: Record<string, MedEntry>;
  /** Where the phone was at clock-out. */
  clockOutPlace?: VisitPlace;
  /** Why no location could be captured at clock-out. The office sees it as an exception. */
  clockOutNoPlace?: string;
  /** Service plan goals worked on during the visit. */
  goals?: string[];
  /** A change-in-condition or incident report, and whether it was sent. */
  report?: string;
  reportSent?: boolean;
  /** Who confirmed the visit at clock-out, or why nobody could. */
  confirmation?: VisitConfirmation;
  /** Things ticked on the checklist before clocking in. */
  preChecks?: string[];
  /** Photos and files added to the visit note. */
  attachments?: Attachment[];
  /** Changed while the phone was offline, and not sent yet. */
  pendingSync?: boolean;
};

/** One medication given during a visit: the time it was given, or why it was not. */
export type MedEntry = { status: 'given' | 'not_given'; at?: string; reason?: string };

/** A reading of the phone's location. */
export type VisitPlace = { latitude: number; longitude: number; accuracy: number | null; at: string };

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
  /** Pay for one hour, in dollars. */
  rate: number;
  /** How far the client's home is from the caregiver's home, in miles. */
  miles: number;
};

/** What one hour pays on each service line. Made up for the demo. */
const PAY_RATE: Record<ServiceLine, number> = { CFC: 19.5, IHSS: 18.75, CNA: 22, HCBS: 20.5, PDN: 42, IRSS: 0 };

/** "$58.50" or "$1,212.41" */
export const formatMoney = (dollars: number) => `$${dollars.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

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
  // Earlier visits were fully recorded at the time: every care task is marked done.
  const done = (client: string, service: string) => careTasks(client, line, service);
  const note = (client: string, wanted: boolean) => wanted && !!noteRule(client, line);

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
        adls: diff < 0 ? done(who.client, scene.service) : undefined,
        needsNote: note(who.client, diff === -1),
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
      adls: diff < 0 ? done(who.client, scene.service) : undefined,
      needsNote: note(who.client, diff === -3 || diff === 0),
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
        needsNote: note(who.client, true),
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
  const open: (Omit<OpenVisit, 'service' | 'line' | 'day' | 'rate'> & { in: number })[] = [
    {
      id: 'open-1',
      client: 'Rosa Delgado',
      in: 1,
      start: 13 * 60,
      end: 16 * 60,
      address: '305 Orchard Avenue, Missoula, MT 59801',
      why: 'Close to your morning visit',
      auto: true,
      miles: 1.2,
    },
    {
      id: 'open-2',
      client: 'Harold Finch',
      in: 2,
      start: 14 * 60,
      end: 17 * 60,
      address: '17 Birchwood Court, Missoula, MT 59803',
      why: 'Fits a free afternoon',
      miles: 4.6,
    },
    {
      id: 'open-3',
      client: 'June Whitaker',
      in: 3,
      start: 9 * 60,
      end: 12 * 60,
      address: '88 Larkspur Lane, Missoula, MT 59802',
      why: 'A client you have cared for before',
      miles: 2.8,
    },
    {
      id: 'open-4',
      client: 'Samuel Ortiz',
      in: 4,
      start: 13 * 60,
      end: 15 * 60,
      address: '412 Cedar Street, Missoula, MT 59801',
      why: 'Short visit near your home',
      auto: true,
      miles: 0.7,
    },
    {
      id: 'open-5',
      client: 'Agnes Miller',
      in: 5,
      start: 15 * 60,
      end: 18 * 60,
      address: '9 Juniper Way, Missoula, MT 59803',
      why: 'Fits a free afternoon',
      miles: 5.3,
    },
    {
      id: 'open-6',
      client: 'Theo Barnes',
      in: 6,
      start: 14 * 60,
      end: 17 * 60,
      address: '230 Aspen Drive, Missoula, MT 59804',
      why: 'Extra hours this week',
      miles: 3.1,
    },
  ];
  return open.map(({ in: days, ...o }, i) => ({
    ...o,
    service: i % 2 === 0 ? scene.service : scene.other,
    line,
    rate: PAY_RATE[line],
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
  /** Out of date: the caregiver is restricted until the agency approves a new certificate. */
  expired?: boolean;
  /** The name of a new certificate the caregiver sent, while the agency checks it. */
  sent?: string;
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

/** A care note from an earlier visit with the same person, to read before starting. */
export type PastNote = {
  id: string;
  day: Date;
  /** Who wrote it. */
  by: string;
  hours: string;
  text: string;
  /** Something the next caregiver should know, when there is one. */
  flag?: string;
};

/** The last few care notes for the person of this visit, newest first. Made up for the demo. */
export function pastNotes(visit: Pick<Visit, 'client' | 'day' | 'daily'>, me: string): PastNote[] {
  const first = visit.client.split(' ')[0];
  const hours = (range: string) => (visit.daily ? 'All day' : range);
  return [
    {
      id: 'past-1',
      day: addDays(visit.day, -1),
      by: me,
      hours: hours('8:00 AM – 12:00 PM'),
      text: `${first} was alert and in a good mood. Ate about three quarters of breakfast. Took the morning medication after a verbal reminder. No new complaints.`,
    },
    {
      id: 'past-2',
      day: addDays(visit.day, -2),
      by: 'Rosa Medina',
      hours: hours('8:00 AM – 12:00 PM'),
      text: `${first} said the left knee was sore and walked more slowly than usual. Used the walker for every transfer. Did not want a shower, so gave a sponge bath instead.`,
      flag: 'Sore left knee: go slowly on transfers',
    },
    {
      id: 'past-3',
      day: addDays(visit.day, -4),
      by: me,
      hours: hours('8:00 AM – 12:00 PM'),
      text: `A quiet morning. ${first} did the usual routine with some help and enjoyed sitting on the porch. Drank four glasses of water.`,
    },
  ];
}

/** The parts of a day a caregiver can say they are free for. */
export type Slot = 'morning' | 'afternoon' | 'evening';
export const slots: { key: Slot; label: string; hours: string }[] = [
  { key: 'morning', label: 'Morning', hours: '6 AM – 12 PM' },
  { key: 'afternoon', label: 'Afternoon', hours: '12 – 6 PM' },
  { key: 'evening', label: 'Evening', hours: '6 – 10 PM' },
];
export const weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** The free parts of each day, Monday first. */
export type Availability = Slot[][];
export const defaultAvailability = (): Availability => [
  ['morning', 'afternoon'],
  ['morning', 'afternoon'],
  ['morning', 'afternoon'],
  ['morning', 'afternoon'],
  ['morning', 'afternoon'],
  ['morning'],
  [],
];

export const timeOffReasons = ['Vacation', 'Sick', 'Family', 'Appointment', 'Not available', 'Other'];
/** How many hours a week the caregiver would like to work. */
export const hourWishes = ['Up to 20', '20 to 30', '30 to 40', 'As many as allowed'];
export type TimeOff = {
  id: string;
  from: Date;
  to: Date;
  reason: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  /** What the agency said, when it did not approve. */
  answer?: string;
};
/** One request the agency already approved, so the list is not empty. Made up for the demo. */
export const buildTimeOff = (today: Date): TimeOff[] => [
  { id: 'off-1', from: addDays(today, 23), to: addDays(today, 25), reason: 'Vacation', status: 'approved' },
  {
    id: 'off-2',
    from: addDays(today, 2),
    to: addDays(today, 2),
    reason: 'Appointment',
    status: 'rejected',
    answer: 'No one could cover the visit that day. Call the office if it cannot wait.',
  },
];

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
