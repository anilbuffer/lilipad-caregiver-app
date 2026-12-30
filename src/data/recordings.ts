// Mock data only. No real patient or caregiver details belong in this file.
// Recordings of team meetings and training sessions. Nothing is really recorded in this demo:
// the camera picture, the microphone level and the words "heard" are all simulated.

export type RecSource = 'both' | 'screen' | 'camera' | 'shot';

export const sources: { key: RecSource; label: string; line: string; phone: boolean }[] = [
  { key: 'both', label: 'Screen + camera', line: 'On a computer only', phone: false },
  { key: 'screen', label: 'Screen', line: 'On a computer only', phone: false },
  { key: 'camera', label: 'Camera', line: 'Your camera and microphone', phone: true },
  // One still picture, with no sound: saved, shared and filed the same way as a recording.
  { key: 'shot', label: 'Screenshot', line: 'One picture, no sound', phone: true },
];

/** People a recording can include, be shared with, or hand a to-do to. */
export const teammates = [
  { name: 'Jessica Moore', role: 'Enrollment lead' },
  { name: 'Sarah Kim', role: 'Scheduler' },
  { name: 'Dana Whitfield, RN', role: 'Supervising nurse' },
  { name: 'Priya Shah', role: 'Case manager' },
  { name: 'Rosa Medina', role: 'Caregiver' },
];

export const MAX_SECONDS = 60 * 60;

export type Line = { at: number; who: string; text: string };

export type Suggestion = {
  id: string;
  /** The words the to-do was heard in. */
  quote: string;
  task: string;
  who: string;
  due: string;
  state: 'suggested' | 'given' | 'dismissed';
};

/** A still picture taken while recording: when, and what was being said. */
export type Shot = { at: number; caption: string; sharedWith?: string[] };

export type Recording = {
  id: string;
  name: string;
  source: RecSource;
  by: string;
  when: string;
  seconds: number;
  people: string[];
  lines: Line[];
  shots: Shot[];
  summary: string;
  points: string[];
  suggestions: Suggestion[];
  sharedWith: string[];
  folder?: string;
};

export type Folder = {
  id: string;
  name: string;
  madeBy: string;
  /** Who can open it: everyone on the team, or only the people named. */
  access: 'team' | string[];
};

export type Todo = {
  id: string;
  task: string;
  to: string;
  from: string;
  due: string;
  recording?: string;
  done: boolean;
};

export const dueChoices = ['Today', 'Tomorrow', 'Friday', 'Next week'];

