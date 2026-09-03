import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import {
  format,
  addDays,
  startOfWeek,
  isToday,
  isWeekend,
  parseISO,
  differenceInCalendarDays,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  GanttChartSquare,
  CheckCircle2,
  Circle,
  Search,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PRIORITY_COLORS, Task } from '@/types';
import { TaskPopup } from './Calendar/TaskPopup';
import { formatTimeLabel } from './Calendar/calendarUtils';

type Range = 7 | 14 | 30;
type Status = 'all' | 'open' | 'done';

const ROW_H = 40;
const LABEL_W = 260;

export function TimelineView() {
  const { tasks, setSelectedDate, updateTask } = useApp();
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [range, setRange] = useState<Range>(14);
  const [status, setStatus] = useState<Status>('all');
  const [query, setQuery] = useState('');
  const [popupDate, setPopupDate] = useState<Date | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const dayW = range === 7 ? 130 : range === 14 ? 84 : 52;

  const days = useMemo(
    () => Array.from({ length: range }, (_, i) => addDays(anchor, i)),
    [anchor, range]
  );

  const firstStr = format(days[0], 'yyyy-MM-dd');
  const lastStr = format(days[days.length - 1], 'yyyy-MM-dd');

  /** Lanes = tag groups, each holding tasks that intersect the visible window. */
  const lanes = useMemo(() => {
    const visible = (tasks || []).filter((t) => {
      const start = t.date;
      const end = t.endDate || t.date;
      if (end < firstStr || start > lastStr) return false;
      if (status === 'done' && !t.completed) return false;
      if (status === 'open' && t.completed) return false;
      if (query && !t.title.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });

    const map = new Map<string, Task[]>();
    visible.forEach((t) => {
      const key = t.tag?.trim() || 'General';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    });

    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, items]) => ({
        name,
        items: items.sort(
          (a, b) =>
            a.date.localeCompare(b.date) ||
            (a.time || '99:99').localeCompare(b.time || '99:99')
        ),
      }));
  }, [tasks, firstStr, lastStr, status, query]);

  const stats = useMemo(() => {
    const all = lanes.flatMap((l) => l.items);
    return { total: all.length, done: all.filter((t) => t.completed).length };
  }, [lanes]);
  const progress = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;

  const geometry = (t: Task) => {
    const start = parseISO(t.date);
    const end = parseISO(t.endDate || t.date);
    const rawOffset = differenceInCalendarDays(start, days[0]);
    const rawSpan = differenceInCalendarDays(end, start) + 1;
    const offset = Math.max(0, rawOffset);
    const span = Math.max(1, Math.min(rawSpan + Math.min(0, rawOffset), range - offset));
    return { left: offset * dayW, width: span * dayW - 6 };
  };

  const todayIndex = days.findIndex((d) => isToday(d));
  const gridW = range * dayW;

  return (
    <div className="w-full space-y-4 animate-fade-in">
      {/* Toolbar */}
      <header className="ios-card px-4 sm:px-5 py-3.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-ios-purple/10 border border-ios-purple/20 flex items-center justify-center shrink-0">
            <GanttChartSquare className="w-5 h-5 text-ios-purple" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight leading-tight">Timeline</h1>
            <p className="text-xs text-muted-foreground truncate">
              {format(days[0], 'MMM d')} – {format(days[days.length - 1], 'MMM d, yyyy')} ·{' '}
              {stats.done}/{stats.total} completed · {progress}%
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks"
              className="h-9 w-40 pl-8 pr-3 text-xs rounded-xl bg-secondary border border-border focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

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
              onClick={() => setAnchor(startOfWeek(new Date(), { weekStartsOn: 1 }))}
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

      {/* Gantt chart */}
      <section className="ios-card overflow-hidden">
        <div
          ref={scrollRef}
          className="h-[calc(100vh-300px)] min-h-[360px] max-h-[680px] overflow-auto"
        >
          <div style={{ width: LABEL_W + gridW, minWidth: '100%' }} className="relative">
            {/* Header row */}
            <div className="sticky top-0 z-30 flex bg-card/95 backdrop-blur border-b border-border">
              <div
                className="sticky left-0 z-10 shrink-0 bg-card/95 backdrop-blur border-r border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-end"
                style={{ width: LABEL_W }}
              >
                Task
              </div>
              <div className="flex" style={{ width: gridW }}>
                {days.map((d) => (
                  <div
                    key={d.toISOString()}
                    className={cn(
                      'shrink-0 text-center py-2 border-r border-border/60',
                      isWeekend(d) && 'bg-secondary/50'
                    )}
                    style={{ width: dayW }}
                  >
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {format(d, 'EEE')}
                    </p>
                    <p
                      className={cn(
                        'mx-auto mt-0.5 w-6 h-6 leading-6 rounded-lg text-xs font-semibold',
                        isToday(d) ? 'bg-primary text-primary-foreground' : 'text-foreground'
                      )}
                    >
                      {format(d, 'd')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Today marker */}
            {todayIndex >= 0 && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-px bg-primary/50 z-20"
                style={{ left: LABEL_W + todayIndex * dayW + dayW / 2 }}
              />
            )}

            {lanes.length === 0 ? (
              <div className="py-24 text-center">
                <div className="w-12 h-12 rounded-2xl bg-secondary border border-border mx-auto mb-3 flex items-center justify-center">
                  <GanttChartSquare className="w-5 h-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">Nothing scheduled in this window</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Change the range or add tasks from the calendar.
                </p>
              </div>
            ) : (
              lanes.map((lane) => (
                <div key={lane.name}>
                  {/* Lane header */}
                  <div className="flex bg-secondary/60 border-y border-border">
                    <div
                      className="sticky left-0 z-10 shrink-0 bg-secondary/95 backdrop-blur border-r border-border px-4 py-1.5"
                      style={{ width: LABEL_W }}
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
                        {lane.name} · {lane.items.length}
                      </p>
                    </div>
                    <div style={{ width: gridW }} />
                  </div>

                  {lane.items.map((t) => {
                    const { left, width } = geometry(t);
                    const color = t.color || '#8E8E93';
                    const d = parseISO(t.date);
                    const canComplete = isToday(d) || t.completed;
                    return (
                      <div
                        key={t.id}
                        className="flex group hover:bg-secondary/40 transition-colors"
                        style={{ height: ROW_H }}
                      >
                        {/* Label cell */}
                        <div
                          className="sticky left-0 z-10 shrink-0 bg-card group-hover:bg-secondary/60 border-r border-b border-border flex items-center gap-2 px-3"
                          style={{ width: LABEL_W }}
                        >
                          <button
                            onClick={() =>
                              canComplete && updateTask(t.id, { completed: !t.completed })
                            }
                            disabled={!canComplete}
                            aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                            className="shrink-0"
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
                            className="min-w-0 flex-1 text-left"
                          >
                            <p
                              className={cn(
                                'text-xs font-medium truncate',
                                t.completed && 'line-through opacity-60'
                              )}
                            >
                              {t.title}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {t.allDay || !t.time
                                ? 'All-day'
                                : `${formatTimeLabel(t.time)}${
                                    t.endTime ? ` – ${formatTimeLabel(t.endTime)}` : ''
                                  }`}
                            </p>
                          </button>
                          <span
                            className="shrink-0 w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: PRIORITY_COLORS[t.priority] }}
                            title={`${t.priority} priority`}
                          />
                        </div>

                        {/* Grid + bar */}
                        <div className="relative border-b border-border" style={{ width: gridW }}>
                          <div className="absolute inset-0 flex">
                            {days.map((d2) => (
                              <div
                                key={d2.toISOString()}
                                className={cn(
                                  'shrink-0 border-r border-border/40',
                                  isWeekend(d2) && 'bg-secondary/40'
                                )}
                                style={{ width: dayW }}
                              />
                            ))}
                          </div>
                          <button
                            onClick={() => {
                              setSelectedDate(d);
                              setPopupDate(d);
                            }}
                            className={cn(
                              'absolute top-1/2 -translate-y-1/2 h-6 rounded-full flex items-center gap-1.5 px-2.5 text-[10px] font-semibold overflow-hidden transition-transform hover:scale-[1.02] shadow-sm',
                              t.completed && 'opacity-60'
                            )}
                            style={{
                              left: left + 3,
                              width,
                              backgroundColor: `${color}26`,
                              border: `1px solid ${color}`,
                              color,
                            }}
                            title={t.title}
                          >
                            <span
                              className="shrink-0 w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                            <span className="truncate">
                              {t.allDay || !t.time ? t.title : `${formatTimeLabel(t.time)} ${t.title}`}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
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
