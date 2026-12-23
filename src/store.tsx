import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { buildVisits, formatClock, sameDay, startOfDay, startOfWeek, addDays, type Visit } from '@/data/mock';

type Store = {
  today: Date;
  visits: Visit[];
  todayVisits: Visit[];
  thisWeek: Visit[];
  nextWeek: Visit[];
  notesToWrite: Visit[];
  timesToFix: Visit[];
  nextVisit?: Visit;
  clockOut: (id: string) => string;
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
      clockOut,
      saveNote,
      sendCorrection,
    };
  }, [today, visits, clockOut, saveNote, sendCorrection]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const store = useContext(Ctx);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
