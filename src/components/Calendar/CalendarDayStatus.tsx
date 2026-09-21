import { Check, Clock3, X } from 'lucide-react';
import { isBefore, isToday, startOfDay } from 'date-fns';
import type { Task } from '@/types';
import { cn } from '@/lib/utils';

export type CalendarDayStatus = 'complete' | 'missed' | 'ongoing' | null;

export function getCalendarDayStatus(day: Date, tasks: Task[]): CalendarDayStatus {
  if (tasks.length === 0) return null;
  if (tasks.every((task) => task.completed)) return 'complete';
  if (isBefore(startOfDay(day), startOfDay(new Date()))) return 'missed';
  if (isToday(day)) return 'ongoing';
  return null;
}

interface CalendarDayStatusMarkerProps {
  status: CalendarDayStatus;
  className?: string;
}

export function CalendarDayStatusMarker({ status, className }: CalendarDayStatusMarkerProps) {
  if (!status) return null;

  const label = status === 'complete'
    ? 'All tasks completed'
    : status === 'missed'
      ? 'Day ended with unfinished tasks'
      : 'Tasks in progress';

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border bg-card shadow-sm',
        status === 'complete' && 'border-ios-green/30 text-ios-green',
        status === 'missed' && 'border-ios-red/30 text-ios-red',
        status === 'ongoing' && 'border-ios-orange/30 text-ios-orange',
        className
      )}
    >
      {status === 'complete' && <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />}
      {status === 'missed' && <X className="h-3 w-3 stroke-[3]" aria-hidden="true" />}
      {status === 'ongoing' && <Clock3 className="h-2.5 w-2.5 stroke-[2.5]" aria-hidden="true" />}
    </span>
  );
}