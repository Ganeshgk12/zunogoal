import React, { useMemo, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import {
  format,
  addMonths,
  subMonths,
  addDays,
  startOfWeek,
  endOfWeek,
  isSameMonth,
} from 'date-fns';
import { TaskPopup } from './TaskPopup';
import { CalendarHeader, type CalendarMode } from './CalendarHeader';
import { MonthGrid } from './MonthGrid';
import { TimeGrid } from './TimeGrid';
import { MobileCalendar } from './MobileCalendar';
import { TaskClipboardProvider, useTaskClipboard } from './taskClipboard';
import { StickyNotesBoard, StickyNotesProvider } from './stickyNotes';
import { Button } from '@/components/ui/button';
import { ClipboardPaste, X } from 'lucide-react';
import type { Task } from '@/types';

export function CalendarView() {
  return (
    <TaskClipboardProvider>
      <StickyNotesProvider>
        <StickyNotesBoard />
        <CalendarViewInner />
      </StickyNotesProvider>
    </TaskClipboardProvider>
  );
}

function ClipboardBanner() {
  const { copiedTask, clearCopied } = useTaskClipboard();
  if (!copiedTask) return null;
  return (
    <div className="mb-3 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 animate-fade-in">
      <ClipboardPaste className="h-4 w-4 shrink-0 text-primary" />
      <p className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
        “{copiedTask.title}” copied — tap any day to paste it there.
      </p>
      <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 rounded-lg" onClick={clearCopied} aria-label="Cancel copy">
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}

function CalendarViewInner() {
  const { selectedDate, setSelectedDate } = useApp();
  const { copiedTask, pasteTask } = useTaskClipboard();
  const [mode, setMode] = useState<CalendarMode>('week');
  const [anchor, setAnchor] = useState<Date>(new Date());
  const [popupDate, setPopupDate] = useState<Date | null>(null);
  const [popupTime, setPopupTime] = useState<string | undefined>(undefined);
  const [popupTask, setPopupTask] = useState<Task | null>(null);

  const today = new Date();

  const weekDays = useMemo(() => {
    const start = startOfWeek(anchor, { weekStartsOn: 0 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [anchor]);

  const title = useMemo(() => {
    if (mode === 'day') return format(anchor, 'EEEE, MMMM d, yyyy');
    if (mode === 'week') {
      const start = startOfWeek(anchor, { weekStartsOn: 0 });
      const end = endOfWeek(anchor, { weekStartsOn: 0 });
      return isSameMonth(start, end)
        ? `${format(start, 'MMM d')} – ${format(end, 'd, yyyy')}`
        : `${format(start, 'MMM d')} – ${format(end, 'MMM d, yyyy')}`;
    }
    return format(anchor, 'MMMM yyyy');
  }, [mode, anchor]);

  const subtitle =
    mode === 'month'
      ? 'Tap a day to view or add tasks'
      : 'Tap a time slot to schedule a task';

  const shift = (dir: 1 | -1) => {
    if (mode === 'day') setAnchor((d) => addDays(d, dir));
    else if (mode === 'week') setAnchor((d) => addDays(d, dir * 7));
    else setAnchor((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)));
  };

  const openPopup = (date: Date, time?: string) => {
    if (copiedTask) {
      pasteTask(date, time || undefined);
      return;
    }
    setSelectedDate(date);
    setPopupTask(null);
    setPopupDate(date);
    setPopupTime(time || undefined);
  };

  const openTask = (task: Task, date: Date) => {
    setSelectedDate(date);
    setPopupTime(undefined);
    setPopupTask(task);
    setPopupDate(date);
  };

  return (
    <div className="w-full">
      <ClipboardBanner />
      <div className="md:hidden">
        <MobileCalendar onAddTask={(date) => openPopup(date)} onEditTask={openTask} />
      </div>

      {/* Tablet and desktop calendar */}
      <section className="calendar-shell hidden space-y-4 rounded-2xl border border-border p-4 sm:p-5 md:block animate-fade-in">
        <CalendarHeader
          mode={mode}
          onModeChange={setMode}
          title={title}
          subtitle={subtitle}
          onPrev={() => shift(-1)}
          onNext={() => shift(1)}
          onToday={() => {
            setAnchor(new Date());
            setSelectedDate(new Date());
          }}
          onAdd={() => openPopup(mode === 'month' ? selectedDate || today : anchor)}
        />

        {mode === 'month' && (
          <MonthGrid
            month={anchor}
            selectedDate={selectedDate}
            onSelectDay={(d) => openPopup(d)}
          />
        )}

        {mode === 'day' && (
          <TimeGrid
            days={[anchor]}
            onSelectDay={(d) => setAnchor(d)}
            onSlotClick={(d, time) => openPopup(d, time)}
            onSelectTask={(t) => openTask(t, new Date(`${t.date}T00:00:00`))}
          />
        )}

        {mode === 'week' && (
          <TimeGrid
            days={weekDays}
            onSelectDay={(d) => {
              setAnchor(d);
              setMode('day');
            }}
            onSlotClick={(d, time) => openPopup(d, time)}
            onSelectTask={(t) => openTask(t, new Date(`${t.date}T00:00:00`))}
          />
        )}
      </section>



      {popupDate && (
        <TaskPopup
          date={popupDate}
          initialTime={popupTime}
          initialTask={popupTask}
          onClose={() => {
            setPopupDate(null);
            setPopupTime(undefined);
            setPopupTask(null);
          }}
        />
      )}
    </div>
  );
}
