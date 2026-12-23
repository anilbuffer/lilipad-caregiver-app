import { formatDay, formatTime, sameDay, type Visit } from '@/data/mock';

/**
 * Rules an agency can set for clocking in and out. In the real app these come from the agency's
 * server; here they are fixed for the demo.
 */
export const agencyRules = {
  /** Clocking in is allowed this many minutes either side of the start time, clocking out either side of the end. */
  windowMinutes: 15,
  /** Clocking in or out needs the phone's location, to check the caregiver is at the client's home. */
  geofence: true,
};

export type Gate = { ok: boolean; line: string };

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
