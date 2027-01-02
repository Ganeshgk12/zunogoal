import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import {
  FocusTimerState, newFocusTimer, parseFocusTimer, pauseTimer, secondsLeft, startTimer,
} from '@/lib/focusTimer';

interface FocusTimerValue {
  duration: number;
  timeLeft: number;
  isRunning: boolean;
  taskId: string | null;
  start: () => void;
  pause: () => void;
  reset: () => void;
  setDuration: (seconds: number) => void;
  setTaskId: (id: string | null) => void;
}

const FocusTimerContext = createContext<FocusTimerValue | null>(null);

/** Keeps the focus timer running on every screen, and across a page reload. */
export function FocusTimerProvider({ children }: { children: React.ReactNode }) {
  const { user, addFocusSession } = useApp();
  const key = user ? `focus_timer_${user.id}` : null;
  const [timer, setTimer] = useState<FocusTimerState>(newFocusTimer);
  const [now, setNow] = useState(() => Date.now());
  const addSessionRef = useRef(addFocusSession);
  useEffect(() => { addSessionRef.current = addFocusSession; });

  useEffect(() => {
    if (!key) return;
    setTimer(parseFocusTimer(localStorage.getItem(key)));
    setNow(Date.now());
    // Another tab started, paused or finished the timer.
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) setTimer(parseFocusTimer(e.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  const update = (next: FocusTimerState) => {
    setNow(Date.now());
    setTimer(next);
    if (key) localStorage.setItem(key, JSON.stringify(next));
  };

  useEffect(() => {
    if (!key || timer.endsAt === null) return;
    const { endsAt } = timer;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current < endsAt) return;
      // The stored timer decides which tab records the session, so it is never counted twice.
      const stored = parseFocusTimer(localStorage.getItem(key));
      if (stored.endsAt !== endsAt) {
        setTimer(stored);
        return;
      }
      const finished = { ...timer, endsAt: null, remaining: 0 };
      localStorage.setItem(key, JSON.stringify(finished));
      setTimer(finished);
      void addSessionRef.current({
        taskId: timer.taskId || undefined,
        duration: timer.duration,
        completedAt: new Date(endsAt).toISOString(),
      }).then((saved) => {
        if (saved) toast.success('Focus session complete', { description: `${Math.round(timer.duration / 60)} minutes recorded.` });
      });
    };
    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [timer, key]);

  return (
    <FocusTimerContext.Provider
      value={{
        duration: timer.duration,
        timeLeft: secondsLeft(timer, now),
        isRunning: timer.endsAt !== null,
        taskId: timer.taskId,
        start: () => update(startTimer(timer, Date.now())),
        pause: () => update(pauseTimer(timer, Date.now())),
        reset: () => update(newFocusTimer(timer.duration, timer.taskId)),
        setDuration: (seconds) => update(newFocusTimer(seconds, timer.taskId)),
        setTaskId: (taskId) => update({ ...timer, taskId }),
      }}
    >
      {children}
    </FocusTimerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFocusTimer() {
  const context = useContext(FocusTimerContext);
  if (!context) throw new Error('useFocusTimer must be used within a FocusTimerProvider');
  return context;
}
