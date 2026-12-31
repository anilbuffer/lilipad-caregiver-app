import { useNetworkState } from 'expo-network';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { reviewer, type NoteRecord } from '@/data/assistant';
import { caseManager, type IncidentReport } from '@/data/incident';

import {
  addDays,
  buildCredentials,
  buildOpenVisits,
  buildTimeOff,
  buildVisits,
  defaultAvailability,
  formatClock,
  formatShortDay,
  inService,
  sameDay,
  startOfDay,
  startOfWeek,
  type Availability,
  type Credential,
  type OpenVisit,
  type TimeOff,
  type Visit,
  type VisitConfirmation,
  type VisitPlace,
} from '@/data/mock';
import {
  assistantAnswer,
  cannedReply,
  firstMessages,
  type ChangeRequest,
  type ChatId,
  type ChatMessage,
  type Issue,
} from '@/data/chat';
import { caregivers, type Caregiver } from '@/data/roles';
import { blockOf, complianceItems, SUPERVISORY_EVERY_DAYS, type ComplianceItem, type Supervisory } from '@/compliance';
import { noteRule } from '@/data/careConfig';
import { extraMatches, openVisitOffered } from '@/data/scheduleRules';
import { officeStaff, type AddressAudit, type AddressOverride } from '@/data/confidential';
import { services, type ServiceLine } from '@/data/services';
import {
  buildCourses,
  buildDocs,
  buildPay,
  buildPayQueries,
  type Course,
  type PayQuery,
  type NotifyTopic,
  type PayStub,
  type WorkDoc,
} from '@/data/work';
import { restriction } from '@/visitRules';

