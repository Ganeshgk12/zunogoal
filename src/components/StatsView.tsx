import React, { useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval, parseISO } from 'date-fns';
import { Flame, Trophy, Zap, CheckCircle, Target, Award, Star, Moon, Sun, FileText, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

export function StatsView() {
  const { tasks, user, streakData, focusSessions, badges, dailyGoals } = useApp();

  const stats = useMemo(() => {
    if (!user) return null;

    const userTasks = tasks.filter(t => t.userId === user.id);
    const completedTasks = userTasks.filter(t => t.completed);
    
    // This week's data
    const today = new Date();
    const weekStart = startOfWeek(today, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(today, { weekStartsOn: 0 });
    const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
    
    const weeklyData = weekDays.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayTasks = userTasks.filter(t => t.date === dateStr);
      const completed = dayTasks.filter(t => t.completed).length;
      return {
        day: format(day, 'EEE'),
        date: dateStr,
        total: dayTasks.length,
        completed,
      };
    });

    // Focus sessions this week
    const weekSessions = focusSessions.filter(s => {
      const sessionDate = parseISO(s.completedAt);
      return sessionDate >= weekStart && sessionDate <= weekEnd && s.userId === user.id;
    });

    const totalFocusMinutes = weekSessions.reduce((acc, s) => acc + s.duration, 0) / 60;

    // Today's goals
    const todayStr = format(today, 'yyyy-MM-dd');
    const todaysGoals = dailyGoals.filter(g => g.date === todayStr && g.userId === user.id);
    const completedGoals = todaysGoals.filter(g => g.completed).length;

    return {
      totalTasks: userTasks.length,
      completedTasks: completedTasks.length,
      weeklyData,
      totalFocusMinutes: Math.round(totalFocusMinutes),
      weekSessions: weekSessions.length,
      todaysGoals: todaysGoals.length,
      completedGoals,
    };
  }, [tasks, user, focusSessions, dailyGoals]);

  const userBadges = badges.filter(b => b.userId === user?.id);
  const earnedBadgeTypes = new Set(userBadges.map(b => b.type as string));

  if (!stats) return null;

  const maxCompleted = Math.max(...stats.weeklyData.map(d => d.completed), 1);

  const allBadges: { type: string; icon: typeof Trophy; label: string; color: string; description: string }[] = [
    { type: 'monthly_streak', icon: Trophy, label: 'Monthly Champion', color: 'text-ios-yellow', description: 'Complete tasks every day for a month' },
    { type: 'weekly_streak', icon: Flame, label: 'Week Warrior', color: 'text-ios-orange', description: 'Maintain a 7-day streak' },
    { type: 'first_task', icon: CheckCircle, label: 'First Step', color: 'text-ios-green', description: 'Complete your first task' },
    { type: 'focus_master', icon: Zap, label: 'Focus Master', color: 'text-ios-purple', description: 'Complete 10 focus sessions' },
    { type: 'note_taker', icon: FileText, label: 'Note Taker', color: 'text-ios-blue', description: 'Create 5 notes' },
    { type: 'all_goals', icon: Target, label: 'Goal Crusher', color: 'text-ios-teal', description: 'Complete all daily goals' },
    { type: 'early_bird', icon: Sun, label: 'Early Bird', color: 'text-ios-yellow', description: 'Complete a task before 8 AM' },
    { type: 'night_owl', icon: Moon, label: 'Night Owl', color: 'text-ios-purple', description: 'Complete a task after 10 PM' },
  ];

  return (
    <div className="animate-fade-in max-w-4xl mx-auto space-y-6">
      {/* Overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ios-card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-ios-orange/20 flex items-center justify-center">
              <Flame className="w-5 h-5 text-ios-orange" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground">{streakData.currentStreak}</p>
          <p className="text-sm text-muted-foreground">Current Streak</p>
        </div>

        <div className="ios-card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-ios-green/20 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-ios-green" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.completedTasks}</p>
          <p className="text-sm text-muted-foreground">Tasks Completed</p>
        </div>

        <div className="ios-card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-ios-purple/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-ios-purple" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.totalFocusMinutes}</p>
          <p className="text-sm text-muted-foreground">Focus Minutes</p>
        </div>

        <div className="ios-card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-ios-yellow/20 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-ios-yellow" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground">{streakData.longestStreak}</p>
          <p className="text-sm text-muted-foreground">Best Streak</p>
        </div>
      </div>

      {/* Weekly activity */}
      <div className="ios-card p-6">
        <h3 className="font-semibold text-foreground mb-4">This Week's Activity</h3>
        <div className="flex items-end justify-between gap-2 h-32">
          {stats.weeklyData.map((day) => (
            <div key={day.date} className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full flex flex-col items-center">
                <div 
                  className="w-full bg-primary/20 rounded-t-lg transition-all"
                  style={{ 
                    height: `${(day.completed / maxCompleted) * 80 + 20}px`,
                    minHeight: '20px'
                  }}
                >
                  <div 
                    className="w-full bg-primary rounded-t-lg transition-all"
                    style={{ 
                      height: `${day.total > 0 ? (day.completed / day.total) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <span className="text-xs text-muted-foreground">{day.day}</span>
              <span className="text-xs font-medium text-foreground">{day.completed}</span>
            </div>
          ))}
        </div>
      </div>

      {/* All Badges */}
      <div className="ios-card p-6">
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <Award className="w-5 h-5 text-ios-yellow" />
          Badges & Achievements
        </h3>
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {allBadges.map((badge) => {
            const isEarned = earnedBadgeTypes.has(badge.type);
            const earnedBadge = userBadges.find(b => b.type === badge.type);
            const Icon = badge.icon;
            
            return (
              <div
                key={badge.type}
                className={cn(
                  "flex flex-col items-center p-4 rounded-xl text-center transition-all relative group",
                  isEarned 
                    ? "bg-gradient-to-br from-secondary/80 to-secondary/40 shadow-sm" 
                    : "bg-secondary/20 opacity-60"
                )}
              >
                {/* Badge icon */}
                <div className={cn(
                  'w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-all relative',
                  isEarned 
                    ? `bg-background shadow-lg ${badge.color}` 
                    : `bg-muted/30 ${badge.color} opacity-40`
                )}>
                  <Icon className="w-7 h-7" />
                  {!isEarned && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-muted flex items-center justify-center shadow">
                      <Lock className="w-3 h-3 text-muted-foreground" />
                    </div>
                  )}
                </div>
                
                {/* Badge name */}
                <span className={cn(
                  "font-medium text-sm",
                  isEarned ? "text-foreground" : "text-muted-foreground"
                )}>
                  {badge.label}
                </span>
                
                {/* Earned date or locked status */}
                <span className="text-xs text-muted-foreground mt-1">
                  {isEarned && earnedBadge 
                    ? format(parseISO(earnedBadge.earnedAt), 'MMM d, yyyy')
                    : 'Locked'
                  }
                </span>

                {/* Tooltip on hover */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 px-3 py-2 rounded-lg bg-foreground text-background text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 shadow-lg">
                  {badge.description}
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-foreground" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Focus sessions this week */}
      <div className="ios-card p-6">
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-ios-purple" />
          Focus Sessions This Week
        </h3>
        <div className="flex items-center gap-4">
          <div className="text-4xl font-bold text-ios-purple">{stats.weekSessions}</div>
          <div>
            <p className="text-foreground font-medium">Sessions completed</p>
            <p className="text-sm text-muted-foreground">
              {stats.totalFocusMinutes} total minutes of focus
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
