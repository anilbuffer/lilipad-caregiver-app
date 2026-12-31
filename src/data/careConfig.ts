// What a visit asks for is set twice by office staff: once for the service, and once for the client.
//
// The service gives the full catalogue (see services.ts). This file narrows it: what one kind of
// visit covers (a Homemaker visit has no bathing), and what one person's plan adds, leaves out or
// makes optional. Mock data only. No real patient details belong in this file.
//
// DRAFT: every entry below was written for the demo. In the real app it comes from the agency's
// system and only office staff can change it.

import { services, type ServiceLine, type TaskGroup } from '@/data/services';

/** What one kind of visit covers, by the care named after the dash in "CFC – Homemaker". */
type Scope = {
  /** Only these groups of the service apply. */
  groups?: string[];
  /** Only these items apply, whatever group they are in. */
  tasks?: string[];
  /** False when this kind of visit has nothing to do with medications. */
  medications?: boolean;
};

const scopes: Record<string, Scope> = {
  'Personal Care': { groups: ['Personal care', 'Health maintenance'] },
  Homemaker: { groups: ['Homemaker'], medications: false },
  'Bath visit': { tasks: ['Bathing', 'Dressing', 'Grooming', 'Oral care', 'Skin check'] },
  'Supported Community Living': { groups: ['Daily living', 'Skills'] },
  'Community Connector': { groups: ['Community', 'Skills'] },
};

/** What one person's plan changes for one service. */
export type CareConfig = {
  /** Items of the service that are not in this person's plan. */
  omit?: string[];
  /** Items added for this person. A group with a title the service already has joins that group. */
  add?: TaskGroup[];
  /** Items that may be left unmarked: they do not hold up clock-out. */
  optional?: string[];
  /** Overrides whether a care note is part of the record for this person. */
  notes?: 'clock_out' | 'late' | 'none';
};

const configs: Record<string, Partial<Record<ServiceLine, CareConfig>>> = {
  'Emma Rodriguez': {
    CFC: {
      omit: ['Toileting'],
      add: [{ title: 'Personal care', tasks: ['Lunch written down'] }],
      optional: ['Range-of-motion exercises', 'Shopping and errands'],
    },
    CNA: { omit: ['Catheter or ostomy care', 'Feeding help'], optional: ['Intake and output recorded'] },
  },
  'Walter Brooks': {
    IHSS: {
      omit: ['Bathing', 'Eating'],
      add: [{ title: 'Health maintenance', tasks: ['Foot check for sores'] }],
      optional: ['Shopping and errands', 'Range-of-motion exercises'],
    },
    CFC: { optional: ['Shopping and errands'] },
  },
  'Leo Tran': { HCBS: { omit: ['Personal care'], optional: ['Social activity', 'Behavior support'] } },
  'Noah Bennett': { PDN: { omit: ['Wound care'], optional: ['Pain check'] } },
  'Grace Nolan': { IRSS: { optional: ['Appointments', 'Overnight support', 'Community activity'] } },
};

const focusOf = (service: string) => service.split(' – ').pop() ?? '';
const configFor = (client: string, line: ServiceLine): CareConfig => configs[client]?.[line] ?? {};

/**
 * The care a visit asks for: the service's catalogue, narrowed to the kind of visit, then changed
 * by the person's own plan. Empty groups are dropped.
 */
export function careGroups(client: string, line: ServiceLine, service: string): TaskGroup[] {
  const scope = scopes[focusOf(service)];
  const config = configFor(client, line);
  const omit = new Set(config.omit ?? []);
  const groups = services[line].groups.map((g) => ({ ...g, tasks: [...g.tasks] }));
  for (const extra of config.add ?? []) {
    const same = groups.find((g) => g.title === extra.title);
    if (same) same.tasks.push(...extra.tasks);
    else groups.push({ ...extra, tasks: [...extra.tasks] });
  }
  return groups
    .filter((g) => !scope?.groups || scope.groups.includes(g.title))
    .map((g) => ({ ...g, tasks: g.tasks.filter((t) => !omit.has(t) && (!scope?.tasks || scope.tasks.includes(t))) }))
    .filter((g) => g.tasks.length);
}

/** Every item of the visit, by name. */
export const careTasks = (client: string, line: ServiceLine, service: string) =>
  careGroups(client, line, service).flatMap((g) => g.tasks);

/** Items that may be left unmarked for this person. */
export const optionalTasks = (client: string, line: ServiceLine) => configFor(client, line).optional ?? [];

/** Whether a care note is part of the record, and when it is due. Undefined when there is none. */
export function noteRule(client: string, line: ServiceLine): 'clock_out' | 'late' | undefined {
  const own = configFor(client, line).notes;
  if (own === 'none') return undefined;
  return own ?? services[line].notes;
}

/** False for a kind of visit that has nothing to do with medications, such as a Homemaker visit. */
export const medicationsApply = (service: string) => scopes[focusOf(service)]?.medications !== false;

/**
 * The person who may sign for a client's visits from their own phone, in the limited-access app:
 * they see the visits waiting for them and nothing else. Not every client has one.
 */
export type ResponsibleParty = { name: string; relation: string; phone: string };

// 555-01xx phone numbers are never real.
const responsible: Record<string, ResponsibleParty> = {
  'Emma Rodriguez': { name: 'Lucia Rodriguez', relation: 'Daughter', phone: '(406) 555-0163' },
  'Walter Brooks': { name: 'Marcus Brooks', relation: 'Son, authorized representative', phone: '(406) 555-0177' },
  'Leo Tran': { name: 'Mai Tran', relation: 'Mother', phone: '(406) 555-0185' },
  'Noah Bennett': { name: 'Rachel Bennett', relation: 'Mother', phone: '(406) 555-0171' },
  'Grace Nolan': { name: 'Helen Nolan', relation: 'Guardian', phone: '(406) 555-0191' },
};

export const responsibleFor = (client: string): ResponsibleParty | undefined => responsible[client];
