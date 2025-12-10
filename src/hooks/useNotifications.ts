import { useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format, parseISO, isSameDay, addDays, startOfDay } from 'date-fns';

export function useNotifications(userId: string | undefined) {
  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  }, []);

  const sendNotification = useCallback((title: string, options?: NotificationOptions) => {
    if (Notification.permission === 'granted') {
      const notification = new Notification(title, {
        icon: '/icons/icon-512x512.png',
        badge: '/icons/icon-512x512.png',
        ...options,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      return notification;
    }
  }, []);

  const checkPendingGoalUpdates = useCallback(async () => {
    if (!userId) return;

    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');

      // Get pending updates for today and tomorrow
      const { data: pendingUpdates, error } = await supabase
        .from('goal_updates')
        .select(`
          *,
          long_term_goals!goal_updates_goal_id_fkey (title)
        `)
        .eq('user_id', userId)
        .eq('is_completed', false)
        .eq('is_locked', false)
        .in('update_date', [today, tomorrow]);

      if (error || !pendingUpdates) return;

      // Check today's pending updates
      const todayUpdates = pendingUpdates.filter(u => u.update_date === today);
      if (todayUpdates.length > 0) {
        const goalTitles = todayUpdates
          .map(u => (u.long_term_goals as any)?.title)
          .filter(Boolean);
        
        if (goalTitles.length === 1) {
          sendNotification('Goal Update Due Today!', {
            body: `Don't forget to update your progress on "${goalTitles[0]}" before it locks.`,
            tag: 'goal-update-today',
          });
        } else if (goalTitles.length > 1) {
          sendNotification('Goal Updates Due Today!', {
            body: `You have ${goalTitles.length} goal updates due today. Complete them before they lock!`,
            tag: 'goal-update-today',
          });
        }
      }

      // Check tomorrow's updates (reminder)
      const tomorrowUpdates = pendingUpdates.filter(u => u.update_date === tomorrow);
      if (tomorrowUpdates.length > 0) {
        const goalTitles = tomorrowUpdates
          .map(u => (u.long_term_goals as any)?.title)
          .filter(Boolean);

        if (goalTitles.length === 1) {
          sendNotification('Upcoming Goal Update', {
            body: `Reminder: "${goalTitles[0]}" update is due tomorrow.`,
            tag: 'goal-update-tomorrow',
          });
        } else if (goalTitles.length > 1) {
          sendNotification('Upcoming Goal Updates', {
            body: `You have ${goalTitles.length} goal updates due tomorrow.`,
            tag: 'goal-update-tomorrow',
          });
        }
      }
    } catch (error) {
      console.error('Error checking pending goal updates:', error);
    }
  }, [userId, sendNotification]);

  // Request permission on mount and check for pending updates
  useEffect(() => {
    if (!userId) return;

    const init = async () => {
      const hasPermission = await requestPermission();
      if (hasPermission) {
        // Check immediately
        checkPendingGoalUpdates();

        // Check every hour
        const interval = setInterval(checkPendingGoalUpdates, 60 * 60 * 1000);
        return () => clearInterval(interval);
      }
    };

    init();
  }, [userId, requestPermission, checkPendingGoalUpdates]);

  return {
    requestPermission,
    sendNotification,
    checkPendingGoalUpdates,
    isSupported: 'Notification' in window,
    permission: 'Notification' in window ? Notification.permission : 'denied',
  };
}
