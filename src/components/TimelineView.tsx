import React, { useMemo, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import {
  format,
  addDays,
  startOfWeek,
  isToday,
  isTomorrow,
  isPast,
  parseISO,
  startOfDay,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  GanttChartSquare,
  CheckCircle2,
  Circle,
  Clock,
  Timer,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PRIORITY_COLORS, Task } from '@/types';
import { TaskPopup } from './Calendar/TaskPopup';
import { formatTimeLabel } from './Calendar/calendarUtils';

type Range = 7 | 14 | 30;
type Status = 'all' | 'open' | 'done';

export function TimelineView() {
  const { tasks, setSelectedDate, updateTask } = useApp();
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date(), { weekStartsOn: 0 }));
  const [range, setRange] = useState<Range>(14);
  const [status, setStatus] = useState<Status>('all');
  const [popupDate, setPopupDate] = useState<Date | null>(null);

  const days = useMemo(
    () => Array.from({ length: range }, (_, i) => addDays(anchor, i)),
    [anchor, range]
  );

  const groups = useMemo(() => {
    const first = format(days[0], 'yyyy-MM-dd');
    const last = format(days[days.length - 1], 'yyyy-MM-dd');

    const inRange = (tasks || []).filter(
      (t) => t.date >= first && t.date <= last &&
        (status === 'all' || (status === 'done' ? t.completed : !t.completed))
    );

    const map = new Map<string, Task[]>();
    inRange.forEach((t) => {
      if (!map.has(t.date)) map.set(t.date, []);
      map.get(t.date)!.push(t);
    });

    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, items]) => ({
        date,
        items: items.sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99')),
      }));
  }, [tasks, days, status]);

  const totals = useMemo(() => {
    const all = groups.flatMap((g) => g.items);
    return { total: all.length, done: all.filter((t) => t.completed).length };
  }, [groups]);

  const dayLabel = (dateStr: string) => {
    const d = parseISO(dateStr);
    if (isToday(d)) return 'Today';
    if (isTomorrow(d)) return 'Tomorrow';
    return format(d, 'EEEE');
  };

  const progress = totals.total ? Math.round((totals.done / totals.total) * 100) : 0;

  return (
    <div className="w-full space-y-4 animate-fade-in">
      {/* Header */}
      <header className="ios-card px-4 sm:px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-ios-purple/10 border border-ios-purple/20 flex items-center justify-center shrink-0">
            <GanttChartSquare className="w-5 h-5 text-ios-purple" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground leading-tight">
              Timeline
            </h1>
            <p className="text-xs text-muted-foreground truncate">
              {format(days[0], 'MMM d')} – {format(days[days.length - 1], 'MMM d, yyyy')} ·{' '}
              {totals.done}/{totals.total} completed
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
            {(['all', 'open', 'done'] as Status[]).map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-all',
                  status === s
                    ? 'bg-card text-foreground border border-border shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
            {([7, 14, 30] as Range[]).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn(
                  'px-2.5 py-1.5 text-xs font-medium rounded-lg transition-all',
                  range === r
                    ? 'bg-card text-foreground border border-border shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {r}d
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

      {/* Progress strip */}
      <div className="ios-card px-4 sm:px-5 py-3 flex items-center gap-3">
        <div className="h-2 flex-1 rounded-full bg-secondary overflow-hidden">
          <div
            className="h-full rounded-full bg-ios-green transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs font-semibold text-muted-foreground w-10 text-right">
          {progress}%
        </span>
      </div>

      {/* Fixed-height activity stream */}
      <section className="ios-card overflow-hidden">
        <div className="h-[calc(100vh-360px)] min-h-[320px] max-h-[640px] overflow-y-auto scroll-smooth">
          {groups.length === 0 ? (
            <div className="py-20 text-center">
              <div className="w-12 h-12 rounded-2xl bg-secondary border border-border mx-auto mb-3 flex items-center justify-center">
                <GanttChartSquare className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">Nothing scheduled here</p>
              <p className="text-xs text-muted-foreground mt-1">
                Add tasks from the calendar and they appear on this timeline.
              </p>
            </div>
          ) : (
            groups.map((group) => {
              const d = parseISO(group.date);
              const overdue = isPast(startOfDay(d)) && !isToday(d);
              return (
                <div key={group.date}>
                  {/* Sticky day header */}
                  <div className="sticky top-0 z-10 flex items-center gap-3 px-4 sm:px-5 py-2 bg-card/95 backdrop-blur border-y border-border">
                    <span
                      className={cn(
                        'w-8 h-8 rounded-xl flex items-center justify-center text-sm font-semibold shrink-0',
                        isToday(d)
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-foreground'
                      )}
                    >
                      {format(d, 'd')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground leading-tight">
                        {dayLabel(group.date)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {format(d, 'MMM d, yyyy')} · {group.items.filter((i) => i.completed).length}/
                        {group.items.length} done
                      </p>
                    </div>
                  </div>

                  {/* Rows */}
                  <ul className="px-3 sm:px-5 py-2 space-y-1.5">
                    {group.items.map((t) => {
                      const color = t.color || '#8E8E93';
                      const canComplete = isToday(d) || t.completed;
                      return (
                        <li key={t.id}>
                          <div
                            className={cn(
                              'group flex items-center gap-3 pl-3 pr-2 py-2 rounded-xl border border-border bg-secondary/40 hover:bg-secondary transition-colors',
                              t.completed && 'opacity-60'
                            )}
                            style={{ borderLeft: `3px solid ${color}` }}
                          >
                            <button
                              onClick={() =>
                                canComplete && updateTask(t.id, { completed: !t.completed })
                              }
                              disabled={!canComplete}
                              className="shrink-0"
                              aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                            >
                              {t.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-ios-green" />
                              ) : (
                                <Circle
                                  className={cn('w-4 h-4', !canComplete && 'opacity-40')}
                                  style={{ color }}
                                />
                              )}
                            </button>

                            <button
                              onClick={() => {
                                setSelectedDate(d);
                                setPopupDate(d);
                              }}
                              className="flex-1 min-w-0 text-left"
                            >
                              <p
                                className={cn(
                                  'text-sm font-medium text-foreground truncate',
                                  t.completed && 'line-through'
                                )}
                              >
                                {t.title}
                              </p>
                              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 truncate">
                                <Clock className="w-3 h-3 shrink-0" />
                                {t.allDay || !t.time
                                  ? 'All-day'
                                  : `${formatTimeLabel(t.time)}${
                                      t.endTime ? ` – ${formatTimeLabel(t.endTime)}` : ''
                                    }`}
                                {t.tag ? ` · ${t.tag}` : ''}
                                {t.autoComplete && (
                                  <span className="inline-flex items-center gap-0.5 text-ios-green">
                                    <Timer className="w-3 h-3" /> auto
                                  </span>
                                )}
                              </p>
                            </button>

                            <span
                              className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize"
                              style={{
                                backgroundColor: `${PRIORITY_COLORS[t.priority]}1f`,
                                color: PRIORITY_COLORS[t.priority],
                              }}
                            >
                              {t.priority}
                            </span>

                            {overdue && !t.completed && (
                              <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-ios-orange/15 text-ios-orange">
                                missed
                              </span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </div>
      </section>

      {popupDate && <TaskPopup date={popupDate} onClose={() => setPopupDate(null)} />}
    </div>
  );
}
