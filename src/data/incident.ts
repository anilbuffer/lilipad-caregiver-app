import type { Attachment, IncidentSeverity } from '@/data/mock';

// Mock data only. No real patient or caregiver details belong in this file.

export const incidentKinds = [
  'Fall',
  'Injury',
  'Medication error',
  'Hospital or ER visit',
  'Skin sore',
  'Behavior',
  'Went missing',
  'Abuse or neglect concern',
  'Property damage',
  'Other',
] as const;
export type IncidentKind = (typeof incidentKinds)[number];

export type Seriousness = 'minor' | 'moderate' | 'serious';
export const seriousness: { key: Seriousness; label: string; tone: 'grey' | 'amber' | 'red'; line: string }[] = [
  { key: 'minor', label: 'Minor', tone: 'grey', line: 'Nobody was hurt. The office reviews it within the day.' },
  {
    key: 'moderate',
    label: 'Moderate',
    tone: 'amber',
    line: 'Someone needed help or first aid. Your supervisor is told now.',
  },
  {
    key: 'serious',
    label: 'Serious',
    tone: 'red',
    line: 'Someone was badly hurt or is at risk. The on-call supervisor is told at once.',
  },
];
/** How the visit record stores it. */
export const asVisitSeverity: Record<Seriousness, IncidentSeverity> = {
  minor: 'low',
  moderate: 'serious',
  serious: 'emergency',
};

export const incidentPlaces = ['Bathroom', 'Bedroom', 'Kitchen', 'Living room', 'Stairs', 'Outside', 'In the car'];
export const toldChoices = ['Family', 'Nurse', 'Doctor', '911 / ambulance', 'State (if required)'];
export const officeChoices = ['No one', 'My supervisor', 'Nurse on call', 'Scheduler'];
export const doerChoices = ['Nurse', 'My supervisor', 'Case manager', 'Me'];
export const dueChoices = ['Today', 'Tomorrow', 'In 3 days', 'In a week'];

/** The made-up case manager every demo client shares. */
export const caseManager = { name: 'Priya Shah', board: 'Jefferson County Community Board' };

export type IncidentReport = {
  /** Given by the store, for example "INC-2051". */
  id: string;
  visitId?: string;
  client: string;
  kind: IncidentKind;
  serious: Seriousness;
  /** "Wed, Dec 30 · 1:20 PM" */
  when: string;
  where: string;
  what: string;
  injury: string;
  did: string;
  toCaseManager: boolean;
  office: string;
  told: string[];
  next: string;
  doer: string;
  due: string;
  photos: Attachment[];
  by: string;
  role: string;
  sentAt: string;
};
