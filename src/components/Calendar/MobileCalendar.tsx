import React, { useMemo, useRef, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Copy, Plus } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import type { Task } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { formatTimeLabel, isAllDay, toMinutes } from './calendarUtils';
import { CalendarDayStatusMarker, getCalendarDayStatus } from './CalendarDayStatus';
import { useTaskClipboard } from './taskClipboard';
import { StickyNoteCard, StickyPinMarker, useStickyNotes } from './stickyNotes';
import { SharedTaskAvatars } from './SharedTaskAvatars';

function SheetStickyNotes({ date }: { date: Date }) {
  const { notesForDate } = useStickyNotes();
  const list = notesForDate(date);
  if (!list.length) return null;
  return (
    <div className="mb-3 flex gap-2 overflow-x-auto pb-1 pt-1">
      {list.map((n) => (
        <StickyNoteCard key={n.id} note={n} />
      ))}
    </div>
  );
}

const WEEK_DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const LONG_PRESS_MS = 550;

interface MobileCalendarProps {
  onAddTask: (date: Date) => void;
  onEditTask: (task: Task, date: Date) => void;
}

interface DayButtonProps {
  day: Date;
  month: Date;
  selectedDate: Date;
  tasks: Task[];
  onTap: (day: Date) => void;
  onLongPress: (day: Date) => void;
}

function DayButton({ day, month, selectedDate, tasks, onTap, onLongPress }: DayButtonProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const longPressedRef = useRef(false);
  const status = getCalendarDayStatus(day, tasks);
  const { notesForDate } = useStickyNotes();

  const cancelLongPress = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    startRef.current = null;
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    longPressedRef.current = false;
    startRef.current = { x: event.clientX, y: event.clientY };
    timerRef.current = setTimeout(() => {
      longPressedRef.current = true;
      navigator.vibrate?.(18);
      onLongPress(day);
      cancelLongPress();
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const start = startRef.current;
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) cancelLongPress();
  };

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelLongPress}
      onPointerCancel={cancelLongPress}
      onPointerLeave={cancelLongPress}
      onContextMenu={(event) => event.preventDefault()}
      onClick={() => {
        if (longPressedRef.current) {
          longPressedRef.current = false;
          return;
        }
        onTap(day);
      }}
      aria-label={`${format(day, 'MMMM d')}${tasks.length ? `, ${tasks.length} tasks` : ''}${status === 'complete' ? ', all completed' : status === 'missed' ? ', unfinished' : status === 'ongoing' ? ', in progress' : ''}`}
      className={cn(
        'relative flex h-12 min-w-0 touch-manipulation select-none flex-col items-center justify-center rounded-xl transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isSameMonth(day, month) ? 'text-foreground' : 'text-muted-foreground/40',
        isSameDay(day, selectedDate) && 'bg-primary/10',
        isToday(day) && 'font-bold text-primary'
      )}
    >
      <span
        className={cn(
          'flex h-7 w-7 items-center justify-center rounded-full text-sm',
          isToday(day) && 'bg-primary text-primary-foreground'
        )}
      >
        {format(day, 'd')}
      </span>
      <CalendarDayStatusMarker status={status} className="absolute right-0.5 top-0.5" />
      <StickyPinMarker notes={notesForDate(day)} className="absolute left-1 top-1 h-3 w-3" />
      <span className="absolute bottom-1 flex h-1.5 max-w-7 items-center gap-0.5 overflow-hidden">
        {tasks.slice(0, 3).map((task) => (
          <span
            key={task.id}
            className="h-1 w-1 shrink-0 rounded-full"
            style={{ backgroundColor: task.color || 'hsl(var(--primary))' }}
          />
        ))}
      </span>
    </button>
  );
}