type Store = {
  /** The service line of the signed-in caregiver. They only see visits of this line. */
  role: ServiceLine;
  /** The signed-in caregiver. */
  me: Caregiver;
  /** True when this caregiver's client directs their own care: there is no schedule to follow. */
  selfDirected: boolean;
  /** Demo only: signs in as the caregiver of another service line, with a fresh schedule. */
  setRole: (role: ServiceLine) => void;
  today: Date;
  visits: Visit[];
  todayVisits: Visit[];
  thisWeek: Visit[];
  nextWeek: Visit[];
  notesToWrite: Visit[];
  timesToFix: Visit[];
  nextVisit?: Visit;
  /** The next few visits after today. */
  upcoming: Visit[];
  /** The last few visits before today, newest first. */
  recent: Visit[];
  /** Open visits to show: everything except the ones this caregiver declined or hid. */
  openVisits: OpenVisit[];
  /** The caregiver agreed to be matched with clients new to them, for extra hours. They can change it any time. */
  extraHours: boolean;
  setExtraHours: (on: boolean) => void;
  /** Open visits with new clients that opting in would add. */
  extraMatchCount: number;
  /** Ids of open visits this caregiver has asked for. */
  requested: string[];
  /** Ids of requested open visits that are now this caregiver's: they are on the calendar. */
  assigned: string[];
  /** How many open visits are hidden. They can be shown again. */
  hiddenOpenVisits: number;
  /**
   * Asks for an open visit. Some are assigned straight away and join the calendar; the rest wait
   * for the agency to confirm.
   */
  requestOpenVisit: (id: string) => void;
  /** Says no to an open visit. It leaves the list for good. */
  declineOpenVisit: (id: string) => void;
  /** Takes an open visit off the list without answering it. */
  hideOpenVisit: (id: string) => void;
  showHiddenOpenVisits: () => void;
  /** Ids of office messages this caregiver has opened. */
  readMessages: string[];
  readMessage: (id: string) => void;
  /** Alerts and announcements the caregiver has confirmed reading, where the office asks for that. */
  acknowledged: string[];
  acknowledge: (id: string) => void;
  /** The caregiver's certificates and evaluations, with anything they sent in to renew. */
  credentials: Credential[];
  /** The out-of-date credential that stops this caregiver from working, if there is one. */
  restricted?: Credential;
  /** Demo only: makes the CPR certificate out of date, to show the restricted state. */
  expiredDemo: boolean;
  setExpiredDemo: (on: boolean) => void;
  /** Sends a new certificate to the agency. Demo only: it is approved by itself after a moment. */
  sendCertificate: (id: string, fileName: string) => void;
  /** True once the caregiver has seen (or closed) the training reminder shown after signing in. */
  trainingReminded: boolean;
  setTrainingReminded: (seen: boolean) => void;
  /** Courses the agency assigned, and how many lessons of each are done. */
  courses: Course[];
  lessonsDone: Record<string, number>;
  finishLesson: (courseId: string) => void;
  /** Everything that needs the caregiver to stay allowed to work, blocks first. */
  compliance: ComplianceItem[];
  /** What stops clocking in and open visits, if anything does. */
  serviceBlock?: ComplianceItem;
  /** What stops submitting care notes and logs, if anything does. */
  chartingBlock?: ComplianceItem;
  /** The supervising nurse's quarterly visit, and the time the caregiver asked for. */
  supervisory: Supervisory;
  requestSupervisory: (slot: string, day?: Date) => void;
  /** Demo only: shows an overdue course, or a supervisory visit that is late or far too late. */
  complianceDemo: { course: boolean; supervisory: 'soon' | 'late' | 'stopped' };
  setComplianceDemo: (next: { course: boolean; supervisory: 'soon' | 'late' | 'stopped' }) => void;
  /** In-service hours this year, with the courses finished in the app counted in. */
  trainingHours: number;
  /** Pay periods, newest first. The first one is still open. */
  pay: PayStub[];
  /** Questions raised with payroll, newest first: pay discrepancies and hours corrections. */
  payQueries: PayQuery[];
  askPayroll: (ask: Omit<PayQuery, 'id' | 'status' | 'sentOn'>) => PayQuery;
  /** Where each visit note is with the supervising nurse, and its audit trail, by visit id. */
  noteRecords: Record<string, NoteRecord>;
  /** Keeps the note without sending it. */
  saveDraft: (id: string, text: string) => void;
  /** Sends the note to the supervising nurse. A returned note is sent again the same way. */
  submitNote: (id: string, text: string) => void;
  /** The caregiver's papers with the agency, with anything signed here marked signed. */
  documents: WorkDoc[];
  signDocument: (id: string) => void;
  /** When the caregiver first opened each document, for the office's receipt report. */
  docOpened: Record<string, string>;
  openDocument: (id: string) => void;
  /** Uploads the paper the agency asked for. It then counts as submitted. */
  submitDocument: (id: string, fileName: string) => void;
  /** Names of files the caregiver sent to the agency. */
  sentDocuments: string[];
  sendDocument: (name: string) => void;
  /** Every chat, by who it is with: the office, the supervisor, the assistant. */
  chats: Record<ChatId, ChatMessage[]>;
  /** Chats with an answer the caregiver has not opened yet. */
  unreadChats: ChatId[];
  /** Sends a message. Demo only: a scripted answer comes back after a moment. */
  sendChat: (to: ChatId, text: string) => void;
  openChat: (id: ChatId) => void;
  issues: Issue[];
  /** Incident reports the caregiver has sent. Each is locked once sent. */
  incidents: IncidentReport[];
  /** Sends a report to the office for review. It does not go to anyone outside the agency. */
  reportIncident: (report: Omit<IncidentReport, 'id' | 'sentAt' | 'status' | 'history'>) => IncidentReport;
  /**
   * Office staff only (demo): approves the report, which submits it and emails the case manager,
   * or sends it back to the caregiver with a note. Nothing is ever sent without this step.
   */
  reviewIncident: (id: string, decision: 'approve' | 'return', by: string, note?: string) => void;
  /** The caregiver adds what the office asked for, and the report goes back for review. */
  resubmitIncident: (id: string, text: string) => void;
  reportIssue: (issue: Omit<Issue, 'id' | 'sentAt'>) => void;
  changeRequests: ChangeRequest[];
  askChange: (ask: Omit<ChangeRequest, 'id' | 'sentAt'>) => void;
  /** The caregiver's own phone number and home address, which they may change. */
  contact: { phone: string; address: string };
  saveContact: (next: { phone: string; address: string }) => void;
  /** A photo the caregiver picked for their profile, kept on this phone. */
  photo?: string;
  setPhoto: (uri: string) => void;
  /** Notification kinds the caregiver switched off. */
  mutedTopics: NotifyTopic[];
  toggleTopic: (topic: NotifyTopic) => void;
  /** How critical alerts reach the caregiver besides the app itself. */
  notify: { push: boolean; sms: boolean };
  setNotify: (next: { push: boolean; sms: boolean }) => void;
  /** The parts of each weekday the caregiver can work, Monday first. */
  availability: Availability;
  saveAvailability: (next: Availability) => void;
  /** How many hours a week the caregiver would like, as one of the set choices. */
  hourWish: string;
  setHourWish: (next: string) => void;
  timeOff: TimeOff[];
  askTimeOff: (ask: Omit<TimeOff, 'id' | 'status'>) => void;
  cancelTimeOff: (id: string) => void;
  /** False while the phone has no connection. */
  online: boolean;
  /** True for a moment after the connection comes back, while waiting changes are sent. */
  syncing: boolean;
  /** Visits changed while offline that have not been sent yet. */
  pendingSync: Visit[];
  /** Visits that are started but not finished: clocked in, not clocked out. */
  drafts: Visit[];
  clockIn: (id: string) => string;
  /**
   * Closes the visit, with who confirmed it (or why nobody could) and where the phone was: a
   * location reading, or the reason there is none.
   */
  clockOut: (
    id: string,
    confirmation: Omit<VisitConfirmation, 'at'>,
    where?: { place?: VisitPlace; noPlace?: string },
  ) => string;
  /**
   * Adds a visit that was not on the schedule, starting now, and tells the agency. Returns its id.
   */
  startUnscheduled: (
    from: Pick<Visit, 'client' | 'service' | 'line' | 'waiver' | 'address' | 'phone'>,
    minutes: number,
    reason: string,
    note?: string,
    /** A self-directed visit is an ordinary one: it is not marked unscheduled or sent for approval. */
    plain?: boolean,
  ) => string;
  /** Saves what the caregiver entered for a visit: ADLs, note, breaks, miles and so on. */
  updateVisit: (id: string, change: Partial<Visit>) => void;
  saveNote: (id: string) => void;
  /** The right clock-out time, and the clock-in time too when that was never recorded. */
  sendCorrection: (id: string, clockOut: string, clockIn?: string) => void;
  /** For clients with a confidential address: whether the state record uses the substitute address. */
  addressOverrides: Record<string, AddressOverride>;
  /** Every look at, and every change around, a confidential address. Newest first; never edited. */
  addressAudit: AddressAudit[];
  logAddress: (entry: Omit<AddressAudit, 'id' | 'at'>) => void;
  /** Office staff only (demo): switches the substitute address on or off, with who approved and why. */
  setAddressOverride: (
    client: string,
    on: boolean,
    by: { who: string; role: string; approver: string; reason: string },
  ) => void;
};

