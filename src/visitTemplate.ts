import {
  careGroups,
  medicationsApply,
  noteRule,
  optionalTasks,
  responsibleFor,
  type ResponsibleParty,
} from '@/data/careConfig';
import { medList } from '@/data/medications';
import type { TaskMark, Visit } from '@/data/mock';
import { services, vitalFields, type TaskGroup } from '@/data/services';

/** One medication at one time of day, or one that is taken only when needed. */
export type Dose = {
  /** What the record is kept under: "Lisinopril 10 mg · 8:00 AM". */
  key: string;
  /** "Lisinopril 10 mg" */
  name: string;
  /** "Tablet · by mouth" */
  how: string;
  /** When it is due. Missing for one taken only when needed. */
  time?: string;
  /** Falls inside this visit, so it has to be answered before the visit is closed. */
  due: boolean;
};

/**
 * What one visit shows and asks for. It is worked out from the service the caregiver is clocked in
 * to, the kind of visit, and the person's own plan, so every screen of the visit agrees: nothing
 * that does not apply is drawn, and nothing that is drawn is left out of the clock-out check.
 */
export type VisitTemplate = {
  /** Skilled care records ADLs; unskilled care records Tasks. */
  care: 'skilled' | 'unskilled';
  listTitle: 'ADLs' | 'Tasks';
  groups: TaskGroup[];
  /** Items that may be left unmarked. */
  optional: string[];
  vitals: boolean;
  /** 'remind' only asks for a confirmation; 'administer' logs each medication with its time. */
  meds: 'remind' | 'administer' | null;
  doses: Dose[];
  goals: boolean;
  /** A care note is part of the record, due at clock-out or later. Null when the service has none. */
  notes: 'clock_out' | 'late' | null;
  /** Set by office staff for the service. */
  breaks: boolean;
  mileage: boolean;
  /** The visit is confirmed by the client or someone for them when it is closed. */
  signOff: boolean;
  /** Who can sign from their own phone, when the client has such a person. */
  remote?: ResponsibleParty;
};

const clock = (time: string) => {
  const [, h, m, half] = /(\d+):(\d+) (AM|PM)/.exec(time) ?? [];
  return ((Number(h) % 12) + (half === 'PM' ? 12 : 0)) * 60 + Number(m);
};

/** A dose counts as part of a visit when it is due within an hour of it. */
const DOSE_MARGIN = 60;

function dosesFor(visit: Visit, administer: boolean): Dose[] {
  const timed: (Dose & { at: number })[] = [];
  const asNeeded: Dose[] = [];
  for (const m of medList(visit.client)) {
    const name = `${m.name} ${m.dose}`;
    const how = `${m.form} · ${m.route.toLowerCase()}`;
    for (const time of m.times) {
      const at = clock(time);
      const due = !!visit.daily || (at >= visit.start - DOSE_MARGIN && at <= visit.end + DOSE_MARGIN);
      timed.push({ key: `${name} · ${time}`, name, how, time, due, at });
    }
    // Only someone who gives medications records one that is taken when needed.
    if (administer && !m.times.length) asNeeded.push({ key: `${name} · as needed`, name, how, due: false });
  }
  return [...timed.sort((a, b) => a.at - b.at).map(({ at: _at, ...dose }) => dose), ...asNeeded];
}

export function templateFor(visit: Visit): VisitTemplate {
  const info = services[visit.line];
  const applies = medicationsApply(visit.service);
  const meds = !applies ? null : info.meds ? 'administer' : info.reminders ? 'remind' : null;
  const doses = meds ? dosesFor(visit, meds === 'administer') : [];
  return {
    care: info.care,
    listTitle: info.care === 'skilled' ? 'ADLs' : 'Tasks',
    groups: careGroups(visit.client, visit.line, visit.service),
    optional: optionalTasks(visit.client, visit.line),
    vitals: !!info.vitals,
    meds: doses.length ? meds : null,
    doses,
    goals: !!info.goals,
    notes: noteRule(visit.client, visit.line) ?? null,
    breaks: !!info.breaks && !visit.daily,
    mileage: !!info.mileage,
    signOff: !visit.daily,
    remote: visit.daily ? undefined : responsibleFor(visit.client),
  };
}

/** What has been marked so far. A visit that only has the older list of done items counts those as done. */
export function taskMarks(visit: Visit): Record<string, TaskMark> {
  if (visit.tasks) return visit.tasks;
  return Object.fromEntries((visit.adls ?? []).map((name) => [name, { status: 'done' as const }]));
}

/** Whether one dose has its answer: a confirmation for a reminder, a full entry for one that is given. */
export function doseAnswered(visit: Visit, t: VisitTemplate, dose: Dose) {
  if (t.meds === 'remind') return !!visit.meds?.[dose.key];
  const entry = visit.medLog?.[dose.key];
  if (!entry) return false;
  return entry.status === 'given' ? !!entry.at?.trim() : !!entry.reason?.trim();
}

/** A part of the record that is required and not finished yet. */
export type Pending = {
  key: 'tasks' | 'vitals' | 'meds' | 'goals' | 'note';
  title: string;
  /** What is left, in a caregiver's words. */
  line: string;
};

/**
 * Everything that still has to be recorded before the visit can be closed (or the daily log handed
 * in). The visit screen marks these rows as required and the clock-out screen will not continue
 * while the list is not empty: both read this one list, so they can never disagree.
 */
export function pendingItems(visit: Visit): Pending[] {
  const t = templateFor(visit);
  const list: Pending[] = [];
  const marks = taskMarks(visit);
  const left = t.groups.flatMap((g) => g.tasks).filter((n) => !t.optional.includes(n) && !marks[n]).length;
  if (left) {
    list.push({ key: 'tasks', title: t.listTitle, line: `${left} still to mark` });
  }
  if (t.vitals) {
    const blank = vitalFields.filter((f) => !visit.vitals?.[f.key]?.trim()).length;
    if (blank) list.push({ key: 'vitals', title: 'Vital signs', line: `${blank} still to record` });
  }
  if (t.meds) {
    const open = t.doses.filter((d) => d.due && !doseAnswered(visit, t, d)).length;
    if (open) {
      list.push(
        t.meds === 'remind'
          ? { key: 'meds', title: 'Medication reminders', line: `${open} still to confirm` }
          : { key: 'meds', title: 'Medications', line: `${open} still to log` },
      );
    }
  }
  if (t.goals && !visit.goals?.length) {
    list.push({ key: 'goals', title: 'Plan goals', line: 'Tick the goals you worked on' });
  }
  if (t.notes === 'clock_out' && !visit.note?.trim()) {
    list.push({ key: 'note', title: 'Care note', line: 'Not written yet' });
  }
  return list;
}