export function MobileCalendar({ onAddTask, onEditTask }: MobileCalendarProps) {
  const { selectedDate, setSelectedDate, getTasksForDate, updateTask } = useApp();
  const { copiedTask, copyTask, pasteTask } = useTaskClipboard();
  const [month, setMonth] = useState(() => new Date());
  const [sheetDate, setSheetDate] = useState<Date | null>(null);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [month]);

  const selectedTasks = useMemo(() => {
    if (!sheetDate) return [];
    return [...getTasksForDate(format(sheetDate, 'yyyy-MM-dd'))].sort((a, b) => {
      const aTime = toMinutes(a.time);
      const bTime = toMinutes(b.time);
      if (aTime === null && bTime === null) return 0;
      if (aTime === null) return -1;
      if (bTime === null) return 1;
      return aTime - bTime;
    });
  }, [getTasksForDate, sheetDate]);

  const selectDay = (day: Date) => {
    setSelectedDate(day);
    if (copiedTask) {
      pasteTask(day);
      return;
    }
    setSheetDate(day);
  };

  const addForDay = (day: Date) => {
    setSelectedDate(day);
    setSheetDate(null);
    onAddTask(day);
  };

  return (
    <section className="ios-card animate-fade-in space-y-4 p-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10">
            <CalendarDays className="h-4 w-4 text-primary" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-foreground">{format(month, 'MMMM yyyy')}</h2>
            <p className="text-[11px] text-muted-foreground">Tap to view · Hold to add</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl" onClick={() => setMonth((value) => subMonths(value, 1))} aria-label="Previous month">
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl" onClick={() => setMonth((value) => addMonths(value, 1))} aria-label="Next month">
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid grid-cols-7 border-b border-border bg-muted/50 px-1">
          {WEEK_DAYS.map((label, index) => (
            <div key={`${label}-${index}`} className="py-2 text-center text-[10px] font-semibold text-muted-foreground">
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-0.5 p-1">
          {days.map((day) => {
            const tasks = getTasksForDate(format(day, 'yyyy-MM-dd'));
            return (
              <DayButton
                key={day.toISOString()}
                day={day}
                month={month}
                selectedDate={selectedDate}
                tasks={tasks}
                onTap={selectDay}
                onLongPress={addForDay}
              />
            );
          })}
        </div>
      </div>

      <Drawer open={Boolean(sheetDate)} onOpenChange={(open) => !open && setSheetDate(null)} shouldScaleBackground={false}>
        <DrawerContent className="h-[54dvh] max-h-[520px] rounded-t-3xl border-border bg-card">
          {sheetDate && (
            <>
              <DrawerHeader className="flex-row items-center justify-between border-b border-border px-5 pb-4 pt-3 text-left">
                <div>
                  <DrawerTitle className="text-xl">{format(sheetDate, 'EEEE')}</DrawerTitle>
                  <DrawerDescription>{format(sheetDate, 'MMMM d, yyyy')} · {selectedTasks.length} {selectedTasks.length === 1 ? 'task' : 'tasks'}</DrawerDescription>
                </div>
                <Button size="icon" className="h-10 w-10 rounded-full" onClick={() => addForDay(sheetDate)} aria-label="Add task">
                  <Plus />
                </Button>
              </DrawerHeader>

              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <SheetStickyNotes date={sheetDate} />
                {selectedTasks.length === 0 ? (
                  <div className="flex h-full min-h-32 flex-col items-center justify-center text-center">
                    <CalendarDays className="mb-3 h-8 w-8 text-muted-foreground/50" />
                    <p className="font-medium text-foreground">Nothing planned yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">Press the add button to schedule a task.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedTasks.map((task) => (
                      <div key={task.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={task.completed ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
                        aria-pressed={task.completed}
                        onClick={() => {
                          navigator.vibrate?.(10);
                          updateTask(task.id, { completed: !task.completed });
                        }}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span
                          className={cn(
                            'flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors',
                            task.completed ? 'border-ios-green bg-ios-green' : 'border-muted-foreground'
                          )}
                        >
                          {task.completed && <Check className="h-3.5 w-3.5 text-primary-foreground" />}
                        </span>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setSheetDate(null);
                          onEditTask(task, sheetDate);
                        }}
                        className="h-auto w-full justify-start gap-3 rounded-xl border border-border bg-background/60 px-3 py-3 text-left whitespace-normal"
                      >
                        <span className="h-10 w-1 shrink-0 rounded-full" style={{ backgroundColor: task.color || 'hsl(var(--primary))' }} />
                        <span className="min-w-0 flex-1">
                          <span className={cn('block truncate text-sm font-semibold text-foreground', task.completed && 'line-through opacity-60')}>{task.title}</span>
                          <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            {task.completed ? <Check className="h-3.5 w-3.5 text-ios-green" /> : <Clock className="h-3.5 w-3.5" />}
                            {isAllDay(task) ? 'All day' : `${formatTimeLabel(task.time)}${task.endTime ? ` – ${formatTimeLabel(task.endTime)}` : ''}`}
                          </span>
                        </span>
                         <SharedTaskAvatars participants={task.participants} size={22} />
                        {task.tag && <span className="max-w-20 truncate text-[10px] uppercase text-muted-foreground">{task.tag}</span>}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Copy ${task.title}`}
                        className="h-11 w-11 shrink-0 rounded-xl border border-border bg-background/60"
                        onClick={() => {
                          setSheetDate(null);
                          copyTask(task);
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </section>
  );
}