import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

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

type Store = {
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
  openVisits: OpenVisit[];
  /** Ids of open visits this caregiver has asked for. */
  requested: string[];
  requestOpenVisit: (id: string) => void;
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
  const [visits, setVisits] = useState(() => buildVisits(today));

  const patch = useCallback((id: string, change: Partial<Visit>) => {
    setVisits((list) => list.map((v) => (v.id === id ? { ...v, ...change } : v)));
  }, []);

  const [openVisits] = useState(() => buildOpenVisits(today));
  const [requested, setRequested] = useState<string[]>([]);
  const requestOpenVisit = useCallback((id: string) => setRequested((list) => [...list, id]), []);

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
      requestOpenVisit,
      clockIn,
      clockOut,
      updateVisit: patch,
      saveNote,
      sendCorrection,
    };
  }, [today, visits, openVisits, requested, requestOpenVisit, clockIn, clockOut, patch, saveNote, sendCorrection]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const store = useContext(Ctx);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
