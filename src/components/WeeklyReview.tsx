import React, { useMemo, useState } from 'react';
import { addDays, format, parseISO, startOfWeek } from 'date-fns';
import { ArrowRight, CalendarCheck2, ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import type { Task } from '@/types';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';

export function WeeklyReview() {
  const { tasks, updateTask } = useApp();
  const [offset, setOffset] = useState(0);
  const start = startOfWeek(addDays(new Date(), offset * 7), { weekStartsOn: 0 });
  const days = Array.from({ length: 7 }, (_, i) => format(addDays(start, i), 'yyyy-MM-dd'));
  const today = format(new Date(), 'yyyy-MM-dd');

  const data = useMemo(() => {
    const week = tasks.filter((t) => days.includes(t.date));
    const done = week.filter((t) => t.completed);
    const open = week.filter((t) => !t.completed && !t.isShared && t.date <= today);
    const perDay = days.map((d) => ({ d, total: week.filter((t) => t.date === d).length, done: done.filter((t) => t.date === d).length }));
    const best = [...perDay].sort((a, b) => b.done - a.done)[0];
    const wins = done.filter((t) => t.priority === 'high').concat(done.filter((t) => t.priority !== 'high')).slice(0, 3);
    return { week, done, open, perDay, best, wins, rate: week.length ? Math.round((done.length / week.length) * 100) : 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, days.join(), today]);

  const max = Math.max(1, ...data.perDay.map((p) => p.total));

  const moveToNextWeek = (t: Task) => updateTask(t.id, { date: format(addDays(parseISO(t.date), 7), 'yyyy-MM-dd') });

  const moveAll = async () => {
    let moved = 0;
    for (const t of data.open) if (await moveToNextWeek(t)) moved++;
    if (moved) toast.success(`Moved ${moved} task${moved === 1 ? '' : 's'} to next week`);
  };

  return (
    <div className="w-full space-y-4 animate-fade-in">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Weekly Review</h1>
          <p className="text-sm text-muted-foreground">{format(start, 'MMM d')} – {format(addDays(start, 6), 'MMM d, yyyy')}</p>
        </div>
        <div className="flex gap-1">
          <Button variant="outline" size="icon" className="rounded-xl" onClick={() => setOffset((o) => o - 1)} aria-label="Previous week"><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" className="rounded-xl" onClick={() => setOffset((o) => o + 1)} disabled={offset >= 0} aria-label="Next week"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[['Completed', data.done.length], ['Unfinished', data.open.length], ['Completion', `${data.rate}%`]].map(([l, v]) => (
          <div key={l} className="ios-card p-3 sm:p-4 text-center">
            <p className="text-2xl font-bold text-foreground tabular-nums">{v}</p>
            <p className="text-xs text-muted-foreground">{l}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="ios-card p-4 sm:p-5">
          <h2 className="mb-3 font-semibold text-foreground">Your week at a glance</h2>
          <div className="flex h-36 items-end gap-2">
            {data.perDay.map((p) => (
              <div key={p.d} className="flex flex-1 flex-col items-center gap-1">
                <div className="relative w-full flex-1 flex items-end">
                  <div className="w-full rounded-lg bg-muted" style={{ height: `${(p.total / max) * 100}%` }}>
                    <div className="w-full rounded-lg bg-primary" style={{ height: p.total ? `${(p.done / p.total) * 100}%` : 0, marginTop: 'auto' }} />
                  </div>
                </div>
                <span className={`text-[11px] ${p.d === today ? 'font-bold text-primary' : 'text-muted-foreground'}`}>{format(parseISO(p.d), 'EEEEE')}</span>
              </div>
            ))}
          </div>
          {data.best?.done > 0 && (
            <p className="mt-3 text-sm text-muted-foreground">Best day: <span className="font-semibold text-foreground">{format(parseISO(data.best.d), 'EEEE')}</span> with {data.best.done} done.</p>
          )}
        </section>

        <section className="ios-card p-4 sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-foreground"><Trophy className="h-4 w-4 text-primary" /> Top wins</h2>
          {data.wins.length ? (
            <ul className="space-y-2">{data.wins.map((t) => (
              <li key={t.id} className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm text-foreground">
                <CalendarCheck2 className="h-4 w-4 shrink-0 text-primary" /><span className="truncate">{t.title}</span>
              </li>))}</ul>
          ) : <p className="text-sm text-muted-foreground">No completed tasks this week yet.</p>}
        </section>
      </div>

      <section className="ios-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold text-foreground">Unfinished tasks</h2>
          {data.open.length > 0 && (
            <Button size="sm" className="rounded-xl" onClick={moveAll}>Move all to next week <ArrowRight className="ml-1 h-4 w-4" /></Button>
          )}
        </div>
        {data.open.length ? (
          <ul className="space-y-1.5">{data.open.map((t) => (
            <li key={t.id} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2">
              <span className="w-12 shrink-0 text-xs text-muted-foreground">{format(parseISO(t.date), 'EEE')}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">{t.title}</span>
              <Button variant="ghost" size="sm" className="h-7 rounded-lg text-xs" onClick={async () => { if (await moveToNextWeek(t)) toast.success('Moved to next week'); }}>Next week</Button>
            </li>))}</ul>
        ) : <p className="text-sm text-muted-foreground">Nothing left behind. Great week!</p>}
      </section>
    </div>
  );
}
