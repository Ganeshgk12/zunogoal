import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import type { Task } from '@/types';
import { useApp } from '@/contexts/AppContext';
import { toMinutes } from './calendarUtils';

interface TaskClipboardValue {
  copiedTask: Task | null;
  copyTask: (task: Task) => void;
  clearCopied: () => void;
  pasteTask: (date: Date, time?: string) => void;
  /** Moves an existing task to another day (and optionally another start time). */
  moveTask: (taskId: string, date: Date, time?: string) => void;
}

const TaskClipboardContext = createContext<TaskClipboardValue | null>(null);

function shiftEndTime(task: Task, newStart?: string) {
  if (!newStart || !task.time || !task.endTime) return task.endTime;
  const start = toMinutes(task.time);
  const end = toMinutes(task.endTime);
  const next = toMinutes(newStart);
  if (start === null || end === null || next === null) return task.endTime;
  const duration = Math.max(15, end - start);
  const total = Math.min(23 * 60 + 59, next + duration);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function TaskClipboardProvider({ children }: { children: React.ReactNode }) {
  const { addTask, updateTask, tasks } = useApp();
  const [copiedTask, setCopiedTask] = useState<Task | null>(null);

  const copyTask = useCallback((task: Task) => {
    setCopiedTask(task);
    toast.success(`Copied "${task.title}"`, { description: 'Pick a day to paste it.' });
  }, []);

  const clearCopied = useCallback(() => setCopiedTask(null), []);

  const pasteTask = useCallback(
    (date: Date, time?: string) => {
      if (!copiedTask) return;
      const endTime = shiftEndTime(copiedTask, time);
      addTask({
        title: copiedTask.title,
        description: copiedTask.description,
        date: format(date, 'yyyy-MM-dd'),
        time: time ?? copiedTask.time,
        endTime: time ? endTime : copiedTask.endTime,
        allDay: time ? false : copiedTask.allDay,
        autoComplete: copiedTask.autoComplete,
        reminderType: copiedTask.reminderType ?? null,
        reminderMinutes: copiedTask.reminderMinutes ?? null,
        toneType: copiedTask.toneType ?? 'default',
        voiceMessage: copiedTask.voiceMessage ?? null,
        voiceGender: copiedTask.voiceGender ?? null,
        completed: false,
        priority: copiedTask.priority,
        color: copiedTask.color,
        tag: copiedTask.tag,
      });
      toast.success(`Pasted to ${format(date, 'MMM d')}`);
    },
    [addTask, copiedTask]
  );

  const moveTask = useCallback(
    (taskId: string, date: Date, time?: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      const nextDate = format(date, 'yyyy-MM-dd');
      if (task.date === nextDate && (time === undefined || time === task.time)) return;
      updateTask(taskId, {
        date: nextDate,
        ...(time !== undefined
          ? { time, endTime: shiftEndTime(task, time), allDay: false }
          : {}),
      });
      toast.success(`Moved to ${format(date, 'MMM d')}${time ? ` · ${time}` : ''}`);
    },
    [tasks, updateTask]
  );

  const value = useMemo(
    () => ({ copiedTask, copyTask, clearCopied, pasteTask, moveTask }),
    [copiedTask, copyTask, clearCopied, pasteTask, moveTask]
  );

  return <TaskClipboardContext.Provider value={value}>{children}</TaskClipboardContext.Provider>;
}

export function useTaskClipboard() {
  const ctx = useContext(TaskClipboardContext);
  if (!ctx) throw new Error('useTaskClipboard must be used inside TaskClipboardProvider');
  return ctx;
}

export const TASK_DRAG_TYPE = 'application/x-task-id';
