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
    { label: `Tick off care tasks (${s.groups.map((g) => g.title.toLowerCase()).join(', ')})`, allowed: true },
    { label: 'Write visit notes and add photos or files', allowed: true },
    { label: 'See the care plan of the people supported', allowed: true },
    { label: 'Record mileage and expenses', allowed: true },
    { label: 'Record vital signs', allowed: !!s.vitals },
    { label: 'Record medications given', allowed: !!s.meds },
    { label: 'Track service plan goals', allowed: !!s.goals },
    { label: 'Collect the client’s sign-off', allowed: !!s.signOff },
    {
      label: s.report
        ? `Send ${/^[aeiou]/i.test(s.report.title) ? 'an' : 'a'} ${s.report.title.toLowerCase()}`
        : 'Send a clinical or incident report',
      allowed: !!s.report,
    },
    { label: 'Breaks and travel time', allowed: !s.daily },
    { label: 'Pick up open visits', allowed: !s.daily },
  ];
}
