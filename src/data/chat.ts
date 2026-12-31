// Mock data only: who a caregiver can write to, the first messages in each chat, and the scripted
// answers of the assistant. Every name and number is made up (555-01xx numbers are never real).

import { services, type ServiceLine } from '@/data/services';

export type ChatId = 'office' | 'supervisor' | 'assistant';

export type ChatContact = {
  id: ChatId;
  name: string;
  /** Who this is, in a few words. */
  role: string;
  /** When to expect an answer. */
  hours: string;
  phone?: string;
  /** A program that answers by itself, not a person. */
  bot?: boolean;
};

export const chatContacts: ChatContact[] = [
  {
    id: 'office',
    name: 'Office',
    role: 'Scheduling and payroll desk',
    hours: 'Answers Mon to Fri, 8 AM to 5 PM',
    phone: '(406) 555-0100',
  },
  {
    id: 'supervisor',
    name: 'Dana Whitfield, RN',
    role: 'Your supervisor',
    hours: 'Usually answers within the hour',
    phone: '(406) 555-0118',
  },
  {
    id: 'assistant',
    name: 'LiliPad Assistant',
    role: 'Answers from approved documents only',
    hours: 'Answers right away, any time',
    bot: true,
  },
];

export type ChatMessage = {
  id: string;
  /** True for what the caregiver wrote. */
  mine: boolean;
  text: string;
  /** When it was sent, in plain words: "9:12 AM" or "Yesterday". */
  at: string;
  /** The approved document an assistant answer came from. */
  source?: string;
};

export const firstMessages: Record<ChatId, ChatMessage[]> = {
  office: [
    {
      id: 'o1',
      mine: false,
      text: 'Hi! Timesheets close on Sunday. Please check your clock times before then.',
      at: 'Yesterday',
    },
    { id: 'o2', mine: true, text: 'Thanks. I have one clock-out to fix and will send it today.', at: 'Yesterday' },
    { id: 'o3', mine: false, text: 'Perfect. Message us here if you get stuck.', at: 'Yesterday' },
  ],
  supervisor: [
    {
      id: 's1',
      mine: false,
      text: 'Good morning. Please go slowly with transfers this week, the knee is still sore.',
      at: '7:40 AM',
    },
  ],
  assistant: [
    {
      id: 'a1',
      mine: false,
      text: 'Hello! I answer from the documents your agency has approved, and I tell you which one each answer comes from. Pick a question below or type your own.',
      at: 'Now',
    },
  ],
};

/** What the office and the supervisor answer in the demo, so a sent message gets a reply. */
export const cannedReply: Record<Exclude<ChatId, 'assistant'>, string> = {
  office: 'Thanks, we got your message. Someone from the office will answer during office hours.',
  supervisor: 'Got it, thank you for telling me. I will follow up with you today.',
};

/** Words a caregiver often starts with, offered as buttons. They land in the box, to finish and send. */
export const quickWords: Record<Exclude<ChatId, 'assistant'>, string[]> = {
  office: ['I am running late', 'Please call me', 'I have a question about my hours'],
  supervisor: ['Something changed with my client', 'Please call me', 'I have a question about the care plan'],
};

/** Questions the assistant offers as buttons. */
export const assistantQuestions = [
  'How do I clock in?',
  'I forgot to clock out',
  'How do I call off a visit?',
  'When am I paid?',
  'How do I ask for time off?',
  'How does PTO work?',
];

/**
 * The only documents the assistant may answer from. The office approves this list; a question none
 * of them covers gets no answer, and goes to a person instead.
 */
export const approvedDocs = {
  app: 'LiliPad OS caregiver guide',
  evv: 'EVV and timekeeping policy',
  handbook: 'Employee handbook',
  payroll: 'Payroll guide',
  leave: 'Time off and leave policy',
  incident: 'Incident reporting procedure',
} as const;
type DocKey = keyof typeof approvedDocs;

