import React, { useMemo, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval, parseISO, getDaysInMonth, startOfMonth, isValid } from 'date-fns';
import { Flame, Trophy, Zap, CheckCircle2, Target, ArrowUpRight, LockKeyhole, Sparkles, ChevronLeft, ChevronRight, History, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { badgeCatalog } from './Rewards/badgeCatalog';
import { getNewAchievementProgress } from './Rewards/achievementRules';
import { cn } from '@/lib/utils';

function ProgressTrack({ value, label }: { value: number; label: string }) {
  return <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>;
}

const PAGE = 8;
export function StatsView() {
  const { tasks, user, streakData, focusSessions, badges, dailyGoals, notes, habitCompletions } = useApp();
  const [filter, setFilter] = useState<'all' | 'earned' | 'locked'>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [weekOffset, setWeekOffset] = useState(0);
  const data = useMemo(() => {
    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');
    const ownTasks = tasks.filter(t => t.userId === user?.id);
    const completed = ownTasks.filter(t => t.completed);
    const ownSessions = focusSessions.filter(s => s.userId === user?.id);
    const ownGoals = dailyGoals.filter(g => g.userId === user?.id);
    const ownBadges = badges.filter(b => b.userId === user?.id);
    const earned = new Set(ownBadges.map(b => b.type));
    const weekStart = startOfWeek(subDays(today, -weekOffset * 7), { weekStartsOn: 1 });
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
    const weekly = eachDayOfInterval({ start: weekStart, end: weekEnd }).map(day => {
      const date = format(day, 'yyyy-MM-dd');
      const planned = ownTasks.filter(t => t.date === date);
      const sessions = ownSessions.filter(s => format(parseISO(s.completedAt), 'yyyy-MM-dd') === date);
      return { date, day: format(day, 'EEE'), total: planned.length, completed: planned.filter(t => t.completed).length, minutes: Math.round(sessions.reduce((sum, s) => sum + s.duration, 0) / 60) };
    });
    const total = weekly.reduce((sum, d) => sum + d.total, 0);
    const finished = weekly.reduce((sum, d) => sum + d.completed, 0);
    const goalsToday = ownGoals.filter(g => g.date === todayStr);
    const completedDates = new Set(completed.map(t => t.date));
    const monthDays = eachDayOfInterval({ start: startOfMonth(today), end: today });
    const monthCount = monthDays.filter(d => completedDates.has(format(d, 'yyyy-MM-dd'))).length;
    const completeHour = (before: boolean) => completed.some(t => {
      if (!t.completedAt) return false;
      const date = parseISO(t.completedAt);
      return isValid(date) && (before ? date.getHours() < 8 : date.getHours() >= 22);
    });
    const goalsByDay = new Map<string, typeof ownGoals>();
    ownGoals.forEach(g => goalsByDay.set(g.date, [...(goalsByDay.get(g.date) ?? []), g]));
    const allGoalsDay = Array.from(goalsByDay.values()).some(g => g.length > 0 && g.every(x => x.completed));
    const targets: Record<string, { current: number; target: number; unit: string }> = {
      monthly_streak: { current: monthCount, target: getDaysInMonth(today), unit: 'days this month' },
      weekly_streak: { current: Math.min(streakData.longestStreak, 7), target: 7, unit: 'consecutive days' },
      first_task: { current: Math.min(completed.length, 1), target: 1, unit: 'task completed' },
      focus_master: { current: Math.min(ownSessions.length, 10), target: 10, unit: 'focus sessions' },
      note_taker: { current: Math.min(notes.filter(n => n.userId === user?.id).length, 5), target: 5, unit: 'notes created' },
      all_goals: { current: allGoalsDay ? 1 : 0, target: 1, unit: 'perfect goal day' },
      early_bird: { current: completeHour(true) ? 1 : 0, target: 1, unit: 'early completion' },
      night_owl: { current: completeHour(false) ? 1 : 0, target: 1, unit: 'late completion' },
    };
    if (user) getNewAchievementProgress({ userId: user.id, tasks, focusSessions, notes, dailyGoals, habitCompletions, longestStreak: streakData.longestStreak }).forEach(r => { targets[r.type] = { current: Math.floor(r.current), target: r.target, unit: r.unit }; });
    const collection = badgeCatalog.map(b => {
      const progress = targets[b.type];
      const record = ownBadges.filter(x => x.type === b.type).sort((a, z) => z.earnedAt.localeCompare(a.earnedAt))[0];
      return { ...b, ...progress, earned: earned.has(b.type), earnedAt: record?.earnedAt, percent: Math.min(100, progress.current / progress.target * 100) };
    });
    const next = collection.filter(b => !b.earned).sort((a, b) => b.percent - a.percent)[0];
    return { weekly, weekStart, weekEnd, total, finished, completed: completed.length, sessions: ownSessions.length, minutes: weekly.reduce((sum, d) => sum + d.minutes, 0), consistency: total ? Math.round(finished / total * 100) : 0, collection, next, earnedCount: collection.filter(b => b.earned).length, goalsToday, history: ownBadges.slice().sort((a, b) => b.earnedAt.localeCompare(a.earnedAt)).slice(0, 5) };
  }, [tasks, user, streakData, focusSessions, badges, dailyGoals, notes, habitCompletions, weekOffset]);
  if (!user) return null;
  const visible = data.collection.filter(b => filter === 'all' || (filter === 'earned' ? b.earned : !b.earned));
  const detail = data.collection.find(b => b.type === selected);
  const chartMax = Math.max(...data.weekly.map(d => d.total), 1);
  const focusMax = Math.max(...data.weekly.map(d => d.minutes), 1);

  return <div className="stats-workspace mx-auto w-full max-w-[1400px] space-y-8 animate-fade-in">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-normal text-primary"><Sparkles className="h-4 w-4" /> Your momentum</p><h1 className="text-3xl font-bold text-foreground">Progress & Rewards</h1><p className="mt-2 text-sm text-muted-foreground">Small steps. Real progress. A collection that grows with you.</p></div>
      <Button variant="outline" onClick={() => document.getElementById('rewards-history')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })}><History /> Reward history</Button>
    </header>

    <section aria-label="Achievement collection progress" className="reward-summary flex flex-col gap-6 border-y border-border py-6 md:flex-row md:items-center">
      <div className="flex min-w-0 items-center gap-5 md:flex-1"><div className="relative flex h-20 w-20 shrink-0 items-center justify-center"><svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="none" stroke="hsl(var(--muted))" strokeWidth="4" /><circle cx="40" cy="40" r="36" fill="none" stroke="hsl(var(--primary))" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${data.earnedCount / badgeCatalog.length * 226.2} 226.2`} /></svg><div className="text-center"><Trophy className="mx-auto mb-1 h-5 w-5 text-ios-yellow" /><span className="text-xl font-bold">{data.earnedCount}<span className="text-sm font-normal text-muted-foreground"> / {badgeCatalog.length}</span></span></div></div><div className="min-w-0"><h2 className="text-lg font-semibold">Your achievement collection</h2><p className="mt-1 text-sm text-muted-foreground">{data.earnedCount === badgeCatalog.length ? 'Every achievement unlocked. Keep your momentum going.' : `${badgeCatalog.length - data.earnedCount} achievements still to unlock`}</p></div></div>
      {data.next && <div className="flex min-w-0 items-center gap-4 md:w-[42%]"><img src={data.next.image} width={64} height={64} className="h-16 w-16 shrink-0 object-contain" alt="" /><div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">Next milestone</p><p className="mb-2 mt-1 font-semibold">{data.next.label}</p><ProgressTrack value={data.next.percent} label={`${data.next.label} progress`} /><p className="mt-2 text-xs text-muted-foreground">{data.next.current} / {data.next.target} {data.next.unit}</p></div><Button variant="ghost" size="icon" aria-label={`View ${data.next.label}`} onClick={() => setSelected(data.next?.type ?? null)}><ArrowUpRight /></Button></div>}
    </section>

    <section aria-label="Progress overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[
        { label: 'Current streak', value: streakData.currentStreak, unit: 'days', icon: Flame, tone: 'text-ios-orange', sub: `Personal best: ${streakData.longestStreak} days` },
        { label: 'Tasks completed', value: data.completed, unit: 'total', icon: CheckCircle2, tone: 'text-ios-teal', sub: `${data.finished} finished in selected week` },
        { label: 'Weekly completion', value: `${data.consistency}%`, unit: '', icon: Target, tone: 'text-primary', sub: `${data.finished} of ${data.total} planned tasks` },
        { label: 'Focus time', value: data.minutes, unit: 'min', icon: Zap, tone: 'text-ios-purple', sub: `${data.sessions} sessions all time` },
      ].map(item => <div key={item.label} className="rounded-lg border border-border bg-card/90 p-4 sm:p-5"><div className="mb-5 flex items-center justify-between gap-2"><p className="text-xs font-medium text-muted-foreground">{item.label}</p><item.icon className={cn('h-5 w-5 shrink-0', item.tone)} /></div><p className="flex flex-wrap items-baseline gap-2"><span className="text-3xl font-bold tabular-nums">{item.value}</span><span className="text-xs text-muted-foreground">{item.unit}</span></p><p className="mt-2 text-xs text-muted-foreground">{item.sub}</p></div>)}
    </section>

    <section aria-labelledby="achievements-heading">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-1 text-xs font-semibold uppercase text-primary">The collection</p><h2 id="achievements-heading" className="text-xl font-semibold">Badges & achievements</h2></div><div className="flex max-w-full gap-1 rounded-lg border border-border bg-card p-1" role="group" aria-label="Filter achievements">{(['all', 'earned', 'locked'] as const).map(f => <Button key={f} size="sm" variant={filter === f ? 'secondary' : 'ghost'} className="h-8 px-2 sm:px-3" aria-pressed={filter === f} onClick={() => { setFilter(f); setPage(0); }}>{f === 'all' ? 'All' : f === 'earned' ? 'Unlocked' : 'Locked'} <span className="text-xs opacity-60">{f === 'all' ? badgeCatalog.length : f === 'earned' ? data.earnedCount : badgeCatalog.length - data.earnedCount}</span></Button>)}</div></div>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {visible.slice(page * PAGE, page * PAGE + PAGE).map(b => <Button key={b.type} variant="ghost" aria-label={`${b.label}, ${b.earned ? 'unlocked' : 'locked'}, view details`} className={cn('reward-card group h-auto min-w-0 flex-col items-stretch gap-0 whitespace-normal rounded-lg border p-0 text-left font-normal', `reward-tone-${b.tone}`, b.earned && 'reward-earned')} onClick={() => setSelected(b.type)}>
          <div className="flex items-center justify-between gap-2 px-4 pt-4"><span className="reward-tier text-[10px] font-semibold uppercase">{b.category.split(' • ')[0]}</span><span className={cn('flex items-center gap-1 text-[10px] font-medium', b.earned ? 'text-ios-green' : 'text-muted-foreground')}>{b.earned ? <CheckCircle2 className="!h-3 !w-3" /> : <LockKeyhole className="!h-3 !w-3" />}{b.earned ? 'Unlocked' : 'Locked'}</span></div>
          <div className="reward-art relative flex h-40 items-center justify-center sm:h-44"><img src={b.image} alt={`${b.label} badge`} width={144} height={144} loading="lazy" className={cn('reward-emblem h-36 w-36 object-contain transition-transform duration-300 group-hover:scale-105', !b.earned && 'reward-emblem-locked')} />{!b.earned && <span className="absolute bottom-3 right-4 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card shadow-sm"><LockKeyhole className="!h-3.5 !w-3.5 text-muted-foreground" /></span>}</div>
          <div className="flex flex-1 flex-col px-4 pb-4"><h3 className="text-base font-semibold text-foreground">{b.label}</h3><p className="mt-1 min-h-[40px] text-xs leading-5 text-muted-foreground">{b.description}</p><div className="mt-4 border-t border-border/60 pt-3">{b.earned ? <p className="flex items-center gap-1.5 text-xs text-ios-green"><Award className="!h-3.5 !w-3.5" /> Earned {b.earnedAt && isValid(parseISO(b.earnedAt)) ? format(parseISO(b.earnedAt), 'MMM d, yyyy') : ''}</p> : <><div className="mb-2 flex items-center justify-between gap-1 text-[10px] text-muted-foreground"><span>{b.current} / {b.target} {b.unit}</span><span>{Math.round(b.percent)}%</span></div><ProgressTrack value={b.percent} label={`${b.label} progress`} /></>}</div></div>
        </Button>)}
      </div>
      {visible.length > PAGE && <div className="mt-5 flex items-center justify-center gap-2" role="navigation" aria-label="Badge pages"><Button variant="outline" size="icon" aria-label="Previous badges" disabled={page === 0} onClick={() => setPage(p => p - 1)}><ChevronLeft /></Button>{Array.from({ length: Math.ceil(visible.length / PAGE) }, (_, i) => <Button key={i} size="sm" variant={page === i ? 'secondary' : 'ghost'} className="h-8 w-8 p-0" aria-current={page === i ? 'page' : undefined} aria-label={`Badge page ${i + 1}`} onClick={() => setPage(i)}>{i + 1}</Button>)}<Button variant="outline" size="icon" aria-label="Next badges" disabled={(page + 1) * PAGE >= visible.length} onClick={() => setPage(p => p + 1)}><ChevronRight /></Button></div>}
      {visible.length === 0 && <div className="border-y border-border py-12 text-center"><Trophy className="mx-auto mb-3 h-8 w-8 text-muted-foreground" /><h3 className="font-semibold">{filter === 'earned' ? 'Your collection is just beginning' : 'Every badge is unlocked'}</h3><p className="mt-2 text-sm text-muted-foreground">{filter === 'earned' ? 'Your earned achievements will appear here.' : `You have collected all ${badgeCatalog.length} achievements.`}</p></div>}
    </section>

    <section aria-labelledby="activity-heading" className="border-y border-border py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="mb-1 text-xs font-semibold uppercase text-primary">Your rhythm</p><h2 id="activity-heading" className="text-xl font-semibold">Weekly activity</h2></div><div className="flex items-center gap-2"><Button variant="ghost" size="icon" aria-label="Previous week" onClick={() => setWeekOffset(w => w - 1)}><ChevronLeft /></Button><span className="text-xs font-medium">{format(data.weekStart, 'MMM d')} – {format(data.weekEnd, 'MMM d, yyyy')}</span><Button variant="ghost" size="icon" aria-label="Next week" disabled={weekOffset >= 0} onClick={() => setWeekOffset(w => w + 1)}><ChevronRight /></Button></div></div>
      <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr]">
        <div className="min-w-0"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold">Task completion</h3><div className="flex gap-3 text-[10px] text-muted-foreground"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-primary" />Completed</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-primary/20" />Remaining</span></div></div><div className="grid h-48 grid-cols-7 items-end gap-3 border-b border-border pb-2 sm:gap-6">{data.weekly.map(d => <div key={d.date} className="flex h-full min-w-0 flex-col items-center justify-end gap-2"><span className="text-xs font-semibold tabular-nums">{d.completed}<span className="font-normal text-muted-foreground">/{d.total}</span></span><div aria-label={`${d.day}: ${d.completed} completed of ${d.total} tasks`} className="relative w-full max-w-12 overflow-hidden rounded-t bg-primary/20" style={{ height: `${d.total ? d.total / chartMax * 120 : 3}px` }}><div className="absolute inset-x-0 bottom-0 bg-primary" style={{ height: `${d.total ? d.completed / d.total * 100 : 0}%` }} /></div><span className="text-[10px] text-muted-foreground sm:text-xs">{d.day}</span></div>)}</div><p className="mt-3 text-xs text-muted-foreground">{data.total ? `${data.finished} completed tasks out of ${data.total} planned this week.` : 'No tasks planned for this week yet.'}</p></div>
        <div className="min-w-0 lg:border-l lg:border-border lg:pl-8"><h3 className="mb-4 flex items-center gap-2 text-sm font-semibold"><Zap className="h-4 w-4 text-ios-purple" /> Focus minutes</h3><div className="space-y-2.5">{data.weekly.map(d => <div key={d.date} className="flex items-center gap-3"><span className="w-7 shrink-0 text-[10px] text-muted-foreground">{d.day}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-ios-purple/70" style={{ width: `${d.minutes / focusMax * 100}%` }} /></div><span className="w-9 text-right text-[10px] tabular-nums text-muted-foreground">{d.minutes}m</span></div>)}</div></div>
      </div>
    </section>

    <section id="rewards-history" className="scroll-mt-36 pb-4" aria-labelledby="history-heading"><div className="mb-4 flex items-center gap-2"><History className="h-5 w-5 text-ios-yellow" /><h2 id="history-heading" className="text-xl font-semibold">Recent rewards</h2></div>{data.history.length ? <div className="divide-y divide-border">{data.history.map(b => { const item = badgeCatalog.find(x => x.type === b.type); return <div key={b.id} className="flex items-center gap-4 py-3"><img src={item?.image} alt="" width={48} height={48} className="h-12 w-12 object-contain" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{item?.label ?? 'Achievement'} unlocked</p><p className="mt-1 text-xs text-muted-foreground">{item?.category}</p></div><span className="text-xs text-muted-foreground">{isValid(parseISO(b.earnedAt)) ? format(parseISO(b.earnedAt), 'MMM d, yyyy') : ''}</span></div>; })}</div> : <div className="flex items-center gap-4 border-t border-border py-6"><Award className="h-8 w-8 shrink-0 text-muted-foreground" /><div><p className="text-sm font-medium">Your next chapter starts with a small win</p><p className="mt-1 text-xs text-muted-foreground">No rewards collected yet.</p></div></div>}</section>

    <Dialog open={!!detail} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-lg text-center">{detail && <><div className={cn('reward-art flex h-52 items-center justify-center rounded-lg', `reward-tone-${detail.tone}`)}><img src={detail.image} alt={`${detail.label} badge`} width={180} height={180} className={cn('h-44 w-44 object-contain', !detail.earned && 'reward-emblem-locked')} /></div><p className="reward-tier text-xs font-semibold uppercase">{detail.category}</p><DialogTitle className="text-center text-xl tracking-normal">{detail.label}</DialogTitle><DialogDescription>{detail.description}</DialogDescription><p className={cn('flex items-center justify-center gap-2 text-sm font-medium', detail.earned ? 'text-ios-green' : 'text-muted-foreground')}>{detail.earned ? <CheckCircle2 className="h-4 w-4" /> : <LockKeyhole className="h-4 w-4" />}{detail.earned ? 'Collected' : 'Not collected yet'}</p>{!detail.earned && <div className="space-y-3"><ProgressTrack value={detail.percent} label={`${detail.label} progress`} /><p className="text-xs text-muted-foreground">{detail.current} / {detail.target} {detail.unit} · {Math.round(detail.percent)}% of target</p>{detail.percent === 100 && <p className="text-xs text-muted-foreground">Target met. This badge has not been recorded as earned yet.</p>}</div>}</>}</DialogContent></Dialog>
  </div>;
}
