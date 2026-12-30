// Mock client records. No real patient details belong in this file.
//
// DRAFT: every record here was written for the demo. In the real app a client's record comes from
// the agency's system, and what a caregiver may see of it is set by the agency.

import type { ServiceLine } from '@/data/services';

export type Person = { role: string; name: string; phone: string };

export type ClientRecord = {
  age: number;
  born: string;
  /** What the person likes to be called. */
  goesBy: string;
  language: string;
  /** How to reach the person, and who to ask for when they do not use the phone themselves. */
  contactNote?: string;
  email?: string;
  /** How to get in and where to park. */
  entry: string;
  emergency: Person[];
  authorization: { number: string; hours: string; from: string; to: string; payer: string };
  /** Conditions, for the roles allowed to read them. */
  diagnoses: string[];
  allergies: string[];
  /** Things the agency wants done a certain way with this person. */
  instructions: string[];
  team: Person[];
};

// 555-01xx phone numbers are never real.
export const clientRecords: Record<string, ClientRecord> = {
  'Emma Rodriguez': {
    age: 78,
    born: 'Mar 14, 1948',
    goesBy: 'Emma',
    language: 'English, some Spanish',
    email: 'emma.r@example.com',
    entry: 'Front door. Ring twice and wait: she walks slowly. Park on the street.',
    emergency: [
      { role: 'Daughter', name: 'Lucia Rodriguez', phone: '(406) 555-0163' },
      { role: 'Neighbor', name: 'Tom Avery', phone: '(406) 555-0147' },
    ],
    authorization: {
      number: 'PA-48210',
      hours: '28 hours a week',
      from: 'Jul 1, 2026',
      to: 'Jun 30, 2027',
      payer: 'Medicaid',
    },
    diagnoses: ['Osteoarthritis', 'High blood pressure', 'Hearing loss, left ear'],
    allergies: ['Penicillin', 'Latex gloves: use nitrile'],
    instructions: [
      'Gait belt for every transfer, even short ones',
      'Write down what she eats at lunch',
      'Call the office if she seems more confused than usual',
    ],
    team: [
      { role: 'Case manager', name: 'Priya Shah', phone: '(406) 555-0126' },
      { role: 'Supervising nurse', name: 'Dana Whitfield, RN', phone: '(406) 555-0118' },
      { role: 'Weekend caregiver', name: 'Rosa Medina', phone: '(406) 555-0139' },
    ],
  },
  'Walter Brooks': {
    age: 71,
    born: 'Sep 2, 1955',
    goesBy: 'Walt',
    language: 'English',
    entry: 'Side door by the carport. He leaves it unlocked when he expects you.',
    emergency: [{ role: 'Son, authorized representative', name: 'Marcus Brooks', phone: '(406) 555-0177' }],
    authorization: {
      number: 'PA-51377',
      hours: '12 hours a week',
      from: 'Oct 1, 2026',
      to: 'Sep 30, 2027',
      payer: 'Medicaid',
    },
    diagnoses: ['Type 2 diabetes', 'Neuropathy in both feet'],
    allergies: ['None known'],
    instructions: [
      'He directs his own care: ask what he wants done first',
      'Check his feet for sores when helping with socks',
    ],
    team: [
      { role: 'Case manager', name: 'Priya Shah', phone: '(406) 555-0126' },
      { role: 'Supervising nurse', name: 'Dana Whitfield, RN', phone: '(406) 555-0118' },
    ],
  },
  'Leo Tran': {
    age: 26,
    born: 'May 20, 2000',
    goesBy: 'Leo',
    language: 'English, Vietnamese at home',
    entry: 'Apartment 3B. Use the buzzer; the code is given by the office.',
    emergency: [{ role: 'Mother', name: 'Mai Tran', phone: '(406) 555-0185' }],
    authorization: {
      number: 'PA-39902',
      hours: '15 hours a week',
      from: 'Jan 1, 2026',
      to: 'Dec 31, 2026',
      payer: 'Medicaid waiver',
    },
    diagnoses: ['Autism', 'Anxiety'],
    allergies: ['Peanuts: carries an auto-injector'],
    instructions: ['Tell him the plan at the start of every visit', 'Avoid the mall at weekends: too loud'],
    team: [
      { role: 'Case manager', name: 'Priya Shah', phone: '(406) 555-0126' },
      { role: 'Behavior specialist', name: 'Owen Marsh', phone: '(406) 555-0152' },
    ],
  },
  'Noah Bennett': {
    age: 7,
    born: 'Feb 9, 2019',
    goesBy: 'Noah',
    language: 'English',
    contactNote: 'Noah is a child. Call his parents.',
    entry: 'Front door. A parent lets you in and gives a handover.',
    emergency: [
      { role: 'Mother', name: 'Rachel Bennett', phone: '(406) 555-0171' },
      { role: 'Father', name: 'Daniel Bennett', phone: '(406) 555-0173' },
    ],
    authorization: {
      number: 'PA-60145',
      hours: '56 hours a week',
      from: 'Dec 1, 2026',
      to: 'Feb 28, 2027',
      payer: 'Medicaid',
    },
    diagnoses: ['Tracheostomy', 'Feeding tube', 'Seizure disorder'],
    allergies: ['Adhesive tape: use the silicone kind'],
    instructions: [
      'Spare trach tube and suction at the bedside, checked at the start of each shift',
      'Follow the seizure plan on the fridge',
      'Nothing by mouth',
    ],
    team: [
      { role: 'Supervising nurse', name: 'Dana Whitfield, RN', phone: '(406) 555-0118' },
      { role: 'Night nurse', name: 'Sam Ortega, LPN', phone: '(406) 555-0144' },
      { role: 'Pediatrician', name: 'Dr. Ellen Park', phone: '(406) 555-0120' },
    ],
  },
  'Grace Nolan': {
    age: 34,
    born: 'Aug 30, 1992',
    goesBy: 'Grace',
    language: 'English',
    contactNote: 'Grace has a guardian. Call her for decisions.',
    entry: 'She lives with you. Visitors use the front door.',
    emergency: [{ role: 'Guardian', name: 'Helen Nolan', phone: '(406) 555-0191' }],
    authorization: {
      number: 'PA-27731',
      hours: 'Daily rate, every day',
      from: 'Oct 1, 2026',
      to: 'Sep 30, 2027',
      payer: 'Medicaid waiver',
    },
    diagnoses: ['Intellectual disability', 'Seizure disorder'],
    allergies: ['None known'],
    instructions: ['Never leave her alone in the community', 'Write every seizure in the daily log, with the time'],
    team: [
      { role: 'Case manager', name: 'Priya Shah', phone: '(406) 555-0126' },
      { role: 'Program nurse', name: 'Dana Whitfield, RN', phone: '(406) 555-0118' },
    ],
  },
};

/** A plain record for a client the demo has no story for. */
export function recordFor(name: string): ClientRecord {
  return (
    clientRecords[name] ?? {
      age: 70,
      born: 'Not on file',
      goesBy: name.split(' ')[0],
      language: 'English',
      entry: 'Front door.',
      emergency: [{ role: 'Emergency contact', name: 'On file with the office', phone: '(406) 555-0100' }],
      authorization: {
        number: 'On file',
        hours: 'As scheduled',
        from: 'Jan 1, 2026',
        to: 'Dec 31, 2026',
        payer: 'Medicaid',
      },
      diagnoses: [],
      allergies: ['None known'],
      instructions: [],
      team: [{ role: 'Agency office', name: 'LiliPad OS demo agency', phone: '(406) 555-0100' }],
    }
  );
}

/** Roles that may read diagnoses and medications. The others see precautions and allergies only. */
export const readsMedical = (line: ServiceLine) => line === 'CNA' || line === 'PDN' || line === 'IRSS';
