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
import { Sparkles } from 'lucide-react';
import { TaskPopup } from './TaskPopup';
import { DailyGoalsWidget } from '../DailyGoalsWidget';
import { HabitTracker } from '../HabitTracker';
import { CalendarHeader, type CalendarMode } from './CalendarHeader';
import { MonthGrid } from './MonthGrid';
import { TimeGrid } from './TimeGrid';

export function CalendarView() {
  const { selectedDate, setSelectedDate, user, tasks } = useApp();
  const [mode, setMode] = useState<CalendarMode>('month');
  const [anchor, setAnchor] = useState<Date>(new Date());
  const [popupDate, setPopupDate] = useState<Date | null>(null);
  const [popupTime, setPopupTime] = useState<string | undefined>(undefined);

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const todaysTaskCount = useMemo(
    () => (tasks || []).filter((t) => t.date === todayStr).length,
    [tasks, todayStr]
  );

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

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
    setSelectedDate(date);
    setPopupDate(date);
    setPopupTime(time || undefined);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Greeting header */}
      <header className="ios-card px-5 sm:px-7 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-fade-in">
        <div>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium">
            {format(today, 'EEEE, MMMM d')}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground mt-0.5">
            {greeting}
            {user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            <span className="ml-2 inline-block">✨</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-secondary border border-border self-start sm:self-auto">
          <Sparkles className="w-4 h-4 text-ios-orange" />
          <span className="text-sm font-medium text-foreground">
            {todaysTaskCount} {todaysTaskCount === 1 ? 'task' : 'tasks'} today
          </span>
        </div>
      </header>

      {/* Top Row: Today's Goals + Habit Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-stretch">
        <div className="flex flex-col min-h-[360px] max-h-[460px]">
          <div className="flex-1 overflow-y-auto rounded-2xl scroll-smooth">
            <DailyGoalsWidget />
          </div>
        </div>
        <div className="flex flex-col min-h-[360px] max-h-[460px]">
          <div className="flex-1 overflow-y-auto rounded-2xl scroll-smooth">
            <HabitTracker />
          </div>
        </div>
      </div>

      {/* Calendar */}
      <section className="ios-card p-4 sm:p-6 space-y-4 animate-fade-in">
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
            onSelectTask={(t) => openPopup(new Date(`${t.date}T00:00:00`))}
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
            onSelectTask={(t) => openPopup(new Date(`${t.date}T00:00:00`))}
          />
        )}
      </section>

      {popupDate && (
        <TaskPopup
          date={popupDate}
          initialTime={popupTime}
          onClose={() => {
            setPopupDate(null);
            setPopupTime(undefined);
          }}
        />
      )}
    </div>
  );
}
