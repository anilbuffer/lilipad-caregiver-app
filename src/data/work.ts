// Mock data only: the caregiver's courses, pay and paperwork. Every name, date and amount here is
// made up for the demo. No real pay or personnel details belong in this file.
import { addDays, formatShortDay, startOfWeek } from '@/data/mock';
import type { ServiceLine } from '@/data/services';

/** A short course the agency assigned. Finishing it adds to the year's in-service hours. */
export type Course = {
  id: string;
  title: string;
  minutes: number;
  /** In-service hours earned when every lesson is done. */
  hours: number;
  due: Date;
  lessons: string[];
  /** The agency requires it: left undone or expired, it limits what the caregiver may do. */
  required: boolean;
  /** How long a completion counts before the course has to be taken again. */
  validMonths: number;
  /** When it was last finished, for a course completed before it came into LiliPad OS. */
  completedOn?: Date;
  /** Brought over from the agency's earlier learning system, with its progress and dates. */
  migrated?: boolean;
};

/** Where the courses came from. Shown once, so nobody wonders where their old courses went. */
export const lmsMigration = { from: 'LearnWorlds', moved: 'Dec 15' };

/**
 * The courses assigned to the caregiver. Demo: `overdue` makes one required course late, to show
 * what that blocks.
 */
export const buildCourses = (today: Date, overdue = false): Course[] => [
  {
    id: 'infection',
    title: 'Infection control',
    minutes: 45,
    hours: 1,
    due: addDays(today, 9),
    lessons: ['Hand washing', 'Gloves and masks', 'Cleaning shared surfaces', 'Short quiz'],
    required: true,
    validMonths: 12,
    migrated: true,
  },
  {
    id: 'falls',
    title: 'Preventing falls at home',
    minutes: 60,
    hours: 1,
    due: addDays(today, 24),
    lessons: ['Why falls happen', 'Safe transfers', 'Making the home safer', 'What to do after a fall', 'Short quiz'],
    required: true,
    validMonths: 12,
  },
  {
    id: 'privacy',
    title: 'Privacy and HIPAA basics',
    minutes: 30,
    hours: 1,
    due: addDays(today, overdue ? -3 : 40),
    lessons: ['What is private', 'Talking and texting safely', 'Short quiz'],
    required: true,
    validMonths: 12,
    migrated: true,
  },
  // Finished in the earlier system: the dates came over, so the expiry is still counted from then.
  {
    id: 'abuse',
    title: 'Reporting abuse, neglect and exploitation',
    minutes: 40,
    hours: 1,
    due: addDays(today, -345),
    lessons: ['What must be reported', 'Who you report to', 'Short quiz'],
    required: true,
    validMonths: 12,
    completedOn: addDays(today, -345),
    migrated: true,
  },
  {
    id: 'bloodborne',
    title: 'Bloodborne pathogens',
    minutes: 35,
    hours: 1,
    due: addDays(today, -120),
    lessons: ['How infection spreads', 'Sharps and spills', 'Short quiz'],
    required: true,
    validMonths: 12,
    completedOn: addDays(today, -120),
    migrated: true,
  },
];

/** How each service line is paid. Made up for the demo. */
const PAY: Record<ServiceLine, { rate: number; unit: 'hour' | 'day' }> = {
  CFC: { rate: 19.5, unit: 'hour' },
  IHSS: { rate: 18.75, unit: 'hour' },
  CNA: { rate: 22, unit: 'hour' },
  HCBS: { rate: 20.5, unit: 'hour' },
  PDN: { rate: 42, unit: 'hour' },
  IRSS: { rate: 165, unit: 'day' },
};
const MILE_RATE = 0.67;
const TAXES: { label: string; share: number }[] = [
  { label: 'Federal tax', share: 0.08 },
  { label: 'Social Security', share: 0.062 },
  { label: 'Medicare', share: 0.0145 },
];

