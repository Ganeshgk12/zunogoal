import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format, startOfWeek, addDays, isSameDay } from 'date-fns';
import { Plus, Trash2, Check, X, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { HABIT_ICONS, TASK_COLORS } from '@/types';
import { Button } from '@/components/ui/button';

export function HabitTracker() {
  const { habits, habitCompletions, addHabit, deleteHabit, toggleHabitCompletion, getHabitStreak } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const [newHabit, setNewHabit] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('💧');
  const [selectedColor, setSelectedColor] = useState(TASK_COLORS[0]);

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newHabit.trim()) {
      if (!(await addHabit(newHabit.trim(), selectedIcon, selectedColor))) return;
      setNewHabit('');
      setIsAdding(false);
    }
  };

  const isHabitCompleted = (habitId: string, date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return habitCompletions.some(c => c.habitId === habitId && c.date === dateStr);
  };

  return (
    <div className="ios-card p-4 sm:p-6 animate-fade-in h-full flex flex-col overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-ios-orange" />
          <h3 className="font-semibold text-foreground">Habit Tracker</h3>
        </div>
        <button aria-label="Add a habit"
          onClick={() => setIsAdding(true)}
          className="p-1.5 rounded-lg hover:bg-accent transition-colors"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Week header */}
      <div className="grid grid-cols-[minmax(80px,120px)_repeat(7,1fr)] gap-1 mb-3">
        <div className="text-xs text-muted-foreground font-medium">Habit</div>
        {weekDays.map((day, i) => (
          <div
            key={i}
            className={cn(
              "text-center text-xs font-medium py-1 rounded-lg",
              isSameDay(day, today) && "bg-primary text-primary-foreground"
            )}
          >
            <span className="hidden sm:inline">{format(day, 'EEE')}</span>
            <span className="sm:hidden">{format(day, 'EEEEE')}</span>
          </div>
        ))}
      </div>

      <div className="space-y-2 flex-1 min-h-0 overflow-y-auto scroll-smooth pr-1">
        {habits.map((habit) => {
          const streak = getHabitStreak(habit.id);
          return (
            <div
              key={habit.id}
              className="grid grid-cols-[minmax(80px,120px)_repeat(7,1fr)] gap-1 items-center group relative"
            >
              <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                <span className="text-sm sm:text-base flex-shrink-0">{habit.icon}</span>
                <div className="flex flex-col min-w-0 flex-1 overflow-hidden">
                  <span className="text-[10px] sm:text-xs text-foreground truncate" title={habit.name}>
                    {habit.name}
                  </span>
                  {streak > 0 && (
                    <span className="text-[9px] sm:text-[10px] text-ios-orange font-medium">{streak}🔥</span>
                  )}
                </div>
                <button aria-label={`Delete ${habit.name}`}
                  onClick={() => deleteHabit(habit.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded-lg hover:bg-destructive/10 text-destructive transition-all flex-shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              {weekDays.map((day, i) => {
                const completed = isHabitCompleted(habit.id, day);
                const isPast = day <= today;
                return (
                  <Button
                    key={i}
                    variant="ghost"
                    size="icon"
                    aria-label={`${habit.name}, ${format(day, 'EEEE, MMMM d')}`}
                    aria-pressed={completed}
                    onClick={() => isPast && toggleHabitCompletion(habit.id, format(day, 'yyyy-MM-dd'))}
                    disabled={!isPast}
                    className={cn(
                      "h-auto w-full aspect-square rounded-md border-2 flex items-center justify-center transition-all min-w-0 p-0 [&_svg]:size-3 disabled:opacity-60",
                      completed
                        ? "border-foreground/20 text-primary-foreground"
                        : "border-muted-foreground/60 bg-background hover:border-primary hover:bg-accent",
                      !isPast && "border-dashed cursor-not-allowed"
                    )}
                    style={{ backgroundColor: completed ? habit.color : undefined }}
                  >
                    {completed && <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3" />}
                  </Button>
                );
              })}
            </div>
          );
        })}

        {habits.length === 0 && !isAdding && (
          <div className="text-center py-6 text-muted-foreground text-sm">
            No habits yet. Add one to start tracking!
          </div>
        )}

        {isAdding && (
          <form onSubmit={handleSubmit} className="space-y-3 pt-3 border-t border-border">
            <input
              type="text"
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              placeholder="Habit name..."
              className="w-full px-3 py-2 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-foreground text-sm"
              autoFocus
            />
            
            <div className="flex flex-wrap gap-2">
              {HABIT_ICONS.slice(0, 8).map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setSelectedIcon(icon)}
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                    selectedIcon === icon 
                      ? "bg-primary/20 ring-2 ring-primary" 
                      : "bg-secondary hover:bg-accent"
                  )}
                >
                  {icon}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {TASK_COLORS.slice(0, 6).map((color) => (
                <button aria-label={`Use color ${color}`}
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={cn(
                    "w-6 h-6 rounded-full transition-all",
                    selectedColor === color && "ring-2 ring-offset-2 ring-offset-background ring-foreground"
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={!newHabit.trim()}
                className="flex-1 py-2 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition-all disabled:opacity-50 text-sm"
              >
                Add Habit
              </button>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 rounded-xl bg-secondary text-secondary-foreground hover:bg-accent transition-all text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}