import { useMemo } from 'react';

import { asHours, useNowMinutes } from '@/components/visit';
import { caseManager } from '@/data/incident';
import { announcementsFor, officeMessages } from '@/data/messages';
import { formatDay, formatRange, formatShortDay, formatTime, statusLabel } from '@/data/mock';
import { signReminder } from '@/data/work';
import { useStore } from '@/store';
import type { Tone } from '@/theme';
import { agencyRules } from '@/visitRules';

export type AlertKind = 'clock' | 'schedule' | 'notes' | 'cert' | 'open' | 'incident' | 'news' | 'message';

export type Alert = {
  id: string;
  kind: AlertKind;
  tone: Tone;
  title: string;
  line: string;
  /** A short word on the right of the row, for example "Now" or "2h ago". */
  when?: string;
  /** Where tapping the alert leads. A message opens in place instead. */
  go?:
    | { to: 'visit'; id: string }
    | { to: 'note'; id: string }
    | { to: 'fix' }
    | { to: 'training'; cred?: string; course?: string; supervisory?: string }
    | { to: 'documents' }
    | { to: 'schedule' };
  /** The full text, for an alert that is read in place: a message, an announcement, a follow-up. */
  body?: string;
  /** Critical: it is also sent as a push notification and a text message when those are on. */
  critical?: boolean;
  /** The office asked for this to be acknowledged: still needed, or done. */
  ack?: 'needed' | 'done';
  /** A message that has not been opened yet. */
  unread?: boolean;
  /** Needs doing now: it counts toward the number on the Alerts tab. */
  urgent?: boolean;
};

/** How many open visits are listed one by one before the rest are left to the Schedule tab. */
const OPEN_SHOWN = 3;

/** True for an alert to act on. News that is only unread can wait. The count on the bell uses the same rule. */
export const needsYou = (a: Alert) => !!a.urgent || (!!a.unread && a.kind !== 'news');

/**
 * Everything the Alerts screen shows, worked out from what the app already knows: visit reminders
 * and missed clock times, new shifts and schedule changes, documentation still to do, credentials
 * to renew, open visits, incident follow-ups, company announcements and messages from the office.
 */
