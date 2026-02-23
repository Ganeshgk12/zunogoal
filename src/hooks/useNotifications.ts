import { useEffect, useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format, addDays } from 'date-fns';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function useNotifications(userId: string | undefined) {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [vapidPublicKey, setVapidPublicKey] = useState<string | null>(null);

  // Fetch VAPID public key from edge function
  const fetchVapidKey = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke('get-vapid-public-key');
      if (error) {
        console.error('Error fetching VAPID key:', error);
        return null;
      }
      if (data?.vapidPublicKey) {
        setVapidPublicKey(data.vapidPublicKey);
        return data.vapidPublicKey;
      }
      return null;
    } catch (error) {
      console.error('Error fetching VAPID key:', error);
      return null;
    }
  }, []);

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

  // Subscribe to push notifications
  const subscribeToPush = useCallback(async () => {
    if (!userId) {
      console.log('Missing userId');
      return null;
    }

    // Fetch VAPID key if not already available
    let key = vapidPublicKey;
    if (!key) {
      key = await fetchVapidKey();
      if (!key) {
        console.error('Could not fetch VAPID public key');
        return null;
      }
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      
      // Check for existing subscription
      let pushSubscription = await (registration as any).pushManager.getSubscription();
      
      if (!pushSubscription) {
        // Create new subscription
        const applicationServerKey = urlBase64ToUint8Array(key);
        pushSubscription = await (registration as any).pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey.buffer as ArrayBuffer
        });
      }

      // Extract keys
      const p256dh = pushSubscription.getKey('p256dh');
      const auth = pushSubscription.getKey('auth');

      if (!p256dh || !auth) {
        console.error('Missing push subscription keys');
        return null;
      }

      const p256dhBase64 = btoa(String.fromCharCode(...new Uint8Array(p256dh)));
      const authBase64 = btoa(String.fromCharCode(...new Uint8Array(auth)));

      // Save to database
      const { error } = await supabase
        .from('push_subscriptions')
        .upsert({
          user_id: userId,
          endpoint: pushSubscription.endpoint,
          p256dh: p256dhBase64,
          auth: authBase64,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id,endpoint'
        });

      if (error) {
        console.error('Error saving subscription:', error);
        return null;
      }

      setSubscription(pushSubscription);
      setIsSubscribed(true);
      console.log('Push subscription saved successfully');
      return pushSubscription;
    } catch (error) {
      console.error('Error subscribing to push:', error);
      return null;
    }
  }, [userId, vapidPublicKey, fetchVapidKey]);

  // Unsubscribe from push notifications
  const unsubscribeFromPush = useCallback(async () => {
    if (!userId) return;

    try {
      const registration = await navigator.serviceWorker.ready;
      const pushSubscription = await (registration as any).pushManager.getSubscription();

      if (pushSubscription) {
        await pushSubscription.unsubscribe();
        
        // Remove from database
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('user_id', userId)
          .eq('endpoint', pushSubscription.endpoint);
      }

      setSubscription(null);
      setIsSubscribed(false);
    } catch (error) {
      console.error('Error unsubscribing:', error);
    }
  }, [userId]);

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

  // Initialize push subscription on mount
  useEffect(() => {
    if (!userId) return;

    const init = async () => {
      // Fetch VAPID key first
      await fetchVapidKey();
      
      const hasPermission = await requestPermission();
      if (hasPermission && 'serviceWorker' in navigator && 'PushManager' in window) {
        await subscribeToPush();
        checkPendingGoalUpdates();

        // Check every hour for local notifications
        const interval = setInterval(checkPendingGoalUpdates, 60 * 60 * 1000);
        return () => clearInterval(interval);
      }
    };

    init();
  }, [userId, requestPermission, subscribeToPush, checkPendingGoalUpdates, fetchVapidKey]);

  return {
    requestPermission,
    sendNotification,
    checkPendingGoalUpdates,
    subscribeToPush,
    unsubscribeFromPush,
    isSubscribed,
    subscription,
    isSupported: 'Notification' in window && 'PushManager' in window,
    permission: 'Notification' in window ? Notification.permission : 'denied',
  };
}
