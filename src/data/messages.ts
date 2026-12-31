import type { ServiceLine } from '@/data/services';

// Messages from the agency's office. Made up for the demo: no real names or details belong here.
// In the real app these come from the agency's system.

export type OfficeMessage = {
  id: string;
  /** Which desk at the office sent it. */
  from: string;
  title: string;
  body: string;
  /** When it arrived, in plain words. */
  when: string;
  /** Set by the office: the caregiver must confirm they have read it. */
  ack?: boolean;
};

export const officeMessages: OfficeMessage[] = [
  {
    id: 'msg-1',
    from: 'Office · Scheduling',
    title: 'Holiday hours this week',
    body: 'The office is closed on the holiday. Your visits stay as shown on your schedule. For anything urgent, call the on-call line and a coordinator will help you.',
    when: '2h ago',
  },
  {
    id: 'msg-2',
    from: 'Office · Payroll',
    title: 'Timesheets close on Sunday',
    body: 'Please fix any missing clock times before Sunday at 8 PM so your hours are paid on time. You can send a correction from Profile, then Fix my clock times.',
    when: 'Yesterday',
    ack: true,
  },
  {
    id: 'msg-3',
    from: 'Office · Training',
    title: 'New in-service training',
    body: 'An infection control refresher is now available. It takes about one hour and counts toward your in-service hours for this year.',
    when: 'Mon',
  },
];

/**
 * News from the agency. Made up for the demo. The office picks who gets each one (everyone, or the
 * caregivers of certain services) and whether it has to be acknowledged.
 */
export type Announcement = {
  id: string;
  title: string;
  body: string;
  when: string;
  from: string;
  pinned?: boolean;
  /** The services it was sent to. Left out, it goes to everyone. */
  lines?: ServiceLine[];
  /** Who it was sent to, in words. */
  audience: string;
  /** The caregiver must confirm they have read it. */
  ack?: boolean;
};
/** The announcements meant for a caregiver of this service. */
export const announcementsFor = (line: ServiceLine) => announcements.filter((n) => !n.lines || n.lines.includes(line));
export const announcements: Announcement[] = [
  {
    id: 'news-1',
    from: 'LiliPad OS demo agency · All staff',
    title: 'Winter weather plan',
    body: 'When roads are unsafe, call the office before you leave home. Visits for clients who cannot be left alone come first, and a coordinator will tell you which of yours those are. You are paid for a visit the agency cancels with less than two hours of notice.',
    when: 'Today',
    pinned: true,
    audience: 'All caregivers',
    ack: true,
  },
  {
    id: 'news-4',
    from: 'LiliPad OS demo agency · Nursing',
    title: 'Skilled visits: report vitals out of range',
    body: 'From this week, call the supervising nurse during the visit when a vital sign is outside the range in the care plan. Record the call in your care note.',
    when: 'Today',
    lines: ['CNA', 'PDN'],
    audience: 'CNA and PDN staff',
    ack: true,
  },
  {
    id: 'news-5',
    from: 'LiliPad OS demo agency · Self-direction',
    title: 'Self-directed attendants: timesheet sign-off',
    body: 'Your client, as your employer, signs off each visit. Ask them to sign before you leave, or send the remote sign-off the same day.',
    when: 'Yesterday',
    lines: ['IHSS'],
    audience: 'IHSS attendants',
  },
  {
    id: 'news-6',
    from: 'LiliPad OS demo agency · Residential',
    title: 'Host homes: monthly log review',
    body: 'The program nurse reviews daily logs on the first Monday of each month. Submit every log by the evening before.',
    when: 'Mon',
    lines: ['IRSS', 'HCBS'],
    audience: 'IRSS and HCBS providers',
  },
  {
    id: 'news-2',
    from: 'LiliPad OS demo agency · Payroll',
    title: 'Holiday pay dates',
    body: 'Because of the bank holiday, this period is paid one working day early. Timesheets close at the usual time on Sunday.',
    when: 'Mon',
    audience: 'All caregivers',
  },
  {
    id: 'news-3',
    from: 'LiliPad OS demo agency · All staff',
    title: 'Thank you for a strong year',
    body: 'Clients and families sent more thank-you notes this quarter than ever. The winter staff lunch is on the second Friday of next month. Details will follow in the app.',
    when: 'Last week',
    audience: 'All caregivers',
  },
];
