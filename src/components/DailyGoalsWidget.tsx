import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format } from 'date-fns';
import { Plus, Check, Trash2, Target, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSoundEffects } from '@/hooks/useSoundEffects';

const CONFETTI_COLORS = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#007AFF', '#AF52DE', '#FF2D55'];

export function DailyGoalsWidget() {
  const { dailyGoals, addDailyGoal, toggleDailyGoal, deleteDailyGoal } = useApp();
  const [newGoal, setNewGoal] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [confetti, setConfetti] = useState<{ id: number; x: number; color: string; delay: number }[]>([]);
  const { playCelebration } = useSoundEffects();
  const prevCompletedCount = useRef(0);

  const today = format(new Date(), 'yyyy-MM-dd');
  const todaysGoals = dailyGoals.filter(g => g.date === today);
  const completedCount = todaysGoals.filter(g => g.completed).length;
  const allCompleted = todaysGoals.length === 3 && completedCount === 3;

  // Trigger confetti when all goals are completed
  useEffect(() => {
    if (allCompleted && prevCompletedCount.current < 3) {
      setShowConfetti(true);
      playCelebration();
      
      const pieces = Array.from({ length: 40 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        delay: Math.random() * 0.5,
      }));
      setConfetti(pieces);

      setTimeout(() => setShowConfetti(false), 3000);
    }
    prevCompletedCount.current = completedCount;
  }, [completedCount, allCompleted, playCelebration]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newGoal.trim() && todaysGoals.length < 3) {
      if (!(await addDailyGoal(newGoal.trim()))) return;
      setNewGoal('');
      setIsAdding(false);
    }
  };

  return (
    <div className="ios-card p-4 sm:p-6 animate-fade-in h-full flex flex-col relative overflow-hidden">
      {/* Confetti overlay */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
          {confetti.map((piece) => (
            <div
              key={piece.id}
              className="absolute w-2 h-2 rounded-sm animate-confetti-fall"
              style={{
                left: `${piece.x}%`,
                backgroundColor: piece.color,
                animationDelay: `${piece.delay}s`,
                top: '-10px',
              }}
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-ios-orange" />
          <h3 className="font-semibold text-foreground">Today's Goals</h3>
        </div>
        <span className="text-sm text-muted-foreground">
          {completedCount}/{todaysGoals.length}
        </span>
      </div>

      <div className="space-y-3 flex-1 min-h-0 overflow-y-auto pr-1">
        {todaysGoals.map((goal, index) => (
          <div
            key={goal.id}
            className={cn(
              'flex items-center gap-3 p-3 rounded-xl bg-secondary/50 group transition-all',
              goal.completed && 'bg-ios-green/10'
            )}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <button aria-label={goal.completed ? `Mark ${goal.text} as not done` : `Mark ${goal.text} as done`}
              onClick={() => toggleDailyGoal(goal.id)}
              className={cn(
                'flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all',
                goal.completed
                  ? 'border-ios-green bg-ios-green'
                  : 'border-muted-foreground hover:border-ios-orange'
              )}
            >
              {goal.completed && (
                <Check className="w-4 h-4 text-primary-foreground animate-scale-in" />
              )}
            </button>

            <span className={cn(
              'flex-1 font-medium text-foreground',
              goal.completed && 'task-completed'
            )}>
              {goal.text}
            </span>

            {goal.completed && (
              <Sparkles className="w-4 h-4 text-ios-yellow animate-bounce-in" />
            )}

            <button aria-label={`Delete ${goal.text}`}
              onClick={() => deleteDailyGoal(goal.id)}
              className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-destructive transition-all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}

        {todaysGoals.length < 3 && (
          isAdding ? (
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="text"
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
                placeholder="Enter goal..."
                className="flex-1 px-4 py-2 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
                autoFocus
              />
              <button
                type="submit"
                disabled={!newGoal.trim()}
                className="px-4 py-2 rounded-xl bg-ios-orange text-primary-foreground font-medium hover:opacity-90 transition-all disabled:opacity-50"
              >
                Add
              </button>
            </form>
          ) : (
            <button
              onClick={() => setIsAdding(true)}
              className="w-full py-3 rounded-xl border-2 border-dashed border-muted-foreground/30 text-muted-foreground hover:border-ios-orange hover:text-ios-orange transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Goal ({3 - todaysGoals.length} remaining)
            </button>
          )
        )}
      </div>

      {allCompleted && (
        <div className="mt-4 p-3 rounded-xl bg-ios-green/10 text-ios-green text-center text-sm font-medium animate-bounce-in">
          🎉 All goals completed!
        </div>
      )}
    </div>
  );
}