const stamp = (d: Date) => `${formatShortDay(d)} · ${formatClock(d)}`;

/**
 * Demo only: gives two finished visits a note that has already been through review, so the notes
 * screens show a returned note with the nurse's feedback and an approved one with its history.
 */
function seedNotes(visits: Visit[]): { visits: Visit[]; records: Record<string, NoteRecord> } {
  const today = startOfDay(new Date());
  const done = visits.filter(
    (v) =>
      v.day < today &&
      !v.needsNote &&
      !!noteRule(v.client, v.line) &&
      (v.status === 'evv_verified' || v.status === 'logged'),
  );
  const [returned, approved] = [done[done.length - 1], done[done.length - 2]];
  const records: Record<string, NoteRecord> = {};
  const notes: Record<string, string> = {};
  const first = (v: Visit) => v.client.split(' ')[0];
  if (returned) {
    const day = formatShortDay(returned.day);
    notes[returned.id] =
      `Care given: Helped ${first(returned)} with the morning routine.\nMeals and fluids: ${first(returned)} ate lunch.\nMood: ${first(returned)} was in a good mood.`;
    records[returned.id] = {
      status: 'returned',
      feedback: {
        from: reviewer,
        text: `Please add how much of the lunch ${first(returned)} ate, and say which parts of the morning routine you helped with.`,
        at: `${formatShortDay(addDays(returned.day, 1))} · 9:12 AM`,
      },
      history: [
        {
          at: `${day} · 4:02 PM`,
          who: 'You',
          action: 'Saved a draft',
          text: `Helped ${first(returned)} with the morning routine.`,
        },
        { at: `${day} · 4:10 PM`, who: 'You', action: 'Submitted for review', text: notes[returned.id] },
        {
          at: `${formatShortDay(addDays(returned.day, 1))} · 9:12 AM`,
          who: reviewer,
          action: 'Returned with feedback',
        },
      ],
    };
  }
  if (approved) {
    const day = formatShortDay(approved.day);
    notes[approved.id] =
      `Care given: Helped ${first(approved)} with a shower and getting dressed, using the gait belt for each transfer.\nMeals and fluids: ${first(approved)} ate about three quarters of breakfast and drank two cups of water.\nMood: ${first(approved)} was alert and talkative.\nFollow-up: None needed.`;
    records[approved.id] = {
      status: 'approved',
      feedback: {
        from: reviewer,
        text: 'Clear and complete. Thank you.',
        at: `${formatShortDay(addDays(approved.day, 1))} · 8:40 AM`,
      },
      history: [
        { at: `${day} · 12:06 PM`, who: 'You', action: 'Submitted for review', text: notes[approved.id] },
        { at: `${formatShortDay(addDays(approved.day, 1))} · 8:40 AM`, who: reviewer, action: 'Reviewed and approved' },
      ],
    };
  }
  return { visits: visits.map((v) => (notes[v.id] ? { ...v, note: notes[v.id] } : v)), records };
}

const Ctx = createContext<Store | null>(null);

