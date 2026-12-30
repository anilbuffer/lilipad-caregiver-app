import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  captionAt,
  heard,
  MAX_SECONDS,
  seedRecordings,
  suggest,
  summarize,
  type Folder,
  type Line,
  type Recording,
  type RecSource,
  type Todo,
} from '@/data/recordings';
import { useStore } from '@/store';

/** A recording that is running now. Time is counted from `startedAt`, less the time spent paused. */
export type LiveRecording = {
  name: string;
  source: RecSource;
  people: string[];
  startedAt: number;
  /** Set while paused: when the pause began. */
  pausedAt?: number;
  /** Milliseconds spent paused before now. */
  pausedMs: number;
  /** Seconds at which a screenshot was taken. */
  shots: number[];
};

type Value = {
  recordings: Recording[];
  folders: Folder[];
  todos: Todo[];
  /** The to-dos given to the signed-in caregiver that are not done yet. */
  myTodos: Todo[];
  live: LiveRecording | null;
  /** Seconds recorded so far. It ticks once a second while recording. */
  elapsed: number;
  /** The words heard so far in the running recording. */
  liveLines: Line[];
  start: (r: { name: string; source: RecSource; people: string[] }) => void;
  togglePause: () => void;
  /** Saves one picture by itself, with no recording. Returns its id. */
  saveShot: (r: { name: string; people: string[] }) => string;
  /** Takes a screenshot of this moment. It is saved with the recording. */
  snap: () => void;
  /** Saves the recording with its transcript, summary and to-do suggestions. Returns its id. */
  stop: () => string | null;
  discard: () => void;
  change: (id: string, change: Partial<Recording>) => void;
  /** Hands a checked suggestion to a person. Nothing is given until this is called. */
  give: (recording: string, suggestion: string, to: { task: string; who: string; due: string }) => void;
  dismiss: (recording: string, suggestion: string) => void;
  toggleTodo: (id: string) => void;
  addFolder: (name: string, access: Folder['access']) => Folder;
  setAccess: (id: string, access: Folder['access']) => void;
};

const Ctx = createContext<Value | null>(null);

const secondsOf = (l: LiveRecording, now: number) =>
  Math.min(MAX_SECONDS, Math.max(0, Math.floor(((l.pausedAt ?? now) - l.startedAt - l.pausedMs) / 1000)));

const dayLabel = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

