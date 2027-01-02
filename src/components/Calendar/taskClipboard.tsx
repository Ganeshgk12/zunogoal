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

  // Creates an exact copy on the target day, keeping the original time.
  const duplicateTo = useCallback(
    async (source: Task, date: Date) => {
      const id = await addTask({
        title: source.title,
        description: source.description,
        date: format(date, 'yyyy-MM-dd'),
        time: source.time,
        endTime: source.endTime,
        allDay: source.allDay,
        autoComplete: source.autoComplete,
        reminderType: source.reminderType ?? null,
        reminderMinutes: source.reminderMinutes ?? null,
        toneType: source.toneType ?? 'default',
        voiceMessage: source.voiceMessage ?? null,
        voiceGender: source.voiceGender ?? null,
        completed: false,
        priority: source.priority,
        color: source.color,
        tag: source.tag,
      });
      if (!id) return;
      toast.success(`Copied to ${format(date, 'MMM d')}${source.time ? ` · ${source.time}` : ''}`);
    },
    [addTask]
  );

  const pasteTask = useCallback(
    (date: Date, _time?: string) => {
      if (copiedTask) duplicateTo(copiedTask, date);
    },
    [copiedTask, duplicateTo]
  );

  // Drag and drop copies the task (original stays) with the same time.
  const moveTask = useCallback(
    (taskId: string, date: Date, _time?: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (task) duplicateTo(task, date);
    },
    [tasks, duplicateTo]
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