/** In-memory demo state: it resets when the app restarts. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [today] = useState(() => startOfDay(new Date()));
  const [role, setRoleNow] = useState<ServiceLine>('CFC');
  const [seed] = useState(() => seedNotes(buildVisits(today)));
  const [visits, setVisits] = useState(seed.visits);
  const [noteRecords, setNoteRecords] = useState(seed.records);

  // Unknown counts as online, so the app does not flash "offline" while the phone is still answering.
  const online = useNetworkState().isConnected !== false;

  // A change made while offline marks the visit as waiting to be sent.
  const patch = useCallback(
    (id: string, change: Partial<Visit>) => {
      setVisits((list) =>
        list.map((v) => (v.id === id ? { ...v, ...change, ...(online ? null : { pendingSync: true }) } : v)),
      );
    },
    [online],
  );

  // Back online: after a moment, the waiting visits count as sent. Demo only: there is no server yet.
  const waiting = visits.some((v) => v.pendingSync);
  useEffect(() => {
    if (!online || !waiting) return;
    const timer = setTimeout(
      () => setVisits((list) => list.map((v) => (v.pendingSync ? { ...v, pendingSync: false } : v))),
      2500,
    );
    return () => clearTimeout(timer);
  }, [online, waiting]);

  const [allOpen, setAllOpen] = useState(() => buildOpenVisits(today));
  const [requested, setRequested] = useState<string[]>([]);
  const [assigned, setAssigned] = useState<string[]>([]);
  const [declined, setDeclined] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);

  const [expiredDemo, setExpiredDemo] = useState(false);
  const [certificates, setCertificates] = useState<Record<string, { name: string; approved: boolean }>>({});
  const credentials = useMemo(
    () =>
      buildCredentials(today, role).map((c): Credential => {
        const sent = certificates[c.id];
        if (sent?.approved) {
          return {
            ...c,
            detail: `Renewed. Expires ${formatShortDay(today)}, ${today.getFullYear() + 1}`,
            status: 'Valid',
            tone: 'green',
          };
        }
        const now: Credential =
          expiredDemo && c.id === 'cpr'
            ? {
                ...c,
                detail: `Expired ${formatShortDay(addDays(today, -3))}`,
                status: 'Expired',
                tone: 'red',
                expired: true,
              }
            : c;
        return sent ? { ...now, status: 'In review', tone: 'blue', sent: sent.name } : now;
      }),
    [today, role, expiredDemo, certificates],
  );
  const sendCertificate = useCallback(
    (id: string, name: string) => setCertificates((all) => ({ ...all, [id]: { name, approved: false } })),
    [],
  );
  // Demo only: there is no agency to check a certificate, so it counts as approved after a moment.
  const inReview = Object.values(certificates).some((c) => !c.approved);
  useEffect(() => {
    if (!inReview) return;
    const timer = setTimeout(
      () =>
        setCertificates((all) =>
          Object.fromEntries(Object.entries(all).map(([id, c]) => [id, { ...c, approved: true }])),
        ),
      6000,
    );
    return () => clearTimeout(timer);
  }, [inReview]);

  const [trainingReminded, setTrainingReminded] = useState(false);
  const [complianceDemo, setComplianceDemo] = useState<Store['complianceDemo']>({ course: false, supervisory: 'soon' });
  const courses = useMemo(() => buildCourses(today, complianceDemo.course), [today, complianceDemo.course]);
  const [lessonsDone, setLessonsDone] = useState<Record<string, number>>({ infection: 2 });
  const finishLesson = useCallback(
    (id: string) =>
      setLessonsDone((all) => {
        const total = courses.find((c) => c.id === id)?.lessons.length ?? 0;
        return { ...all, [id]: Math.min(total, (all[id] ?? 0) + 1) };
      }),
    [courses],
  );
  const trainingHours = Math.min(
    inService.required,
    inService.done + courses.reduce((sum, c) => sum + ((lessonsDone[c.id] ?? 0) >= c.lessons.length ? c.hours : 0), 0),
  );

  // The quarterly supervisory visit. Demo: due in nine days, or already late.
  const [supervisoryAsk, setSupervisoryAsk] = useState<Supervisory['request']>();
  const supervisory = useMemo<Supervisory>(() => {
    const due = addDays(
      today,
      complianceDemo.supervisory === 'soon' ? 9 : complianceDemo.supervisory === 'late' ? -6 : -40,
    );
    return { last: addDays(due, -SUPERVISORY_EVERY_DAYS), due, nurse: reviewer, request: supervisoryAsk };
  }, [today, complianceDemo.supervisory, supervisoryAsk]);
  const requestSupervisory = useCallback(
    (slot: string, day?: Date) => setSupervisoryAsk({ slot, day, sentAt: stamp(new Date()) }),
    [],
  );
  // A course being taken again still counts from its earlier completion until the retake is done.
  const compliance = useMemo(
    () => complianceItems({ today, credentials, courses, lessonsDone, supervisory }),
    [today, credentials, courses, lessonsDone, supervisory],
  );
  const serviceBlock = blockOf(compliance, 'services');
  const chartingBlock = blockOf(compliance, 'charting');

  const pay = useMemo(() => buildPay(today, role), [today, role]);
  const [payQueries, setPayQueries] = useState<PayQuery[]>(() => buildPayQueries(today, buildPay(today, 'CFC')));
  const payCount = useRef(0);
  const askPayroll = useCallback(
    (ask: Omit<PayQuery, 'id' | 'status' | 'sentOn'>) => {
      payCount.current += 1;
      const made: PayQuery = {
        ...ask,
        id: `PQ-${3107 + payCount.current}`,
        status: 'sent',
        sentOn: formatShortDay(today),
      };
      setPayQueries((list) => [made, ...list]);
      return made;
    },
    [today],
  );
  // Demo only: nobody is in the payroll office, so a new question moves to "in review" by itself.
  const justSent = payQueries.some((q) => q.status === 'sent');
  useEffect(() => {
    if (!justSent) return;
    const timer = setTimeout(
      () => setPayQueries((list) => list.map((q) => (q.status === 'sent' ? { ...q, status: 'review' } : q))),
      5000,
    );
    return () => clearTimeout(timer);
  }, [justSent]);
  const [signed, setSigned] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<Record<string, string>>({});
  const documents = useMemo(
    () =>
      buildDocs(today).map((d): WorkDoc =>
        signed.includes(d.id)
          ? { ...d, status: 'signed', date: today }
          : submitted[d.id]
            ? { ...d, status: 'submitted', date: today, file: submitted[d.id] }
            : d,
      ),
    [today, signed, submitted],
  );
  const submitDocument = useCallback((id: string, name: string) => setSubmitted((all) => ({ ...all, [id]: name })), []);
  const signDocument = useCallback((id: string) => setSigned((list) => [...list, id]), []);
  const [docOpened, setDocOpened] = useState<Record<string, string>>({});
  const openDocument = useCallback(
    (id: string) => setDocOpened((all) => (all[id] ? all : { ...all, [id]: stamp(new Date()) })),
    [],
  );
  const [sentDocuments, setSentDocuments] = useState<string[]>([]);
  const sendDocument = useCallback((name: string) => setSentDocuments((list) => [name, ...list]), []);

  const [chats, setChats] = useState<Record<ChatId, ChatMessage[]>>(firstMessages);
  const [unreadChats, setUnreadChats] = useState<ChatId[]>(['supervisor']);
  const openChat = useCallback((id: ChatId) => setUnreadChats((list) => list.filter((c) => c !== id)), []);
  const sendChat = useCallback(
    (to: ChatId, text: string) => {
      const add = (mine: boolean, body: string, source?: string) =>
        setChats((all) => ({
          ...all,
          [to]: [
            ...all[to],
            {
              id: `${to}-${Date.now()}-${mine ? 'me' : 'them'}`,
              mine,
              text: body,
              at: formatClock(new Date()),
              source,
            },
          ],
        }));
      add(true, text);
      // Demo only: nobody is on the other end, so a scripted answer arrives after a moment.
      setTimeout(
        () => {
          const answer =
            to === 'assistant' ? assistantAnswer(text, role) : { text: cannedReply[to], source: undefined };
          add(false, answer.text, answer.source);
        },
        to === 'assistant' ? 700 : 1600,
      );
    },
    [role],
  );
  const [issues, setIssues] = useState<Issue[]>([]);
  const reportIssue = useCallback(
    (issue: Omit<Issue, 'id' | 'sentAt'>) =>
      setIssues((list) => [{ ...issue, id: `ISS-${1042 + list.length}`, sentAt: formatClock(new Date()) }, ...list]),
    [],
  );
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const incidentCount = useRef(0);
  const reportIncident = useCallback<Store['reportIncident']>((report) => {
    incidentCount.current += 1;
    const at = new Date();
    const made: IncidentReport = {
      ...report,
      id: `INC-${2050 + incidentCount.current}`,
      sentAt: formatClock(at),
      status: 'office_review',
      history: [{ at: stamp(at), who: report.by, action: 'Submitted to the office for review' }],
    };
    setIncidents((list) => [made, ...list]);
    return made;
  }, []);
  const reviewIncident = useCallback<Store['reviewIncident']>((id, decision, by, note) => {
    const at = stamp(new Date());
    setIncidents((list) =>
      list.map((r) => {
        if (r.id !== id || r.status !== 'office_review') return r;
        if (decision === 'return') {
          return {
            ...r,
            status: 'returned' as const,
            review: { by, at, note },
            history: [...r.history, { at, who: by, action: 'Sent back for more information', note }],
          };
        }
        // No case manager on file: the report is reviewed and filed, and nothing is sent outside.
        if (!r.toCaseManager) {
          return {
            ...r,
            status: 'closed' as const,
            review: { by, at, note },
            history: [...r.history, { at, who: by, action: 'Reviewed and filed. No outside notice needed' }],
          };
        }
        // The email says a report is waiting, and nothing about the person's health.
        const email = {
          to: caseManager.email,
          subject: `Incident notification ${r.id}: action needed`,
          body: `A new incident report (${r.id}) about a person on your caseload was discovered on ${r.discovered}. Sign in to the secure LiliPad OS portal to read it. No health details are included in this email.`,
          sentAt: at,
        };
        return {
          ...r,
          status: 'sent' as const,
          review: { by, at, note },
          email,
          history: [
            ...r.history,
            { at, who: by, action: 'Approved and submitted' },
            { at, who: 'LiliPad OS', action: `Notification email sent to ${caseManager.name}`, note: email.to },
          ],
        };
      }),
    );
  }, []);
  const resubmitIncident = useCallback<Store['resubmitIncident']>((id, text) => {
    const at = stamp(new Date());
    setIncidents((list) =>
      list.map((r) =>
        r.id === id && r.status === 'returned'
          ? {
              ...r,
              status: 'office_review' as const,
              addendum: [r.addendum, text].filter(Boolean).join('\n'),
              history: [...r.history, { at, who: r.by, action: 'Added information and sent again', note: text }],
            }
          : r,
      ),
    );
  }, []);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const askChange = useCallback(
    (ask: Omit<ChangeRequest, 'id' | 'sentAt'>) =>
      setChangeRequests((list) => [{ ...ask, id: `chg-${Date.now()}`, sentAt: formatClock(new Date()) }, ...list]),
    [],
  );
  const [notify, setNotify] = useState({ push: true, sms: true });
  const [contact, saveContact] = useState({
    phone: '(406) 555-0171',
    address: '26 Pinecrest Road, Missoula, MT 59801',
  });
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [mutedTopics, setMutedTopics] = useState<NotifyTopic[]>([]);
  const toggleTopic = useCallback(
    (topic: NotifyTopic) =>
      setMutedTopics((list) => (list.includes(topic) ? list.filter((t) => t !== topic) : [...list, topic])),
    [],
  );

  const [availability, saveAvailability] = useState<Availability>(defaultAvailability);
  const [hourWish, setHourWish] = useState('30 to 40');
  const [timeOff, setTimeOff] = useState<TimeOff[]>(() => buildTimeOff(today));
  const askTimeOff = useCallback(
    (ask: Omit<TimeOff, 'id' | 'status'>) =>
      setTimeOff((list) => [{ ...ask, id: `off-${Date.now()}`, status: 'pending' }, ...list]),
    [],
  );
  const cancelTimeOff = useCallback((id: string) => setTimeOff((list) => list.filter((t) => t.id !== id)), []);

  const [readMessages, setReadMessages] = useState<string[]>([]);
  const readMessage = useCallback(
    (id: string) => setReadMessages((list) => (list.includes(id) ? list : [...list, id])),
    [],
  );

  const [acknowledged, setAcknowledged] = useState<string[]>([]);
  const acknowledge = useCallback(
    (id: string) => setAcknowledged((list) => (list.includes(id) ? list : [...list, id])),
    [],
  );

  // Another role is another person: their own visits, their own open visits, nothing carried over.
  const setRole = useCallback(
    (next: ServiceLine) => {
      setRoleNow(next);
      // A self-directed client sets no schedule: only what was already worked is kept.
      const built = buildVisits(today, new Date(), next);
      const fresh = seedNotes(services[next].selfDirected ? built.filter((v) => v.status !== 'scheduled') : built);
      setVisits(fresh.visits);
      setNoteRecords(fresh.records);
      setPayQueries(buildPayQueries(today, buildPay(today, next)));
      setIncidents([]);
      setReadMessages([]);
      setAcknowledged([]);
      setAllOpen(buildOpenVisits(today, next));
      setRequested([]);
      setAssigned([]);
      setDeclined([]);
      setHidden([]);
      setExpiredDemo(false);
      setComplianceDemo({ course: false, supervisory: 'soon' });
      setSupervisoryAsk(undefined);
      setCertificates({});
      setLessonsDone({ infection: 2 });
      setTrainingReminded(false);
      setSigned([]);
      setDocOpened({});
      setSubmitted({});
      setSentDocuments([]);
      setChats(firstMessages);
      setUnreadChats(['supervisor']);
      setIssues([]);
      setChangeRequests([]);
      saveAvailability(defaultAvailability());
      setTimeOff(buildTimeOff(today));
    },
    [today],
  );

  const requestOpenVisit = useCallback(
    (id: string) => {
      const open = allOpen.find((o) => o.id === id);
      if (!open || requested.includes(id)) return;
      setRequested((list) => [...list, id]);
      if (!open.auto) return;
      // Assigned straight away: the open visit becomes a scheduled visit, in date order.
      setAssigned((list) => [...list, id]);
      setVisits((list) =>
        [
          ...list,
          {
            id: open.id,
            client: open.client,
            service: open.service,
            line: open.line,
            day: open.day,
            start: open.start,
            end: open.end,
            address: open.address,
            status: 'scheduled' as const,
            needsNote: false,
          },
        ].sort((a, b) => a.day.getTime() - b.day.getTime() || a.start - b.start),
      );
    },
    [allOpen, requested],
  );
  const declineOpenVisit = useCallback((id: string) => setDeclined((list) => [...list, id]), []);
  const hideOpenVisit = useCallback((id: string) => setHidden((list) => [...list, id]), []);
  const showHiddenOpenVisits = useCallback(() => setHidden([]), []);
  // Off until the caregiver chooses it: being matched with a new client is their decision.
  const [extraHours, setExtraHours] = useState(false);
  const extraMatchCount = useMemo(() => extraMatches(allOpen), [allOpen]);
  // Only what the office offers this caregiver: the client's switch, the administrator's list,
  // and, for clients new to them, their own opt-in.
  const openVisits = useMemo(
    () =>
      allOpen.filter(
        (o) =>
          !declined.includes(o.id) &&
          !hidden.includes(o.id) &&
          // A visit already accepted stays, even if the caregiver opts out afterwards.
          (requested.includes(o.id) || openVisitOffered(o, extraHours)),
      ),
    [allOpen, declined, hidden, requested, extraHours],
  );

  const clockIn = useCallback(
    (id: string) => {
      const at = formatClock(new Date());
      patch(id, { status: 'in_progress', clockIn: at });
      return at;
    },
    [patch],
  );

  const clockOut = useCallback<Store['clockOut']>(
    (id, confirmation, where) => {
      const at = formatClock(new Date());
      patch(id, {
        status: 'evv_verified',
        clockOut: at,
        confirmation: { ...confirmation, at },
        clockOutPlace: where?.place,
        clockOutNoPlace: where?.place ? undefined : (where?.noPlace ?? 'Location was not read'),
      });
      return at;
    },
    [patch],
  );

  const startUnscheduled = useCallback<Store['startUnscheduled']>(
    (from, minutes, reason, note, plain) => {
      const at = new Date();
      const start = at.getHours() * 60 + at.getMinutes();
      const id = `extra-${at.getTime()}`;
      setVisits((list) =>
        [
          ...list,
          {
            ...from,
            id,
            day: today,
            start,
            end: Math.min(start + minutes, 24 * 60 - 1),
            status: 'scheduled' as const,
            needsNote: !!noteRule(from.client, from.line),
            ...(plain
              ? null
              : { unscheduled: { reason, note, approval: 'pending' as const, sentAt: formatClock(at) } }),
          },
        ].sort((a, b) => a.day.getTime() - b.day.getTime() || a.start - b.start),
      );
      return id;
    },
    [today],
  );

  const saveNote = useCallback((id: string) => patch(id, { needsNote: false }), [patch]);

  const logNote = useCallback(
    (id: string, status: NoteRecord['status'], action: string, text: string) =>
      setNoteRecords((all) => ({
        ...all,
        [id]: {
          ...all[id],
          status,
          history: [...(all[id]?.history ?? []), { at: stamp(new Date()), who: 'You', action, text }],
        },
      })),
    [],
  );
  const saveDraft = useCallback(
    (id: string, text: string) => {
      patch(id, { note: text });
      // A returned note stays returned until it is sent again.
      logNote(id, noteRecords[id]?.status === 'returned' ? 'returned' : 'draft', 'Saved a draft', text);
    },
    [patch, logNote, noteRecords],
  );
  const submitNote = useCallback(
    (id: string, text: string) => {
      const again = (noteRecords[id]?.history ?? []).some(
        (e) => e.action.startsWith('Submitted') || e.action.startsWith('Resubmitted'),
      );
      patch(id, { note: text, needsNote: false });
      logNote(id, 'submitted', again ? 'Resubmitted after changes' : 'Submitted for review', text);
    },
    [patch, logNote, noteRecords],
  );
  // Demo only: no nurse is on the other end, so a submitted note is approved after a moment.
  const inNoteReview = Object.entries(noteRecords).find(([, r]) => r.status === 'submitted')?.[0];
  useEffect(() => {
    if (!inNoteReview) return;
    const timer = setTimeout(
      () =>
        setNoteRecords((all) => {
          const r = all[inNoteReview];
          if (!r || r.status !== 'submitted') return all;
          const at = stamp(new Date());
          return {
            ...all,
            [inNoteReview]: {
              status: 'approved',
              feedback: { from: reviewer, text: 'Clear and complete. Thank you.', at },
              history: [...r.history, { at, who: reviewer, action: 'Reviewed and approved' }],
            },
          };
        }),
      8000,
    );
    return () => clearTimeout(timer);
  }, [inNoteReview]);

  // Address confidentiality. Demo: the override for the one enrolled client is already on, as
  // compliance would have set it when the client joined the program.
  const [addressOverrides, setAddressOverrides] = useState<Record<string, AddressOverride>>(() => ({
    'Walter Brooks': {
      on: true,
      by: officeStaff.compliance,
      approver: officeStaff.admin,
      reason: 'Enrolled in the address confidentiality program',
      at: `${formatShortDay(addDays(today, -30))} · 10:14 AM`,
    },
  }));
  const [addressAudit, setAddressAudit] = useState<AddressAudit[]>(() => [
    {
      id: 'seed',
      at: `${formatShortDay(addDays(today, -30))} · 10:14 AM`,
      who: officeStaff.compliance,
      role: 'Compliance officer',
      client: 'Walter Brooks',
      action: 'override_on',
      detail: `Enrolled in the address confidentiality program. Approved by ${officeStaff.admin}.`,
    },
  ]);
  const logAddress = useCallback<Store['logAddress']>(
    (entry) =>
      setAddressAudit((list) => [{ ...entry, id: `a${list.length}-${Date.now()}`, at: stamp(new Date()) }, ...list]),
    [],
  );
  const setAddressOverride = useCallback<Store['setAddressOverride']>(
    (client, on, by) => {
      setAddressOverrides((all) => ({
        ...all,
        [client]: { on, by: by.who, approver: by.approver, reason: by.reason, at: stamp(new Date()) },
      }));
      logAddress({
        who: by.who,
        role: by.role,
        client,
        action: on ? 'override_on' : 'override_off',
        detail: `${by.reason}. Approved by ${by.approver}.`,
      });
    },
    [logAddress],
  );

  const sendCorrection = useCallback(
    (id: string, clockOut: string, clockIn?: string) =>
      patch(id, { status: 'correction_pending', clockOut, ...(clockIn ? { clockIn } : null) }),
    [patch],
  );

  const value = useMemo<Store>(() => {
    const monday = startOfWeek(today);
    const nextMonday = addDays(monday, 7);
    const end = addDays(monday, 14);
    return {
      role,
      me: caregivers[role],
      selfDirected: !!services[role].selfDirected,
      setRole,
      today,
      visits,
      todayVisits: visits.filter((v) => sameDay(v.day, today)),
      thisWeek: visits.filter((v) => v.day >= monday && v.day < nextMonday),
      nextWeek: visits.filter((v) => v.day >= nextMonday && v.day < end),
      notesToWrite: visits.filter((v) => v.needsNote),
      timesToFix: visits.filter((v) => v.status === 'missing_clock_out' || v.status === 'no_clock_in'),
      nextVisit: visits.find((v) => v.day > today && v.status === 'scheduled'),
      upcoming: visits.filter((v) => v.day > today && v.status === 'scheduled').slice(0, 3),
      recent: visits
        .filter((v) => v.day < today)
        .slice(-3)
        .reverse(),
      openVisits,
      extraHours,
      setExtraHours,
      extraMatchCount,
      requested,
      assigned,
      hiddenOpenVisits: hidden.length,
      requestOpenVisit,
      declineOpenVisit,
      hideOpenVisit,
      showHiddenOpenVisits,
      readMessages,
      readMessage,
      acknowledged,
      acknowledge,
      credentials,
      restricted: restriction(credentials),
      expiredDemo,
      setExpiredDemo,
      sendCertificate,
      trainingReminded,
      setTrainingReminded,
      courses,
      lessonsDone,
      finishLesson,
      compliance,
      serviceBlock,
      chartingBlock,
      supervisory,
      requestSupervisory,
      complianceDemo,
      setComplianceDemo,
      trainingHours,
      pay,
      payQueries,
      askPayroll,
      noteRecords,
      saveDraft,
      submitNote,
      documents,
      signDocument,
      docOpened,
      openDocument,
      submitDocument,
      sentDocuments,
      sendDocument,
      chats,
      unreadChats,
      sendChat,
      openChat,
      issues,
      reportIssue,
      incidents,
      reportIncident,
      reviewIncident,
      resubmitIncident,
      changeRequests,
      askChange,
      notify,
      setNotify,
      contact,
      saveContact,
      photo,
      setPhoto,
      mutedTopics,
      toggleTopic,
      availability,
      saveAvailability,
      hourWish,
      setHourWish,
      timeOff,
      askTimeOff,
      cancelTimeOff,
      online,
      syncing: online && waiting,
      pendingSync: visits.filter((v) => v.pendingSync),
      drafts: visits.filter((v) => v.clockIn && !v.clockOut && v.status === 'in_progress'),
      clockIn,
      clockOut,
      startUnscheduled,
      updateVisit: patch,
      saveNote,
      sendCorrection,
      addressOverrides,
      addressAudit,
      logAddress,
      setAddressOverride,
    };
  }, [
    role,
    setRole,
    today,
    visits,
    openVisits,
    extraHours,
    extraMatchCount,
    requested,
    assigned,
    hidden.length,
    requestOpenVisit,
    declineOpenVisit,
    hideOpenVisit,
    showHiddenOpenVisits,
    readMessages,
    readMessage,
    acknowledged,
    acknowledge,
    credentials,
    expiredDemo,
    sendCertificate,
    trainingReminded,
    courses,
    lessonsDone,
    finishLesson,
    compliance,
    serviceBlock,
    chartingBlock,
    supervisory,
    requestSupervisory,
    complianceDemo,
    trainingHours,
    pay,
    payQueries,
    askPayroll,
    noteRecords,
    saveDraft,
    submitNote,
    documents,
    signDocument,
    docOpened,
    openDocument,
    submitDocument,
    sentDocuments,
    sendDocument,
    chats,
    unreadChats,
    sendChat,
    openChat,
    issues,
    reportIssue,
    incidents,
    reportIncident,
    reviewIncident,
    resubmitIncident,
    changeRequests,
    askChange,
    notify,
    contact,
    photo,
    mutedTopics,
    toggleTopic,
    availability,
    hourWish,
    timeOff,
    askTimeOff,
    cancelTimeOff,
    online,
    waiting,
    clockIn,
    clockOut,
    startUnscheduled,
    patch,
    saveNote,
    sendCorrection,
    addressOverrides,
    addressAudit,
    logAddress,
    setAddressOverride,
  ]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const store = useContext(Ctx);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
