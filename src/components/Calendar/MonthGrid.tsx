import React, { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { TASK_DRAG_TYPE, useTaskClipboard } from './taskClipboard';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  isToday,
} from 'date-fns';
import { cn } from '@/lib/utils';
import { useApp } from '@/contexts/AppContext';
import { formatTimeLabel, isAllDay, toMinutes } from './calendarUtils';
import { CalendarDayStatusMarker, getCalendarDayStatus } from './CalendarDayStatus';
import { STICKY_DRAG_TYPE, StickyPinMarker, useStickyNotes } from './stickyNotes';
import { SharedTaskAvatars } from './SharedTaskAvatars';

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_VISIBLE = 3;

interface Props {
  month: Date;
  selectedDate: Date;
  onSelectDay: (d: Date) => void;
}

export function MonthGrid({ month, selectedDate, onSelectDay }: Props) {
  const { getTasksForDate } = useApp();
  const { copyTask, moveTask } = useTaskClipboard();
  const { pinNote, notesForDate } = useStickyNotes();
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [month]);

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-7 bg-muted/60 border-b border-border">
        {WEEK_DAYS.map((d) => (
          <div
            key={d}
            className="text-center text-[10px] font-semibold tracking-widest text-muted-foreground uppercase py-2.5"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((day, index) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const dayTasks = [...getTasksForDate(dateStr)].sort((a, b) => {
            const am = toMinutes(a.time);
            const bm = toMinutes(b.time);
            if (am === null && bm === null) return 0;
            if (am === null) return -1;
            if (bm === null) return 1;
            return am - bm;
          });
          const isCurrentMonth = isSameMonth(day, month);
          const isSelected = isSameDay(day, selectedDate);
          const dayIsToday = isToday(day);
          const status = getCalendarDayStatus(day, dayTasks);

          return (
            <button
              key={index}
              onClick={() => onSelectDay(day)}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
                setDragOverKey(dateStr);
              }}
              onDragLeave={() => setDragOverKey((k) => (k === dateStr ? null : k))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverKey(null);
                const stickyId = e.dataTransfer.getData(STICKY_DRAG_TYPE);
                if (stickyId) return void pinNote(stickyId, day);
                const id = e.dataTransfer.getData(TASK_DRAG_TYPE) || e.dataTransfer.getData('text/plain');
                if (id) moveTask(id, day);
              }}
              className={cn(
                dragOverKey === dateStr && 'ring-2 ring-inset ring-primary',
                'group relative flex flex-col items-stretch text-left p-1.5 border-b border-r border-border transition-colors',
                'min-h-[92px] sm:min-h-[112px] lg:min-h-[128px]',
                index % 7 === 6 && 'border-r-0',
                isCurrentMonth ? 'bg-card' : 'bg-muted/30',
                'hover:bg-accent/50',
                isSelected && 'ring-2 ring-inset ring-primary/50',
                dayIsToday && 'bg-primary/[0.05]'
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={cn(
                    'text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full',
                    !isCurrentMonth && 'text-muted-foreground/60',
                    dayIsToday && 'bg-primary text-primary-foreground'
                  )}
                >
                  {format(day, 'd')}
                </span>
                <span className="flex items-center gap-1 pr-0.5">
                  {dayTasks.length > 0 && (
                    <span className="text-[9px] font-medium text-muted-foreground">
                      {dayTasks.length}
                    </span>
                  )}
                  <StickyPinMarker notes={notesForDate(day)} />
                  <CalendarDayStatusMarker status={status} />
                </span>
              </div>

              <div className="flex flex-col gap-1 w-full overflow-hidden">
                {dayTasks.slice(0, MAX_VISIBLE).map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={(e) => {
                      e.stopPropagation();
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData(TASK_DRAG_TYPE, task.id);
                      e.dataTransfer.setData('text/plain', task.id);
                    }}
                    className={cn(
                      'group/chip flex items-center gap-1 px-1.5 py-0.5 rounded-md border min-w-0 cursor-grab active:cursor-grabbing',
                      task.completed && 'opacity-55'
                    )}
                    style={{
                      backgroundColor: `${task.color || '#8E8E93'}17`,
                      borderColor: `${task.color || '#8E8E93'}45`,
                    }}
                    title={`${task.title} — drag to move`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: task.color || '#8E8E93' }}
                    />
                    {!isAllDay(task) && (
                      <span className="text-[9px] font-medium text-muted-foreground shrink-0 hidden sm:inline">
                        {formatTimeLabel(task.time)}
                      </span>
                    )}
                    <span
                      className={cn(
                        'text-[10px] font-medium text-foreground truncate',
                        task.completed && 'line-through'
                      )}
                    >
                      {task.title}
                    </span>
                    <SharedTaskAvatars participants={task.participants} size={16} className="ml-auto" />
                    <span
                      role="button"
                      tabIndex={-1}
                      aria-label={`Copy ${task.title}`}
                      title="Copy task"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyTask(task);
                      }}
                      className="hidden shrink-0 rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground group-hover/chip:block"
                    >
                      <Copy className="h-2.5 w-2.5" />
                    </span>
                  </div>
                ))}
                {dayTasks.length > MAX_VISIBLE && (
                  <span className="text-[10px] text-muted-foreground font-medium pl-1 hover:text-foreground">
                    + {dayTasks.length - MAX_VISIBLE} more
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
