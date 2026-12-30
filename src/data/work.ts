// Mock data only: the caregiver's courses, pay and paperwork. Every name, date and amount here is
// made up for the demo. No real pay or personnel details belong in this file.
import { addDays, startOfWeek } from '@/data/mock';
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
};

export const buildCourses = (today: Date): Course[] => [
  {
    id: 'infection',
    title: 'Infection control',
    minutes: 45,
    hours: 1,
    due: addDays(today, 9),
    lessons: ['Hand washing', 'Gloves and masks', 'Cleaning shared surfaces', 'Short quiz'],
  },
  {
    id: 'falls',
    title: 'Preventing falls at home',
    minutes: 60,
    hours: 1,
    due: addDays(today, 24),
    lessons: ['Why falls happen', 'Safe transfers', 'Making the home safer', 'What to do after a fall', 'Short quiz'],
  },
  {
    id: 'privacy',
    title: 'Privacy and HIPAA basics',
    minutes: 30,
    hours: 1,
    due: addDays(today, 40),
    lessons: ['What is private', 'Talking and texting safely', 'Short quiz'],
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
  /** Still being worked: the amounts are estimates until the period closes. */
  open: boolean;
  unit: 'hour' | 'day';
  units: number;
  rate: number;
  gross: number;
  miles: number;
  mileage: number;
  deductions: { label: string; amount: number }[];
  net: number;
};

const cents = (n: number) => Math.round(n * 100) / 100;

/** The current two-week pay period and the three before it, newest first. */
export function buildPay(today: Date, line: ServiceLine): PayStub[] {
  const { rate, unit } = PAY[line];
  // Periods run Monday to Sunday, two weeks long; this one began last Monday.
  const start = addDays(startOfWeek(today), -7);
  const worked = unit === 'day' ? [10, 14, 14, 14] : [34, 72, 76.5, 68];
  const driven = [18, 42, 38, 51];
  return worked.map((units, i) => {
    const from = addDays(start, -14 * i);
    const to = addDays(from, 13);
    const gross = cents(units * rate);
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
    };
  });
}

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
  { key: 'schedule', title: 'Schedule changes', line: 'A visit is added, moved or cancelled' },
  { key: 'messages', title: 'Messages', line: 'From the office and your supervisor' },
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
};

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
  },
  {
    id: 'evv',
    name: 'EVV and timekeeping policy',
    about: 'How clocking in and out works, and what to do when it fails.',
    status: 'to_sign',
    date: addDays(today, 12),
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
