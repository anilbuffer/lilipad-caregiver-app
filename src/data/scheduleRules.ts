// Rules the office sets for scheduling: which clients' open visits are offered and to whom, how
// extra-hours matching with new clients works, who availability and time off apply to, and who
// approves a shift change. The caregiver app only reads these.
//
// DRAFT: every value here was written for the demo. The exact shift-change rules are still to be
// decided (TBD); what is here is the part already agreed: skilled shifts need a nurse, and a change
// is checked for whether it needs a new prior authorization request (PAR).
// Mock data only. No real person is in this file.

import type { OpenVisit, Visit } from '@/data/mock';
import { services, type ServiceLine } from '@/data/services';

/** How open visits are set up for one client. */
export type OpenRule = {
  /** Office switch: this client's uncovered visits are offered as open visits at all. */
  open: boolean;
  /**
   * Who the office lets see them. 'all' is every qualified caregiver of the service; 'listed' is
   * only the caregivers the administrator picked for this client.
   */
  eligible: 'all' | 'listed';
  /** With 'listed': whether the signed-in caregiver is on the client's list. */
  onList?: boolean;
  /** The caregiver has worked with this client before. Anyone else is a new match (extra hours). */
  known: boolean;
  /** Hide the client's name and address until the office confirms the match. */
  mask: boolean;
  /** With a mask: the general cross streets shown in place of the address. */
  cross?: string;
  /** What a caregiver new to this client must read and accept before taking a visit. */
  protocols: string[];
  /** Training the office requires for this client, and whether it is on this caregiver's record. */
  training?: { name: string; done: boolean };
};

const standard: OpenRule = { open: true, eligible: 'all', known: false, mask: false, protocols: [] };

const rules: Record<string, Partial<OpenRule>> = {
  'Rosa Delgado': {
    eligible: 'listed',
    onList: true,
    mask: true,
    cross: 'Near Russell St & S 3rd St W',
    protocols: ['Uses a walker: stay within arm’s reach on stairs', 'Diabetic: meals at set times, never skipped'],
    training: { name: 'Safe transfers', done: true },
  },
  // The administrator's list for this client does not include this caregiver.
  'Harold Finch': { eligible: 'listed', onList: false },
  'June Whitaker': { known: true },
  // The office switched open visits off for this client: only their regular caregivers are scheduled.
  'Samuel Ortiz': { open: false },
  'Agnes Miller': {
    protocols: ['Memory loss: keep the door alarm on', 'Do not leave her alone in the kitchen'],
    training: { name: 'Dementia care basics', done: false },
  },
  'Theo Barnes': {
    mask: true,
    cross: 'Near Reserve St & Mullan Rd',
    protocols: ['Service dog in the home: do not feed or move it', 'Latex allergy: nitrile gloves only'],
  },
};

export const openRule = (client: string): OpenRule => ({ ...standard, ...rules[client] });

/**
 * Whether an open visit is offered to this caregiver. A client's switch and the administrator's
 * list come first. A client the caregiver has not worked with is only offered when the caregiver
 * has opted in to extra-hours matching.
 */
export function openVisitOffered(o: OpenVisit, optedIn: boolean) {
  const r = openRule(o.client);
  if (!r.open) return false;
  if (r.eligible === 'listed' && !r.onList) return false;
  return r.known || optedIn;
}

/** Open visits with new clients that opting in would add. */
export const extraMatches = (all: OpenVisit[]) =>
  all.filter((o) => !openRule(o.client).known && openVisitOffered(o, true)).length;

/** Why this caregiver cannot take the visit under the client's rules, or nothing when they can. */
export function openRuleBlock(o: OpenVisit): string | undefined {
  const t = openRule(o.client).training;
  return t && !t.done
    ? `This client needs “${t.name}” training on your record first. Ask your office to assign it.`
    : undefined;
}

