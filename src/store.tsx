import { useNetworkState } from 'expo-network';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  addDays,
  buildOpenVisits,
  buildVisits,
  formatClock,
  sameDay,
  startOfDay,
  startOfWeek,
  type OpenVisit,
  type Visit,
} from '@/data/mock';
import { caregivers, type Caregiver } from '@/data/roles';
import type { ServiceLine } from '@/data/services';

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
      online,
      syncing: online && waiting,
      pendingSync: visits.filter((v) => v.pendingSync),
      drafts: visits.filter((v) => v.clockIn && !v.clockOut && v.status === 'in_progress'),
      clockIn,
      clockOut,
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
    online,
    waiting,
    clockIn,
    clockOut,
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
