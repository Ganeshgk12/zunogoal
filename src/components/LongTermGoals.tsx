import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  Target, Plus, X, Calendar, Check, Lock, Award, 
  ChevronDown, ChevronUp, Trash2, Edit3, Sparkles, Bell, BellOff
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parseISO, addWeeks, isBefore, isAfter, startOfDay, eachWeekOfInterval } from 'date-fns';
import { Progress } from './ui/progress';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useNotifications } from '@/hooks/useNotifications';

interface LongTermGoal {
  id: string;
  userId: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'partially_completed';
  completionPercentage: number;
  badgeEarned: boolean;
  createdAt: string;
}

interface GoalUpdate {
  id: string;
  goalId: string;
  userId: string;
  updateDate: string;
  updateText?: string;
  isCompleted: boolean;
  isLocked: boolean;
}

const CONFETTI_COLORS = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#007AFF', '#AF52DE', '#FF2D55'];

export function LongTermGoals() {
  const { user, refreshTasks } = useApp();
  const { playCelebration } = useSoundEffects();
  const { requestPermission, isSupported, permission } = useNotifications(user?.id);
  const [goals, setGoals] = useState<LongTermGoal[]>([]);
  const [updates, setUpdates] = useState<GoalUpdate[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [editingUpdateId, setEditingUpdateId] = useState<string | null>(null);
  const [updateText, setUpdateText] = useState('');
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebratedGoalTitle, setCelebratedGoalTitle] = useState('');
  const [confetti, setConfetti] = useState<{ id: number; x: number; color: string; delay: number }[]>([]);

  // Form state
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newStartDate, setNewStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [newEndDate, setNewEndDate] = useState('');

  useEffect(() => {
    if (user) {
      loadGoals();
      loadUpdates();
    }
  }, [user]);

  // Check and lock missed updates
  useEffect(() => {
    const checkMissedUpdates = async () => {
      const today = startOfDay(new Date());
      const missedUpdates = updates.filter(u => 
        !u.isCompleted && 
        !u.isLocked && 
        isBefore(parseISO(u.updateDate), today)
      );

      for (const update of missedUpdates) {
        await supabase
          .from('goal_updates')
          .update({ is_locked: true })
          .eq('id', update.id);
      }

      if (missedUpdates.length > 0) {
        loadUpdates();
        checkGoalCompletion();
      }
    };

    if (updates.length > 0) {
      checkMissedUpdates();
    }
  }, [updates]);

  const loadGoals = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('long_term_goals')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (data && !error) {
      setGoals(data.map(g => ({
        id: g.id,
        userId: g.user_id,
        title: g.title,
        description: g.description || undefined,
        startDate: g.start_date,
        endDate: g.end_date,
        status: g.status as 'active' | 'completed' | 'partially_completed',
        completionPercentage: g.completion_percentage || 0,
        badgeEarned: g.badge_earned || false,
        createdAt: g.created_at,
      })));
    }
  };

  const loadUpdates = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('goal_updates')
      .select('*')
      .eq('user_id', user.id);

    if (data && !error) {
      setUpdates(data.map(u => ({
        id: u.id,
        goalId: u.goal_id,
        userId: u.user_id,
        updateDate: u.update_date,
        updateText: u.update_text || undefined,
        isCompleted: u.is_completed || false,
        isLocked: u.is_locked || false,
      })));
    }
  };

  const generateWeeklyUpdateDates = (startDate: string, endDate: string): string[] => {
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    const weeks = eachWeekOfInterval({ start, end }, { weekStartsOn: 1 });
    
    // Return the end of each week (Sunday) as update dates, but not beyond endDate
    return weeks.map(weekStart => {
      const updateDate = addWeeks(weekStart, 1);
      return isBefore(updateDate, end) ? format(updateDate, 'yyyy-MM-dd') : format(end, 'yyyy-MM-dd');
    }).filter((date, index, arr) => arr.indexOf(date) === index); // Remove duplicates
  };

  const handleCreateGoal = async () => {
    if (!user || !newTitle.trim() || !newStartDate || !newEndDate) return;

    // Create the goal
    const { data: goalData, error: goalError } = await supabase
      .from('long_term_goals')
      .insert([{
        user_id: user.id,
        title: newTitle.trim(),
        description: newDescription.trim() || null,
        start_date: newStartDate,
        end_date: newEndDate,
        status: 'active',
      }])
      .select()
      .single();

    if (goalError || !goalData) return;

    // Generate weekly update dates and create update records
    const updateDates = generateWeeklyUpdateDates(newStartDate, newEndDate);
    const updateRecords = updateDates.map(date => ({
      goal_id: goalData.id,
      user_id: user.id,
      update_date: date,
      is_completed: false,
      is_locked: false,
    }));

    await supabase.from('goal_updates').insert(updateRecords);

    // Create tasks for each weekly update date
    const taskRecords = updateDates.map(date => ({
      user_id: user.id,
      title: `📋 Update: ${newTitle.trim()}`,
      description: `Weekly update required for long-term goal: "${newTitle.trim()}"`,
      date: date,
      priority: 'high',
      color: '#AF52DE', // iOS Purple to match long-term goals
      tag: 'Goal Update',
      completed: false,
    }));

    await supabase.from('tasks').insert(taskRecords);

    // Refresh tasks in the global context so calendar/tasks view updates
    await refreshTasks();

    // Reset form and reload
    setNewTitle('');
    setNewDescription('');
    setNewStartDate(format(new Date(), 'yyyy-MM-dd'));
    setNewEndDate('');
    setShowForm(false);
    loadGoals();
    loadUpdates();
  };

  const handleSubmitUpdate = async (updateId: string, goalId: string) => {
    if (!updateText.trim()) return;

    await supabase
      .from('goal_updates')
      .update({ update_text: updateText.trim(), is_completed: true })
      .eq('id', updateId);

    setUpdateText('');
    setEditingUpdateId(null);
    loadUpdates();
    
    // Check if goal is now complete
    setTimeout(() => checkGoalCompletion(goalId), 500);
  };

  const checkGoalCompletion = async (specificGoalId?: string) => {
    const goalsToCheck = specificGoalId 
      ? goals.filter(g => g.id === specificGoalId)
      : goals.filter(g => g.status === 'active');

    for (const goal of goalsToCheck) {
      const goalUpdates = updates.filter(u => u.goalId === goal.id);
      const allUpdatesProcessed = goalUpdates.every(u => u.isCompleted || u.isLocked);
      
      if (allUpdatesProcessed && goalUpdates.length > 0) {
        const completedCount = goalUpdates.filter(u => u.isCompleted).length;
        const totalCount = goalUpdates.length;
        const percentage = Math.round((completedCount / totalCount) * 100);
        
        const isFullyComplete = completedCount === totalCount;
        const newStatus = isFullyComplete ? 'completed' : 'partially_completed';
        
        await supabase
          .from('long_term_goals')
          .update({ 
            status: newStatus, 
            completion_percentage: percentage,
            badge_earned: isFullyComplete,
          })
          .eq('id', goal.id);

        if (isFullyComplete) {
          triggerCelebration(goal.title);
        }

        loadGoals();
      }
    }
  };

  const triggerCelebration = (goalTitle: string) => {
    setCelebratedGoalTitle(goalTitle);
    setShowCelebration(true);
    playCelebration();

    const pieces = Array.from({ length: 50 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      delay: Math.random() * 0.5,
    }));
    setConfetti(pieces);

    setTimeout(() => setShowCelebration(false), 4000);
  };

  const handleDeleteGoal = async (goalId: string) => {
    // Find the goal to get its title for matching tasks
    const goalToDelete = goals.find(g => g.id === goalId);
    
    if (goalToDelete) {
      // Delete associated tasks (weekly update tasks)
      await supabase
        .from('tasks')
        .delete()
        .eq('user_id', user?.id)
        .eq('tag', 'Goal Update')
        .like('title', `📋 Update: ${goalToDelete.title}%`);
    }
    
    // Delete the goal (this will cascade delete goal_updates due to foreign key)
    await supabase.from('long_term_goals').delete().eq('id', goalId);
    
    // Refresh data
    loadGoals();
    loadUpdates();
    await refreshTasks();
  };

  const getGoalUpdates = (goalId: string) => {
    return updates
      .filter(u => u.goalId === goalId)
      .sort((a, b) => a.updateDate.localeCompare(b.updateDate));
  };

  const today = format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="space-y-4 relative">
      {/* Celebration Overlay */}
      {showCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 overflow-hidden">
            {confetti.map((piece) => (
              <div
                key={piece.id}
                className="absolute w-3 h-3 rounded-sm animate-confetti-fall"
                style={{
                  left: `${piece.x}%`,
                  backgroundColor: piece.color,
                  animationDelay: `${piece.delay}s`,
                  top: '-20px',
                }}
              />
            ))}
          </div>
          <div className="bg-background/95 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-border animate-scale-in text-center pointer-events-auto">
            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-ios-yellow to-ios-orange rounded-full flex items-center justify-center">
              <Award className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Goal Completed!</h2>
            <p className="text-muted-foreground mb-4">
              Congratulations! You completed all updates for:
            </p>
            <p className="text-lg font-semibold text-primary mb-4">"{celebratedGoalTitle}"</p>
            <div className="flex items-center justify-center gap-2 text-ios-green">
              <Award className="w-5 h-5" />
              <span className="font-medium">Badge Earned!</span>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-ios-purple" />
          <h3 className="font-semibold text-foreground">Long-Term Goals</h3>
        </div>
        <div className="flex items-center gap-2">
          {isSupported && (
            <button
              onClick={requestPermission}
              className={cn(
                'p-2 rounded-xl transition-all',
                permission === 'granted'
                  ? 'bg-ios-green/20 text-ios-green'
                  : 'bg-secondary hover:bg-accent text-foreground'
              )}
              title={permission === 'granted' ? 'Notifications enabled' : 'Enable notifications'}
            >
              {permission === 'granted' ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
            </button>
          )}
          <button
            onClick={() => setShowForm(!showForm)}
            className="p-2 rounded-xl bg-ios-purple text-white hover:opacity-90 transition-all"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="p-4 rounded-2xl bg-secondary/50 border border-border space-y-4 animate-fade-in">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Goal title..."
            className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:border-primary outline-none text-foreground"
          />
          <textarea
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="Description (optional)..."
            className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:border-primary outline-none text-foreground resize-none"
            rows={2}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Start Date</label>
              <input
                type="date"
                value={newStartDate}
                onChange={(e) => setNewStartDate(e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:border-primary outline-none text-foreground"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">End Date</label>
              <input
                type="date"
                value={newEndDate}
                min={newStartDate}
                onChange={(e) => setNewEndDate(e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:border-primary outline-none text-foreground"
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Weekly updates will be required between start and end dates.
          </p>
          <button
            onClick={handleCreateGoal}
            disabled={!newTitle.trim() || !newEndDate}
            className="w-full py-3 rounded-xl bg-ios-purple text-white font-medium hover:opacity-90 transition-all disabled:opacity-50"
          >
            Create Goal
          </button>
        </div>
      )}

      {/* Goals List */}
      <div className="space-y-3">
        {goals.length === 0 && !showForm && (
          <p className="text-center text-muted-foreground py-8">
            No long-term goals yet. Create one to get started!
          </p>
        )}

        {goals.map((goal) => {
          const goalUpdates = getGoalUpdates(goal.id);
          const completedUpdates = goalUpdates.filter(u => u.isCompleted).length;
          const isExpanded = expandedGoalId === goal.id;

          return (
            <div
              key={goal.id}
              className={cn(
                'rounded-2xl border border-border overflow-hidden transition-all',
                goal.status === 'completed' && 'bg-ios-green/10 border-ios-green/30',
                goal.status === 'partially_completed' && 'bg-ios-orange/10 border-ios-orange/30',
                goal.status === 'active' && 'bg-secondary/50'
              )}
            >
              <div 
                className="p-4 cursor-pointer"
                onClick={() => setExpandedGoalId(isExpanded ? null : goal.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-foreground">{goal.title}</h4>
                      {goal.badgeEarned && (
                        <Award className="w-4 h-4 text-ios-yellow" />
                      )}
                      {goal.status === 'completed' && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-ios-green/20 text-ios-green">
                          Completed
                        </span>
                      )}
                      {goal.status === 'partially_completed' && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-ios-orange/20 text-ios-orange">
                          Partial
                        </span>
                      )}
                    </div>
                    {goal.description && (
                      <p className="text-sm text-muted-foreground mt-1">{goal.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(parseISO(goal.startDate), 'MMM d')} - {format(parseISO(goal.endDate), 'MMM d, yyyy')}
                      </span>
                      <span>{completedUpdates}/{goalUpdates.length} updates</span>
                    </div>
                    <Progress 
                      value={goal.completionPercentage} 
                      className="h-2 mt-2"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteGoal(goal.id);
                      }}
                      className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </div>
              </div>

              {/* Expanded Updates */}
              {isExpanded && (
                <div className="px-4 pb-4 space-y-2 border-t border-border/50 pt-3">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Weekly Updates</p>
                  {goalUpdates.map((update) => {
                    const isPast = isBefore(parseISO(update.updateDate), startOfDay(new Date()));
                    const isToday = update.updateDate === today;
                    const canEdit = !update.isLocked && !update.isCompleted && (isToday || !isPast);

                    return (
                      <div
                        key={update.id}
                        className={cn(
                          'p-3 rounded-xl transition-all',
                          update.isCompleted && 'bg-ios-green/10',
                          update.isLocked && 'bg-destructive/10',
                          !update.isCompleted && !update.isLocked && 'bg-background'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {update.isCompleted ? (
                              <Check className="w-4 h-4 text-ios-green" />
                            ) : update.isLocked ? (
                              <Lock className="w-4 h-4 text-destructive" />
                            ) : (
                              <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />
                            )}
                            <span className={cn(
                              'text-sm font-medium',
                              update.isCompleted && 'text-ios-green',
                              update.isLocked && 'text-destructive',
                              isToday && !update.isCompleted && !update.isLocked && 'text-ios-blue'
                            )}>
                              {format(parseISO(update.updateDate), 'MMM d, yyyy')}
                              {isToday && ' (Today)'}
                            </span>
                          </div>
                          {canEdit && editingUpdateId !== update.id && (
                            <button
                              onClick={() => {
                                setEditingUpdateId(update.id);
                                setUpdateText('');
                              }}
                              className="text-xs text-primary hover:underline"
                            >
                              Add Update
                            </button>
                          )}
                        </div>
                        
                        {update.updateText && (
                          <p className="text-sm text-muted-foreground mt-2 ml-6">
                            {update.updateText}
                          </p>
                        )}

                        {editingUpdateId === update.id && (
                          <div className="mt-2 ml-6 space-y-2">
                            <textarea
                              value={updateText}
                              onChange={(e) => setUpdateText(e.target.value)}
                              placeholder="What did you accomplish?"
                              className="w-full px-3 py-2 rounded-lg bg-secondary border border-border focus:border-primary outline-none text-sm text-foreground resize-none"
                              rows={2}
                              autoFocus
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSubmitUpdate(update.id, goal.id)}
                                disabled={!updateText.trim()}
                                className="px-3 py-1.5 rounded-lg bg-ios-green text-white text-xs font-medium hover:opacity-90 disabled:opacity-50"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => {
                                  setEditingUpdateId(null);
                                  setUpdateText('');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-accent"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}

                        {update.isLocked && !update.isCompleted && (
                          <p className="text-xs text-destructive mt-1 ml-6">
                            Missed - date has passed
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}