/** The name and address to show: masked for a new match until the office confirms it. */
export function openLabel(o: OpenVisit, confirmed: boolean) {
  const r = openRule(o.client);
  if (!r.mask || r.known || confirmed) return { name: o.client, address: o.address, masked: false };
  const zip = /\b\d{5}\b/.exec(o.address)?.[0];
  const town = o.address.split(',')[1]?.trim() ?? '';
  return {
    name: `New client · ${o.client
      .split(' ')
      .map((p) => `${p[0]}.`)
      .join('')}`,
    address: `${r.cross ? `${r.cross} · ` : ''}${[town, zip].filter(Boolean).join(' ')} area · exact address after the office confirms`,
    masked: true,
  };
}

/** How availability and time off work for one kind of caregiver and service. */
export type AvailabilityScope = {
  /** The weekly grid of days and parts of the day applies. */
  weekly: boolean;
  /** What the weekly hours are used for, in one line. */
  weeklyLine: string;
  /** What a request for days away is called, and who decides. */
  offTitle: string;
  offLine: string;
  approver: string;
};

export function availabilityScope(line: ServiceLine): AvailabilityScope {
  const s = services[line];
  if (s.daily) {
    return {
      weekly: false,
      weeklyLine: 'You live with the person you support, so there are no weekly hours to set.',
      offTitle: 'Respite days',
      offLine: 'Ask for days when a respite provider takes over. The office arranges cover before it approves.',
      approver: 'Program nurse and case manager',
    };
  }
  if (s.selfDirected) {
    return {
      weekly: true,
      weeklyLine: 'Your client sets your regular hours. These hours are only used to offer you extra visits.',
      offTitle: 'Time off',
      offLine: 'Agree it with your client first. The office records it so your hours and pay stay right.',
      approver: 'Your client, recorded by the office',
    };
  }
  if (line === 'PDN') {
    return {
      weekly: true,
      weeklyLine: 'Nursing shifts are long: mark the parts of the day you can cover. Night shifts count as evening.',
      offTitle: 'Time off',
      offLine: 'Nursing shifts need a qualified replacement, so ask at least 14 days ahead.',
      approver: 'Nursing supervisor',
    };
  }
  return {
    weekly: true,
    weeklyLine: 'Your agency offers you visits inside these hours.',
    offTitle: 'Time off',
    offLine: 'Ask for the days you need. Your visits on those days are covered before it is approved.',
    approver: s.care === 'skilled' ? 'Supervising nurse and Caregiver Administrator' : 'Caregiver Administrator',
  };
}

/** Who has to approve a change to a visit, in order. A skilled shift needs a nurse first. */
export function changeApprovers(visit: Visit): string[] {
  return services[visit.line].care === 'skilled'
    ? ['Supervising nurse', 'Caregiver Administrator']
    : ['Caregiver Administrator'];
}

export type ParCheck = { need: 'no' | 'check' | 'likely'; line: string };

/**
 * Whether a change could need a new prior authorization request. This only flags it: the office
 * makes the call. A change that keeps the same service, hours and authorization period needs none.
 */
export function parCheck(kind: string, visit: Visit, authorizedTo?: Date): ParCheck {
  if (kind === 'More hours') {
    return { need: 'likely', line: 'More hours than authorized needs a new PAR before the change can start.' };
  }
  if (kind === 'A different day') {
    return authorizedTo && visit.day > authorizedTo
      ? { need: 'likely', line: 'The visit is after the authorization ends. A new PAR is needed.' }
      : {
          need: 'check',
          line: 'Moving to another week can change the weekly units used. The office checks the authorization.',
        };
  }
  if (kind === 'Someone else should take it') {
    return {
      need: 'no',
      line:
        services[visit.line].care === 'skilled'
          ? 'No new PAR: the authorization belongs to the client. The replacement must hold the same license.'
          : 'No new PAR: the authorization belongs to the client, not to you.',
    };
  }
  if (kind === 'Fewer hours') return { need: 'no', line: 'No new PAR: fewer hours stay inside the authorization.' };
  return { need: 'no', line: 'No new PAR: same service, same hours, same authorization.' };
}
