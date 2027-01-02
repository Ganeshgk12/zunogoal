import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Sparkles, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { planDay } from '@/lib/dayPlanner';

export function SmartDayPlanner() {
  const { tasks, updateTask } = useApp();
  const [busy, setBusy] = useState(false);
  const now = new Date();
  const today = format(now, 'yyyy-MM-dd');
  const { planned, unplaced } = useMemo(
    () => planDay(tasks, today, now.getHours() * 60 + now.getMinutes()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tasks, today],
  );

  const apply = async () => {
    setBusy(true);
    let saved = 0;
    for (const p of planned) {
      if (await updateTask(p.task.id, { time: p.time, endTime: p.endTime, allDay: false })) saved++;
    }
    setBusy(false);
    if (saved) toast.success(`Planned ${saved} task${saved === 1 ? '' : 's'} into your day`);
  };

  return (
    <section className="ios-card p-4 sm:p-5 space-y-3 animate-fade-in">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary"><Wand2 className="h-4 w-4" /></div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">Smart Day Planner</h2>
          <p className="text-xs text-muted-foreground">Fits today's unscheduled tasks into free time</p>
        </div>
      </div>

      {planned.length === 0 && unplaced.length === 0 ? (
        <p className="rounded-xl bg-muted/50 px-3 py-4 text-center text-sm text-muted-foreground">
          Nothing to plan — every task today already has a time.
        </p>
      ) : (
        <>
          <ul className="space-y-1.5">
            {planned.map((p) => (
              <li key={p.task.id} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2">
                <span className="w-24 shrink-0 text-xs font-semibold tabular-nums text-primary">{p.time}–{p.endTime}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">{p.task.title}</span>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{p.task.priority}</span>
              </li>
            ))}
            {unplaced.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
                <span className="w-24 shrink-0 text-xs">No room today</span>
                <span className="truncate">{t.title}</span>
              </li>
            ))}
          </ul>
          {planned.length > 0 && (
            <Button className="w-full rounded-xl" onClick={apply} disabled={busy}>
              <Sparkles className="mr-2 h-4 w-4" /> {busy ? 'Planning…' : 'Plan my day'}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
