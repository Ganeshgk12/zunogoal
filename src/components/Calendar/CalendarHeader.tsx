import React from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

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
        <div className="icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
          <CalendarDays className="h-5 w-5 text-primary-foreground" />
        </div>
        <div className="min-w-0">
          <h2 className="truncate font-display text-2xl text-foreground sm:text-3xl">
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
            <Button
              key={m}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onModeChange(m)}
              aria-pressed={mode === m}
              className={cn(
                'h-8 rounded-lg px-3 text-xs font-medium capitalize transition-all',
                mode === m
                  ? 'bg-card text-foreground shadow-sm border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {m}
            </Button>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onPrev}
            className="h-8 w-8 rounded-lg hover:bg-card"
            aria-label="Previous period"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onToday}
            className="h-8 rounded-lg px-3 text-xs font-medium hover:bg-card"
          >
            Today
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onNext}
            className="h-8 w-8 rounded-lg hover:bg-card"
            aria-label="Next period"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {onAdd && (
          <Button
            type="button"
            onClick={onAdd}
            className="h-10 rounded-xl px-3 text-xs"
          >
            <Plus className="w-4 h-4" />
            Add
          </Button>
        )}
      </div>
    </div>
  );
}
