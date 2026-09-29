import React from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CalendarMode = 'day' | 'week' | 'month';

interface Props {
  mode: CalendarMode;
  onModeChange: (m: CalendarMode) => void;
  title: string;
  subtitle?: string;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onAdd?: () => void;
}

const MODES: CalendarMode[] = ['day', 'week', 'month'];

export function CalendarHeader({
  mode,
  onModeChange,
  title,
  subtitle,
  onPrev,
  onNext,
  onToday,
  onAdd,
}: Props) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-ios-blue/10 border border-ios-blue/20 flex items-center justify-center shrink-0">
          <CalendarDays className="w-5 h-5 text-ios-blue" />
        </div>
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Segmented view switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
          {MODES.map((m) => (
            <button
              key={m}
              onClick={() => onModeChange(m)}
              aria-pressed={mode === m}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-all',
                mode === m
                  ? 'bg-card text-foreground shadow-sm border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
          <button
            onClick={onPrev}
            className="p-2 rounded-lg hover:bg-card transition-colors"
            aria-label="Previous period"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={onToday}
            className="px-3 py-1.5 text-xs font-medium rounded-lg hover:bg-card transition-colors"
          >
            Today
          </button>
          <button
            onClick={onNext}
            className="p-2 rounded-lg hover:bg-card transition-colors"
            aria-label="Next period"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {onAdd && (
          <button
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        )}
      </div>
    </div>
  );
}
