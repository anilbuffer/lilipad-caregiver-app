// The notes assistant and voice form filling.
//
// DRAFT, demo only: nothing here is a real AI model or real speech-to-text. The "AI" is a set of
// plain rules that sort, tidy and check what the caregiver wrote, so the flow can be tried end to
// end. In the real app these calls go to the agency's AI service, and the caregiver still reads
// and confirms everything before it is sent.

import { incidentPlaces, toldChoices, type IncidentKind, type Seriousness } from '@/data/incident';
import type { Visit } from '@/data/mock';
import { careTasks } from '@/data/careConfig';

const first = (name: string) => name.split(' ')[0];
const sentences = (text: string) =>
  text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
const has = (text: string, words: RegExp) => words.test(text.toLowerCase());

// ── Templates ──────────────────────────────────────────────────────────────────────────────────

export type NoteTemplate = { key: string; title: string; line: string; text: (client: string) => string };
export const noteTemplates: NoteTemplate[] = [
  {
    key: 'routine',
    title: 'Routine visit',
    line: 'Care, meals, mood',
    text: (c) =>
      `Care given: Helped ${first(c)} with ___.\nMeals and fluids: ${first(c)} ate ___ and drank ___.\nMood: ${first(c)} was ___.\nFollow-up: None needed.`,
  },
  {
    key: 'meals',
    title: 'Meals and fluids',
    line: 'What was eaten and drunk',
    text: (c) =>
      `Meals and fluids: Prepared ___. ${first(c)} ate about ___ of the meal and drank ___ cups of fluid.\nMood: ${first(c)} was ___.`,
  },
  {
    key: 'change',
    title: 'Change in condition',
    line: 'Something is different today',
    text: (c) =>
      `Health: I noticed ___ at ___ (time). ${first(c)} said ___.\nCare given: I ___.\nFollow-up: Told ___ at ___ (time).`,
  },
  {
    key: 'refused',
    title: 'Care refused',
    line: 'A task was not done, and why',
    text: (c) =>
      `Care given: ${first(c)} refused ___. The reason given was ___.\nI offered ___ instead.\nFollow-up: Told ___.`,
  },
  {
    key: 'meds',
    title: 'Medication reminder',
    line: 'Reminded, taken or not',
    text: (c) =>
      `Health: Gave a verbal reminder for the ___ medication at ___ (time). ${first(c)} took it without help.\nFollow-up: None needed.`,
  },
  {
    key: 'outing',
    title: 'Community outing',
    line: 'Where you went, how it went',
    text: (c) =>
      `Care given: Went with ${first(c)} to ___. ${first(c)} worked on ___.\nMood: ${first(c)} was ___ during the outing.\nFollow-up: None needed.`,
  },
];

// ── Structure ──────────────────────────────────────────────────────────────────────────────────

const SECTIONS: { title: string; words: RegExp }[] = [
  { title: 'Follow-up', words: /\b(call|called|told|tell|follow|next visit|needs? to|office|supervisor|report)/ },
  {
    title: 'Health',
    words: /\b(pill|medic|pain|blood|pulse|skin|sore|dizz|fell|fall|bruise|cough|breath|swell|seizure)/,
  },
  {
    title: 'Meals and fluids',
    words: /\b(ate|eat|drank|drink|meal|breakfast|lunch|dinner|snack|water|fluid|appetite)/,
  },
  { title: 'Mood', words: /\b(mood|alert|tired|confus|happy|upset|fine|spirits|calm|anxious|sleepy|talkative|quiet)/ },
  {
    title: 'Care given',
    words: /\b(help|bath|shower|dress|groom|toilet|transfer|walk|clean|laundry|made|prepared|cook|shop|exercis|went)/,
  },
];
const ORDER = ['Care given', 'Meals and fluids', 'Health', 'Mood', 'Observations', 'Follow-up'];

