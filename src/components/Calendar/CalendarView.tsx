import React, { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  isSameDay,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight, CalendarDays, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TaskPopup } from './TaskPopup';
import { DailyGoalsWidget } from '../DailyGoalsWidget';
import { HabitTracker } from '../HabitTracker';
import { ClockWidget } from '../ClockWidget';


export function CalendarView() {
  const { selectedDate, setSelectedDate, getTasksForDate, user, tasks } = useApp();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [popupDate, setPopupDate] = useState<Date | null>(null);
  const [showClockWidget, setShowClockWidget] = useState(user?.clockWidget?.enabled ?? true);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const todaysTaskCount = useMemo(
    () => (tasks || []).filter((t: any) => t.date === todayStr).length,
    [tasks, todayStr]
  );

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const handleDayClick = (day: Date) => {
    setSelectedDate(day);
    setPopupDate(day);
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
            {greeting}{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            <span className="ml-2 inline-block">✨</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-secondary/60 border border-border/50 self-start sm:self-auto">
          <Sparkles className="w-4 h-4 text-ios-orange" />
          <span className="text-sm font-medium text-foreground">
            {todaysTaskCount} {todaysTaskCount === 1 ? 'task' : 'tasks'} today
          </span>
        </div>
      </header>

      {/* Top Row: Today's Goals + Habit Tracker (equal halves) */}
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

      {/* Clock moved to dashboard top row */}

      {/* Calendar — full width */}
      <section className="ios-card p-4 sm:p-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between mb-5 sm:mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <CalendarDays className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-foreground leading-tight">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <p className="text-xs text-muted-foreground">Tap a day to view tasks</p>
            </div>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/60 border border-border/40">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 rounded-lg hover:bg-background/80 transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentMonth(new Date())}
              className="px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-background/80 transition-colors"
            >
              Today
            </button>
            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 rounded-lg hover:bg-background/80 transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Week days header */}
        <div className="grid grid-cols-7 mb-2 border-b border-border/40 pb-2">
          {weekDays.map((day) => (
            <div
              key={day}
              className="text-center text-[10px] sm:text-xs font-semibold tracking-wider text-muted-foreground uppercase py-1"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mt-2">
          {days.map((day, index) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const dayTasks = getTasksForDate(dateStr);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isSelected = isSameDay(day, selectedDate);
            const dayIsToday = isToday(day);

            return (
              <button
                key={index}
                onClick={() => handleDayClick(day)}
                className={cn(
                  'group relative flex flex-col items-start text-left p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-all border',
                  'min-h-[72px] sm:min-h-[96px] lg:min-h-[112px]',
                  'hover:bg-accent/60 hover:border-border',
                  isCurrentMonth ? 'bg-background/40 border-border/40' : 'bg-transparent border-transparent opacity-50',
                  isSelected && 'ring-2 ring-primary/60 border-primary/40 bg-primary/5',
                  dayIsToday && 'bg-primary/10 border-primary/30'
                )}
              >
                <span
                  className={cn(
                    'text-xs sm:text-sm font-semibold mb-1 w-6 h-6 flex items-center justify-center rounded-full',
                    dayIsToday && 'bg-primary text-primary-foreground'
                  )}
                >
                  {format(day, 'd')}
                </span>

                <div className="flex flex-col gap-0.5 w-full overflow-hidden">
                  {dayTasks.slice(0, 2).map((task) => (
                    <div
                      key={task.id}
                      className={cn(
                        'text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-md truncate text-primary-foreground font-medium shadow-sm',
                        task.completed && 'opacity-50 line-through'
                      )}
                      style={{ backgroundColor: task.color }}
                      title={task.title}
                    >
                      {task.title}
                    </div>
                  ))}
                  {dayTasks.length > 2 && (
                    <span className="text-[9px] sm:text-[10px] text-muted-foreground font-medium pl-1">
                      +{dayTasks.length - 2} more
                    </span>
                  )}
                </div>

                {/* Sticky-note hover popup (desktop only) */}
                {dayTasks.length > 0 && (
                  <div
                    className={cn(
                      'hidden md:block pointer-events-none absolute z-30 left-1/2 bottom-full mb-2 -translate-x-1/2',
                      'w-52 origin-bottom opacity-0 scale-90 -rotate-3 translate-y-1',
                      'group-hover:opacity-100 group-hover:scale-100 group-hover:rotate-[-2deg] group-hover:translate-y-0',
                      'transition-all duration-300 ease-out'
                    )}
                  >
                    <div
                      className="relative rounded-lg p-3 shadow-2xl border border-yellow-300/60"
                      style={{
                        background: 'linear-gradient(135deg, #fef9c3 0%, #fde68a 100%)',
                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.25), 0 4px 6px -2px rgba(0,0,0,0.1)',
                      }}
                    >
                      {/* Tape strip */}
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3 bg-white/60 rounded-sm shadow-sm rotate-[-4deg]" />
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-1.5">
                        {format(day, 'MMM d')} • {dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}
                      </p>
                      <ul className="space-y-1">
                        {dayTasks.slice(0, 5).map((task) => (
                          <li
                            key={task.id}
                            className={cn(
                              'text-xs text-slate-800 flex items-start gap-1.5 leading-snug',
                              task.completed && 'line-through opacity-60'
                            )}
                          >
                            <span
                              className="mt-1 inline-block w-1.5 h-1.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: task.color }}
                            />
                            <span className="truncate">{task.title}</span>
                          </li>
                        ))}
                        {dayTasks.length > 5 && (
                          <li className="text-[10px] text-amber-700 font-medium">
                            +{dayTasks.length - 5} more…
                          </li>
                        )}
                      </ul>
                      {/* Tail / fold */}
                      <div
                        className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45"
                        style={{ background: '#fde68a' }}
                      />
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {popupDate && <TaskPopup date={popupDate} onClose={() => setPopupDate(null)} />}
    </div>
  );
}
