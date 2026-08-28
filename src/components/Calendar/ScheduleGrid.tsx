import React, { useMemo, useRef, useEffect } from 'react';
import { format, addDays, startOfWeek, isSameDay, isToday } from 'date-fns';
import { cn } from '@/lib/utils';
import { useApp } from '@/contexts/AppContext';
import type { Task } from '@/types';

const START_HOUR = 6;
const END_HOUR = 23;
const SLOT_HEIGHT = 56; // px per hour

const hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

function hourLabel(h: number) {
  const suffix = h < 12 ? 'AM' : 'PM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display} ${suffix}`;
}

function taskMinutes(task: Task) {
  if (!task.time) return null;
  const [h, m] = task.time.split(':').map(Number);
  if (Number.isNaN(h)) return null;
  return h * 60 + (m || 0);
}

interface Props {
  mode: 'day' | 'week';
  anchorDate: Date;
  onSelectDay: (d: Date) => void;
}

export function ScheduleGrid({ mode, anchorDate, onSelectDay }: Props) {
  const { tasks } = useApp();
  const scrollRef = useRef<HTMLDivElement>(null);

  const days = useMemo(() => {
    if (mode === 'day') return [anchorDate];
    const start = startOfWeek(anchorDate, { weekStartsOn: 0 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [mode, anchorDate]);

  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    days.forEach((d) => map.set(format(d, 'yyyy-MM-dd'), []));
    (tasks || []).forEach((t) => {
      const list = map.get(t.date);
      if (list) list.push(t);
    });
    return map;
  }, [tasks, days]);

  // Auto-scroll to current time / start of day
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const now = new Date();
    const target = Math.max(0, (now.getHours() - START_HOUR - 1) * SLOT_HEIGHT);
    el.scrollTop = target;
  }, [mode, anchorDate]);

  const nowOffset = useMemo(() => {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes() - START_HOUR * 60;
    if (mins < 0 || mins > (END_HOUR - START_HOUR + 1) * 60) return null;
    return (mins / 60) * SLOT_HEIGHT;
  }, []);

  return (
    <div className="rounded-2xl border border-border/60 overflow-hidden bg-card">
      {/* Day headers */}
      <div
        className="grid border-b border-border/60 bg-secondary/40"
        style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(0,1fr))` }}
      >
        <div className="py-3" />
        {days.map((d) => (
          <button
            key={d.toISOString()}
            onClick={() => onSelectDay(d)}
            className="py-3 flex flex-col items-center gap-1 hover:bg-accent/50 transition-colors"
          >
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              {format(d, 'EEE')}
            </span>
            <span
              className={cn(
                'text-sm font-semibold w-7 h-7 flex items-center justify-center rounded-full',
                isToday(d) ? 'bg-primary text-primary-foreground' : 'text-foreground'
              )}
            >
              {format(d, 'd')}
            </span>
          </button>
        ))}
      </div>

      {/* All-day / untimed row */}
      <div
        className="grid border-b border-border/60"
        style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(0,1fr))` }}
      >
        <div className="px-2 py-2 text-[10px] text-muted-foreground uppercase tracking-wider text-right">
          All day
        </div>
        {days.map((d) => {
          const list = (byDay.get(format(d, 'yyyy-MM-dd')) || []).filter((t) => !taskMinutes(t));
          return (
            <div key={d.toISOString()} className="p-1.5 space-y-1 border-l border-border/40 min-h-[42px]">
              {list.map((t) => (
                <div
                  key={t.id}
                  title={t.title}
                  className={cn(
                    'text-[11px] px-2 py-1 rounded-lg truncate font-medium border',
                    t.completed && 'opacity-50 line-through'
                  )}
                  style={{
                    backgroundColor: `${t.color || '#8E8E93'}22`,
                    borderColor: `${t.color || '#8E8E93'}55`,
                  }}
                >
                  {t.title}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Hour grid */}
      <div ref={scrollRef} className="relative max-h-[560px] overflow-y-auto">
        <div
          className="grid relative"
          style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(0,1fr))` }}
        >
          {/* Hour labels */}
          <div>
            {hours.map((h) => (
              <div
                key={h}
                className="relative text-[10px] text-muted-foreground text-right pr-2"
                style={{ height: SLOT_HEIGHT }}
              >
                <span className="absolute -top-1.5 right-2">{hourLabel(h)}</span>
              </div>
            ))}
          </div>

          {days.map((d) => {
            const list = (byDay.get(format(d, 'yyyy-MM-dd')) || [])
              .map((t) => ({ t, mins: taskMinutes(t) }))
              .filter((x) => x.mins !== null) as { t: Task; mins: number }[];

            return (
              <div key={d.toISOString()} className="relative border-l border-border/40">
                {hours.map((h) => (
                  <div key={h} className="border-b border-border/30" style={{ height: SLOT_HEIGHT }} />
                ))}

                {list.map(({ t, mins }) => {
                  const top = ((mins - START_HOUR * 60) / 60) * SLOT_HEIGHT;
                  if (top < 0) return null;
                  return (
                    <div
                      key={t.id}
                      className={cn(
                        'absolute left-1 right-1 rounded-xl px-2.5 py-1.5 overflow-hidden border backdrop-blur-sm shadow-sm',
                        t.completed && 'opacity-50'
                      )}
                      style={{
                        top,
                        height: SLOT_HEIGHT - 6,
                        backgroundColor: `${t.color || '#8E8E93'}26`,
                        borderColor: `${t.color || '#8E8E93'}66`,
                        borderLeft: `3px solid ${t.color || '#8E8E93'}`,
                      }}
                      title={t.title}
                    >
                      <p className={cn('text-xs font-semibold truncate text-foreground', t.completed && 'line-through')}>
                        {t.title}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">{t.time}</p>
                    </div>
                  );
                })}

                {isSameDay(d, new Date()) && nowOffset !== null && (
                  <div className="absolute left-0 right-0 pointer-events-none" style={{ top: nowOffset }}>
                    <div className="h-px bg-destructive/80" />
                    <div className="w-2 h-2 rounded-full bg-destructive -mt-1 -ml-1" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
