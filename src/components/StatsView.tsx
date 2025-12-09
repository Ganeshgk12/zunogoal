import React, { useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval, parseISO } from 'date-fns';
import { Flame, Trophy, Zap, CheckCircle, Target, Award } from 'lucide-react';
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

  if (!stats) return null;

  const maxCompleted = Math.max(...stats.weeklyData.map(d => d.completed), 1);

  const badgeInfo: Record<string, { icon: typeof Trophy; label: string; color: string }> = {
    monthly_streak: { icon: Trophy, label: 'Monthly Champion', color: 'text-ios-yellow' },
    weekly_streak: { icon: Flame, label: 'Week Warrior', color: 'text-ios-orange' },
    first_task: { icon: CheckCircle, label: 'First Step', color: 'text-ios-green' },
    focus_master: { icon: Zap, label: 'Focus Master', color: 'text-ios-purple' },
    note_taker: { icon: Target, label: 'Note Taker', color: 'text-ios-blue' },
  };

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

      {/* Badges */}
      <div className="ios-card p-6">
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <Award className="w-5 h-5 text-ios-yellow" />
          Badges & Achievements
        </h3>
        
        {userBadges.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {userBadges.map((badge) => {
              const info = badgeInfo[badge.type];
              const Icon = info.icon;
              
              return (
                <div
                  key={badge.id}
                  className="flex flex-col items-center p-4 rounded-xl bg-secondary/50 text-center"
                >
                  <div className={cn('w-12 h-12 rounded-full bg-background flex items-center justify-center mb-2', info.color)}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="font-medium text-foreground text-sm">{info.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {format(parseISO(badge.earnedAt), 'MMM d, yyyy')}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <Award className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
            <p className="text-muted-foreground">
              Complete tasks consistently to earn badges!
            </p>
          </div>
        )}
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
