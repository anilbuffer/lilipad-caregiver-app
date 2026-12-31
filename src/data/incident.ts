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

/** The made-up case manager every demo client shares. The email address is not a real one. */
export const caseManager = {
  name: 'Priya Shah',
  board: 'Jefferson County Community Board',
  email: 'priya.shah@countyboard.example',
};

/** The parts of a report an agency can make required, client by client. */
export type IncidentField = 'where' | 'injury' | 'did' | 'told' | 'next' | 'photos';

/**
 * How incident reporting is set up for one client. Office staff set this; the report screen only
 * reads it. What happened, who it happened to and the kind of incident are always required.
 */
export type IncidentConfig = {
  required: IncidentField[];
  features: {
    /** The report can be spoken and sorted into fields by the assistant. */
    voice: boolean;
    /** Photos can be added. */
    photos: boolean;
    /** The report ends with a next action, who does it and by when. */
    followUp: boolean;
    /** The client has a case manager who must be told about incidents. */
    caseManager: boolean;
  };
  /** How long after the incident was discovered the case manager must be told, in hours. */
  noticeHours: number;
};

const standard: IncidentConfig = {
  required: ['where', 'did', 'next'],
  features: { voice: true, photos: true, followUp: true, caseManager: true },
  noticeHours: 24,
};

// DRAFT: written for the demo, to show that each client can differ.
const perClient: Record<
  string,
  Partial<Omit<IncidentConfig, 'features'>> & { features?: Partial<IncidentConfig['features']> }
> = {
  'Emma Rodriguez': { required: ['where', 'injury', 'did', 'next'] },
  // Confidential address: no photos of the home, and the place is not required.
  'Walter Brooks': { required: ['injury', 'did', 'next'], features: { photos: false } },
  'Leo Tran': { required: ['where', 'did', 'told', 'next'] },
  // Supervised by a nurse, with no case manager: nothing goes outside the agency.
  'Noah Bennett': { required: ['injury', 'did', 'told'], features: { caseManager: false } },
  // The guardian asked for no voice recordings.
  'Grace Nolan': { required: ['where', 'injury', 'did', 'told', 'next'], features: { voice: false } },
};

export function incidentConfigFor(client: string): IncidentConfig {
  const own = perClient[client];
  if (!own) return standard;
  return {
    required: own.required ?? standard.required,
    noticeHours: own.noticeHours ?? standard.noticeHours,
    features: { ...standard.features, ...own.features },
  };
}

/** Where a report stands. Nothing leaves the agency until the office has approved it. */
export type IncidentStatus = 'office_review' | 'returned' | 'sent' | 'closed';
export const incidentStatusLabel: Record<IncidentStatus, string> = {
  office_review: 'With the office',
  returned: 'Sent back to you',
  sent: 'Sent to case manager',
  closed: 'Reviewed and filed',
};
export const incidentStatusTone = { office_review: 'blue', returned: 'amber', sent: 'green', closed: 'green' } as const;

/** Office staff who may review a report. Made-up names. */
export const incidentReviewers = ['Dana Whitfield, RN · Supervisor', 'Karen Holt · Compliance officer'];

/** What the office confirms, by hand, before a report may leave the agency. */
export const reviewChecks = [
  'The facts are complete and clear',
  'The client’s incident protocol was followed',
  'The wording is fit to send outside the agency',
];

/** The email the case manager gets. It carries no health details: only that a report is waiting. */
export type IncidentEmail = { to: string; subject: string; body: string; sentAt: string };

/** "5h 20m", for the time left in (or past) the notification window. */
export function asWindow(ms: number) {
  const minutes = Math.max(0, Math.round(Math.abs(ms) / 60000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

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
  /** When the caregiver found out, as shown: "Wed, Dec 30 · 1:20 PM". */
  discovered: string;
  /** The moment the case manager must have been told by, in milliseconds. Missing when no notice applies. */
  notifyBy?: number;
  status: IncidentStatus;
  /** What the office decided, by hand. */
  review?: { by: string; at: string; note?: string };
  /** What the caregiver added after the report was sent back. */
  addendum?: string;
  /** The notification email, once the office has approved and submitted the report. */
  email?: IncidentEmail;
  history: { at: string; who: string; action: string; note?: string }[];
};
