import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, Target, CalendarClock, BellOff } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useApp } from '@/contexts/AppContext';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface Item {
  id: string;
  kind: 'task' | 'goal' | 'upcoming';
  title: string;
  subtitle: string;
}

export function useNotificationItems(): Item[] {
  const { tasks, dailyGoals } = useApp();
  const today = format(new Date(), 'yyyy-MM-dd');

  return useMemo(() => {
    const todayTasks = tasks
      .filter((t) => t.date === today && !t.completed)
      .map((t) => ({
        id: `t-${t.id}`,
        kind: 'task' as const,
        title: t.title,
        subtitle: t.time ? `Today · ${t.time}` : 'Today · All day',
      }));

    const overdue = tasks
      .filter((t) => t.date < today && !t.completed)
      .slice(0, 20)
      .map((t) => ({
        id: `o-${t.id}`,
        kind: 'upcoming' as const,
        title: t.title,
        subtitle: `Missed · ${format(parseISO(t.date), 'MMM d')}`,
      }));

    const upcoming = tasks
      .filter((t) => t.date > today && !t.completed)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 20)
      .map((t) => ({
        id: `u-${t.id}`,
        kind: 'upcoming' as const,
        title: t.title,
        subtitle: `Upcoming · ${format(parseISO(t.date), 'EEE, MMM d')}`,
      }));

    const goals = dailyGoals
      .filter((g) => g.date === today && !g.completed)
      .map((g) => ({
        id: `g-${g.id}`,
        kind: 'goal' as const,
        title: g.text,
        subtitle: "Today's goal",
      }));

    return [...todayTasks, ...goals, ...overdue, ...upcoming];
  }, [tasks, dailyGoals, today]);
}

const ICONS = {
  task: CheckCircle2,
  goal: Target,
  upcoming: CalendarClock,
};

const TONES = {
  task: 'bg-ios-blue/15 text-ios-blue',
  goal: 'bg-ios-green/15 text-ios-green',
  upcoming: 'bg-ios-orange/15 text-ios-orange',
};

export function NotificationDrawer({ open, onClose }: Props) {
  const items = useNotificationItems();

  const groups = useMemo(() => {
    const today = items.filter((i) => i.id.startsWith('t-') || i.id.startsWith('g-'));
    const missed = items.filter((i) => i.id.startsWith('o-'));
    const upcoming = items.filter((i) => i.id.startsWith('u-'));
    return [
      { key: 'today', label: 'Today', list: today },
      { key: 'missed', label: 'Missed', list: missed },
      { key: 'upcoming', label: 'Upcoming', list: upcoming },
    ].filter((g) => g.list.length > 0);
  }, [items]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[190] bg-black/50 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="fixed top-0 right-0 bottom-0 z-[200] w-[min(100vw,400px)] bg-card/90 backdrop-blur-2xl border-l border-border/60 shadow-2xl flex flex-col"
          >
            <header className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-[max(0.9rem,env(safe-area-inset-top))] pb-3 border-b border-border/50 shrink-0">
              <div className="min-w-0">
                <h2 className="text-[17px] font-semibold leading-tight tracking-tight">Notifications</h2>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {items.length === 0 ? 'Nothing pending' : `${items.length} pending`}
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close notifications"
                className="shrink-0 w-8 h-8 rounded-full bg-accent/60 hover:bg-accent flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-4 py-3 space-y-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {items.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-20 text-muted-foreground">
                  <div className="w-14 h-14 rounded-2xl bg-accent/50 flex items-center justify-center">
                    <BellOff className="w-6 h-6" />
                  </div>
                  <p className="text-sm">You're all caught up.</p>
                </div>
              )}

              {groups.map((group) => (
                <section key={group.key} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      {group.label}
                    </h3>
                    <span className="text-[11px] text-muted-foreground">{group.list.length}</span>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-border/50 bg-background/50 divide-y divide-border/40">
                    {group.list.map((n) => {
                      const Icon = ICONS[n.kind];
                      return (
                        <div key={n.id} className="flex items-start gap-3 p-3 hover:bg-accent/30 transition-colors">
                          <div
                            className={cn(
                              'shrink-0 w-9 h-9 rounded-[12px] flex items-center justify-center',
                              TONES[n.kind]
                            )}
                          >
                            <Icon className="w-4 h-4" strokeWidth={2.2} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-medium leading-snug break-words">{n.title}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">{n.subtitle}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
