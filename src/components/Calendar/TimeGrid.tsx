import React, { useEffect, useMemo, useRef, useState } from 'react';
import { format, isSameDay, isToday } from 'date-fns';
import { cn } from '@/lib/utils';
import { useApp } from '@/contexts/AppContext';
import type { Task } from '@/types';
import { Check, Clock, Copy } from 'lucide-react';
import { TASK_DRAG_TYPE, useTaskClipboard } from './taskClipboard';
import {
  HOURS,
  SLOT_HEIGHT,
  START_HOUR,
  END_HOUR,
  hourLabel,
  isAllDay,
  layoutTimedTasks,
  formatTimeLabel,
} from './calendarUtils';
import { CalendarDayStatusMarker, getCalendarDayStatus } from './CalendarDayStatus';
import { STICKY_DRAG_TYPE, StickyPinMarker, useStickyNotes } from './stickyNotes';
import { SharedTaskAvatars } from './SharedTaskAvatars';

/** Narrow enough for all seven days to fit on a tablet held upright. */
const WEEK_DAY_MIN_WIDTH = 80;

interface Props {
  days: Date[];
  onSelectDay?: (d: Date) => void;
  onSlotClick?: (d: Date, time: string) => void;
  onSelectTask?: (t: Task) => void;
}

export function TimeGrid({ days, onSelectDay, onSlotClick, onSelectTask }: Props) {
  const { tasks } = useApp();
  const { copyTask, moveTask } = useTaskClipboard();
  const { pinNote, notesForDate } = useStickyNotes();

  const dropTaskId = (e: React.DragEvent) =>
    e.dataTransfer.getData(TASK_DRAG_TYPE) || e.dataTransfer.getData('text/plain');
  const scrollRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    days.forEach((d) => map.set(format(d, 'yyyy-MM-dd'), []));
    (tasks || []).forEach((t) => map.get(t.date)?.push(t));
    return map;
  }, [tasks, days]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = Math.max(0, (new Date().getHours() - START_HOUR - 1) * SLOT_HEIGHT);
  }, [days.length, days[0]?.toDateString()]);

  const nowOffset = useMemo(() => {
    const mins = now.getHours() * 60 + now.getMinutes() - START_HOUR * 60;
    if (mins < 0 || mins > (END_HOUR - START_HOUR + 1) * 60) return null;
    return (mins / 60) * SLOT_HEIGHT;
  }, [now]);

  const gridCols = `56px repeat(${days.length}, minmax(${days.length > 1 ? `${WEEK_DAY_MIN_WIDTH}px` : '160px'},1fr))`;

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <div style={{ minWidth: days.length > 1 ? 56 + days.length * WEEK_DAY_MIN_WIDTH : undefined }}>
          {/* Day headers */}
          <div className="grid border-b border-border bg-muted/60" style={{ gridTemplateColumns: gridCols }}>
            <div className="py-3" />
            {days.map((d) => {
              const dayTasks = byDay.get(format(d, 'yyyy-MM-dd')) || [];
              const status = getCalendarDayStatus(d, dayTasks);
              return (
                <button
                  key={d.toISOString()}
                  onClick={() => onSelectDay?.(d)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const stickyId = e.dataTransfer.getData(STICKY_DRAG_TYPE);
                    if (stickyId) {
                      e.preventDefault();
                      pinNote(stickyId, d);
                    }
                  }}
                  className="relative flex flex-col items-center gap-1 border-l border-border py-3 transition-colors hover:bg-accent/60"
                >
                  <StickyPinMarker notes={notesForDate(d)} className="absolute left-1.5 top-2" />
                  <CalendarDayStatusMarker status={status} className="absolute right-1.5 top-1.5" />
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
                    {format(d, 'EEE')}
                  </span>
                  <span
                    className={cn(
                      'text-sm font-semibold w-8 h-8 flex items-center justify-center rounded-full',
                      isToday(d)
                        ? 'bg-primary text-primary-foreground'
                        : 'text-foreground'
                    )}
                  >
                    {format(d, 'd')}
                  </span>
                </button>
              );
            })}
          </div>

          {/* All-day row */}
          <div className="grid border-b border-border bg-background/40" style={{ gridTemplateColumns: gridCols }}>
            <div className="px-2 py-2 text-[9px] font-semibold text-muted-foreground uppercase tracking-widest text-right">
              All day
            </div>
            {days.map((d) => {
              const list = (byDay.get(format(d, 'yyyy-MM-dd')) || []).filter(isAllDay);
              return (
                <div
                  key={d.toISOString()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const stickyId = e.dataTransfer.getData(STICKY_DRAG_TYPE);
                    if (stickyId) return void pinNote(stickyId, d);
                    const id = dropTaskId(e);
                    if (id) moveTask(id, d);
                  }}
                  className="p-1.5 space-y-1 border-l border-border min-h-[44px]"
                >
                  {list.map((t) => (
                    <button
                      key={t.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData(TASK_DRAG_TYPE, t.id);
                        e.dataTransfer.setData('text/plain', t.id);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        copyTask(t);
                      }}
                      onClick={() => onSelectTask?.(t)}
                      title={`${t.title} — drag to move, right-click to copy`}
                      className={cn(
                        'flex w-full items-center gap-1 text-left text-[11px] px-2 py-1 rounded-lg font-medium border transition-transform hover:scale-[1.01]',
                        t.completed && 'opacity-60 line-through'
                      )}
                      style={{
                        backgroundColor: `${t.color || '#8E8E93'}1f`,
                        borderColor: `${t.color || '#8E8E93'}59`,
                        color: 'hsl(var(--foreground))',
                      }}
                    >
                      <span className="min-w-0 flex-1 truncate">{t.title}</span>
                      <SharedTaskAvatars participants={t.participants} size={16} />
                    </button>
                  ))}
                  {list.length === 0 && (
                    <button
                      onClick={() => onSlotClick?.(d, '')}
                      aria-label={`Add an all-day task on ${format(d, 'EEEE, MMMM d')}`}
                      className="w-full h-7 rounded-lg text-[10px] text-muted-foreground/60 hover:bg-accent/60 transition-colors"
                    >
                      +
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Time grid */}
          <div ref={scrollRef} className="relative max-h-[560px] overflow-y-auto">
            <div className="grid relative" style={{ gridTemplateColumns: gridCols }}>
              {/* Hour labels */}
              <div className="bg-muted/30">
                {HOURS.map((h) => (
                  <div
                    key={h}
                    className="relative text-[10px] font-medium text-muted-foreground text-right pr-2"
                    style={{ height: SLOT_HEIGHT }}
                  >
                    <span className="absolute -top-1.5 right-2">{hourLabel(h)}</span>
                  </div>
                ))}
              </div>

              {days.map((d) => {
                const dayTasks = byDay.get(format(d, 'yyyy-MM-dd')) || [];
                const positioned = layoutTimedTasks(dayTasks);

                return (
                  <div key={d.toISOString()} className={cn('relative border-l border-border', isToday(d) && 'bg-primary/[0.03]')}>
                    {HOURS.map((h) => (
                      <button
                        key={h}
                        onClick={() => onSlotClick?.(d, `${String(h).padStart(2, '0')}:00`)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const id = dropTaskId(e);
                          if (id) moveTask(id, d, `${String(h).padStart(2, '0')}:00`);
                        }}
                        className="block w-full border-b border-border/60 hover:bg-accent/40 transition-colors"
                        style={{ height: SLOT_HEIGHT }}
                        aria-label={`Add task at ${hourLabel(h)}`}
                      />
                    ))}

                    {positioned.map(({ task, start, end, column, columns }) => {
                      const top = ((start - START_HOUR * 60) / 60) * SLOT_HEIGHT;
                      const height = Math.max(26, ((end - start) / 60) * SLOT_HEIGHT - 4);
                      if (top < 0) return null;
                      const color = task.color || '#8E8E93';
                      const widthPct = 100 / columns;
                      return (
                        <button
                          key={task.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData(TASK_DRAG_TYPE, task.id);
                            e.dataTransfer.setData('text/plain', task.id);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            copyTask(task);
                          }}
                          onClick={() => onSelectTask?.(task)}
                          className={cn(
                            'group/event absolute rounded-xl px-2 py-1 overflow-hidden border text-left shadow-sm transition-transform hover:scale-[1.01] cursor-grab active:cursor-grabbing',
                            task.completed && 'opacity-60'
                          )}
                          style={{
                            top,
                            height,
                            left: `calc(${column * widthPct}% + 4px)`,
                            width: `calc(${widthPct}% - 8px)`,
                            backgroundColor: `${color}1f`,
                            borderColor: `${color}59`,
                            borderLeft: `3px solid ${color}`,
                          }}
                          title={`${task.title} — ${formatTimeLabel(task.time)} · drag to move, right-click to copy`}
                        >
                          <span
                            role="button"
                            tabIndex={-1}
                            aria-label={`Copy ${task.title}`}
                            title="Copy task"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyTask(task);
                            }}
                            className="absolute right-1 top-1 hidden rounded-md bg-background/80 p-1 text-muted-foreground shadow-sm hover:text-foreground group-hover/event:block"
                          >
                            <Copy className="h-3 w-3" />
                          </span>
                          <p
                            className={cn(
                              'text-[11px] font-semibold leading-tight text-foreground line-clamp-2',
                              task.completed && 'line-through'
                            )}
                          >
                            {task.title}
                          </p>
                          <SharedTaskAvatars participants={task.participants} size={17} className="absolute bottom-1 right-1" />
                          {height > 38 && (
                            <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1 mt-0.5">
                              {task.completed ? (
                                <Check className="w-3 h-3 text-ios-green" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              {formatTimeLabel(task.time)}
                              {task.endTime ? ` – ${formatTimeLabel(task.endTime)}` : ''}
                            </p>
                          )}
                          {height > 62 && task.tag && (
                            <span className="text-[9px] uppercase tracking-wide text-muted-foreground">
                              {task.tag}
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {isSameDay(d, now) && nowOffset !== null && (
                      <div className="absolute left-0 right-0 pointer-events-none z-20" style={{ top: nowOffset }}>
                        <div className="h-px bg-ios-red" />
                        <div className="w-2 h-2 rounded-full bg-ios-red -mt-[4.5px] -ml-1" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
