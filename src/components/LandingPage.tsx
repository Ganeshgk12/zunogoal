import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Target,
  TrendingUp,
  Flame,
  ArrowUpRight,
  Map,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import appIcon from '@/assets/zuno/logo-black.png.asset.json';

interface LandingPageProps {
  onEnter: () => void;
}

export function LandingPage({ onEnter }: LandingPageProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const cards = [
    {
      icon: Calendar,
      index: '01',
      title: 'Calendar',
      description: 'Month, week and schedule views that stay out of your way.',
      span: 'sm:col-span-2',
    },
    {
      icon: CheckCircle2,
      index: '02',
      title: 'Tasks',
      description: 'Sort, filter, bulk edit.',
      span: '',
    },
    {
      icon: Clock,
      index: '03',
      title: 'Focus timer',
      description: 'Deep work in intervals.',
      span: '',
    },
    {
      icon: Flame,
      index: '04',
      title: 'Habits & streaks',
      description: 'Daily marks that compound into momentum over weeks.',
      span: 'sm:col-span-2',
    },
    {
      icon: Map,
      index: '05',
      title: 'Goal map',
      description: 'Long-term goals as a journey.',
      span: '',
    },
    {
      icon: Target,
      index: '06',
      title: 'Daily goals',
      description: 'Three things that matter.',
      span: '',
    },
    {
      icon: TrendingUp,
      index: '07',
      title: 'Stats & badges',
      description: 'Progress you can actually read.',
      span: 'sm:col-span-2',
    },
  ];

  return (
    <div className="paper-ink fixed inset-0 overflow-auto">
      <div className="rule-grid min-h-full">
        {/* Masthead */}
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <img
                src={appIcon.url}
                alt="Zuno Goal app icon"
                width={40}
                height={40}
                className="h-9 w-9 rounded-lg"
              />
              <span className="font-display text-lg font-semibold tracking-tight">Zuno Goal</span>
            </div>
            <button
              onClick={onEnter}
              className="rounded-full border border-foreground px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition-colors hover:bg-foreground hover:text-background"
            >
              Sign in
            </button>
          </div>
        </header>

        <main
          className={cn(
            'mx-auto max-w-6xl px-5 pb-24 pt-12 transition-all duration-700 sm:px-8 sm:pt-20',
            isVisible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
        >
          {/* Hero */}
          <section className="border-b border-border pb-14">
            <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.32em] text-muted-foreground">
              Issue 01 — Personal productivity, printed clean
            </p>
            <h1 className="font-display text-[13vw] font-semibold leading-[0.92] sm:text-6xl md:text-7xl lg:text-8xl">
              Plan the day.
              <br />
              <span className="text-muted-foreground">Sprint the year.</span>
            </h1>
            <div className="mt-10 grid gap-8 border-t border-border pt-8 md:grid-cols-[1.2fr_1fr]">
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                A quiet, editorial workspace for goals, tasks, habits and focus. No noise, no
                dashboards competing for attention — just the plan in front of you.
              </p>
              <div className="flex flex-col items-start gap-4 md:items-end">
                <button
                  onClick={onEnter}
                  className="group inline-flex items-center gap-3 rounded-full bg-foreground px-7 py-4 text-sm font-semibold uppercase tracking-[0.14em] text-background transition-transform active:scale-[0.98]"
                >
                  Get started
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  Free forever · Secure sign in
                </span>
              </div>
            </div>
          </section>

          {/* Bento grid */}
          <section className="py-14">
            <div className="mb-8 flex items-baseline justify-between border-b border-border pb-3">
              <h2 className="font-display text-xl font-semibold">Everything in one spread</h2>
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                Features
              </span>
            </div>

            <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
              {cards.map((card) => {
                const Icon = card.icon;
                return (
                  <article
                    key={card.index}
                    className={cn(
                      'group flex min-h-[168px] flex-col justify-between bg-card p-6 transition-colors hover:bg-accent',
                      card.span
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <Icon className="h-6 w-6" strokeWidth={1.5} />
                      <span className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground">
                        {card.index}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-semibold">{card.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {card.description}
                      </p>
                    </div>
                  </article>
                );
              })}
              <article className="flex min-h-[168px] flex-col justify-between bg-foreground p-6 text-background sm:col-span-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
                  Start
                </span>
                <button
                  onClick={onEnter}
                  className="flex items-center gap-2 text-left font-display text-lg font-semibold"
                >
                  Open Zuno Goal
                  <ArrowUpRight className="h-5 w-5" />
                </button>
              </article>
            </div>
          </section>

          {/* Numbers */}
          <section className="grid grid-cols-1 gap-8 border-y border-border py-12 sm:grid-cols-3">
            {[
              { value: '10K+', label: 'Plans written' },
              { value: '1M+', label: 'Tasks completed' },
              { value: '99%', label: 'Would plan again' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="font-display text-4xl font-semibold sm:text-5xl">{stat.value}</div>
                <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            ))}
          </section>

          {/* Closing */}
          <section className="py-16 text-center">
            <h2 className="mx-auto max-w-2xl font-display text-3xl font-semibold leading-tight sm:text-4xl">
              Your next chapter is a blank page. Start writing it today.
            </h2>
            <button
              onClick={onEnter}
              className="mt-8 rounded-full border border-foreground px-8 py-4 text-sm font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-foreground hover:text-background"
            >
              Start now — it's free
            </button>
          </section>
        </main>

        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground sm:flex-row sm:px-8">
            <span>Zuno Goal</span>
            <span>Track goals · Build habits · Stay focused</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