export const asClock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`;
};

export const asLength = (seconds: number) =>
  seconds >= 60 ? `${Math.round(seconds / 60)} min` : `${Math.max(1, Math.round(seconds))} sec`;

/** Seconds between two "heard" lines while recording. */
const PACE = 4;

/**
 * What the demo "hears". `0` is the person recording, `1` and `2` are the first two people in the
 * room. A real build would get these words from speech-to-text.
 */
const script: { who: 0 | 1 | 2; text: string }[] = [
  { who: 0, text: 'Thanks for joining. Let us go through this week’s enrollments.' },
  { who: 1, text: 'We have four new clients starting, two on CFC and two on IHSS.' },
  { who: 2, text: 'Two of them still need a caregiver for the weekend visits.' },
  { who: 0, text: 'I can take the Saturday morning visit if the care plan is ready.' },
  { who: 1, text: 'I will confirm the list by Friday.' },
  { who: 2, text: 'I will send the weekend schedule by tomorrow.' },
  { who: 0, text: 'I will finish the fall prevention course by next week.' },
  { who: 1, text: 'Please remember that clock-in needs location turned on.' },
  { who: 2, text: 'Open visits are posted in the app every afternoon.' },
  { who: 0, text: 'Good. That is everything from me. Thank you all.' },
];

/** The lines heard so far, `elapsed` seconds into a recording. */
export function heard(elapsed: number, me: string, people: string[]): Line[] {
  const names = [me, people[0] ?? me, people[1] ?? people[0] ?? me];
  return script.map((l, i) => ({ at: 2 + i * PACE, who: names[l.who], text: l.text })).filter((l) => l.at <= elapsed);
}

const firstName = (name: string) => name.split(/[ ,]/)[0];
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Finds "I will … by <day>" and turns each into a task, a person and a date. Rule-based demo. */
export function suggest(lines: Line[], idStart: string): Suggestion[] {
  const out: Suggestion[] = [];
  lines.forEach((l, i) => {
    const m = /\bI (?:will|can) (.+?)(?: by (today|tomorrow|friday|next week))?[.!]?$/i.exec(l.text);
    if (!m || !/\bI will\b/i.test(l.text)) return;
    out.push({
      id: `${idStart}-s${i}`,
      quote: l.text,
      task: capital(m[1].trim()),
      who: l.who,
      due: m[2] ? capital(m[2].toLowerCase()) : 'Next week',
      state: 'suggested',
    });
  });
  return out;
}

/** The words being said when a screenshot was taken, for its caption. */
export function captionAt(lines: Line[], at: number) {
  const said = [...lines].reverse().find((l) => l.at <= at);
  return said ? `${firstName(said.who)}: ${said.text}` : 'Before anyone spoke';
}

/** A short summary and the main points, made from the lines. Rule-based demo. */
export function summarize(name: string, lines: Line[], people: string[], me: string) {
  if (!lines.length)
    return { summary: 'Nothing was said in this recording, so there is nothing to sum up.', points: [] as string[] };
  const others = people.map(firstName);
  const who = others.length ? `${firstName(me)} met with ${others.join(' and ')}` : `${firstName(me)} recorded alone`;
  const promises = lines.filter((l) => /\bI will\b/i.test(l.text)).length;
  const summary = `${who} for “${name}”. ${lines.length} things were said${
    promises ? ` and ${promises} ${promises === 1 ? 'person promised' : 'promises were made'} to follow up` : ''
  }.`;
  const points = lines
    .filter((l) => !/^(thanks|good\b)/i.test(l.text))
    .slice(0, 5)
    .map((l) => `${firstName(l.who)}: ${l.text.replace(/^I will /i, 'will ').replace(/^I can /i, 'can ')}`);
  return { summary, points };
}

/** What is already there on first sign-in: one meeting of my own, one training shared with me. */
export function seedRecordings(me: string): { recordings: Recording[]; folders: Folder[]; todos: Todo[] } {
  const training: Line[] = [
    { at: 3, who: 'Dana Whitfield, RN', text: 'Today we practice safe transfers from bed to chair.' },
    { at: 12, who: 'Dana Whitfield, RN', text: 'Lock the wheelchair brakes before the client stands.' },
    { at: 24, who: 'Rosa Medina', text: 'Should the gait belt go over clothing?' },
    { at: 31, who: 'Dana Whitfield, RN', text: 'Yes, over clothing, snug at the waist.' },
    { at: 44, who: 'Dana Whitfield, RN', text: 'I will send the checklist by Friday.' },
  ];
  const meeting = heard(60, me, ['Jessica Moore', 'Sarah Kim']);
  const sum = summarize('Weekly enrollments meeting', meeting, ['Jessica Moore', 'Sarah Kim'], me);
  return {
    recordings: [
      {
        id: 'REC-1041',
        name: 'Weekly enrollments meeting',
        source: 'camera',
        by: me,
        when: 'Mon, Dec 28',
        seconds: 14 * 60 + 20,
        people: ['Jessica Moore', 'Sarah Kim'],
        lines: meeting,
        shots: [
          { at: 7, caption: captionAt(meeting, 7) },
          { at: 19, caption: captionAt(meeting, 19) },
        ],
        ...sum,
        suggestions: suggest(meeting, 'REC-1041'),
        sharedWith: ['Jessica Moore'],
      },
      {
        id: 'REC-1038',
        name: 'Safe transfers refresher',
        source: 'both',
        by: 'Dana Whitfield, RN',
        when: 'Tue, Dec 22',
        seconds: 22 * 60 + 5,
        people: ['Rosa Medina', me],
        lines: training,
        shots: [{ at: 13, caption: captionAt(training, 13) }],
        summary:
          'Dana showed safe transfers from bed to chair and answered questions about the gait belt. A checklist will follow.',
        points: [
          'Lock the wheelchair brakes before the client stands.',
          'The gait belt goes over clothing, snug at the waist.',
          'Dana will send the checklist.',
        ],
        suggestions: [],
        sharedWith: [me, 'Rosa Medina'],
        folder: 'training',
      },
    ],
    folders: [
      { id: 'training', name: 'Training', madeBy: 'Dana Whitfield, RN', access: 'team' },
      { id: 'meetings', name: 'Team meetings', madeBy: me, access: [me, 'Jessica Moore', 'Sarah Kim'] },
    ],
    todos: [
      {
        id: 'TD-201',
        task: 'Read the safe transfers checklist',
        to: me,
        from: 'Dana Whitfield, RN',
        due: 'Friday',
        recording: 'REC-1038',
        done: false,
      },
    ],
  };
}
