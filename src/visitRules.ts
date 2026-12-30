import {
  addDays,
  formatDay,
  formatShortDay,
  startOfWeek,
  formatRange,
  formatTime,
  sameDay,
  type Credential,
  type OpenVisit,
  type TaskMark,
  type Visit,
} from '@/data/mock';
import { services } from '@/data/services';

/**
 * Rules an agency can set for clocking in and out. In the real app these come from the agency's
 * server; here they are fixed for the demo.
 */
export const agencyRules = {
  /** Clocking in is allowed this many minutes either side of the start time, clocking out either side of the end. */
  windowMinutes: 15,
  /** Clocking in or out needs the phone's location, to check the caregiver is at the client's home. */
  geofence: true,
  /** How close to the client's home the phone must be to clock in, in feet. */
  geofenceFeet: 300,
  /** Every care task must be marked done, refused or not needed before clocking out. */
  tasksBeforeClockOut: true,
  /**
   * How many days after a visit a CNA may still finish its records (late charting). Three days is
   * the window being researched; other service lines have no window set yet.
   */
  lateChartingDays: 3,
  /** The most hours a caregiver may work in one day, across all their clients. */
  dailyLimitHours: 16,
  /**
   * A visit the caregiver starts without it being on the schedule: whether that is allowed at all,
   * whether the agency must approve it afterwards, and who is told.
   */
  unscheduled: { allowed: true, needsApproval: true, notify: 'the office scheduler' },
};

/** The care tasks a visit asks for, from its service line. */
export const visitTasks = (visit: Visit) => services[visit.line].groups.flatMap((g) => g.tasks);

/** What has been marked so far. A visit that only has the older list of done tasks counts those as done. */
export function taskMarks(visit: Visit): Record<string, TaskMark> {
  if (visit.tasks) return visit.tasks;
  return Object.fromEntries((visit.adls ?? []).map((name) => [name, { status: 'done' as const }]));
}

/** How many of the visit's care tasks still have no mark. */
export function tasksLeft(visit: Visit) {
  const marks = taskMarks(visit);
  return visitTasks(visit).filter((name) => !marks[name]).length;
}

/**
 * The most hours a caregiver may work in a week, across all their clients. Each limit applies from
 * its date until the next one starts. Demo: 40 hours now, 30 from next Monday, to show a change.
 */
export const weeklyLimits = (today: Date): { from: Date; hours: number }[] => [
  { from: new Date(2000, 0, 1), hours: 40 },
  { from: addDays(startOfWeek(today), 7), hours: 30 },
];

/** The weekly limit in force for the week that holds the given day. */
export function weeklyLimitOn(day: Date, today: Date) {
  const monday = startOfWeek(day);
  const all = weeklyLimits(today).filter((l) => l.from <= monday);
  return all[all.length - 1];
}

type Span = { day: Date; start: number; end: number };
const counts = (v: Visit) => !v.daily && !v.callOff;
const hoursOf = (list: Span[]) => list.reduce((sum, v) => sum + (v.end - v.start) / 60, 0);

/** Hours on the schedule for the week that holds the given day, with any extra visits counted in. */
export function weekHours(day: Date, visits: Visit[], extra: Span[] = []) {
  const monday = startOfWeek(day);
  const sunday = addDays(monday, 6);
  const inWeek = (v: Span) => v.day >= monday && v.day <= sunday;
  return hoursOf([...visits.filter(counts), ...extra].filter(inWeek));
}

/**
 * Why adding a visit would break an hour limit, or nothing when it fits. The schedule checks this,
 * so a caregiver never has to add up hours by hand.
 */
export function limitProblem(add: Span, visits: Visit[], today: Date, extra: Span[] = []): string | undefined {
  const length = (add.end - add.start) / 60;
  const sameDayHours = hoursOf([...visits.filter(counts), ...extra].filter((v) => sameDay(v.day, add.day))) + length;
  if (sameDayHours > agencyRules.dailyLimitHours) {
    return `It would give you ${sameDayHours} hours on ${formatDay(add.day)}. The daily limit is ${agencyRules.dailyLimitHours}.`;
  }
  const limit = weeklyLimitOn(add.day, today);
  const total = weekHours(add.day, visits, extra) + length;
  if (total > limit.hours) {
    const since = limit.from > today ? ` from ${formatShortDay(limit.from)}` : '';
    return `It would give you ${total} hours that week. Your weekly limit is ${limit.hours}${since}.`;
  }
  return undefined;
}

/** What the office is shown about a visit that did not go by the schedule. */
export function evvExceptions(visit: Visit): string[] {
  const list: string[] = [];
  if (visit.unscheduled) list.push('Unscheduled visit');
  if (visit.status === 'missing_clock_out') list.push('Missing clock-out');
  if (visit.status === 'no_clock_in') list.push('No clock-in');
  if (visit.confirmation?.by === 'nobody') list.push('Not confirmed by client');
  if (visit.status === 'correction_pending') list.push('Clock time correction sent');
  return list;
}

