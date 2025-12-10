import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { format, parseISO, isBefore, startOfDay } from 'date-fns';
import { CheckCircle2, Target, X, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';

interface NotificationItem {
  id: string;
  type: 'task' | 'goal' | 'goal_update';
  title: string;
  priority?: 'low' | 'medium' | 'high';
  subtitle?: string;
  isUrgent?: boolean;
}

interface AnimatingItem {
  id: string;
  direction: 'left' | 'right';
}

interface GoalUpdate {
  id: string;
  goalId: string;
  updateDate: string;
  isCompleted: boolean;
  isLocked: boolean;
  goalTitle?: string;
}

export function StackedNotifications() {
  const { tasks, dailyGoals, currentView, hapticIntensity, user } = useApp();
  const { triggerHaptic, triggerSuccess } = useHapticFeedback(hapticIntensity);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [animatingOut, setAnimatingOut] = useState<AnimatingItem | null>(null);
  const [swipingId, setSwipingId] = useState<string | null>(null);
  const [swipeStartX, setSwipeStartX] = useState(0);
  const [currentSwipeX, setCurrentSwipeX] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandSwipeStartY, setExpandSwipeStartY] = useState<number | null>(null);
  const [expandSwipeCurrentY, setExpandSwipeCurrentY] = useState(0);
  const [pendingGoalUpdates, setPendingGoalUpdates] = useState<GoalUpdate[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const today = format(new Date(), 'yyyy-MM-dd');

  // Reset dismissed notifications when coming back to calendar view
  useEffect(() => {
    if (currentView === 'calendar') {
      setDismissedIds(new Set());
      setIsExpanded(false);
    }
  }, [currentView]);

  // Fetch pending goal updates
  useEffect(() => {
    const fetchPendingUpdates = async () => {
      if (!user?.id) return;

      const { data, error } = await supabase
        .from('goal_updates')
        .select(`
          id,
          goal_id,
          update_date,
          is_completed,
          is_locked,
          long_term_goals!goal_updates_goal_id_fkey (title)
        `)
        .eq('user_id', user.id)
        .eq('is_completed', false)
        .eq('is_locked', false);

      if (data && !error) {
        const todayDate = startOfDay(new Date());
        const pending = data
          .filter(u => {
            const updateDate = parseISO(u.update_date);
            return !isBefore(updateDate, todayDate) || u.update_date === today;
          })
          .map(u => ({
            id: u.id,
            goalId: u.goal_id,
            updateDate: u.update_date,
            isCompleted: u.is_completed || false,
            isLocked: u.is_locked || false,
            goalTitle: (u.long_term_goals as any)?.title,
          }));
        setPendingGoalUpdates(pending);
      }
    };

    fetchPendingUpdates();
  }, [user?.id, today]);

  // Build notifications from today's INCOMPLETE tasks, goals, and pending goal updates
  useEffect(() => {
    const todayTasks = tasks.filter(t => t.date === today && !t.completed);
    const todayGoals = dailyGoals.filter(g => g.date === today && !g.completed);

    const items: NotificationItem[] = [
      // Goal updates due today (urgent) - show first
      ...pendingGoalUpdates
        .filter(u => u.updateDate === today)
        .map(u => ({
          id: `goal_update_${u.id}`,
          type: 'goal_update' as const,
          title: `Update due: ${u.goalTitle || 'Goal'}`,
          subtitle: 'Submit your progress update today!',
          isUrgent: true,
        })),
      // Tasks
      ...todayTasks.map(t => ({
        id: t.id,
        type: 'task' as const,
        title: t.title,
        priority: t.priority,
      })),
      // Daily goals
      ...todayGoals.map(g => ({
        id: g.id,
        type: 'goal' as const,
        title: g.text,
      })),
      // Upcoming goal updates (tomorrow or later) - show as reminders
      ...pendingGoalUpdates
        .filter(u => u.updateDate !== today)
        .slice(0, 2) // Only show up to 2 upcoming reminders
        .map(u => ({
          id: `goal_update_${u.id}`,
          type: 'goal_update' as const,
          title: `Upcoming: ${u.goalTitle || 'Goal'}`,
          subtitle: `Update due ${format(parseISO(u.updateDate), 'MMM d')}`,
          isUrgent: false,
        })),
    ];

    setNotifications(items);
  }, [tasks, dailyGoals, today, pendingGoalUpdates]);

  const visibleNotifications = notifications.filter(n => !dismissedIds.has(n.id));

  // Haptic feedback for mobile devices
  const triggerHapticFeedback = () => {
    if ('vibrate' in navigator) {
      navigator.vibrate(10);
    }
  };

  const dismissWithAnimation = (id: string, direction: 'left' | 'right') => {
    triggerSuccess();
    setAnimatingOut({ id, direction });
    setTimeout(() => {
      setDismissedIds(prev => new Set([...prev, id]));
      setAnimatingOut(null);
    }, 300);
  };

  // Expand/Collapse gestures (vertical swipe on stack)
  const handleStackTouchStart = (e: React.TouchEvent) => {
    if (animatingOut) return;
    setExpandSwipeStartY(e.touches[0].clientY);
    setExpandSwipeCurrentY(0);
  };

  const handleStackTouchMove = (e: React.TouchEvent) => {
    if (expandSwipeStartY === null || animatingOut) return;
    const diff = e.touches[0].clientY - expandSwipeStartY;
    setExpandSwipeCurrentY(diff);
  };

  const handleStackTouchEnd = () => {
    if (expandSwipeStartY === null) return;
    
    // Swipe down to expand, swipe up to collapse
    if (expandSwipeCurrentY > 50 && !isExpanded) {
      setIsExpanded(true);
      triggerHaptic();
    } else if (expandSwipeCurrentY < -50 && isExpanded) {
      setIsExpanded(false);
      triggerHaptic();
    }
    
    setExpandSwipeStartY(null);
    setExpandSwipeCurrentY(0);
  };

  // Individual item swipe (horizontal) - works in both expanded and collapsed states
  const handleTouchStart = (id: string, e: React.TouchEvent) => {
    if (animatingOut) return;
    e.stopPropagation();
    setSwipingId(id);
    setSwipeStartX(e.touches[0].clientX);
    setCurrentSwipeX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!swipingId || animatingOut) return;
    e.stopPropagation();
    const diff = e.touches[0].clientX - swipeStartX;
    setCurrentSwipeX(diff);
  };

  const handleTouchEnd = () => {
    if (!swipingId) return;
    
    if (Math.abs(currentSwipeX) > 80) {
      dismissWithAnimation(swipingId, currentSwipeX > 0 ? 'right' : 'left');
    }
    
    setSwipingId(null);
    setCurrentSwipeX(0);
  };

  // Mouse events for desktop
  const handleMouseDown = (id: string, e: React.MouseEvent) => {
    if (animatingOut) return;
    e.preventDefault();
    e.stopPropagation();
    setSwipingId(id);
    setSwipeStartX(e.clientX);
    setCurrentSwipeX(0);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!swipingId || animatingOut) return;
    const diff = e.clientX - swipeStartX;
    setCurrentSwipeX(diff);
  };

  const handleMouseUp = () => {
    if (!swipingId) return;
    
    if (Math.abs(currentSwipeX) > 80) {
      dismissWithAnimation(swipingId, currentSwipeX > 0 ? 'right' : 'left');
    }
    
    setSwipingId(null);
    setCurrentSwipeX(0);
  };

  const handleMouseLeave = () => {
    if (swipingId && !animatingOut) {
      setSwipingId(null);
      setCurrentSwipeX(0);
    }
  };

  const dismissNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    dismissWithAnimation(id, 'right');
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
    triggerHaptic();
  };

  if (visibleNotifications.length === 0) {
    return null;
  }

  const priorityColors = {
    low: 'bg-green-500/20 text-green-600 dark:text-green-400',
    medium: 'bg-orange-500/20 text-orange-600 dark:text-orange-400',
    high: 'bg-red-500/20 text-red-600 dark:text-red-400',
  };

  const getNotificationIcon = (notification: NotificationItem) => {
    if (notification.type === 'task') {
      return <CheckCircle2 className="w-5 h-5" />;
    } else if (notification.type === 'goal') {
      return <Target className="w-5 h-5" />;
    } else {
      return <AlertCircle className="w-5 h-5" />;
    }
  };

  const getNotificationStyle = (notification: NotificationItem) => {
    if (notification.type === 'goal_update') {
      return notification.isUrgent 
        ? 'bg-red-500/20 text-red-600 dark:text-red-400'
        : 'bg-purple-500/20 text-purple-600 dark:text-purple-400';
    } else if (notification.type === 'task' && notification.priority) {
      return priorityColors[notification.priority];
    }
    return 'bg-primary/20 text-primary';
  };

  const getNotificationLabel = (notification: NotificationItem) => {
    if (notification.type === 'goal_update') {
      return notification.isUrgent ? 'Due Today' : 'Reminder';
    }
    return notification.type === 'task' ? 'Task' : 'Goal';
  };

  const displayNotifications = isExpanded ? visibleNotifications : visibleNotifications.slice(0, 5);
  const remainingCount = isExpanded ? 0 : Math.max(0, visibleNotifications.length - 5);

  const getStackedCardStyle = (notification: NotificationItem, index: number) => {
    const isAnimating = animatingOut?.id === notification.id;
    const isSwiping = swipingId === notification.id;
    
    let translateX = 0;
    let opacity = Math.max(0.5, 1 - index * 0.15);
    let rotate = 0;
    
    if (isAnimating) {
      translateX = animatingOut.direction === 'right' ? 400 : -400;
      opacity = 0;
      rotate = animatingOut.direction === 'right' ? 10 : -10;
    } else if (isSwiping) {
      translateX = currentSwipeX;
      opacity = 1 - Math.abs(currentSwipeX) / 300;
      rotate = currentSwipeX / 30;
    }
    
    return {
      top: `${index * 12}px`,
      zIndex: displayNotifications.length - index,
      transform: `translateX(${translateX}px) scale(${1 - index * 0.02}) rotate(${rotate}deg)`,
      opacity: Math.max(0.3, opacity),
      transition: isAnimating || !isSwiping ? 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
    };
  };

  const getExpandedCardStyle = (notification: NotificationItem, index: number) => {
    const isAnimating = animatingOut?.id === notification.id;
    const isSwiping = swipingId === notification.id;
    
    let translateX = 0;
    let opacity = 1;
    let rotate = 0;
    
    if (isAnimating) {
      translateX = animatingOut.direction === 'right' ? 400 : -400;
      opacity = 0;
      rotate = animatingOut.direction === 'right' ? 10 : -10;
    } else if (isSwiping) {
      translateX = currentSwipeX;
      opacity = 1 - Math.abs(currentSwipeX) / 300;
      rotate = currentSwipeX / 30;
    }
    
    return {
      transform: `translateX(${translateX}px) rotate(${rotate}deg)`,
      opacity: Math.max(0.3, opacity),
      transition: isAnimating || !isSwiping ? 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
    };
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full max-w-md mx-auto mb-6"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
    >
      {/* Collapsed Stack View */}
      {!isExpanded && (
        <div 
          className="relative"
          style={{ height: `${Math.min(displayNotifications.length * 12 + 72, 140)}px` }}
        >
          {displayNotifications.map((notification, index) => (
            <div
              key={notification.id}
              className={cn(
                "absolute left-0 right-0 bg-card/95 backdrop-blur-xl border border-border/50 rounded-2xl p-4 shadow-lg select-none",
                index === 0 ? "cursor-grab active:cursor-grabbing" : "pointer-events-none",
                animatingOut?.id === notification.id && "pointer-events-none"
              )}
              style={getStackedCardStyle(notification, index)}
              onTouchStart={index === 0 ? (e) => handleTouchStart(notification.id, e) : undefined}
              onTouchMove={index === 0 ? handleTouchMove : undefined}
              onTouchEnd={index === 0 ? handleTouchEnd : undefined}
              onMouseDown={index === 0 ? (e) => handleMouseDown(notification.id, e) : undefined}
              onClick={index === 0 && !swipingId ? toggleExpanded : undefined}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center",
                  getNotificationStyle(notification)
                )}>
                  {getNotificationIcon(notification)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {notification.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {notification.subtitle || `${getNotificationLabel(notification)} • Today`}
                  </p>
                </div>

                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Expanded List View */}
      {isExpanded && (
        <div 
          className="space-y-2"
          onTouchStart={handleStackTouchStart}
          onTouchMove={handleStackTouchMove}
          onTouchEnd={handleStackTouchEnd}
        >
          {/* Collapse handle */}
          <button
            onClick={toggleExpanded}
            className="w-full flex items-center justify-center py-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronUp className="w-5 h-5" />
            <span className="text-xs ml-1">Swipe up to collapse</span>
          </button>

          {displayNotifications.map((notification, index) => (
            <div
              key={notification.id}
              className={cn(
                "bg-card/95 backdrop-blur-xl border border-border/50 rounded-2xl p-4 shadow-lg cursor-grab active:cursor-grabbing select-none",
                animatingOut?.id === notification.id && "pointer-events-none"
              )}
              style={getExpandedCardStyle(notification, index)}
              onTouchStart={(e) => handleTouchStart(notification.id, e)}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onMouseDown={(e) => handleMouseDown(notification.id, e)}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center",
                  getNotificationStyle(notification)
                )}>
                  {getNotificationIcon(notification)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {notification.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {notification.subtitle || `${getNotificationLabel(notification)} • Today`}
                  </p>
                </div>

                <button
                  onClick={(e) => dismissNotification(notification.id, e)}
                  className="flex-shrink-0 p-1.5 rounded-full hover:bg-muted/50 transition-colors"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {remainingCount > 0 && !isExpanded && (
        <p className="text-center text-xs text-muted-foreground mt-2">
          +{remainingCount} more
        </p>
      )}

      <p className="text-center text-xs text-muted-foreground mt-1 opacity-60">
        {isExpanded ? 'Swipe left/right to dismiss' : 'Swipe left/right to dismiss • Tap to expand'}
      </p>
    </div>
  );
}