export function useAlerts(): { alerts: Alert[]; badge: number } {
  const {
    documents,
    credentials,
    todayVisits,
    timesToFix,
    openVisits,
    requested,
    assigned,
    readMessages,
    upcoming,
    visits,
    notesToWrite,
    noteRecords,
    incidents,
    recent,
    courses,
    lessonsDone,
    compliance,
    today,
    me,
    acknowledged,
  } = useStore();
  const now = useNowMinutes();

  return useMemo(() => {
    const alerts: Alert[] = [];
    const soon = agencyRules.windowMinutes;

    // Clock in and out: late today, about to be late, or missed on an earlier day.
    for (const v of todayVisits) {
      const go = { to: 'visit', id: v.id } as const;
      if (v.daily) {
        if (v.status !== 'logged') {
          alerts.push({
            id: `log-${v.id}`,
            kind: 'clock',
            tone: 'amber',
            title: 'Daily log not submitted',
            line: `${v.client} · today’s log is still open`,
            when: 'Today',
            go,
          });
        }
      } else if (v.status === 'scheduled' && now > v.start) {
        alerts.push({
          id: `late-in-${v.id}`,
          kind: 'clock',
          tone: 'red',
          title: 'You are late to clock in',
          line: `${v.client} · started ${asHours(now - v.start)} ago, at ${formatTime(v.start)}`,
          when: 'Now',
          go,
          urgent: true,
          critical: true,
        });
      } else if (v.status === 'scheduled' && v.start - now <= soon) {
        alerts.push({
          id: `soon-in-${v.id}`,
          kind: 'clock',
          tone: 'amber',
          title: 'Time to clock in',
          line: `${v.client} · starts at ${formatTime(v.start)}`,
          when: 'Soon',
          go,
          urgent: true,
          critical: true,
        });
      } else if (v.status === 'in_progress' && now > v.end) {
        alerts.push({
          id: `late-out-${v.id}`,
          kind: 'clock',
          tone: 'red',
          title: 'You are late to clock out',
          line: `${v.client} · ended ${asHours(now - v.end)} ago, at ${formatTime(v.end)}`,
          when: 'Now',
          go,
          urgent: true,
          critical: true,
        });
      } else if (v.status === 'in_progress' && v.end - now <= soon) {
        alerts.push({
          id: `soon-out-${v.id}`,
          kind: 'clock',
          tone: 'amber',
          title: 'Clock out soon',
          line: `${v.client} · visit ends at ${formatTime(v.end)}`,
          when: 'Soon',
          go,
          urgent: true,
          critical: true,
        });
      }
    }
    for (const v of timesToFix) {
      alerts.push({
        id: `fix-${v.id}`,
        kind: 'clock',
        tone: 'red',
        title: statusLabel[v.status],
        line: `${v.client} · ${formatDay(v.day)}. Send a correction`,
        when: formatShortDay(v.day),
        go: { to: 'fix' },
        urgent: true,
        critical: true,
      });
    }

    // New shifts and changes to the schedule. A visit taken from the open list counts as newly
    // assigned. Demo only: the next two visits stand in for one the office just assigned and one
    // it just moved, since no scheduler is connected.
    for (const id of assigned) {
      const v = visits.find((x) => x.id === id);
      if (!v) continue;
      alerts.push({
        id: `new-${id}`,
        kind: 'schedule',
        tone: 'teal',
        title: `New visit assigned: ${v.client}`,
        line: `${formatShortDay(v.day)} · ${formatRange(v)}. It is on your calendar`,
        when: 'Now',
        go: { to: 'visit', id },
        unread: !readMessages.includes(`new-${id}`),
        critical: true,
      });
    }
    const [added, moved] = [upcoming[1], upcoming[0]];
    if (added) {
      alerts.push({
        id: `new-${added.id}`,
        kind: 'schedule',
        tone: 'teal',
        title: `New shift assigned: ${added.client}`,
        line: `${formatShortDay(added.day)} · ${added.daily ? 'All day' : formatRange(added)}`,
        when: 'Today',
        go: { to: 'visit', id: added.id },
        unread: !readMessages.includes(`new-${added.id}`),
        critical: true,
      });
    }
    if (moved && !moved.daily) {
      alerts.push({
        id: `moved-${moved.id}`,
        kind: 'schedule',
        tone: 'blue',
        title: `Visit time changed: ${moved.client}`,
        line: `${formatShortDay(moved.day)} now starts at ${formatTime(moved.start)}, not ${formatTime(Math.max(0, moved.start - 30))}`,
        when: 'Yesterday',
        go: { to: 'visit', id: moved.id },
        unread: !readMessages.includes(`moved-${moved.id}`),
        critical: true,
      });
    }

    // Documentation still to do: a note sent back by the nurse, then notes not written yet.
    for (const v of visits) {
      const r = noteRecords[v.id];
      if (r?.status !== 'returned') continue;
      alerts.push({
        id: `returned-${v.id}`,
        kind: 'notes',
        tone: 'amber',
        title: `Note returned: ${v.client}`,
        line: `${r.feedback?.from ?? 'Your supervisor'} asked for changes · ${formatShortDay(v.day)}`,
        when: 'Fix',
        go: { to: 'note', id: v.id },
        urgent: true,
      });
    }
    for (const v of notesToWrite) {
      alerts.push({
        id: `note-${v.id}`,
        kind: 'notes',
        tone: 'purple',
        title: `Care note to write: ${v.client}`,
        line: `${formatDay(v.day)} · ${v.daily ? 'Daily log' : formatRange(v)}`,
        when: formatShortDay(v.day),
        go: { to: 'note', id: v.id },
      });
    }

    // Incident follow-ups: each report the caregiver sent, and one older report the nurse has a
    // question about (demo only).
    for (const i of incidents) {
      alerts.push({
        id: `inc-${i.id}`,
        kind: 'incident',
        tone: 'blue',
        title: `${i.id} received`,
        line: `${i.kind} · ${i.client}. ${i.toCaseManager ? caseManager.name : 'The office'} is reviewing it`,
        when: i.sentAt,
        body: `Your report about ${i.client} (${i.kind.toLowerCase()}, ${i.when}) has been received. ${i.next ? `Next action: ${i.next}${i.doer ? `, by ${i.doer.toLowerCase()}` : ''}${i.due ? `, ${i.due.toLowerCase()}` : ''}. ` : ''}You will get an alert here if anyone needs more from you.`,
        unread: !readMessages.includes(`inc-${i.id}`),
      });
    }
    const earlier = recent[recent.length - 1];
    if (earlier) {
      alerts.push({
        id: 'inc-follow',
        kind: 'incident',
        tone: 'red',
        title: 'Follow-up needed: INC-2038',
        line: `${earlier.client} · your supervisor has a question`,
        when: 'Today',
        body: `About the report you sent on ${formatDay(earlier.day)} for ${earlier.client}: was anyone else in the home at the time? Please answer in a message to your supervisor today, so the report can be closed.`,
        unread: !readMessages.includes('inc-follow'),
        critical: true,
      });
    }

    // Certifications and evaluations that are not simply valid.
    for (const c of credentials) {
      if (c.tone === 'green') continue;
      alerts.push({
        id: `cert-${c.id}`,
        kind: 'cert',
        tone: c.tone,
        title: `${c.name}: ${c.status.toLowerCase()}`,
        line: c.expired ? `${c.detail}. You cannot take visits until it is renewed` : c.detail,
        go: { to: 'training', cred: c.id },
        urgent: c.expired && !c.sent,
      });
    }

    // Training and the supervisory visit that warn or stop work, as the one compliance list has them.
    const flagged = new Set<string>();
    for (const i of compliance) {
      if (i.key.startsWith('cred-')) continue;
      if (i.go.course) flagged.add(i.go.course);
      alerts.push({
        id: `comp-${i.key}`,
        kind: 'cert',
        tone: i.level === 'block' ? 'red' : 'amber',
        title: i.title,
        line: i.line,
        go: { to: 'training', course: i.go.course, supervisory: i.go.supervisory ? '1' : undefined },
        urgent: i.level === 'block',
        critical: i.level === 'block',
      });
    }

    // Other assigned courses that are not finished, with the day they are due.
    for (const c of courses) {
      const done = lessonsDone[c.id] ?? 0;
      if (flagged.has(c.id) || c.completedOn || done >= c.lessons.length) continue;
      alerts.push({
        id: `course-${c.id}`,
        kind: 'cert',
        tone: 'purple',
        title: `Training to finish: ${c.title}`,
        line: `${done} of ${c.lessons.length} lessons done · due ${formatShortDay(c.due)}`,
        go: { to: 'training', course: c.id },
      });
    }

    // Forms to sign and papers the agency asked for, with the day they are due.
    for (const d of documents) {
      if (d.status !== 'to_sign' && d.status !== 'requested') continue;
      alerts.push({
        id: `doc-${d.id}`,
        kind: 'cert',
        tone: 'amber',
        title: d.status === 'to_sign' ? `Sign: ${d.name}` : `Upload: ${d.name}`,
        line: `Due ${formatShortDay(d.date)}${signReminder(d, today)?.count ? ` · reminder ${signReminder(d, today)?.count}, repeats until signed` : ''}`,
        go: { to: 'documents' },
      });
    }

    // Open visits this caregiver has not asked for yet.
    const open = openVisits.filter((o) => !requested.includes(o.id));
    for (const o of open.slice(0, OPEN_SHOWN)) {
      alerts.push({
        id: `open-${o.id}`,
        kind: 'open',
        tone: 'teal',
        title: `Open visit: ${o.client}`,
        line: `${formatShortDay(o.day)} · ${formatRange(o)}`,
        go: { to: 'schedule' },
      });
    }
    if (open.length > OPEN_SHOWN) {
      alerts.push({
        id: 'open-more',
        kind: 'open',
        tone: 'teal',
        title: `${open.length - OPEN_SHOWN} more open visits`,
        line: 'See them all on the Schedule tab',
        go: { to: 'schedule' },
      });
    }

    for (const n of announcementsFor(me.line)) {
      alerts.push({
        id: n.id,
        kind: 'news',
        tone: 'purple',
        title: n.title,
        line: `${n.from} · to ${n.audience}`,
        when: n.when,
        body: n.body,
        unread: !readMessages.includes(n.id),
        ack: n.ack ? (acknowledged.includes(n.id) ? 'done' : 'needed') : undefined,
        urgent: !!n.ack && !acknowledged.includes(n.id),
      });
    }

    for (const m of officeMessages) {
      alerts.push({
        id: m.id,
        kind: 'message',
        tone: 'blue',
        title: m.title,
        line: m.from,
        when: m.when,
        body: m.body,
        unread: !readMessages.includes(m.id),
        ack: m.ack ? (acknowledged.includes(m.id) ? 'done' : 'needed') : undefined,
        urgent: !!m.ack && !acknowledged.includes(m.id),
      });
    }

    return { alerts, badge: alerts.filter(needsYou).length };
  }, [
    documents,
    credentials,
    todayVisits,
    timesToFix,
    openVisits,
    requested,
    assigned,
    readMessages,
    upcoming,
    visits,
    notesToWrite,
    noteRecords,
    incidents,
    recent,
    courses,
    lessonsDone,
    compliance,
    today,
    me.line,
    acknowledged,
    now,
  ]);
}