export function RecordingsProvider({ children }: { children: ReactNode }) {
  const { me } = useStore();
  const myName = me.name;
  const [seed] = useState(() => seedRecordings(myName));
  const [recordings, setRecordings] = useState(seed.recordings);
  const [folders, setFolders] = useState(seed.folders);
  const [todos, setTodos] = useState(seed.todos);
  const [live, setLive] = useState<LiveRecording | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const count = useRef(0);

  // Another caregiver signed in (the demo's role switch): start again from their own recordings.
  const [owner, setOwner] = useState(myName);
  if (owner !== myName) {
    const fresh = seedRecordings(myName);
    setOwner(myName);
    setRecordings(fresh.recordings);
    setFolders(fresh.folders);
    setTodos(fresh.todos);
    setLive(null);
    setElapsed(0);
  }

  const save = useCallback(
    (l: LiveRecording, seconds: number) => {
      count.current += 1;
      const id = `REC-${1041 + count.current}`;
      const lines = heard(seconds, myName, l.people);
      const made: Recording = {
        id,
        name: l.name,
        source: l.source,
        by: myName,
        when: dayLabel(new Date()),
        seconds,
        people: l.people,
        lines,
        shots: l.shots.map((at) => ({ at, caption: captionAt(lines, at) })),
        ...summarize(l.name, lines, l.people, myName),
        suggestions: suggest(lines, id),
        sharedWith: [],
      };
      setRecordings((all) => [made, ...all]);
      setLive(null);
      setElapsed(0);
      return id;
    },
    [myName],
  );

  // The clock of the running recording. At one hour it stops and saves by itself.
  useEffect(() => {
    if (!live || live.pausedAt) return;
    const timer = setInterval(() => {
      const s = secondsOf(live, Date.now());
      if (s >= MAX_SECONDS) save(live, MAX_SECONDS);
      else setElapsed(s);
    }, 500);
    return () => clearInterval(timer);
  }, [live, save]);

  const saveShot = useCallback(
    (r: { name: string; people: string[] }) => {
      count.current += 1;
      const id = `REC-${1041 + count.current}`;
      const made: Recording = {
        id,
        name: r.name,
        source: 'shot',
        by: myName,
        when: dayLabel(new Date()),
        seconds: 0,
        people: r.people,
        lines: [],
        shots: [{ at: 0, caption: r.name }],
        summary: '',
        points: [],
        suggestions: [],
        sharedWith: [],
      };
      setRecordings((all) => [made, ...all]);
      return id;
    },
    [myName],
  );

  const start = useCallback((r: { name: string; source: RecSource; people: string[] }) => {
    setElapsed(0);
    setLive({ ...r, startedAt: Date.now(), pausedMs: 0, shots: [] });
  }, []);

  const togglePause = useCallback(
    () =>
      setLive((l) =>
        !l
          ? l
          : l.pausedAt
            ? { ...l, pausedAt: undefined, pausedMs: l.pausedMs + (Date.now() - l.pausedAt) }
            : { ...l, pausedAt: Date.now() },
      ),
    [],
  );

  const snap = useCallback(
    () =>
      setLive((l) => {
        if (!l) return l;
        const at = secondsOf(l, Date.now());
        return l.shots.includes(at) ? l : { ...l, shots: [...l.shots, at] };
      }),
    [],
  );

  const stop = useCallback(() => (live ? save(live, secondsOf(live, Date.now())) : null), [live, save]);

  const discard = useCallback(() => {
    setLive(null);
    setElapsed(0);
  }, []);

  const change = useCallback(
    (id: string, c: Partial<Recording>) => setRecordings((all) => all.map((r) => (r.id === id ? { ...r, ...c } : r))),
    [],
  );

  const give = useCallback(
    (recording: string, suggestion: string, to: { task: string; who: string; due: string }) => {
      setRecordings((all) =>
        all.map((r) =>
          r.id === recording
            ? {
                ...r,
                suggestions: r.suggestions.map((s) => (s.id === suggestion ? { ...s, ...to, state: 'given' } : s)),
              }
            : r,
        ),
      );
      setTodos((all) => [
        { id: `TD-${suggestion}`, task: to.task, to: to.who, from: myName, due: to.due, recording, done: false },
        ...all.filter((t) => t.id !== `TD-${suggestion}`),
      ]);
    },
    [myName],
  );

  const dismiss = useCallback(
    (recording: string, suggestion: string) =>
      setRecordings((all) =>
        all.map((r) =>
          r.id === recording
            ? {
                ...r,
                suggestions: r.suggestions.map((s) => (s.id === suggestion ? { ...s, state: 'dismissed' } : s)),
              }
            : r,
        ),
      ),
    [],
  );

  const toggleTodo = useCallback(
    (id: string) => setTodos((all) => all.map((t) => (t.id === id ? { ...t, done: !t.done } : t))),
    [],
  );

  const addFolder = useCallback(
    (name: string, access: Folder['access']) => {
      const made: Folder = { id: `f-${Date.now()}`, name, madeBy: myName, access };
      setFolders((all) => [...all, made]);
      return made;
    },
    [myName],
  );

  const setAccess = useCallback(
    (id: string, access: Folder['access']) => setFolders((all) => all.map((f) => (f.id === id ? { ...f, access } : f))),
    [],
  );

  const value = useMemo<Value>(
    () => ({
      recordings,
      folders,
      todos,
      myTodos: todos.filter((t) => t.to === myName && !t.done),
      live,
      elapsed,
      liveLines: live ? heard(elapsed, myName, live.people) : [],
      start,
      togglePause,
      saveShot,
      snap,
      stop,
      discard,
      change,
      give,
      dismiss,
      toggleTodo,
      addFolder,
      setAccess,
    }),
    [
      recordings,
      folders,
      todos,
      myName,
      live,
      elapsed,
      start,
      togglePause,
      saveShot,
      snap,
      stop,
      discard,
      change,
      give,
      dismiss,
      toggleTodo,
      addFolder,
      setAccess,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRecordings() {
  const value = useContext(Ctx);
  if (!value) throw new Error('useRecordings must be used inside RecordingsProvider');
  return value;
}