const ANSWERS: { words: string[]; answer: string; doc: DocKey }[] = [
  {
    words: ['clock in', 'start a visit', 'start visit'],
    doc: 'evv',
    answer:
      'Open the visit and tap Clock in. You need to be within 15 minutes of the start time, have location on, and be at the client’s home.',
  },
  {
    words: ['forgot', 'clock out', 'fix', 'correction', 'wrong time'],
    doc: 'evv',
    answer:
      'Go to Profile, then “Fix my clock times”. Pick the visit, enter the right time and send it. Your office approves the correction.',
  },
  {
    words: ['call off', 'cancel', 'sick', "can't make", 'cannot make'],
    doc: 'handbook',
    answer:
      'Open the visit and choose “Call off this visit”, or use Call off on Home. Say whether it is you or the client, and why. If the visit starts within 2 hours, call the office too.',
  },
  {
    words: ['paid', 'pay', 'payroll', 'stub', 'money'],
    doc: 'payroll',
    answer:
      'Go to Profile, then Payroll. You will see the hours recorded this period, your pay day, your past pay stubs and your tax forms. The amount for this period shows once payroll has closed it.',
  },
  {
    words: ['time off', 'vacation', 'day off', 'availability'],
    doc: 'leave',
    answer:
      'Go to Profile, then “Availability & time off”. On the Time off tab pick the first and last day, choose a reason and send the request.',
  },
  {
    words: ['note', 'care note', 'document', 'adl', 'task'],
    doc: 'app',
    answer:
      'Open the visit. Finish every row marked “Required”: the ADLs or Tasks, and whatever else your service asks for. The Visits tab lists every visit that still has something missing.',
  },
  {
    words: ['emergency', '911', 'fall', 'hurt'],
    doc: 'incident',
    answer:
      'If someone is in danger, call 911 first. Then report it from the visit under “Something happened?”, and call your supervisor.',
  },
  {
    words: ['open visit', 'extra', 'more hours', 'pick up'],
    doc: 'app',
    answer:
      'Go to Schedule, then Open visits. Accept the ones that suit you. The app blocks any visit that overlaps yours or breaks your hour limits.',
  },
];

/** The assistant's scripted answer to a question. It matches on plain words, nothing more. */
export function assistantAnswer(question: string, line: ServiceLine): { text: string; source?: string } {
  const q = question.toLowerCase();
  // Paid time off depends on how the caregiver is engaged, so the answer is the one for their service.
  if (/\b(pto|paid time off|sick (leave|pay|time)|vacation pay)\b/.test(q)) {
    return { text: ptoAnswer(line), source: approvedDocs.leave };
  }
  const hit = ANSWERS.find((a) => a.words.some((w) => q.includes(w)));
  if (hit) return { text: hit.answer, source: approvedDocs[hit.doc] };
  return {
    text: 'None of the documents your agency approved covers that, so I cannot answer it. Message the office and a person will help you.',
  };
}

/** DRAFT: the leave rules are made up for the demo. The agency's own policy replaces them. */
function ptoAnswer(line: ServiceLine) {
  const s = services[line];
  if (s.daily) {
    return `As a ${s.role.toLowerCase()} you are paid a daily rate as a contractor, so there is no PTO. You have respite days instead: ask for them under Profile, then “Availability & time off”.`;
  }
  if (s.selfDirected) {
    return `In ${s.short} your client is your employer, so the agency’s PTO does not apply. You earn paid sick leave: 1 hour for every 30 hours worked. Agree days off with your client first, then record them under “Availability & time off”.`;
  }
  return `As a ${s.role.toLowerCase()} employed by the agency you earn 1 hour of PTO for every 30 hours worked${line === 'PDN' ? ', and nursing shifts need 14 days of notice' : ''}. Ask for it under Profile, then “Availability & time off”.`;
}

export const issueKinds = ['App problem', 'Clock in or out', 'Schedule', 'Pay', 'Client concern', 'Other'];
export type Issue = { id: string; kind: string; text: string; callBack: boolean; sentAt: string };

export const changeKinds = [
  'A different time',
  'A different day',
  'Someone else should take it',
  'Fewer hours',
  'More hours',
];
export type ChangeRequest = {
  id: string;
  visitId: string;
  /** "Emma Rodriguez · Thu, Dec 31 · 8:00 AM – 12:00 PM" */
  visitLine: string;
  kind: string;
  note?: string;
  sentAt: string;
  /** Who has to approve it, in order. A skilled shift starts with the supervising nurse. */
  approvers: string[];
  /** Whether the office has to look at a new prior authorization request, and why. */
  par: { need: 'no' | 'check' | 'likely'; line: string };
};

/** Who to call when something is wrong, most urgent first. */
export const emergencyContacts: { name: string; line: string; phone: string; urgent?: boolean }[] = [
  { name: 'Call 911', line: 'Someone is in danger or badly hurt', phone: '911', urgent: true },
  { name: 'On-call nurse', line: 'After hours and weekends, any time', phone: '(406) 555-0199' },
  { name: 'Dana Whitfield, RN', line: 'Your supervisor', phone: '(406) 555-0118' },
  { name: 'Office', line: 'Mon to Fri, 8 AM to 5 PM', phone: '(406) 555-0100' },
];

/** The alerts important enough to also send as a push notification or a text message. */
export const criticalAlerts = [
  'A visit was added, moved or cancelled',
  'You are late to clock in or out, or a clock time is missing',
  'An incident report needs your answer',
  'A credential is about to expire',
  'An urgent message from your supervisor',
];