export type PayStub = {
  id: string;
  from: Date;
  to: Date;
  payDay: Date;
  /** Still being worked: payroll works out the pay after the period closes, so no amount is shown. */
  open: boolean;
  unit: 'hour' | 'day';
  units: number;
  rate: number;
  gross: number;
  miles: number;
  mileage: number;
  deductions: { label: string; amount: number }[];
  net: number;
  /** Hours (or days) worked in each of the period's two weeks. */
  weeks: [number, number];
  /** Hours over 40 in a week, paid at time and a half. Always 0 for a daily rate. */
  overtime: number;
  overtimePay: number;
  /** The statement's number, for example "PS-2612-03". */
  statement: string;
  /** How it is paid. */
  method: string;
};

/** Where pay stubs and tax forms come from. DRAFT: the payroll provider is still to be confirmed. */
export const payrollProvider = 'ADP';

export type TaxForm = { id: string; form: 'W-2' | '1099-NEC'; year: number; ready: boolean; line: string };

/**
 * The year-end tax forms. Employees get a W-2; a host home provider is paid as a contractor and
 * gets a 1099-NEC. Last year's is ready; this year's comes by the end of January.
 */
export function taxForms(today: Date, line: ServiceLine): TaxForm[] {
  const form = line === 'IRSS' ? '1099-NEC' : 'W-2';
  const year = today.getFullYear();
  return [
    { id: `${form}-${year}`, form, year, ready: false, line: `Ready by Jan 31, ${year + 1}` },
    { id: `${form}-${year - 1}`, form, year: year - 1, ready: true, line: `Issued Jan 28, ${year}` },
  ];
}

/** Hours over this many in one week are overtime. */
export const OVERTIME_AFTER = 40;
export const OVERTIME_RATE = 1.5;

const cents = (n: number) => Math.round(n * 100) / 100;

/** The current two-week pay period and the three before it, newest first. */
export function buildPay(today: Date, line: ServiceLine): PayStub[] {
  const { rate, unit } = PAY[line];
  // Periods run Monday to Sunday, two weeks long; this one began last Monday.
  const start = addDays(startOfWeek(today), -7);
  const byWeek: [number, number][] =
    unit === 'day'
      ? [
          [7, 3],
          [7, 7],
          [7, 7],
          [7, 7],
        ]
      : [
          [34, 0],
          [38, 34],
          [42.5, 34],
          [36, 32],
        ];
  const driven = [18, 42, 38, 51];
  return byWeek.map((weeks, i) => {
    const units = weeks[0] + weeks[1];
    const from = addDays(start, -14 * i);
    const to = addDays(from, 13);
    // Hours over 40 in a week earn half as much again. A daily rate has no overtime.
    const overtime = unit === 'day' ? 0 : weeks.reduce((sum, w) => sum + Math.max(0, w - OVERTIME_AFTER), 0);
    const overtimePay = cents(overtime * rate * (OVERTIME_RATE - 1));
    const gross = cents(units * rate + overtimePay);
    const mileage = cents(driven[i] * MILE_RATE);
    const deductions = TAXES.map((t) => ({ label: t.label, amount: cents(gross * t.share) }));
    const net = cents(gross + mileage - deductions.reduce((sum, d) => sum + d.amount, 0));
    return {
      id: `pay-${i}`,
      from,
      to,
      payDay: addDays(to, 5),
      open: i === 0,
      unit,
      units,
      rate,
      gross,
      miles: driven[i],
      mileage,
      deductions,
      net,
      weeks,
      overtime,
      overtimePay,
      statement: `PS-${String(to.getFullYear()).slice(2)}${String(to.getMonth() + 1).padStart(2, '0')}-0${4 - i}`,
      method: 'Direct deposit · account ending 4821',
    };
  });
}

/** sent: just sent. review: payroll is looking at it. answered: payroll wrote back. */
export type PayQueryStatus = 'sent' | 'review' | 'answered';
/** A question the caregiver raised with payroll: a wrong amount, or hours that need correcting. */
export type PayQuery = {
  /** For example "PQ-3108". */
  id: string;
  kind: 'Pay discrepancy' | 'Hours correction';
  /** The pay period it is about, for example "Dec 14 – Dec 27". */
  period: string;
  /** What is wrong, as one of the set choices. */
  about: string;
  text: string;
  /** For an hours correction: what was recorded and what was really worked. */
  recorded?: number;
  worked?: number;
  day?: string;
  status: PayQueryStatus;
  sentOn: string;
  answer?: string;
};
export const discrepancyKinds = [
  'Missing hours',
  'Wrong pay rate',
  'Missing mileage',
  'Overtime not paid',
  'A deduction looks wrong',
  'Other',
];
export const correctionReasons = [
  'Forgot to clock out',
  'Forgot to clock in',
  'Stayed later than scheduled',
  'The app had no signal',
  'Other',
];

