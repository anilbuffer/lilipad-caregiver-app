import { useMemo } from 'react';

import { asHours, useNowMinutes } from '@/components/visit';
import { officeMessages } from '@/data/messages';
import { formatDay, formatRange, formatShortDay, formatTime, statusLabel } from '@/data/mock';
import { useStore } from '@/store';
import type { Tone } from '@/theme';
import { agencyRules } from '@/visitRules';

export type AlertKind = 'clock' | 'cert' | 'open' | 'message';

export type Alert = {
  id: string;
  kind: AlertKind;
  tone: Tone;
  title: string;
  line: string;
  /** A short word on the right of the row, for example "Now" or "2h ago". */
  when?: string;
  /** Where tapping the alert leads. A message opens in place instead. */
  go?: { to: 'visit'; id: string } | { to: 'fix' } | { to: 'training' } | { to: 'documents' } | { to: 'schedule' };
  /** The full text of a message from the office. */
  body?: string;
  /** A message that has not been opened yet. */
  unread?: boolean;
  /** Needs doing now: it counts toward the number on the Alerts tab. */
  urgent?: boolean;
};

/** How many open visits are listed one by one before the rest are left to the Schedule tab. */
const OPEN_SHOWN = 3;

/**
 * Everything the Alerts tab shows, worked out from what the app already knows: late clock times,
 * credentials and evaluations that need renewing, open visits, and messages from the office.
 */
export function useAlerts(): { alerts: Alert[]; badge: number } {
  const { documents, credentials, todayVisits, timesToFix, openVisits, requested, readMessages } = useStore();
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
        go: { to: 'training' },
        urgent: c.expired && !c.sent,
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
        line: `Due ${formatShortDay(d.date)}`,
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
        line: `${formatShortDay(o.day)} · ${formatRange(o)} · ${o.service}`,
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
      });
    }

    return { alerts, badge: alerts.filter((a) => a.urgent || a.unread).length };
  }, [documents, credentials, todayVisits, timesToFix, openVisits, requested, readMessages, now]);
}