/**
 * What is still missing from a visit's records, in a caregiver's words. A visit that has not
 * started, is still going on, or was called off owes nothing yet.
 */
export function docsMissing(visit: Visit): string[] {
  if (visit.callOff || visit.status === 'scheduled' || visit.status === 'in_progress') return [];
  const missing: string[] = [];
  if (visit.needsNote) missing.push('Care note');
  const left = tasksLeft(visit);
  if (left) missing.push(`${left} ${left === 1 ? 'ADL or Service Task' : 'ADLs and Service Tasks'}`);
  if (visit.status === 'missing_clock_out') missing.push('Clock-out time');
  if (visit.status === 'no_clock_in') missing.push('Clock-in time');
  return missing;
}

/**
 * Days left to finish a visit's records, for a service line with a late-charting window.
 * 0 means today is the last day; below 0 the window has closed. Null when there is no window.
 */
export function chartingDaysLeft(visit: Visit, today: Date): number | null {
  if (visit.line !== 'CNA') return null;
  const age = Math.round((today.getTime() - visit.day.getTime()) / 86400000);
  return agencyRules.lateChartingDays - age;
}

/** "2 days left to chart", "Last day to chart" or "Charting window closed" */
export function chartingLine(left: number) {
  if (left < 0) return 'Charting window closed';
  if (left === 0) return 'Last day to chart';
  return `${left} ${left === 1 ? 'day' : 'days'} left to chart`;
}

/** Hours worked on the given visits so far, rounded to the half hour. A daily log counts as four. */
export function hoursWorked(visits: Visit[], now: number, today: Date) {
  const minutes = visits.reduce((sum, v) => {
    if (v.callOff) return sum;
    if (v.daily) return sum + (v.status === 'logged' ? 240 : 0);
    if (v.clockOut) return sum + (v.end - v.start);
    if (v.clockIn && sameDay(v.day, today)) return sum + Math.max(0, Math.min(now, v.end) - v.start);
    return sum;
  }, 0);
  return Math.round((minutes / 60) * 2) / 2;
}

export type Gate = { ok: boolean; line: string };

/** "120 feet" or "0.4 miles" */
export function formatDistance(feet: number) {
  if (feet < 1000) return `${Math.round(feet / 10) * 10} feet`;
  const miles = Math.round((feet / 5280) * 10) / 10;
  return `${miles} ${miles === 1 ? 'mile' : 'miles'}`;
}

/** Whether the phone is close enough to the client's home to clock in. */
export function distanceGate(feet: number): Gate {
  const limit = agencyRules.geofenceFeet;
  return feet <= limit
    ? { ok: true, line: `You are ${formatDistance(feet)} from the home.` }
    : { ok: false, line: `You are ${formatDistance(feet)} away. Move within ${limit} feet of the home.` };
}

/**
 * How far the phone is from the home when the screen opens. Demo only: the phone's real position is
 * not read yet, so a visit later today starts out too far away to show what that looks like.
 */
export const demoDistanceFeet = (visit: Visit) => (visit.id.endsWith('-next') ? 2100 : 120);

/** Why a caregiver with an out-of-date credential cannot work, or nothing when all is well. */
export function restriction(credentials: Credential[]): Credential | undefined {
  return credentials.find((c) => c.expired);
}

/** A visit of the caregiver's own at the same time as an open visit, if there is one. */
export function conflictFor(open: OpenVisit, visits: Visit[]): Visit | undefined {
  return visits.find(
    (v) => v.id !== open.id && !v.daily && sameDay(v.day, open.day) && v.start < open.end && open.start < v.end,
  );
}

/** "your visit with Emma, 8:00 AM – 12:00 PM" */
export const conflictLine = (v: Visit) => `your visit with ${v.client.split(' ')[0]}, ${formatRange(v)}`;

/**
 * Whether a visit's clock-out time has been missed. Until then the caregiver stays signed in; after
 * it they can no longer clock out themselves, so they must be able to log out.
 */
export const clockOutMissed = (visit: Visit, today: Date, now: number) =>
  visit.day < today || (sameDay(visit.day, today) && now > visit.end + agencyRules.windowMinutes);

/** Whether the clock-in (or clock-out) button may be used right now, and a sentence saying why. */
export function callWindow(kind: 'in' | 'out', visit: Visit, today: Date, now: number): Gate {
  const w = agencyRules.windowMinutes;
  const target = kind === 'in' ? visit.start : visit.end;
  const from = target - w;
  const to = target + w;
  const what = kind === 'in' ? 'Clock in' : 'Clock out';

  if (!sameDay(visit.day, today)) {
    return visit.day > today
      ? { ok: false, line: `${what} opens ${formatDay(visit.day)} at ${formatTime(from)}.` }
      : { ok: false, line: `The time to ${what.toLowerCase()} for this visit has passed.` };
  }
  if (now < from) return { ok: false, line: `${what} opens at ${formatTime(from)}, ${w} minutes before.` };
  if (now > to) return { ok: false, line: `${what} closed at ${formatTime(to)}.` };
  return { ok: true, line: `Open until ${formatTime(to)}.` };
}