/** Two older questions, so the list shows how one moves from sent to answered. */
export function buildPayQueries(today: Date, stubs: PayStub[]): PayQuery[] {
  const label = (p: PayStub) => `${shortDay(p.from)} – ${shortDay(p.to)}`;
  return [
    {
      id: 'PQ-3107',
      kind: 'Hours correction',
      period: label(stubs[0]),
      about: 'Stayed later than scheduled',
      text: 'The client needed help after a late lunch, so I stayed 30 minutes longer.',
      recorded: 4,
      worked: 4.5,
      day: shortDay(addDays(today, -4)),
      status: 'review',
      sentOn: shortDay(addDays(today, -3)),
    },
    {
      id: 'PQ-3094',
      kind: 'Pay discrepancy',
      period: label(stubs[1]),
      about: 'Missing mileage',
      text: 'The drive between my two visits on the second Tuesday is not on the statement.',
      status: 'answered',
      sentOn: shortDay(addDays(today, -12)),
      answer: 'You are right. 12 miles were added and will be on your next statement.',
    },
  ];
}
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDay = (d: Date) => `${MONTH[d.getMonth()]} ${d.getDate()}`;

/**
 * to_sign: a form waiting for the caregiver's signature. requested: a paper the agency asked the
 * caregiver to upload. signed and submitted: done by the caregiver. on_file: kept by the agency.
 */
/** The caregiver's job with the agency, as the agency records it. */
export function employment(line: ServiceLine) {
  const n = ['CFC', 'IHSS', 'CNA', 'HCBS', 'PDN', 'IRSS'].indexOf(line) + 1;
  return {
    id: `LP-10${40 + n}`,
    kind: line === 'IRSS' ? 'Contracted provider' : 'Part-time employee',
    since: 'Jun 2026',
    supervisor: 'Dana Whitfield, RN',
  };
}

/** The kinds of notification a caregiver may switch on or off. Critical alerts are separate. */
export const notifyTopics = [
  { key: 'visits', title: 'Visit reminders', line: 'Before a visit starts and ends' },
  { key: 'schedule', title: 'New shifts and schedule changes', line: 'A visit is assigned, moved or cancelled' },
  { key: 'missed', title: 'Missed clock in or out', line: 'You are late, or a time is missing' },
  { key: 'notes', title: 'Documentation reminders', line: 'A visit note or log is still to write' },
  { key: 'incidents', title: 'Incident follow-ups', line: 'Someone answered or asked about a report' },
  { key: 'messages', title: 'Messages', line: 'From the office and your supervisor' },
  { key: 'news', title: 'Company announcements', line: 'News for every caregiver' },
  { key: 'records', title: 'Credentials and documents', line: 'Something is due or about to expire' },
  { key: 'pay', title: 'Pay', line: 'A new pay stub is ready' },
] as const;
export type NotifyTopic = (typeof notifyTopics)[number]['key'];

export type DocStatus = 'to_sign' | 'requested' | 'signed' | 'submitted' | 'on_file';
/** A paper in the caregiver's file with the agency. */
export type WorkDoc = {
  id: string;
  name: string;
  /** A few words on what it is. */
  about: string;
  status: DocStatus;
  /** When it was signed or added, or when it is due. */
  date: Date;
  /** The name of the file the caregiver uploaded for a requested paper. */
  file?: string;
  /** When the office sent it for a signature. */
  sentOn?: Date;
  /** A reminder goes out every this many days until it is signed. Set by the office. */
  remindEvery?: number;
};

