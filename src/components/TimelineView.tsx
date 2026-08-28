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
import {
  ChevronLeft,
  ChevronRight,
  GanttChartSquare,
  CheckCircle2,
  Circle,
  Flag,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PRIORITY_COLORS } from '@/types';
import { TaskPopup } from './Calendar/TaskPopup';

const COL_WIDTH = 68;
const LANE_LABEL_WIDTH = 200;

type Range = 14 | 30;

export function TimelineView() {
  const { tasks, setSelectedDate } = useApp();
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date(), { weekStartsOn: 0 }));
  const [range, setRange] = useState<Range>(14);
  const [popupDate, setPopupDate] = useState<Date | null>(null);

  const days = useMemo(
    () => Array.from({ length: range }, (_, i) => addDays(anchor, i)),
    [anchor, range]
  );

  const lanes = useMemo(() => {
    const start = days[0];
    const end = addDays(days[days.length - 1], 1);
    const inRange = (tasks || []).filter((t) => {
      const s = parseISO(t.date);
      const e = t.endDate ? parseISO(t.endDate) : s;
      return e >= start && s <= end;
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
        done: items.filter((i) => i.completed).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [tasks, days]);

  const totalWidth = days.length * COL_WIDTH;

  return (
    <div className="w-full space-y-5 animate-fade-in">
      {/* Header */}
      <header className="ios-card px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-ios-purple/10 border border-ios-purple/20 flex items-center justify-center">
            <GanttChartSquare className="w-5 h-5 text-ios-purple" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground leading-tight">
              Timeline
            </h1>
            <p className="text-xs text-muted-foreground">
              {format(days[0], 'MMM d')} – {format(days[days.length - 1], 'MMM d, yyyy')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
            {([14, 30] as Range[]).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium rounded-lg transition-all',
                  range === r
                    ? 'bg-card text-foreground border border-border shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {r} days
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
            <button
              onClick={() => setAnchor(addDays(anchor, -7))}
              className="p-2 rounded-lg hover:bg-card transition-colors"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAnchor(startOfWeek(new Date(), { weekStartsOn: 0 }))}
              className="px-3 py-1.5 text-xs font-medium rounded-lg hover:bg-card transition-colors"
            >
              Today
            </button>
            <button
              onClick={() => setAnchor(addDays(anchor, 7))}
              className="p-2 rounded-lg hover:bg-card transition-colors"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <section className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <div style={{ minWidth: totalWidth + LANE_LABEL_WIDTH }}>
            {/* Date header */}
            <div className="flex sticky top-0 z-10 bg-muted/60 backdrop-blur border-b border-border">
              <div
                className="shrink-0 px-4 py-3 text-[10px] uppercase tracking-widest text-muted-foreground font-semibold"
                style={{ width: LANE_LABEL_WIDTH }}
              >
                Track
              </div>
              {days.map((d) => (
                <div
                  key={d.toISOString()}
                  className={cn(
                    'shrink-0 py-2 text-center border-l border-border',
                    isWeekend(d) && 'bg-background/50'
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
              <div className="py-16 text-center">
                <div className="w-12 h-12 rounded-2xl bg-secondary border border-border mx-auto mb-3 flex items-center justify-center">
                  <GanttChartSquare className="w-5 h-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">Nothing scheduled here</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Add tasks from the calendar and they appear on this timeline.
                </p>
              </div>
            ) : (
              lanes.map((lane) => (
                <div key={lane.name} className="flex border-b border-border last:border-b-0">
                  <div className="shrink-0 px-4 py-4" style={{ width: LANE_LABEL_WIDTH }}>
                    <p className="text-sm font-semibold text-foreground truncate">{lane.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {lane.done}/{lane.items.length} completed
                    </p>
                  </div>

                  <div className="relative flex-1" style={{ minWidth: totalWidth }}>
                    {/* Grid columns */}
                    <div className="absolute inset-0 flex">
                      {days.map((d) => (
                        <div
                          key={d.toISOString()}
                          className={cn(
                            'border-l border-border/70 h-full',
                            isWeekend(d) && 'bg-muted/30',
                            isToday(d) && 'bg-primary/[0.05]'
                          )}
                          style={{ width: COL_WIDTH }}
                        />
                      ))}
                    </div>

                    {/* Bars */}
                    <div className="relative py-2 space-y-1.5">
                      {lane.items.map((t) => {
                        const start = parseISO(t.date);
                        const end = t.endDate ? parseISO(t.endDate) : start;
                        const offset = differenceInCalendarDays(start, days[0]);
                        const span = Math.max(1, differenceInCalendarDays(end, start) + 1);
                        const clampedOffset = Math.max(0, offset);
                        const visibleSpan = Math.min(
                          span - (clampedOffset - offset),
                          days.length - clampedOffset
                        );
                        if (visibleSpan <= 0 || clampedOffset >= days.length) return null;
                        const color = t.color || '#8E8E93';
                        return (
                          <button
                            key={t.id}
                            onClick={() => {
                              setSelectedDate(start);
                              setPopupDate(start);
                            }}
                            className="relative block text-left"
                            style={{
                              marginLeft: clampedOffset * COL_WIDTH + 4,
                              width: Math.max(visibleSpan * COL_WIDTH - 8, COL_WIDTH * 1.6),
                            }}
                          >
                            <div
                              className={cn(
                                'flex items-center gap-2 px-2.5 py-2 rounded-xl border shadow-sm transition-transform hover:scale-[1.01]',
                                t.completed && 'opacity-60'
                              )}
                              style={{
                                backgroundColor: `${color}1f`,
                                borderColor: `${color}59`,
                                borderLeft: `3px solid ${color}`,
                              }}
                              title={t.title}
                            >
                              {t.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-ios-green" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 shrink-0" style={{ color }} />
                              )}
                              <div className="min-w-0">
                                <p
                                  className={cn(
                                    'text-xs font-semibold text-foreground truncate',
                                    t.completed && 'line-through'
                                  )}
                                >
                                  {t.title}
                                </p>
                                <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1">
                                  <Flag
                                    className="w-2.5 h-2.5"
                                    style={{ color: PRIORITY_COLORS[t.priority] }}
                                  />
                                  {t.priority}
                                  {t.time ? ` • ${t.time}` : ''}
                                  {span > 1 ? ` • ${span}d` : ''}
                                </p>
                              </div>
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

      {popupDate && <TaskPopup date={popupDate} onClose={() => setPopupDate(null)} />}
    </div>
  );
}
