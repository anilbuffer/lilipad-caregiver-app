// One made-up caregiver for each service line, so every role can be tried on its own.
//
// DRAFT: the people, the scenarios and the lists of what each role may do were written for this
// demo. They are not the agency's official permissions. In the real app the role comes from the
// caregiver's account, set by the agency. No real caregiver details belong in this file.

import { services, type ServiceLine } from '@/data/services';

export type Caregiver = {
  line: ServiceLine;
  firstName: string;
  /** Name with the credential, as shown on the profile. */
  name: string;
  initials: string;
  email: string;
  /** The job title shown under the name. */
  title: string;
  /** A plain picture of this caregiver's day. */
  scenario: string;
};

/** The order the roles are listed in. */
export const roleOrder: ServiceLine[] = ['CFC', 'IHSS', 'CNA', 'HCBS', 'PDN', 'IRSS'];

export const caregivers: Record<ServiceLine, Caregiver> = {
  CFC: {
    line: 'CFC',
    firstName: 'Maria',
    name: 'Maria Santos',
    initials: 'MS',
    email: 'maria@lilipados.com',
    title: 'CFC attendant',
    scenario:
      'Visits two clients a day at home. Helps with personal care, homemaking and health maintenance, and clocks in and out of every visit.',
  },
  IHSS: {
    line: 'IHSS',
    firstName: 'James',
    name: 'James Carter',
    initials: 'JC',
    email: 'james@lilipados.com',
    title: 'IHSS attendant',
    scenario:
      'Hired by one client who directs his own care. Does the tasks the client chooses, and the client signs off each visit.',
  },
  CNA: {
    line: 'CNA',
    firstName: 'Aisha',
    name: 'Aisha Khan, CNA',
    initials: 'AK',
    email: 'aisha@lilipados.com',
    title: 'Certified nurse aide',
    scenario:
      'Works under a supervising nurse. Gives personal care, records vital signs, and reports any change in condition to the nurse.',
  },
  HCBS: {
    line: 'HCBS',
    firstName: 'Daniel',
    name: 'Daniel Reyes',
    initials: 'DR',
    email: 'daniel@lilipados.com',
    title: 'Direct support professional',
    scenario:
      'Supports one person at home and out in the community under a waiver. Each visit works toward the goals in the service plan.',
  },
  PDN: {
    line: 'PDN',
    firstName: 'Sarah',
    name: 'Sarah Kim, RN',
    initials: 'SK',
    email: 'sarah@lilipados.com',
    title: 'Private duty nurse',
    scenario:
      'Nurses one medically complex child through a long shift at home: assessment, airway and tube care, vital signs and medications.',
  },
  IRSS: {
    line: 'IRSS',
    firstName: 'Linda',
    name: 'Linda Park',
    initials: 'LP',
    email: 'linda@lilipados.com',
    title: 'Host home provider',
    scenario:
      'Lives with the person she supports. There is no clock in or out: she hands in one daily log for each day, with medications and any incident.',
  },
};

export type Access = { label: string; allowed: boolean };

/** What a role may do in the app. It follows from what its service line records. */
export function accessFor(line: ServiceLine): Access[] {
  const s = services[line];
  return [
    { label: s.daily ? 'Submit one daily log for each day' : 'Clock in and out with a location check', allowed: true },
    {
      label: `Mark ${s.care === 'skilled' ? 'ADLs' : 'Tasks'} (${s.groups.map((g) => g.title.toLowerCase()).join(', ')})`,
      allowed: true,
    },
    { label: 'Write care notes, with dictation and the note coach', allowed: !!s.notes },
    { label: 'See the care plan of the people supported', allowed: true },
    { label: 'Record mileage and travel time', allowed: !!s.mileage },
    { label: 'Record vital signs', allowed: !!s.vitals },
    { label: 'Log medications given, with the time', allowed: !!s.meds },
    { label: 'Confirm medication reminders', allowed: !!s.reminders },
    { label: 'Track service plan goals', allowed: !!s.goals },
    { label: 'Collect a signature at clock-out, in person or remotely', allowed: !s.daily },
    { label: 'Report an incident', allowed: true },
    { label: 'Record breaks', allowed: !!s.breaks && !s.daily },
    { label: 'Pick up open visits', allowed: !s.daily },
  ];
}

/**
 * What Home puts first for each kind of caregiver. DRAFT, written for this demo: the real list
 * comes from the agency's programs and what each service must record.
 */
export type Dashboard = {
  /** The kind of caregiver, as the card's small heading. */
  kind: string;
  /** One sentence on how this caregiver's day runs. */
  line: string;
  /** The two or three things this dashboard is built around. */
  focus: string[];
  /** The one shortcut that fits this role best. */
  action: { label: string; to: 'visit' | 'nurse' | 'plan' | 'start' };
};

export const dashboards: Record<ServiceLine, Dashboard> = {
  CFC: {
    kind: 'Agency attendant · scheduled visits',
    line: 'Your agency sets your visits. Clock in at each home, mark your Tasks, and get the visit signed off.',
    focus: ['Scheduled visits', 'Tasks', 'Visit sign-off'],
    action: { label: 'Open my next visit', to: 'visit' },
  },
  IHSS: {
    kind: 'Self-directed attendant · no schedule',
    line: 'Your client directs their own care. There is no schedule: start a visit when you arrive and stay inside the week’s authorized hours.',
    focus: ['No set schedule', 'Authorized hours', 'Client signs off'],
    action: { label: 'Start a visit', to: 'start' },
  },
  CNA: {
    kind: 'Nurse aide · under a supervising nurse',
    line: 'You work under your supervising nurse. Record vital signs on every visit and report any change in condition.',
    focus: ['Vital signs', 'Change in condition', 'Nurse review of notes'],
    action: { label: 'Message my nurse', to: 'nurse' },
  },
  HCBS: {
    kind: 'Direct support · service plan goals',
    line: 'Each visit works toward the goals in the service plan, at home or out in the community.',
    focus: ['Service plan goals', 'Community visits', 'Skill practice'],
    action: { label: 'See the service plan', to: 'plan' },
  },
  PDN: {
    kind: 'Private duty nurse · long shift',
    line: 'One long nursing shift: assessment, medications given, vital signs and a shift report.',
    focus: ['Medications given', 'Vital signs', 'Shift report'],
    action: { label: 'Open my shift', to: 'visit' },
  },
  IRSS: {
    kind: 'Host home provider · daily log',
    line: 'You live with the person you support. There is no clock in or out: one daily log for each day.',
    focus: ['One log a day', 'Medications', 'No clock in or out'],
    action: { label: 'Open today’s log', to: 'visit' },
  },
};
