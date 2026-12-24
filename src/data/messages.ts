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
  },
  {
    id: 'msg-3',
    from: 'Office · Training',
    title: 'New in-service training',
    body: 'An infection control refresher is now available. It takes about one hour and counts toward your in-service hours for this year.',
    when: 'Mon',
  },
];