/** Sorts what the caregiver wrote into the parts of a visit note. Nothing is added or left out. */
export function structureNote(raw: string): string {
  const parts: Record<string, string[]> = {};
  for (const s of sentences(raw)) {
    // A line that already names its part keeps it.
    const named = /^([A-Z][A-Za-z -]+):\s*(.+)$/.exec(s);
    const title =
      named && ORDER.includes(named[1])
        ? named[1]
        : (SECTIONS.find((p) => p.words.test(s.toLowerCase()))?.title ?? 'Observations');
    (parts[title] ??= []).push(named && ORDER.includes(named[1]) ? named[2] : s);
  }
  return ORDER.filter((t) => parts[t]?.length)
    .map((t) => `${t}: ${parts[t].join(' ')}`)
    .join('\n');
}

// ── Wording ────────────────────────────────────────────────────────────────────────────────────

const WORDING: [RegExp, string][] = [
  [/\bdidnt\b/gi, 'did not'],
  [/\bdidn't\b/gi, 'did not'],
  [/\bwasnt\b/gi, 'was not'],
  [/\bwasn't\b/gi, 'was not'],
  [/\bcouldnt\b/gi, 'could not'],
  [/\bcouldn't\b/gi, 'could not'],
  [/\bwouldnt\b/gi, 'would not'],
  [/\bwouldn't\b/gi, 'would not'],
  [/\bdont\b/gi, 'do not'],
  [/\bdon't\b/gi, 'do not'],
  [/\bcuz\b/gi, 'because'],
  [/\bgonna\b/gi, 'going to'],
  [/\bkinda\b/gi, 'somewhat'],
  [/\ba lot\b/gi, 'much'],
  [/\bpills\b/gi, 'medication'],
  [/\bmeds\b/gi, 'medication'],
  [/\bpeed\b/gi, 'urinated'],
  [/\bpooped\b/gi, 'had a bowel movement'],
  [/\bthrew up\b/gi, 'vomited'],
  [/\bgrumpy\b/gi, 'irritable'],
  [/\bwas fine\b/gi, 'was alert and in a good mood'],
  [/\bwas ok\b/gi, 'was comfortable'],
  [/\bwas okay\b/gi, 'was comfortable'],
  [/\bate most of it\b/gi, 'ate about three quarters of the meal'],
  [/\bi\b/g, 'I'],
];

/** Tidies grammar and swaps casual words for professional ones. Says how many things it changed. */
export function polishNote(raw: string, client = ''): { text: string; changes: number } {
  let changes = 0;
  // People's names get their capital letter back.
  const names = client.split(' ').filter((n) => n.length > 1);
  const lines = raw.split('\n').map((line) => {
    let out = line.replace(/[ \t]+/g, ' ').trim();
    for (const [from, to] of WORDING) {
      out = out.replace(from, (found) => {
        if (found === to) return found;
        changes += 1;
        return to;
      });
    }
    for (const name of names) {
      out = out.replace(new RegExp(`\\b${name}\\b`, 'gi'), (found) => {
        if (found === name) return found;
        changes += 1;
        return name;
      });
    }
    // Each sentence starts with a capital and the line ends with a full stop.
    out = out.replace(/(^|[.!?]\s+|:\s+)([a-z])/g, (_, lead: string, letter: string) => {
      changes += 1;
      return lead + letter.toUpperCase();
    });
    if (out && !/[.!?:_]$/.test(out)) {
      out += '.';
      changes += 1;
    }
    return out;
  });
  return { text: lines.join('\n'), changes };
}

/** A two-line summary of the observations: the health and mood lines first, then the rest. */
export function summarizeNote(raw: string, client: string): string {
  const all = sentences(raw).map((s) => s.replace(/^[A-Z][A-Za-z -]+:\s*/, ''));
  if (!all.length) return '';
  const weight = (s: string) =>
    (has(s, SECTIONS[1].words) ? 3 : 0) + (has(s, SECTIONS[3].words) ? 2 : 0) + (has(s, SECTIONS[2].words) ? 1 : 0);
  const picked = [...all].sort((a, b) => weight(b) - weight(a)).slice(0, 2);
  // Keep them in the order they were written.
  const kept = all.filter((s) => picked.includes(s));
  return `Summary for ${first(client)}: ${kept.join(' ')}`;
}

// ── Checks ─────────────────────────────────────────────────────────────────────────────────────

export type NoteCheck = {
  key: string;
  kind: 'missing' | 'conflict';
  title: string;
  line: string;
  /** A line the caregiver can add to the note with one tap, then finish themselves. */
  add?: string;
  /** Where to go to fix it, when it is not fixed in the note. */
  go?: 'visit' | 'incident';
};

const TASK_WORDS: Record<string, RegExp> = {
  Bathing: /\b(bath|bathed|shower)/,
  Dressing: /\b(dress|dressed|clothes)/,
  Grooming: /\b(groom|shav|hair|teeth)/,
  Toileting: /\b(toilet|bathroom help|commode)/,
  'Moving and transfers': /\b(transfer|gait belt|wheelchair|walker)/,
  Eating: /\b(fed|feeding|helped .* eat)/,
  'Meal preparation': /\b(made (breakfast|lunch|dinner)|prepared|cooked)/,
  'Light housekeeping': /\b(cleaned|tidied|vacuum|dishes|swept)/,
  Laundry: /\b(laundry|washed clothes)/,
  'Shopping and errands': /\b(shopping|groceries|errand|pharmacy)/,
  'Medication reminder': /\b(pill|medication|reminder)/,
};

/** What the note or the visit record still lacks, and where the two disagree. */
export function checkNote(visit: Visit, raw: string): NoteCheck[] {
  const text = raw.toLowerCase();
  const who = first(visit.client);
  const marks = visit.tasks ?? {};
  const out: NoteCheck[] = [];
  const offered = careTasks(visit.client, visit.line, visit.service);

  // Missing documentation
  if (raw.trim().length < 40)
    out.push({
      key: 'short',
      kind: 'missing',
      title: 'The note is very short',
      line: 'Say what you did and what you saw.',
    });
  if (!has(text, SECTIONS[3].words))
    out.push({
      key: 'mood',
      kind: 'missing',
      title: `How ${who} seemed`,
      line: 'Mood or alertness is not in the note.',
      add: `Mood: ${who} was ___.`,
    });
  if (!has(text, SECTIONS[2].words) && offered.some((t) => t === 'Eating' || t === 'Meal preparation'))
    out.push({
      key: 'meals',
      kind: 'missing',
      title: 'Meals and fluids',
      line: 'What was eaten or drunk is not in the note.',
      add: `Meals and fluids: ${who} ate ___ and drank ___.`,
    });
  if (/_{2,}/.test(raw))
    out.push({
      key: 'blanks',
      kind: 'missing',
      title: 'Blanks to fill in',
      line: 'Replace every ___ with what happened.',
    });
  if (!visit.daily && Object.keys(marks).length === 0)
    out.push({
      key: 'tasks',
      kind: 'missing',
      title: 'No care tasks are ticked',
      line: 'Tick what you did on the visit screen.',
      go: 'visit',
    });
  if (!visit.daily && visit.clockIn && !visit.clockOut)
    out.push({
      key: 'clock',
      kind: 'missing',
      title: 'Not clocked out yet',
      line: 'The visit is still running.',
      go: 'visit',
    });
  for (const [name, mark] of Object.entries(marks)) {
    if (mark.status === 'refused' && !mark.reason && !has(text, /\b(refus|declin|did not want)/))
      out.push({
        key: `why-${name}`,
        kind: 'missing',
        title: `Why ${name.toLowerCase()} was refused`,
        line: 'A refused task needs a reason.',
        add: `Care given: ${who} refused ${name.toLowerCase()} because ___.`,
      });
  }

  // Where the note and the record disagree
  for (const [name, words] of Object.entries(TASK_WORDS)) {
    if (!offered.includes(name) || !words.test(text)) continue;
    const mark = marks[name];
    if (mark && mark.status !== 'done')
      out.push({
        key: `clash-${name}`,
        kind: 'conflict',
        title: `${name}: the note and the checklist disagree`,
        line: `The note mentions it, but the task is marked ${mark.status === 'refused' ? 'refused' : 'not needed'}.`,
        go: 'visit',
      });
    else if (!mark && Object.keys(marks).length > 0)
      out.push({
        key: `unticked-${name}`,
        kind: 'conflict',
        title: `${name} is in the note but not ticked`,
        line: 'Tick it on the visit screen, or take it out of the note.',
        go: 'visit',
      });
  }
  if (has(text, /\b(fell|fall|slipped|bruise|injur|hit (his|her|their) head)/) && !visit.incident)
    out.push({
      key: 'incident',
      kind: 'conflict',
      title: 'A fall or injury is in the note',
      line: 'No incident is reported for this visit.',
      go: 'incident',
    });
  if (visit.incident && has(text, /\b(no changes|nothing to report|uneventful)/))
    out.push({
      key: 'quiet',
      kind: 'conflict',
      title: 'The note says nothing happened',
      line: `An incident (${visit.incident.type.toLowerCase()}) was reported on this visit.`,
    });
  return out;
}

/** Care tasks the caregiver mentioned out loud, so they can be ticked after a look. */
export function tasksHeard(visit: Visit, raw: string): string[] {
  const text = raw.toLowerCase();
  const offered = careTasks(visit.client, visit.line, visit.service);
  return offered.filter((t) => TASK_WORDS[t]?.test(text) && visit.tasks?.[t]?.status !== 'done');
}

// ── Voice ──────────────────────────────────────────────────────────────────────────────────────

/** Stand-ins for what a caregiver might say. The microphone is not connected in the demo. */
export const visitSpeech = (client: string) =>
  `helped ${first(client)} with a bath and getting dressed. made breakfast and ${first(client)} ate most of it and drank two cups of water. gave a reminder about the morning pills. ${first(client)} was fine today`;
export const incidentSpeech = (client: string) => {
  const who = client ? first(client) : 'The client';
  return `${who} slipped in the bathroom around two fifteen while getting out of the shower. There is a small bruise on the left knee. I helped ${client ? who : 'them'} to a chair, put an ice pack on it and called the nurse. The family was told. The nurse should check the knee tomorrow`;
};

export type HeardIncident = {
  client?: string;
  kind?: IncidentKind;
  serious?: Seriousness;
  where?: string;
  /** Minutes from midnight. */
  minutes?: number;
  what: string;
  injury?: string;
  did?: string;
  told: string[];
  next?: string;
  doer?: string;
  due?: string;
};

const KINDS: [IncidentKind, RegExp][] = [
  ['Fall', /\b(fell|fall|slipped|tripped)/],
  ['Medication error', /\b(wrong (pill|dose|medication)|missed (a )?dose|double dose)/],
  ['Hospital or ER visit', /\b(hospital|emergency room|\ber\b|ambulance)/],
  ['Skin sore', /\b(sore|pressure (area|ulcer)|skin (tear|break))/],
  ['Went missing', /\b(missing|wandered|could not find)/],
  ['Behavior', /\b(hit me|yell|aggress|threw)/],
  ['Property damage', /\b(broke|broken|damage)/],
  ['Injury', /\b(cut|burn|bruise|injur|bleed)/],
];
const NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
};
const PAST: Record<string, number> = { fifteen: 15, thirty: 30, 'forty five': 45, 'forty-five': 45 };

/** Sorts a spoken account of an incident into the fields of the report. */
export function hearIncident(raw: string, nowMinutes: number, clients: string[] = []): HeardIncident {
  const text = raw.toLowerCase();
  const all = sentences(raw);
  const pick = (words: RegExp) => all.find((s) => words.test(s.toLowerCase()));
  const out: HeardIncident = { what: '', told: [] };

  out.kind = KINDS.find(([, words]) => words.test(text))?.[0];
  if (/\b(911|ambulance|unconscious|not breathing|broken|bleeding a lot|hospital)/.test(text)) out.serious = 'serious';
  else if (/\b(bruise|cut|ice pack|first aid|nurse|sore|pain)/.test(text)) out.serious = 'moderate';
  else if (/\b(not hurt|no injury|nobody was hurt)/.test(text)) out.serious = 'minor';

  // A client named out loud, by first or full name.
  out.client = clients.find((c) => new RegExp(`\\b${first(c)}\\b`, 'i').test(raw));

  out.where = incidentPlaces.find((p) => text.includes(p.toLowerCase()));

  // "around two fifteen", "at 2:15"
  const digits = /\b(\d{1,2})[:.](\d{2})\b/.exec(text);
  const spoken = new RegExp(`\\b(${Object.keys(NUMBERS).join('|')})( (${Object.keys(PAST).join('|')}))?\\b`).exec(
    /\b(around|about|at) (.+)/.exec(text)?.[2] ?? '',
  );
  let hour: number | undefined;
  let past = 0;
  if (digits) {
    hour = Number(digits[1]);
    past = Number(digits[2]);
  } else if (spoken) {
    hour = NUMBERS[spoken[1]];
    past = spoken[3] ? PAST[spoken[3]] : 0;
  }
  if (hour !== undefined && hour <= 12) {
    // No "AM" or "PM" was said: take the latest such time that is not in the future.
    const am = (hour % 12) * 60 + past;
    out.minutes = am + 720 <= nowMinutes ? am + 720 : am;
  }

  const injury = pick(/\b(bruise|cut|burn|bleed|swell|pain|hurt|no injury|not hurt)/);
  const did = pick(/\b(i (helped|put|called|cleaned|gave|stayed|checked)|ice pack|first aid)/);
  const next = pick(/\b(should|needs? to|will (check|call|visit)|tomorrow)/);
  out.injury = injury?.replace(/^((she|he|they) (has|have)|there is) /i, '').replace(/\.$/, '');
  out.did = did?.replace(/\.$/, '');
  out.next = next && next !== did ? next.replace(/\.$/, '') : undefined;
  out.what =
    all.filter((s) => s !== injury && s !== did && s !== next && !/\bwas told\b/i.test(s)).join(' ') || raw.trim();

  if (
    /\b(daughter|son|wife|husband|mother|father|family|guardian)\b.*\b(told|called|knows)|\b(told|called)\b.*\b(daughter|son|family|guardian)/.test(
      text,
    )
  )
    out.told.push(toldChoices[0]);
  if (/\b(called|told) the nurse|nurse was told/.test(text)) out.told.push(toldChoices[1]);
  if (/\b(doctor)\b/.test(text)) out.told.push(toldChoices[2]);
  if (/\b(911|ambulance)\b/.test(text)) out.told.push(toldChoices[3]);

  if (out.next) {
    if (/\bnurse\b/.test(out.next.toLowerCase())) out.doer = 'Nurse';
    else if (/\bsupervisor\b/.test(out.next.toLowerCase())) out.doer = 'My supervisor';
    if (/\btomorrow\b/.test(out.next.toLowerCase())) out.due = 'Tomorrow';
    else if (/\btoday\b/.test(out.next.toLowerCase())) out.due = 'Today';
  }
  return out;
}

// ── Review ─────────────────────────────────────────────────────────────────────────────────────

/** draft: saved, not sent. submitted: waiting for the nurse. returned: sent back with feedback. */
export type NoteStatus = 'draft' | 'submitted' | 'returned' | 'approved';
export const noteStatusLabel: Record<NoteStatus, string> = {
  draft: 'Draft',
  submitted: 'Waiting for review',
  returned: 'Returned to you',
  approved: 'Approved',
};
export const noteStatusTone = { draft: 'grey', submitted: 'blue', returned: 'amber', approved: 'green' } as const;

/** One line of a note's audit trail: who did what, when, and the text as it was then. */
export type NoteEvent = { at: string; who: string; action: string; text?: string };
export type NoteRecord = {
  status: NoteStatus;
  /** What the supervising nurse wrote back. */
  feedback?: { from: string; text: string; at: string };
  /** Oldest first. */
  history: NoteEvent[];
};

/** The made-up nurse who reviews notes in the demo. She is the supervisor everywhere in the app. */
export const reviewer = 'Dana Whitfield, RN';
