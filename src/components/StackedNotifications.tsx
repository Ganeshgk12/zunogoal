import React, { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format } from 'date-fns';
import { CheckCircle2, Target, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NotificationItem {
  id: string;
  type: 'task' | 'goal';
  title: string;
  completed: boolean;
  priority?: 'low' | 'medium' | 'high';
}

export function StackedNotifications() {
  const { tasks, dailyGoals, currentView } = useApp();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [swipingId, setSwipingId] = useState<string | null>(null);
  const [swipeX, setSwipeX] = useState(0);

  const today = format(new Date(), 'yyyy-MM-dd');

  // Reset dismissed notifications when coming back to calendar view
  useEffect(() => {
    if (currentView === 'calendar') {
      setDismissedIds(new Set());
    }
  }, [currentView]);

  // Build notifications from today's tasks and goals
  useEffect(() => {
    const todayTasks = tasks.filter(t => t.date === today);
    const todayGoals = dailyGoals.filter(g => g.date === today);

    const items: NotificationItem[] = [
      ...todayTasks.map(t => ({
        id: t.id,
        type: 'task' as const,
        title: t.title,
        completed: t.completed,
        priority: t.priority,
      })),
      ...todayGoals.map(g => ({
        id: g.id,
        type: 'goal' as const,
        title: g.text,
        completed: g.completed,
      })),
    ];

    setNotifications(items);
  }, [tasks, dailyGoals, today]);

  const visibleNotifications = notifications.filter(n => !dismissedIds.has(n.id));

  const handleTouchStart = (id: string, e: React.TouchEvent) => {
    setSwipingId(id);
    setSwipeX(e.touches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!swipingId) return;
    const diff = e.touches[0].clientX - swipeX;
    const card = document.getElementById(`notification-${swipingId}`);
    if (card) {
      card.style.transform = `translateX(${diff}px)`;
      card.style.opacity = `${1 - Math.abs(diff) / 200}`;
    }
  };

  const handleTouchEnd = (id: string, e: React.TouchEvent) => {
    const card = document.getElementById(`notification-${id}`);
    if (!card) return;

    const transform = card.style.transform;
    const match = transform.match(/translateX\((-?\d+)px\)/);
    const offset = match ? parseInt(match[1]) : 0;

    if (Math.abs(offset) > 100) {
      // Dismiss the notification
      setDismissedIds(prev => new Set([...prev, id]));
    } else {
      // Reset position
      card.style.transform = 'translateX(0)';
      card.style.opacity = '1';
    }

    setSwipingId(null);
  };

  const handleMouseDown = (id: string, e: React.MouseEvent) => {
    setSwipingId(id);
    setSwipeX(e.clientX);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!swipingId) return;
    const diff = e.clientX - swipeX;
    const card = document.getElementById(`notification-${swipingId}`);
    if (card) {
      card.style.transform = `translateX(${diff}px)`;
      card.style.opacity = `${1 - Math.abs(diff) / 200}`;
    }
  };

  const handleMouseUp = (id: string) => {
    const card = document.getElementById(`notification-${id}`);
    if (!card) return;

    const transform = card.style.transform;
    const match = transform.match(/translateX\((-?\d+)px\)/);
    const offset = match ? parseInt(match[1]) : 0;

    if (Math.abs(offset) > 100) {
      setDismissedIds(prev => new Set([...prev, id]));
    } else {
      card.style.transform = 'translateX(0)';
      card.style.opacity = '1';
    }

    setSwipingId(null);
  };

  const handleMouseLeave = () => {
    if (swipingId) {
      const card = document.getElementById(`notification-${swipingId}`);
      if (card) {
        card.style.transform = 'translateX(0)';
        card.style.opacity = '1';
      }
      setSwipingId(null);
    }
  };

  const dismissNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissedIds(prev => new Set([...prev, id]));
  };

  if (visibleNotifications.length === 0) {
    return null;
  }

  const priorityColors = {
    low: 'bg-green-500/20 text-green-600 dark:text-green-400',
    medium: 'bg-orange-500/20 text-orange-600 dark:text-orange-400',
    high: 'bg-red-500/20 text-red-600 dark:text-red-400',
  };

  // Show stacked effect - only render first 5 max
  const displayNotifications = visibleNotifications.slice(0, 5);
  const remainingCount = visibleNotifications.length - 5;

  return (
    <div 
      className="relative w-full max-w-md mx-auto mb-6"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="relative" style={{ height: `${Math.min(displayNotifications.length * 16 + 80, 160)}px` }}>
        {displayNotifications.map((notification, index) => (
          <div
            key={notification.id}
            id={`notification-${notification.id}`}
            className={cn(
              "absolute left-0 right-0 bg-card/95 backdrop-blur-xl border border-border/50 rounded-2xl p-4 shadow-lg cursor-grab active:cursor-grabbing transition-all duration-200 select-none",
              notification.completed && "opacity-60"
            )}
            style={{
              top: `${index * 16}px`,
              zIndex: displayNotifications.length - index,
              transform: `scale(${1 - index * 0.02})`,
            }}
            onTouchStart={(e) => handleTouchStart(notification.id, e)}
            onTouchMove={handleTouchMove}
            onTouchEnd={(e) => handleTouchEnd(notification.id, e)}
            onMouseDown={(e) => handleMouseDown(notification.id, e)}
            onMouseUp={() => handleMouseUp(notification.id)}
          >
            <div className="flex items-center gap-3">
              <div className={cn(
                "flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center",
                notification.type === 'task' 
                  ? notification.priority 
                    ? priorityColors[notification.priority]
                    : 'bg-primary/20 text-primary'
                  : 'bg-accent/20 text-accent-foreground'
              )}>
                {notification.type === 'task' ? (
                  <CheckCircle2 className={cn("w-5 h-5", notification.completed && "text-green-500")} />
                ) : (
                  <Target className={cn("w-5 h-5", notification.completed && "text-green-500")} />
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <p className={cn(
                  "text-sm font-medium text-foreground truncate",
                  notification.completed && "line-through text-muted-foreground"
                )}>
                  {notification.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {notification.type === 'task' ? 'Task' : 'Goal'} • Today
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

      {remainingCount > 0 && (
        <p className="text-center text-xs text-muted-foreground mt-2">
          +{remainingCount} more
        </p>
      )}

      <p className="text-center text-xs text-muted-foreground mt-1 opacity-60">
        Swipe to dismiss
      </p>
    </div>
  );
}
