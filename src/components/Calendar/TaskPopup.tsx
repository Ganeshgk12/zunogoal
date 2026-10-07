import React, { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { format, addDays, isToday, startOfDay, isPast } from 'date-fns';
import { X, Plus, Check, Trash2, Edit3, Repeat, CalendarClock, Timer, Bell, Volume2 } from 'lucide-react';
import { REMINDER_OFFSETS, reminderLabel } from '@/lib/reminders';
import { cn } from '@/lib/utils';
import { TASK_COLORS, PRIORITY_COLORS, Task } from '@/types';
import { ConfirmDialog } from '../ConfirmDialog';
import { InvitePicker, sendTaskInvite, type InviteCandidate } from '../InvitePicker';
import { SharedTaskAvatars } from './SharedTaskAvatars';
import { launchPaperPlane } from '../PaperPlaneOverlay';

interface TaskPopupProps {
  date: Date;
  initialTime?: string;
  initialTask?: Task | null;
  onClose: () => void;
}

export function TaskPopup({ date, initialTime, initialTask = null, onClose }: TaskPopupProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { user, getTasksForDate, addTask, updateTask, deleteTask } = useApp();
  const dateStr = format(date, 'yyyy-MM-dd');
  const tasks = getTasksForDate(dateStr);
  
  const [showAddForm, setShowAddForm] = useState(Boolean(initialTime || initialTask));
  const [editingTask, setEditingTask] = useState<Task | null>(initialTask);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [rescheduleTask, setRescheduleTask] = useState<Task | null>(null);
  const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  
  // Form state
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>(initialTask?.priority ?? 'medium');
  const [tag, setTag] = useState(initialTask?.tag ?? '');
  const [time, setTime] = useState(initialTask?.time ?? initialTime ?? '');
  const [endTime, setEndTime] = useState(initialTask?.endTime ?? '');
  const [allDay, setAllDay] = useState(initialTask?.allDay ?? (initialTask ? !initialTask.time : !initialTime));
  const [autoComplete, setAutoComplete] = useState(initialTask?.autoComplete ?? false);
  const [reminderType, setReminderType] = useState<'start' | 'end' | null>(initialTask?.reminderType ?? null);
  const [reminderMinutes, setReminderMinutes] = useState(initialTask?.reminderMinutes ?? 10);
  const [toneType, setToneType] = useState<'default' | 'voice'>(initialTask?.toneType ?? 'default');
  const [voiceMessage, setVoiceMessage] = useState(initialTask?.voiceMessage ?? '');
  const [voiceGender, setVoiceGender] = useState<'male' | 'female'>(initialTask?.voiceGender ?? 'female');
  
  // Recurring task state
  const [invitee, setInvitee] = useState<InviteCandidate | null>(null);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringDays, setRecurringDays] = useState(2);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPriority('medium');
    setTag('');
    setTime('');
    setEndTime('');
    setAllDay(true);
    setAutoComplete(false);
    setReminderType(null);
    setReminderMinutes(10);
    setToneType('default');
    setVoiceMessage('');
    setVoiceGender('female');
    setIsRecurring(false);
    setRecurringDays(2);
    setInvitee(null);
    setShowAddForm(false);
    setEditingTask(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (invitee && user) {
      const cardBounds = cardRef.current?.getBoundingClientRect();
      launchPaperPlane({
        message: `Inviting ${invitee.username}`,
        sender: { name: user.name, avatar: user.avatar },
        recipient: { name: invitee.username, avatar: invitee.avatar },
        anchor: cardBounds ? { top: cardBounds.top, center: cardBounds.left + cardBounds.width / 2 } : undefined,
      });
    }

    if (editingTask) {
      updateTask(editingTask.id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        tag: tag.trim(),
        time: allDay ? undefined : time || undefined,
        endTime: allDay ? undefined : endTime || undefined,
        allDay,
        autoComplete,
        reminderType,
        reminderMinutes: reminderType ? reminderMinutes : null,
        toneType: reminderType ? toneType : 'default',
        voiceMessage: reminderType && toneType === 'voice' ? (voiceMessage.trim() || title.trim()) : null,
        voiceGender: reminderType && toneType === 'voice' ? voiceGender : null,
      });
      if (invitee && user) void sendTaskInvite(editingTask.id, invitee);
    } else {
      // Add task for the selected date
      const newId = await addTask({
        title: title.trim(),
        description: description.trim(),
        date: dateStr,
        completed: false,
        priority,
        tag: tag.trim(),
        time: allDay ? undefined : time || undefined,
        endTime: allDay ? undefined : endTime || undefined,
        allDay,
        autoComplete,
        reminderType,
        reminderMinutes: reminderType ? reminderMinutes : null,
        toneType: reminderType ? toneType : 'default',
        voiceMessage: reminderType && toneType === 'voice' ? (voiceMessage.trim() || title.trim()) : null,
        voiceGender: reminderType && toneType === 'voice' ? voiceGender : null,
      });
      if (!newId) return;
      toast.success('Task created', { description: title.trim() });
      if (newId && invitee && user) void sendTaskInvite(newId, invitee);

      // If recurring, add tasks for the next X days
      if (isRecurring && recurringDays > 1) {
        for (let i = 1; i < recurringDays; i++) {
          const nextDate = format(addDays(date, i), 'yyyy-MM-dd');
          addTask({
            title: title.trim(),
            description: description.trim(),
            date: nextDate,
            completed: false,
            priority,
                tag: tag.trim(),
            time: allDay ? undefined : time || undefined,
            endTime: allDay ? undefined : endTime || undefined,
            allDay,
            autoComplete,
            reminderType,
            reminderMinutes: reminderType ? reminderMinutes : null,
            toneType: reminderType ? toneType : 'default',
            voiceMessage: reminderType && toneType === 'voice' ? (voiceMessage.trim() || title.trim()) : null,
            voiceGender: reminderType && toneType === 'voice' ? voiceGender : null,
          });
        }
      }
    }
    resetForm();
  };

  const handleEdit = (task: Task) => {
    if (task.isShared) return;
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setPriority(task.priority);
    setTag(task.tag || '');
    setTime(task.time || '');
    setEndTime(task.endTime || '');
    setAllDay(task.allDay ?? !task.time);
    setAutoComplete(task.autoComplete ?? false);
    setReminderType(task.reminderType ?? null);
    setReminderMinutes(task.reminderMinutes ?? 10);
    setToneType(task.toneType ?? 'default');
    setVoiceMessage(task.voiceMessage ?? '');
    setVoiceGender(task.voiceGender ?? 'female');
    setIsRecurring(false);
    setShowAddForm(true);
  };

  const handleDelete = (taskId: string) => {
    deleteTask(taskId);
    setDeleteConfirm(null);
  };

  const handleReschedule = () => {
    if (rescheduleTask && newDate) {
      updateTask(rescheduleTask.id, { date: newDate });
      setRescheduleTask(null);
      setNewDate(format(new Date(), 'yyyy-MM-dd'));
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-foreground/20 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
        <div 
          ref={cardRef}
          className="ios-card w-full max-w-md max-h-[80vh] overflow-hidden animate-modal-appear"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div>
              <h3 className="font-semibold text-lg text-foreground">
                {format(date, 'EEEE')}
              </h3>
              <p className="text-sm text-muted-foreground">
                {format(date, 'MMMM d, yyyy')}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-accent transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 overflow-y-auto max-h-[calc(80vh-140px)]">
            {/* Tasks list */}
            {tasks.length > 0 && !showAddForm && (
              <div className="space-y-2 mb-4">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-xl bg-secondary/50 group',
                      task.completed && 'opacity-60'
                    )}
                  >
                    {(() => {
                      const taskDate = startOfDay(date);
                      const today = startOfDay(new Date());
                      const canComplete = isToday(taskDate) || task.completed;
                      const isOverdue = isPast(taskDate) && !isToday(taskDate) && !task.completed;
                      
                      if (isOverdue) {
                        return (
                          <button
                            onClick={() => {
                              setRescheduleTask(task);
                              setNewDate(format(new Date(), 'yyyy-MM-dd'));
                            }}
                            className="flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center border-ios-orange/50 bg-ios-orange/10 hover:bg-ios-orange/20 transition-colors"
                            title="Click to reschedule this missed task"
                          >
                            <CalendarClock className="w-3 h-3 text-ios-orange" />
                          </button>
                        );
                      }
                      
                      return (
                        <button
                          onClick={() => canComplete && updateTask(task.id, { completed: !task.completed })}
                          disabled={!canComplete}
                          className={cn(
                            'flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all',
                            task.completed 
                              ? 'border-ios-green bg-ios-green' 
                              : canComplete 
                                ? 'border-muted-foreground hover:border-primary'
                                : 'border-muted-foreground/30 cursor-not-allowed'
                          )}
                        >
                          {task.completed && <Check className="w-3 h-3 text-primary-foreground" />}
                        </button>
                      );
                    })()}
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: task.color || TASK_COLORS[0] }}
                        />
                        <span className={cn(
                          'font-medium text-foreground truncate',
                          task.completed && 'task-completed'
                        )}>
                          {task.title}
                        </span>
                      </div>
                      {task.description && (
                        <p className={cn(
                          'text-sm text-muted-foreground mt-1',
                          task.completed && 'task-completed'
                        )}>
                          {task.description}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        <span 
                          className="text-xs px-2 py-0.5 rounded-full"
                          style={{ 
                            backgroundColor: `${PRIORITY_COLORS[task.priority]}20`,
                            color: PRIORITY_COLORS[task.priority]
                          }}
                        >
                          {task.priority}
                        </span>
                        {task.tag && (
                          <span className="text-xs text-muted-foreground">
                            {task.tag}
                          </span>
                        )}
                        <SharedTaskAvatars participants={task.participants} size={20} className="ml-auto" />
                      </div>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!task.isShared && (<>
                      <button
                        onClick={() => handleEdit(task)}
                        className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(task.id)}
                        className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      </>)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Empty state */}
            {tasks.length === 0 && !showAddForm && (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">No tasks for this day</p>
              </div>
            )}

            {/* Add/Edit form */}
            {showAddForm ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Task title"
                    className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
                    autoFocus
                  />
                </div>

                <div>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Description (optional)"
                    rows={2}
                    className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground resize-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setAllDay(!allDay)}
                  className={cn(
                    'flex items-center justify-between w-full p-3 rounded-xl border transition-all',
                    allDay
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-secondary/50 border-border text-foreground hover:bg-accent'
                  )}
                >
                  <span className="text-sm font-medium">All-day task</span>
                  <span className={cn('w-9 h-5 rounded-full relative transition-colors', allDay ? 'bg-primary' : 'bg-muted-foreground/30')}>
                    <span className={cn('absolute top-0.5 w-4 h-4 rounded-full bg-card transition-all', allDay ? 'left-[18px]' : 'left-0.5')} />
                  </span>
                </button>

                {!allDay && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Start</label>
                      <input
                        type="time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">End</label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3">
                  <input
                    type="text"
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    placeholder="Tag (optional)"
                    className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                {/* Recurring Task Toggle */}
                {!editingTask && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => setIsRecurring(!isRecurring)}
                      className={cn(
                        'flex items-center gap-3 w-full p-3 rounded-xl border transition-all',
                        isRecurring
                          ? 'bg-primary/10 border-primary text-primary'
                          : 'bg-secondary/50 border-border text-foreground hover:bg-accent'
                      )}
                    >
                      <Repeat className="w-5 h-5" />
                      <span className="font-medium">Recurring Task</span>
                      {isRecurring && <Check className="w-4 h-4 ml-auto" />}
                    </button>

                    {isRecurring && (
                      <div className="p-3 rounded-xl bg-secondary/30 border border-border animate-fade-in">
                        <label className="block text-sm font-medium text-foreground mb-2">
                          Repeat for how many days?
                        </label>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="2"
                            max="30"
                            value={recurringDays}
                            onChange={(e) => setRecurringDays(parseInt(e.target.value))}
                            className="flex-1 accent-primary"
                          />
                          <span className="w-16 text-center font-semibold text-primary bg-primary/10 px-3 py-1 rounded-lg">
                            {recurringDays} days
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          Task will be added to {format(date, 'MMM d')} and the next {recurringDays - 1} day{recurringDays > 2 ? 's' : ''}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Priority</label>
                  <div className="flex gap-2">
                    {(['low', 'medium', 'high'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        className={cn(
                          'flex-1 py-2 rounded-xl text-sm font-medium transition-all capitalize',
                          priority === p
                            ? 'text-primary-foreground'
                            : 'bg-secondary/50 text-foreground hover:bg-accent'
                        )}
                        style={priority === p ? { backgroundColor: PRIORITY_COLORS[p] } : {}}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Auto Complete */}
                <button
                  type="button"
                  onClick={() => setAutoComplete(!autoComplete)}
                  className={cn(
                    'flex items-center justify-between w-full p-3 rounded-xl border transition-all text-left',
                    autoComplete
                      ? 'bg-ios-green/10 border-ios-green text-ios-green'
                      : 'bg-secondary/50 border-border text-foreground hover:bg-accent'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Timer className="w-5 h-5" />
                    <span>
                      <span className="block text-sm font-medium">Auto Complete</span>
                      <span className="block text-[11px] text-muted-foreground">
                        Marks this task done when its end time is reached
                      </span>
                    </span>
                  </span>
                  <span className={cn('w-9 h-5 rounded-full relative transition-colors shrink-0', autoComplete ? 'bg-ios-green' : 'bg-muted-foreground/30')}>
                    <span className={cn('absolute top-0.5 w-4 h-4 rounded-full bg-card transition-all', autoComplete ? 'left-[18px]' : 'left-0.5')} />
                  </span>
                </button>

                {/* Reminder */}
                <div className="p-3 rounded-xl bg-secondary/50 border border-border space-y-3">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-foreground">Reminder</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { value: null, label: 'Off' },
                      { value: 'start' as const, label: 'Before start' },
                      { value: 'end' as const, label: 'Before end' },
                    ]).map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setReminderType(opt.value)}
                        className={cn(
                          'py-2 rounded-lg text-xs font-medium transition-all border',
                          reminderType === opt.value
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-card border-border text-foreground hover:bg-accent'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {reminderType && (
                    <div className="animate-fade-in">
                      <label className="block text-[11px] text-muted-foreground mb-1.5">
                        Notify me
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {REMINDER_OFFSETS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setReminderMinutes(m)}
                            className={cn(
                              'px-3 py-1.5 rounded-lg text-xs font-medium transition-all border',
                              reminderMinutes === m
                                ? 'bg-primary/15 border-primary text-primary'
                                : 'bg-card border-border text-foreground hover:bg-accent'
                            )}
                          >
                            {m === 0 ? 'On time' : `${m} min before`}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-2">
                        {reminderLabel(reminderType, reminderMinutes)} — sent to your phone even when the app is closed.
                      </p>

                      {/* Notification tone */}
                      <div className="mt-3 pt-3 border-t border-border space-y-3">
                        <div className="flex items-center gap-2">
                          <Volume2 className="w-4 h-4 text-ios-purple" />
                          <span className="text-sm font-medium text-foreground">Notification tone</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {([
                            { value: 'default' as const, label: 'Standard alert' },
                            { value: 'voice' as const, label: 'Voice assistant' },
                          ]).map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setToneType(opt.value)}
                              className={cn(
                                'py-2 rounded-lg text-xs font-medium transition-all border',
                                toneType === opt.value
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-card border-border text-foreground hover:bg-accent'
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        {toneType === 'voice' && (
                          <div className="space-y-2 animate-fade-in">
                            <input
                              type="text"
                              value={voiceMessage}
                              onChange={(e) => setVoiceMessage(e.target.value)}
                              maxLength={300}
                              placeholder={`e.g. It's Coding Time`}
                              className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              {([
                                { value: 'female' as const, label: 'Female voice' },
                                { value: 'male' as const, label: 'Male voice' },
                              ]).map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => setVoiceGender(opt.value)}
                                  className={cn(
                                    'py-2 rounded-lg text-xs font-medium transition-all border',
                                    voiceGender === opt.value
                                      ? 'bg-primary/15 border-primary text-primary'
                                      : 'bg-card border-border text-foreground hover:bg-accent'
                                  )}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                              Your message is spoken aloud by an assistant voice when the reminder arrives.
                              Leave it empty to speak the task title.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>


                {!editingTask?.isShared && (
                  <InvitePicker value={invitee} onChange={setInvitee} />
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 py-3 rounded-xl bg-secondary text-foreground font-medium hover:bg-accent transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!title.trim()}
                    className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition-all disabled:opacity-50"
                  >
                    {editingTask ? 'Update' : isRecurring ? `Add ${recurringDays} Tasks` : 'Add Task'}
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setShowAddForm(true)}
                className="w-full py-3 rounded-xl bg-primary/10 text-primary font-medium hover:bg-primary/20 transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add Task
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Delete confirmation */}
      {deleteConfirm && (
        <ConfirmDialog
          title="Delete Task"
          message="Are you sure you want to delete this task? This action cannot be undone."
          confirmLabel="Delete"
          onConfirm={() => handleDelete(deleteConfirm)}
          onCancel={() => setDeleteConfirm(null)}
          destructive
        />
      )}

      {/* Reschedule dialog */}
      {rescheduleTask && (
        <div className="fixed inset-0 bg-foreground/30 backdrop-blur-sm z-[60] flex items-center justify-center p-4" onClick={() => setRescheduleTask(null)}>
          <div 
            className="ios-card w-full max-w-sm p-6 animate-modal-appear"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-ios-orange/20 flex items-center justify-center">
                <CalendarClock className="w-5 h-5 text-ios-orange" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Reschedule Task</h3>
                <p className="text-sm text-muted-foreground">Pick a new date</p>
              </div>
            </div>
            
            <div className="p-3 rounded-xl bg-secondary/50 mb-4">
              <p className="font-medium text-foreground truncate">{rescheduleTask.title}</p>
              <p className="text-sm text-muted-foreground">Originally due: {format(new Date(rescheduleTask.date), 'MMM d, yyyy')}</p>
            </div>
            
            <input
              type="date"
              value={newDate}
              min={format(new Date(), 'yyyy-MM-dd')}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground mb-4"
            />
            
            <div className="flex gap-2">
              <button
                onClick={() => setRescheduleTask(null)}
                className="flex-1 py-3 rounded-xl bg-secondary text-foreground font-medium hover:bg-accent transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleReschedule}
                className="flex-1 py-3 rounded-xl bg-ios-orange text-white font-medium hover:opacity-90 transition-all"
              >
                Reschedule
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
