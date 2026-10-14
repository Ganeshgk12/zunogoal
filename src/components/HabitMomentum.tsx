import React, { useState } from 'react';
import { format } from 'date-fns';
import { ArrowRight, Check, Loader2, Sparkles, TrendingUp } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getHabitMomentum } from './habitMomentumRules';

export function HabitMomentum() {
  const { habits, habitCompletions, toggleHabitCompletion, setCurrentView } = useApp();
  const [suggestion, setSuggestion] = useState(0);
  const [saving, setSaving] = useState(false);
  const today = new Date();
  const { days, pending, completedCount } = getHabitMomentum(habits, habitCompletions, today);
  const next = pending[suggestion % Math.max(1, pending.length)];
  const allDone = habits.length > 0 && pending.length === 0;

  const complete = async () => {
    if (!next || saving) return;
    setSaving(true);
    try {
      await toggleHabitCompletion(next.id, format(today, 'yyyy-MM-dd'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-label="Daily check-in" className="ios-card min-w-0 overflow-hidden p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <TrendingUp className="h-4 w-4 text-primary" /> Daily check-in
          </div>
          <h3 className="text-xl font-semibold text-foreground">{allDone ? 'You showed up.' : 'One small win.'}</h3>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Sparkles className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <p className="text-sm text-muted-foreground"><span className="text-2xl font-semibold text-foreground">{completedCount}</span> / {habits.length} today</p>
        <span className="text-xs text-muted-foreground">Last 7 days</span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-2" aria-label="Habit completions over the last seven days">
        {days.map((day, index) => (
          <div key={day.key} className="flex min-w-0 flex-col items-center gap-1.5" title={`${format(day.date, 'MMM d')}: ${day.count} habits completed`}>
            <div className="flex h-16 w-full items-end justify-center gap-0.5 overflow-hidden rounded-md bg-secondary">
              <div className={cn('w-full rounded-t-sm bg-primary/70 transition-[height] duration-500 motion-reduce:transition-none', index === 6 && 'bg-primary')}
                style={{ height: `${habits.length ? day.count / habits.length * 100 : 0}%` }} />
            </div>
            <span className={cn('text-[10px] text-muted-foreground', index === 6 && 'font-semibold text-foreground')}>{format(day.date, 'EEEEE')}</span>
            <span className="text-[10px] tabular-nums text-muted-foreground">{day.count}</span>
          </div>
        ))}
      </div>

      <div className="mt-5 border-t border-border pt-4">
        {next ? (
          <>
            <div className="mb-3 flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-xl">{next.icon}</span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase text-muted-foreground">Your next small win</p>
                <p className="break-words text-sm font-medium text-foreground">{next.name}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button className="min-w-0 flex-1" disabled={saving} onClick={complete}>
                {saving ? <Loader2 className="animate-spin" /> : <Check />} {saving ? 'Saving…' : 'Done for today'}
              </Button>
              {pending.length > 1 && <Button variant="outline" size="icon" aria-label="Suggest another habit" title="Suggest another habit" disabled={saving} onClick={() => setSuggestion(value => value + 1)}><ArrowRight /></Button>}
            </div>
          </>
        ) : allDone ? (
          <p className="flex items-center gap-2 text-sm font-medium text-foreground"><Check className="h-4 w-4 text-ios-green" /> Every habit checked in. Enjoy your day.</p>
        ) : (
          <Button variant="outline" className="w-full" onClick={() => setCurrentView('habits')}>Add your first habit <ArrowRight /></Button>
        )}
      </div>
    </section>
  );
}