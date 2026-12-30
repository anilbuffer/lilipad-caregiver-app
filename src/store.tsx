import { useNetworkState } from 'expo-network';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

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
import type { ServiceLine } from '@/data/services';
import {
  buildCourses,
  buildDocs,
  buildPay,
  type Course,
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
  /** The caregiver's certificates and evaluations, with anything they sent in to renew. */
  credentials: Credential[];
  /** The out-of-date credential that stops this caregiver from working, if there is one. */
  restricted?: Credential;
  /** Demo only: makes the CPR certificate out of date, to show the restricted state. */
  expiredDemo: boolean;
  setExpiredDemo: (on: boolean) => void;
  /** Sends a new certificate to the agency. Demo only: it is approved by itself after a moment. */
  sendCertificate: (id: string, fileName: string) => void;
  /** Courses the agency assigned, and how many lessons of each are done. */
  courses: Course[];
  lessonsDone: Record<string, number>;
  finishLesson: (courseId: string) => void;
  /** In-service hours this year, with the courses finished in the app counted in. */
  trainingHours: number;
  /** Pay periods, newest first. The first one is still open. */
  pay: PayStub[];
  /** The caregiver's papers with the agency, with anything signed here marked signed. */
  documents: WorkDoc[];
  signDocument: (id: string) => void;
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
  clockOut: (id: string) => string;
  /**
   * Adds a visit that was not on the schedule, starting now, and tells the agency. Returns its id.
   */
  startUnscheduled: (
    from: Pick<Visit, 'client' | 'service' | 'line' | 'waiver' | 'address' | 'phone'>,
    minutes: number,
    reason: string,
    note?: string,
  ) => string;
  /** Saves what the caregiver entered for a visit: ADLs, note, breaks, miles and so on. */
  updateVisit: (id: string, change: Partial<Visit>) => void;
  saveNote: (id: string) => void;
  sendCorrection: (id: string, clockOut: string) => void;
};

const Ctx = createContext<Store | null>(null);

/** In-memory demo state: it resets when the app restarts. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [today] = useState(() => startOfDay(new Date()));
  const [role, setRoleNow] = useState<ServiceLine>('CFC');
  const [visits, setVisits] = useState(() => buildVisits(today));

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

  const courses = useMemo(() => buildCourses(today), [today]);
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

  const pay = useMemo(() => buildPay(today, role), [today, role]);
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
  const [sentDocuments, setSentDocuments] = useState<string[]>([]);
  const sendDocument = useCallback((name: string) => setSentDocuments((list) => [name, ...list]), []);

  const [chats, setChats] = useState<Record<ChatId, ChatMessage[]>>(firstMessages);
  const [unreadChats, setUnreadChats] = useState<ChatId[]>(['supervisor']);
  const openChat = useCallback((id: ChatId) => setUnreadChats((list) => list.filter((c) => c !== id)), []);
  const sendChat = useCallback((to: ChatId, text: string) => {
    const add = (mine: boolean, body: string) =>
      setChats((all) => ({
        ...all,
        [to]: [
          ...all[to],
          { id: `${to}-${Date.now()}-${mine ? 'me' : 'them'}`, mine, text: body, at: formatClock(new Date()) },
        ],
      }));
    add(true, text);
    // Demo only: nobody is on the other end, so a scripted answer arrives after a moment.
    setTimeout(
      () => add(false, to === 'assistant' ? assistantAnswer(text) : cannedReply[to]),
      to === 'assistant' ? 700 : 1600,
    );
  }, []);
  const [issues, setIssues] = useState<Issue[]>([]);
  const reportIssue = useCallback(
    (issue: Omit<Issue, 'id' | 'sentAt'>) =>
      setIssues((list) => [{ ...issue, id: `ISS-${1042 + list.length}`, sentAt: formatClock(new Date()) }, ...list]),
    [],
  );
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

  // Another role is another person: their own visits, their own open visits, nothing carried over.
  const setRole = useCallback(
    (next: ServiceLine) => {
      setRoleNow(next);
      setVisits(buildVisits(today, new Date(), next));
      setAllOpen(buildOpenVisits(today, next));
      setRequested([]);
      setAssigned([]);
      setDeclined([]);
      setHidden([]);
      setExpiredDemo(false);
      setCertificates({});
      setLessonsDone({ infection: 2 });
      setSigned([]);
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
  const [readMessages, setReadMessages] = useState<string[]>([]);
  const readMessage = useCallback(
    (id: string) => setReadMessages((list) => (list.includes(id) ? list : [...list, id])),
    [],
  );
  const declineOpenVisit = useCallback((id: string) => setDeclined((list) => [...list, id]), []);
  const hideOpenVisit = useCallback((id: string) => setHidden((list) => [...list, id]), []);
  const showHiddenOpenVisits = useCallback(() => setHidden([]), []);
  const openVisits = useMemo(
    () => allOpen.filter((o) => !declined.includes(o.id) && !hidden.includes(o.id)),
    [allOpen, declined, hidden],
  );

  const clockIn = useCallback(
    (id: string) => {
      const at = formatClock(new Date());
      patch(id, { status: 'in_progress', clockIn: at });
      return at;
    },
    [patch],
  );

  const clockOut = useCallback(
    (id: string) => {
      const at = formatClock(new Date());
      patch(id, { status: 'evv_verified', clockOut: at });
      return at;
    },
    [patch],
  );

  const startUnscheduled = useCallback<Store['startUnscheduled']>(
    (from, minutes, reason, note) => {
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
            needsNote: true,
            unscheduled: { reason, note, approval: 'pending' as const, sentAt: formatClock(at) },
          },
        ].sort((a, b) => a.day.getTime() - b.day.getTime() || a.start - b.start),
      );
      return id;
    },
    [today],
  );

  const saveNote = useCallback((id: string) => patch(id, { needsNote: false }), [patch]);

  const sendCorrection = useCallback(
    (id: string, time: string) => patch(id, { status: 'correction_pending', clockOut: time }),
    [patch],
  );

  const value = useMemo<Store>(() => {
    const monday = startOfWeek(today);
    const nextMonday = addDays(monday, 7);
    const end = addDays(monday, 14);
    return {
      role,
      me: caregivers[role],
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
      requested,
      assigned,
      hiddenOpenVisits: hidden.length,
      requestOpenVisit,
      declineOpenVisit,
      hideOpenVisit,
      showHiddenOpenVisits,
      readMessages,
      readMessage,
      credentials,
      restricted: restriction(credentials),
      expiredDemo,
      setExpiredDemo,
      sendCertificate,
      courses,
      lessonsDone,
      finishLesson,
      trainingHours,
      pay,
      documents,
      signDocument,
      submitDocument,
      sentDocuments,
      sendDocument,
      chats,
      unreadChats,
      sendChat,
      openChat,
      issues,
      reportIssue,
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
    };
  }, [
    role,
    setRole,
    today,
    visits,
    openVisits,
    requested,
    assigned,
    hidden.length,
    requestOpenVisit,
    declineOpenVisit,
    hideOpenVisit,
    showHiddenOpenVisits,
    readMessages,
    readMessage,
    credentials,
    expiredDemo,
    sendCertificate,
    courses,
    lessonsDone,
    finishLesson,
    trainingHours,
    pay,
    documents,
    signDocument,
    submitDocument,
    sentDocuments,
    sendDocument,
    chats,
    unreadChats,
    sendChat,
    openChat,
    issues,
    reportIssue,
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
  ]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const store = useContext(Ctx);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
