// Mock medication lists. No real patient details belong in this file.
//
// DRAFT, demo only: every medication, dose and time here was made up to show the screens. It is
// not clinical advice and must not be used as a medication record. In the real app the list comes
// from the client's care plan, kept by the supervising nurse, and only the nurse may change it.

export type Medication = {
  name: string;
  /** How much, for example "10 mg". */
  dose: string;
  /** Tablet, liquid, inhaler… */
  form: string;
  /** How it is taken. */
  route: string;
  /** When it is due each day. Empty for one taken only when needed. */
  times: string[];
  /** Set for a medication taken only when needed: when, and the limit. */
  asNeeded?: string;
  /** What it is for, in plain words. */
  purpose: string;
  /** How to take it, or what to do around it. */
  instructions?: string;
  /** What to look out for and report. */
  watch?: string;
  prescriber: string;
};

export const medications: Record<string, Medication[]> = {
  'Emma Rodriguez': [
    {
      name: 'Lisinopril',
      dose: '10 mg',
      form: 'Tablet',
      route: 'By mouth',
      times: ['8:00 AM'],
      purpose: 'Blood pressure',
      instructions: 'With a full glass of water. She sits for a minute before standing up afterwards.',
      watch: 'Dizziness, a dry cough, swelling of the lips or face',
      prescriber: 'Dr. Alan Reyes',
    },
    {
      name: 'Calcium with vitamin D',
      dose: '600 mg',
      form: 'Tablet',
      route: 'By mouth',
      times: ['8:00 AM', '6:00 PM'],
      purpose: 'Bone strength',
      instructions: 'With food.',
      prescriber: 'Dr. Alan Reyes',
    },
    {
      name: 'Acetaminophen',
      dose: '500 mg',
      form: 'Tablet',
      route: 'By mouth',
      times: [],
      asNeeded: 'For joint pain. No more than 6 tablets in a day.',
      purpose: 'Joint pain',
      watch: 'Pain that does not ease, or pain in a new place',
      prescriber: 'Dr. Alan Reyes',
    },
  ],
  'Walter Brooks': [
    {
      name: 'Metformin',
      dose: '500 mg',
      form: 'Tablet',
      route: 'By mouth',
      times: ['8:00 AM', '6:00 PM'],
      purpose: 'Blood sugar',
      instructions: 'With breakfast and with dinner, never on an empty stomach.',
      watch: 'Stomach upset, shakiness, sweating or confusion',
      prescriber: 'Dr. Nina Patel',
    },
    {
      name: 'Gabapentin',
      dose: '300 mg',
      form: 'Capsule',
      route: 'By mouth',
      times: ['8:00 PM'],
      purpose: 'Nerve pain in the feet',
      watch: 'Drowsiness or unsteadiness: he is more likely to fall',
      prescriber: 'Dr. Nina Patel',
    },
  ],
  'Leo Tran': [
    {
      name: 'Sertraline',
      dose: '50 mg',
      form: 'Tablet',
      route: 'By mouth',
      times: ['8:00 AM'],
      purpose: 'Anxiety',
      instructions: 'With breakfast.',
      watch: 'Poor sleep, or being more restless than usual',
      prescriber: 'Dr. Grace Lin',
    },
    {
      name: 'Epinephrine auto-injector',
      dose: '0.3 mg',
      form: 'Auto-injector',
      route: 'Into the outer thigh',
      times: [],
      asNeeded: 'For a severe allergic reaction to peanuts. Call 911 straight after using it.',
      purpose: 'Emergency allergy treatment',
      instructions: 'He carries it in his backpack. Check it is there before every outing.',
      prescriber: 'Dr. Grace Lin',
    },
  ],
  'Noah Bennett': [
    {
      name: 'Levetiracetam',
      dose: '250 mg in 2.5 mL',
      form: 'Liquid',
      route: 'By feeding tube',
      times: ['8:00 AM', '8:00 PM'],
      purpose: 'Seizure control',
      instructions: 'Flush the tube with water before and after.',
      watch: 'Any seizure, unusual sleepiness, or a missed dose',
      prescriber: 'Dr. Ellen Park',
    },
    {
      name: 'Albuterol',
      dose: '2.5 mg',
      form: 'Nebulizer solution',
      route: 'By nebulizer',
      times: ['12:00 PM'],
      purpose: 'Keeps the airway open',
      instructions: 'Suction first if needed. Count breaths before and after.',
      watch: 'A fast heartbeat or shakiness afterwards',
      prescriber: 'Dr. Ellen Park',
    },
  ],
  'Grace Nolan': [
    {
      name: 'Lamotrigine',
      dose: '100 mg',
      form: 'Tablet',
      route: 'By mouth',
      times: ['8:00 AM', '8:00 PM'],
      purpose: 'Seizure control',
      instructions: 'At the same times every day.',
      watch: 'Any rash: call the nurse the same day',
      prescriber: 'Dr. Owen Hart',
    },
    {
      name: 'Vitamin D',
      dose: '1,000 units',
      form: 'Tablet',
      route: 'By mouth',
      times: ['8:00 AM'],
      purpose: 'Bone health',
      prescriber: 'Dr. Owen Hart',
    },
  ],
};

export const medList = (client: string): Medication[] => medications[client] ?? [];

const minutes = (time: string) => {
  const [, h, m, half] = /(\d+):(\d+) (AM|PM)/.exec(time) ?? [];
  return ((Number(h) % 12) + (half === 'PM' ? 12 : 0)) * 60 + Number(m);
};

/** One line for each dose that is due, in time order: "Lisinopril 10 mg · 8:00 AM". */
export const doseLines = (client: string): string[] =>
  medList(client)
    .flatMap((m) => m.times.map((time) => ({ time, line: `${m.name} ${m.dose} · ${time}` })))
    .sort((a, b) => minutes(a.time) - minutes(b.time))
    .map((d) => d.line);

/** The day in order: each time something is due, with what is due then. Those taken when needed come last. */
export function medDay(client: string): { time?: string; part: string; meds: Medication[] }[] {
  const list = medList(client);
  const times = [...new Set(list.flatMap((m) => m.times))].sort((a, b) => minutes(a) - minutes(b));
  const asNeeded = list.filter((m) => !m.times.length);
  return [
    ...times.map((time) => ({
      time,
      part: minutes(time) < 12 * 60 ? 'Morning' : minutes(time) < 17 * 60 ? 'Afternoon' : 'Evening',
      meds: list.filter((m) => m.times.includes(time)),
    })),
    ...(asNeeded.length ? [{ part: 'Only when needed', meds: asNeeded }] : []),
  ];
}

/** "Tablet · by mouth · 8:00 AM and 6:00 PM", or "… · only when needed". */
export const howTaken = (m: Medication) =>
  `${m.form} · ${m.route.toLowerCase()} · ${m.times.length ? m.times.join(' and ') : 'only when needed'}`;

/**
 * What this caregiver may do with medications. Nurses and host home providers with medication
 * training give them and record each dose. Everyone else may only remind, and writes down
 * whether it was taken.
 */
export function medRole(gives: boolean) {
  return gives
    ? { title: 'You give these', line: 'Give each dose as written and record it on the visit.' }
    : {
        title: 'You remind only',
        line: 'Remind and hand over a glass of water. Never give, measure, crush or change a medication.',
      };
}
