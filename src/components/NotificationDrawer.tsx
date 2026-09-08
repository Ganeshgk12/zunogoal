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

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="fixed top-0 right-0 bottom-0 z-[95] w-[min(100vw,380px)] bg-card/95 backdrop-blur-2xl border-l border-border shadow-2xl flex flex-col"
          >
            <header className="flex items-center justify-between px-4 sm:px-5 h-14 border-b border-border/60 shrink-0">
              <div>
                <h2 className="text-base font-semibold leading-tight">Notifications</h2>
                <p className="text-[11px] text-muted-foreground">{items.length} items</p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close notifications"
                className="p-2 rounded-full hover:bg-accent transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-2">
              {items.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-16 text-muted-foreground">
                  <BellOff className="w-8 h-8" />
                  <p className="text-sm">You're all caught up.</p>
                </div>
              )}
              {items.map((n) => {
                const Icon = ICONS[n.kind];
                return (
                  <div
                    key={n.id}
                    className="flex items-start gap-3 p-3 rounded-2xl bg-background/60 border border-border/50"
                  >
                    <div className={cn('shrink-0 w-9 h-9 rounded-xl flex items-center justify-center', TONES[n.kind])}>
                      <Icon className="w-4.5 h-4.5" strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-snug break-words">{n.title}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{n.subtitle}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
