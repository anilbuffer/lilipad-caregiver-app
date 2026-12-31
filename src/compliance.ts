// What a caregiver must keep up to date to work, and what happens when they do not: one list that
// every screen reads, so a warning on Home, a row in Training and a block at clock-in always agree.
//
// Two kinds of block, as the office set them (DRAFT: the exact rules are the agency's to confirm):
//   services  the caregiver cannot clock in or take open visits
//   charting  the caregiver cannot submit care notes or a daily log
// Everything else is a warning, shown early enough to act on.

import { addDays, formatShortDay, type Credential } from '@/data/mock';
import type { Course } from '@/data/work';

/** Warnings start this many days before something runs out. */
export const WARN_DAYS = 30;
/** A supervisory visit this many days past due stops services until it is done. */
export const SUPERVISORY_GRACE_DAYS = 30;

const days = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / 86400000);
export const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, d.getDate());
const dated = (d: Date) => `${formatShortDay(d)}, ${d.getFullYear()}`;

export type CourseStatus = {
  state: 'valid' | 'expiring' | 'expired' | 'due' | 'overdue';
  /** When it was last finished, if ever. */
  completed?: Date;
  /** When that completion stops counting. */
  expires?: Date;
  /** One line for the course row: "Finished Jan 20 · expires Jan 20, 2027". */
  line: string;
};

/**
 * Where a course stands. A course finished here counts from today; one that came over from the old
 * learning system keeps the date it was finished there. Either way it expires, and has to be taken
 * again before it does.
 */
export function courseStatus(c: Course, lessonsDone: number, today: Date): CourseStatus {
  const length = `${c.minutes} min · ${c.lessons.length} lessons`;
  const completed = lessonsDone >= c.lessons.length ? today : c.completedOn;
  if (completed) {
    const expires = addMonths(completed, c.validMonths);
    const left = days(today, expires);
    const state = left < 0 ? 'expired' : left <= WARN_DAYS ? 'expiring' : 'valid';
    return {
      state,
      completed,
      expires,
      line:
        state === 'expired'
          ? `${length} · expired ${dated(expires)}`
          : `Finished ${formatShortDay(completed)} · expires ${dated(expires)}`,
    };
  }
  const overdue = c.due < today;
  return {
    state: overdue ? 'overdue' : 'due',
    line: `${length} · ${overdue ? 'was due' : 'due'} ${formatShortDay(c.due)} · valid ${c.validMonths} months`,
  };
}

/** The supervising nurse's visit, owed once a quarter. */
export type Supervisory = {
  last: Date;
  due: Date;
  nurse: string;
  /** A time the caregiver asked for, until the nurse confirms it. */
  request?: { slot: string; sentAt: string; day?: Date };
};
export const SUPERVISORY_EVERY_DAYS = 90;

export type ComplianceItem = {
  key: string;
  title: string;
  line: string;
  level: 'warn' | 'block';
  /** What a blocking item stops. */
  blocks?: 'services' | 'charting';
  /** Where the caregiver goes to fix it. */
  go: { course?: string; cred?: string; supervisory?: boolean };
};

/** Everything that needs the caregiver's attention, blocks first. */
export function complianceItems(input: {
  today: Date;
  credentials: Credential[];
  courses: Course[];
  lessonsDone: Record<string, number>;
  supervisory: Supervisory;
}): ComplianceItem[] {
  const { today, credentials, courses, lessonsDone, supervisory } = input;
  const list: ComplianceItem[] = [];

  for (const c of credentials) {
    if (c.expired && !c.sent) {
      list.push({
        key: `cred-${c.id}`,
        title: `${c.name} is out of date`,
        line: 'You cannot clock in or take open visits until the new certificate is approved.',
        level: 'block',
        blocks: 'services',
        go: { cred: c.id },
      });
    } else if (c.tone !== 'green' && !c.sent && !c.expired) {
      list.push({
        key: `cred-${c.id}`,
        title: `${c.name}: ${c.status.toLowerCase()}`,
        line: c.detail,
        level: 'warn',
        go: { cred: c.id },
      });
    }
  }

  for (const c of courses) {
    if (!c.required) continue;
    const s = courseStatus(c, lessonsDone[c.id] ?? 0, today);
    if (s.state === 'expired') {
      list.push({
        key: `course-${c.id}`,
        title: `${c.title} has expired`,
        line: 'Required training. You cannot clock in or take open visits until you take it again.',
        level: 'block',
        blocks: 'services',
        go: { course: c.id },
      });
    } else if (s.state === 'overdue') {
      list.push({
        key: `course-${c.id}`,
        title: `${c.title} is overdue`,
        line: `It was due ${formatShortDay(c.due)}. You cannot submit care notes or logs until it is finished.`,
        level: 'block',
        blocks: 'charting',
        go: { course: c.id },
      });
    } else if (s.state === 'expiring' && s.expires) {
      const left = days(today, s.expires);
      list.push({
        key: `course-${c.id}`,
        title: `${c.title} expires ${left === 0 ? 'today' : `in ${left} ${left === 1 ? 'day' : 'days'}`}`,
        line: `Take it again before ${dated(s.expires)} to keep working.`,
        level: 'warn',
        go: { course: c.id },
      });
    } else if (s.state === 'due' && days(today, c.due) <= WARN_DAYS) {
      const left = days(today, c.due);
      list.push({
        key: `course-${c.id}`,
        title: `${c.title} is due in ${left} ${left === 1 ? 'day' : 'days'}`,
        line: `${c.minutes} minutes. After ${formatShortDay(c.due)} you cannot submit care notes until it is done.`,
        level: 'warn',
        go: { course: c.id },
      });
    }
  }

  const late = days(supervisory.due, today);
  const asked = supervisory.request ? ` You asked for ${supervisory.request.slot}.` : '';
  if (late > SUPERVISORY_GRACE_DAYS) {
    list.push({
      key: 'supervisory',
      title: 'Quarterly supervisory visit is overdue',
      line: `It was due ${dated(supervisory.due)}. You cannot clock in until ${supervisory.nurse} has done it.${asked}`,
      level: 'block',
      blocks: 'services',
      go: { supervisory: true },
    });
  } else if (late > 0) {
    const stop = addDays(supervisory.due, SUPERVISORY_GRACE_DAYS);
    list.push({
      key: 'supervisory',
      title: `Quarterly supervisory visit is ${late} ${late === 1 ? 'day' : 'days'} overdue`,
      line: `Ask for a time now. After ${formatShortDay(stop)} you cannot clock in until it is done.${asked}`,
      level: 'warn',
      go: { supervisory: true },
    });
  } else if (-late <= WARN_DAYS) {
    list.push({
      key: 'supervisory',
      title: `Quarterly supervisory visit due ${formatShortDay(supervisory.due)}`,
      line: supervisory.request ? `You asked for ${supervisory.request.slot}.` : `Ask ${supervisory.nurse} for a time.`,
      level: 'warn',
      go: { supervisory: true },
    });
  }

  return list.sort((a, b) => (a.level === b.level ? 0 : a.level === 'block' ? -1 : 1));
}

/** The first thing stopping services, or charting, in one sentence. Undefined when nothing does. */
export const blockOf = (items: ComplianceItem[], what: 'services' | 'charting') =>
  items.find((i) => i.level === 'block' && i.blocks === what);
