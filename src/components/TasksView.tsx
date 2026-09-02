import React, { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format, isToday, isTomorrow, isPast, parseISO, startOfDay, isSameDay } from 'date-fns';
import { Check, Plus, Trash2, Calendar, LayoutTemplate, CalendarClock, ArrowUpDown, CheckSquare, Square, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PRIORITY_COLORS, Task } from '@/types';
import { ConfirmDialog } from './ConfirmDialog';
import { MonthlyPlanTemplates } from './MonthlyPlanTemplates';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type FilterType = 'all' | 'today' | 'upcoming' | 'completed' | 'overdue' | 'goal-updates';
type SortType = 'date' | 'priority' | 'status';
const TASKS_PER_PAGE = 10;

export function TasksView() {
  const { tasks, addTask, updateTask, deleteTask, user } = useApp();
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortBy, setSortBy] = useState<SortType>('date');
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteAllConfirm, setDeleteAllConfirm] = useState(false);
  const [deleteSelectedConfirm, setDeleteSelectedConfirm] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [rescheduleTask, setRescheduleTask] = useState<Task | null>(null);
  const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [autoComplete, setAutoComplete] = useState(false);

  const userTasks = useMemo(() => 
    tasks.filter(t => t.userId === user?.id),
    [tasks, user?.id]
  );

  const filteredTasks = useMemo(() => {
    const today = startOfDay(new Date());
    
    const filtered = userTasks.filter(task => {
      const taskDate = startOfDay(parseISO(task.date));
      
      switch (filter) {
        case 'today':
          return isToday(taskDate);
        case 'upcoming':
          return taskDate >= today && !task.completed;
        case 'completed':
          return task.completed;
        case 'overdue':
          return isPast(taskDate) && !isToday(taskDate) && !task.completed;
        case 'goal-updates':
          return task.tag === 'Goal Update';
        default:
          return true;
      }
    });

    // Apply sorting
    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'priority': {
          const priorityOrder = { high: 0, medium: 1, low: 2 };
          if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
            return priorityOrder[a.priority] - priorityOrder[b.priority];
          }
          return a.date.localeCompare(b.date);
        }
        case 'status': {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return a.date.localeCompare(b.date);
        }
        case 'date':
        default:
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return a.date.localeCompare(b.date);
      }
    });
  }, [userTasks, filter, sortBy]);

  // Pagination logic
  const totalPages = Math.ceil(filteredTasks.length / TASKS_PER_PAGE);
  const paginatedTasks = useMemo(() => {
    const start = (currentPage - 1) * TASKS_PER_PAGE;
    return filteredTasks.slice(start, start + TASKS_PER_PAGE);
  }, [filteredTasks, currentPage]);

  // Reset to page 1 when filter changes
  const handleFilterChange = (newFilter: FilterType) => {
    setFilter(newFilter);
    setCurrentPage(1);
  };

  const handleDeleteAllTasks = () => {
    userTasks.forEach(task => deleteTask(task.id));
    setDeleteAllConfirm(false);
    setCurrentPage(1);
  };

  const handleDeleteSelectedTasks = () => {
    selectedTasks.forEach(taskId => deleteTask(taskId));
    setSelectedTasks(new Set());
    setDeleteSelectedConfirm(false);
    setIsSelectionMode(false);
  };

  const toggleTaskSelection = (taskId: string) => {
    const newSelected = new Set(selectedTasks);
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId);
    } else {
      newSelected.add(taskId);
    }
    setSelectedTasks(newSelected);
  };

  const selectAllTasks = () => {
    if (selectedTasks.size === paginatedTasks.length) {
      setSelectedTasks(new Set());
    } else {
      setSelectedTasks(new Set(paginatedTasks.map(t => t.id)));
    }
  };

  const exitSelectionMode = () => {
    setIsSelectionMode(false);
    setSelectedTasks(new Set());
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setPriority('medium');
    setAutoComplete(false);
    setShowAddForm(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    addTask({
      title: title.trim(),
      description: description.trim(),
      date,
      completed: false,
      priority,
      autoComplete,
    });
    resetForm();
  };

  const handleReschedule = () => {
    if (rescheduleTask && newDate) {
      updateTask(rescheduleTask.id, { date: newDate });
      setRescheduleTask(null);
      setNewDate(format(new Date(), 'yyyy-MM-dd'));
    }
  };

  const getDateLabel = (dateStr: string) => {
    const taskDate = parseISO(dateStr);
    if (isToday(taskDate)) return 'Today';
    if (isTomorrow(taskDate)) return 'Tomorrow';
    if (isPast(taskDate)) return format(taskDate, 'MMM d') + ' (Overdue)';
    return format(taskDate, 'EEE, MMM d');
  };

  const filters: { id: FilterType; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'today', label: 'Today' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'completed', label: 'Done' },
    { id: 'overdue', label: 'Overdue' },
    { id: 'goal-updates', label: 'Goal Updates' },
  ];

  return (
    <div className="ios-card p-4 sm:p-6 animate-fade-in w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-foreground">Tasks</h2>
        <div className="flex items-center gap-2">
          {isSelectionMode ? (
            <>
              <button
                onClick={selectAllTasks}
                className="p-2 rounded-xl bg-secondary hover:bg-accent text-foreground transition-all"
                title={selectedTasks.size === paginatedTasks.length ? "Deselect All" : "Select All"}
              >
                {selectedTasks.size === paginatedTasks.length ? (
                  <CheckSquare className="w-5 h-5" />
                ) : (
                  <Square className="w-5 h-5" />
                )}
              </button>
              {selectedTasks.size > 0 && (
                <button
                  onClick={() => setDeleteSelectedConfirm(true)}
                  className="p-2 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive transition-all"
                  title={`Delete ${selectedTasks.size} selected`}
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
              <button
                onClick={exitSelectionMode}
                className="p-2 rounded-xl bg-secondary hover:bg-accent text-foreground transition-all"
                title="Cancel selection"
              >
                <X className="w-5 h-5" />
              </button>
            </>
          ) : (
            <>
              {userTasks.length > 0 && (
                <button
                  onClick={() => setIsSelectionMode(true)}
                  className="p-2 rounded-xl bg-secondary hover:bg-accent text-foreground transition-all"
                  title="Select tasks"
                >
                  <CheckSquare className="w-5 h-5" />
                </button>
              )}
              {userTasks.length > 0 && (
                <button
                  onClick={() => setDeleteAllConfirm(true)}
                  className="p-2 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive transition-all"
                  title="Delete All Tasks"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
              {/* Sort dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="p-2 rounded-xl bg-secondary hover:bg-accent text-foreground transition-all"
                    title="Sort tasks"
                  >
                    <ArrowUpDown className="w-5 h-5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-popover border border-border shadow-lg z-50">
                  <DropdownMenuItem 
                    onClick={() => setSortBy('date')}
                    className={cn(sortBy === 'date' && 'bg-accent')}
                  >
                    Sort by Date
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => setSortBy('priority')}
                    className={cn(sortBy === 'priority' && 'bg-accent')}
                  >
                    Sort by Priority
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => setSortBy('status')}
                    className={cn(sortBy === 'status' && 'bg-accent')}
                  >
                    Sort by Status
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <button
                onClick={() => setShowTemplates(true)}
                className="p-2 rounded-xl bg-secondary hover:bg-accent text-foreground transition-all"
                title="Monthly Plan Templates"
              >
                <LayoutTemplate className="w-5 h-5" />
              </button>
              <button
                onClick={() => setShowAddForm(true)}
                className="p-2 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-all"
              >
                <Plus className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => handleFilterChange(f.id)}
            className={cn(
              'px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all',
              filter === f.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-foreground hover:bg-accent'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Add form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-4 rounded-xl bg-secondary/30 animate-slide-up">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
            autoFocus
          />

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            rows={2}
            className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground resize-none"
          />

          <div className="flex gap-3">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="flex-1 px-4 py-3 rounded-xl bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground"
            />

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
              className="px-4 py-3 rounded-xl bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setAutoComplete(!autoComplete)}
            className={cn(
              'flex items-center justify-between w-full p-3 rounded-xl border transition-all text-left',
              autoComplete
                ? 'bg-ios-green/10 border-ios-green text-ios-green'
                : 'bg-background border-border text-foreground hover:bg-accent'
            )}
          >
            <span className="text-sm font-medium">Auto Complete when end time is reached</span>
            <span className={cn('w-9 h-5 rounded-full relative transition-colors shrink-0', autoComplete ? 'bg-ios-green' : 'bg-muted-foreground/30')}>
              <span className={cn('absolute top-0.5 w-4 h-4 rounded-full bg-card transition-all', autoComplete ? 'left-[18px]' : 'left-0.5')} />
            </span>
          </button>

          <div className="flex gap-2">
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
              Add Task
            </button>
          </div>
        </form>
      )}

      {/* Tasks list */}
      <div className="space-y-2">
        {filteredTasks.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No tasks found</p>
          </div>
        ) : (
          paginatedTasks.map((task) => (
            <div
              key={task.id}
              className={cn(
                'flex items-start gap-3 p-4 rounded-xl bg-secondary/50 group transition-all',
                task.completed && 'opacity-60',
                isSelectionMode && selectedTasks.has(task.id) && 'ring-2 ring-primary'
              )}
            >
              {isSelectionMode ? (
                <button
                  onClick={() => toggleTaskSelection(task.id)}
                  className="flex-shrink-0 w-6 h-6 rounded-md border-2 flex items-center justify-center mt-0.5 border-muted-foreground hover:border-primary transition-colors"
                >
                  {selectedTasks.has(task.id) && <Check className="w-4 h-4 text-primary" />}
                </button>
              ) : (
                (() => {
                  const taskDate = startOfDay(parseISO(task.date));
                  const today = startOfDay(new Date());
                  const canComplete = isSameDay(taskDate, today) || task.completed;
                  const isOverdue = isPast(taskDate) && !isToday(taskDate) && !task.completed;
                  
                  if (isOverdue) {
                    return (
                      <button
                        onClick={() => {
                          setRescheduleTask(task);
                          setNewDate(format(new Date(), 'yyyy-MM-dd'));
                        }}
                        className="flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center mt-0.5 border-ios-orange/50 bg-ios-orange/10 hover:bg-ios-orange/20 transition-colors"
                        title="Click to reschedule this missed task"
                      >
                        <CalendarClock className="w-4 h-4 text-ios-orange" />
                      </button>
                    );
                  }
                  
                  return (
                    <button
                      onClick={() => canComplete && updateTask(task.id, { completed: !task.completed })}
                      disabled={!canComplete}
                      className={cn(
                        'flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all mt-0.5',
                        task.completed
                          ? 'border-ios-green bg-ios-green'
                          : canComplete 
                            ? 'border-muted-foreground hover:border-primary'
                            : 'border-muted-foreground/30 cursor-not-allowed'
                      )}
                    >
                      {task.completed && <Check className="w-4 h-4 text-primary-foreground" />}
                    </button>
                  );
                })()
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: task.color }}
                  />
                  <span className={cn(
                    'font-medium text-foreground',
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
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {getDateLabel(task.date)}
                  </span>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full capitalize"
                    style={{
                      backgroundColor: `${PRIORITY_COLORS[task.priority]}20`,
                      color: PRIORITY_COLORS[task.priority]
                    }}
                  >
                    {task.priority}
                  </span>
                </div>
              </div>

              <button
                onClick={() => !isSelectionMode && setDeleteConfirm(task.id)}
                className={cn(
                  "p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-all",
                  isSelectionMode ? "opacity-0" : "opacity-0 group-hover:opacity-100"
                )}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className={cn(currentPage === 1 && 'pointer-events-none opacity-50')}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <PaginationItem key={page}>
                  <PaginationLink
                    onClick={() => setCurrentPage(page)}
                    isActive={currentPage === page}
                  >
                    {page}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className={cn(currentPage === totalPages && 'pointer-events-none opacity-50')}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}

      {deleteConfirm && (
        <ConfirmDialog
          title="Delete Task"
          message="Are you sure you want to delete this task?"
          confirmLabel="Delete"
          onConfirm={() => {
            deleteTask(deleteConfirm);
            setDeleteConfirm(null);
          }}
          onCancel={() => setDeleteConfirm(null)}
          destructive
        />
      )}

      {deleteAllConfirm && (
        <ConfirmDialog
          title="Delete All Tasks"
          message={`Are you sure you want to delete all ${userTasks.length} tasks? This action cannot be undone.`}
          confirmLabel="Delete All"
          onConfirm={handleDeleteAllTasks}
          onCancel={() => setDeleteAllConfirm(false)}
          destructive
        />
      )}

      {deleteSelectedConfirm && (
        <ConfirmDialog
          title="Delete Selected Tasks"
          message={`Are you sure you want to delete ${selectedTasks.size} selected task(s)? This action cannot be undone.`}
          confirmLabel="Delete Selected"
          onConfirm={handleDeleteSelectedTasks}
          onCancel={() => setDeleteSelectedConfirm(false)}
          destructive
        />
      )}

      {showTemplates && (
        <MonthlyPlanTemplates onClose={() => setShowTemplates(false)} />
      )}

      {/* Reschedule dialog */}
      {rescheduleTask && (
        <div className="fixed inset-0 bg-foreground/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setRescheduleTask(null)}>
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
              <p className="text-sm text-muted-foreground">Originally due: {format(parseISO(rescheduleTask.date), 'MMM d, yyyy')}</p>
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
    </div>
  );
}