/** The reminders a form waiting for a signature has had, and when the next one comes. */
export function signReminder(d: WorkDoc, today: Date) {
  if (d.status !== 'to_sign' || !d.sentOn || !d.remindEvery) return undefined;
  const days = Math.max(0, Math.round((today.getTime() - d.sentOn.getTime()) / 86400000));
  const count = Math.floor(days / d.remindEvery);
  const next = addDays(d.sentOn, (count + 1) * d.remindEvery);
  return {
    count,
    next,
    line: `${count ? `Reminder ${count} sent` : 'First reminder'}${count ? ' · next' : ''} ${formatShortDay(next)} · repeats every ${d.remindEvery} days until signed`,
  };
}

/** One person's line in the office's report on a document. */
export type DocReceipt = { who: string; role: string; received: string; opened?: string; acknowledged?: string };

/**
 * The office's report on one document: who received it, who opened it and who acknowledged it.
 * The signed-in caregiver's line is real; the others are made up for the demo.
 */
export function docReport(
  d: WorkDoc,
  me: { name: string; role: string },
  opened?: string,
  signed?: string,
): DocReceipt[] {
  const sent = formatShortDay(d.sentOn ?? d.date);
  return [
    { who: me.name, role: me.role, received: sent, opened, acknowledged: signed },
    { who: 'Angela Ruiz', role: 'Attendant', received: sent, opened: sent, acknowledged: sent },
    { who: 'Devon Carter', role: 'Certified nurse aide', received: sent, opened: sent },
    { who: 'Hana Kim', role: 'Nurse (RN or LPN)', received: sent, opened: sent, acknowledged: sent },
    { who: 'Tom Becker', role: 'Attendant', received: sent },
  ];
}

/** Something to read or watch for training: a guide, a video or a poster. */
export type Material = { id: string; title: string; kind: 'Guide' | 'Video' | 'Poster'; length: string; about: string };
export const trainingMaterials: Material[] = [
  {
    id: 'handbook',
    title: 'Caregiver handbook',
    kind: 'Guide',
    length: '24 pages',
    about: 'How your agency works: visits, time, pay and who to call.',
  },
  {
    id: 'transfers',
    title: 'Safe transfers',
    kind: 'Video',
    length: '6 min',
    about: 'Moving a person from bed to chair without hurting them or yourself.',
  },
  {
    id: 'evv',
    title: 'Clocking in and out (EVV)',
    kind: 'Guide',
    length: '4 pages',
    about: 'What the app checks when you clock in, and how to fix a missed time.',
  },
  {
    id: 'hands',
    title: 'Hand washing steps',
    kind: 'Poster',
    length: '1 page',
    about: 'The six steps, to keep by the sink.',
  },
];

export const buildDocs = (today: Date): WorkDoc[] => [
  {
    id: 'handbook',
    name: 'Employee handbook',
    about: 'The updated handbook. Read it and sign to say you have.',
    status: 'to_sign',
    date: addDays(today, 7),
    sentOn: addDays(today, -5),
    remindEvery: 2,
  },
  {
    id: 'evv',
    name: 'EVV and timekeeping policy',
    about: 'How clocking in and out works, and what to do when it fails.',
    status: 'to_sign',
    date: addDays(today, 12),
    sentOn: addDays(today, -1),
    remindEvery: 2,
  },
  {
    id: 'insurance',
    name: 'Car insurance card',
    about: 'Your agency needs a current copy because you drive between visits.',
    status: 'requested',
    date: addDays(today, 10),
  },
  {
    id: 'offer',
    name: 'Offer letter',
    about: 'Your job offer and starting pay.',
    status: 'signed',
    date: addDays(today, -210),
  },
  {
    id: 'w4',
    name: 'Form W-4',
    about: 'Your tax withholding choices.',
    status: 'signed',
    date: addDays(today, -208),
  },
  {
    id: 'i9',
    name: 'Form I-9',
    about: 'Proof that you may work in the United States.',
    status: 'on_file',
    date: addDays(today, -208),
  },
  {
    id: 'deposit',
    name: 'Direct deposit form',
    about: 'The bank account your pay goes to.',
    status: 'on_file',
    date: addDays(today, -205),
  },
  {
    id: 'background',
    name: 'Background check',
    about: 'Cleared by your agency before your first visit.',
    status: 'on_file',
    date: addDays(today, -214),
  },
];
