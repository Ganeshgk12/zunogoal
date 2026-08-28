import React, { useMemo, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import {
  format,
  addDays,
  startOfWeek,
  differenceInCalendarDays,
  isToday,
  isWeekend,
  parseISO,
} from 'date-fns';
import { ChevronLeft, ChevronRight, GanttChartSquare, CheckCircle2, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScheduleGrid } from './Calendar/ScheduleGrid';

const COL_WIDTH = 64;

type Range = 14 | 30;
type Mode = 'day' | 'week' | 'timeline';

export function TimelineView() {
  const { tasks, setSelectedDate } = useApp();
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date(), { weekStartsOn: 0 }));
  const [range, setRange] = useState<Range>(14);
  const [mode, setMode] = useState<Mode>('timeline');
  const [scheduleAnchor, setScheduleAnchor] = useState(() => new Date());

  const days = useMemo(
    () => Array.from({ length: range }, (_, i) => addDays(anchor, i)),
    [anchor, range]
  );

  const lanes = useMemo(() => {
    const start = days[0];
    const end = days[days.length - 1];
    const inRange = (tasks || []).filter((t) => {
      const d = parseISO(t.date);
      return d >= start && d <= addDays(end, 1);
    });

    const map = new Map<string, typeof inRange>();
    inRange.forEach((t) => {
      const key = t.tag?.trim() || 'General';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    });

    return Array.from(map.entries())
      .map(([name, items]) => ({
        name,
        items: items.sort((a, b) => a.date.localeCompare(b.date)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [tasks, days]);

  const totalWidth = days.length * COL_WIDTH;

  return (
    <div className="w-full space-y-5 animate-fade-in">
      {/* Header */}
      <header className="ios-card px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <GanttChartSquare className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-foreground leading-tight">Timeline</h1>
            <p className="text-xs text-muted-foreground">
              {mode === 'timeline'
                ? `${format(days[0], 'MMM d')} – ${format(days[days.length - 1], 'MMM d, yyyy')}`
                : format(scheduleAnchor, 'EEEE, MMMM d, yyyy')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/60 border border-border/40">
            {(['day', 'week', 'timeline'] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors',
                  mode === m ? 'bg-primary text-primary-foreground' : 'hover:bg-background/80'
                )}
              >
                {m}
              </button>
            ))}
          </div>

          {mode === 'timeline' && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/60 border border-border/40">
              {([14, 30] as Range[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors',
                    range === r ? 'bg-primary text-primary-foreground' : 'hover:bg-background/80'
                  )}
                >
                  {r} days
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/60 border border-border/40">
            <button
              onClick={() =>
                mode === 'timeline'
                  ? setAnchor(addDays(anchor, -7))
                  : setScheduleAnchor(addDays(scheduleAnchor, mode === 'day' ? -1 : -7))
              }
              className="p-2 rounded-lg hover:bg-background/80 transition-colors"
              aria-label="Previous"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setAnchor(startOfWeek(new Date(), { weekStartsOn: 0 }));
                setScheduleAnchor(new Date());
              }}
              className="px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-background/80 transition-colors"
            >
              Today
            </button>
            <button
              onClick={() =>
                mode === 'timeline'
                  ? setAnchor(addDays(anchor, 7))
                  : setScheduleAnchor(addDays(scheduleAnchor, mode === 'day' ? 1 : 7))
              }
              className="p-2 rounded-lg hover:bg-background/80 transition-colors"
              aria-label="Next"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {mode !== 'timeline' ? (
        <section className="ios-card overflow-hidden">
          <ScheduleGrid
            mode={mode}
            anchorDate={scheduleAnchor}
            onSelectDay={(d) => {
              setScheduleAnchor(d);
              setSelectedDate(d);
            }}
          />
        </section>
      ) : (
      <section className="ios-card overflow-hidden">

        <div className="overflow-x-auto">
          <div style={{ minWidth: totalWidth + 200 }}>
            {/* Date header */}
            <div className="flex sticky top-0 z-10 bg-card/95 backdrop-blur border-b border-border/60">
              <div className="w-[200px] shrink-0 px-4 py-3 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                Track
              </div>
              {days.map((d) => (
                <div
                  key={d.toISOString()}
                  className={cn(
                    'shrink-0 py-2 text-center border-l border-border/40',
                    isWeekend(d) && 'bg-secondary/40'
                  )}
                  style={{ width: COL_WIDTH }}
                >
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {format(d, 'EEE')}
                  </p>
                  <p
                    className={cn(
                      'text-sm font-semibold mx-auto w-7 h-7 flex items-center justify-center rounded-full',
                      isToday(d) ? 'bg-primary text-primary-foreground' : 'text-foreground'
                    )}
                  >
                    {format(d, 'd')}
                  </p>
                </div>
              ))}
            </div>

            {/* Lanes */}
            {lanes.length === 0 ? (
              <div className="py-16 text-center text-sm text-muted-foreground">
                No tasks in this range. Add tasks from the calendar to see them here.
              </div>
            ) : (
              lanes.map((lane) => (
                <div key={lane.name} className="flex border-b border-border/40 last:border-b-0">
                  <div className="w-[200px] shrink-0 px-4 py-4">
                    <p className="text-sm font-semibold text-foreground truncate">{lane.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {lane.items.length} {lane.items.length === 1 ? 'task' : 'tasks'}
                    </p>
                  </div>

                  <div className="relative flex-1" style={{ minWidth: totalWidth }}>
                    {/* Grid columns */}
                    <div className="absolute inset-0 flex">
                      {days.map((d) => (
                        <div
                          key={d.toISOString()}
                          className={cn(
                            'border-l border-border/30 h-full',
                            isWeekend(d) && 'bg-secondary/30',
                            isToday(d) && 'bg-primary/5'
                          )}
                          style={{ width: COL_WIDTH }}
                        />
                      ))}
                    </div>

                    {/* Bars */}
                    <div className="relative py-2 space-y-1.5">
                      {lane.items.map((t) => {
                        const offset = differenceInCalendarDays(parseISO(t.date), days[0]);
                        if (offset < 0 || offset >= days.length) return null;
                        const color = t.color || 'hsl(var(--primary))';
                        return (
                          <button
                            key={t.id}
                            onClick={() => setSelectedDate(parseISO(t.date))}
                            className="relative block text-left"
                            style={{ marginLeft: offset * COL_WIDTH + 4, width: COL_WIDTH * 2 - 8 }}
                          >
                            <div
                              className={cn(
                                'flex items-center gap-2 px-2.5 py-2 rounded-xl border shadow-sm transition-transform hover:scale-[1.02]',
                                t.completed && 'opacity-60'
                              )}
                              style={{
                                backgroundColor: `${color}22`,
                                borderColor: `${color}55`,
                                borderLeft: `3px solid ${color}`,
                              }}
                              title={t.title}
                            >
                              {t.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color }} />
                              ) : (
                                <Circle className="w-3.5 h-3.5 shrink-0" style={{ color }} />
                              )}
                              <span
                                className={cn(
                                  'text-[11px] font-medium truncate text-foreground',
                                  t.completed && 'line-through'
                                )}
                              >
                                {t.time ? `${t.time} · ` : ''}
                                {t.title}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
      )}
    </div>
  );
}
