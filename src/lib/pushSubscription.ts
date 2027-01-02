import { supabase } from '@/integrations/supabase/client';

/** Stops reminders on this device. Never throws and never blocks for long, so it is safe at sign-out. */
export async function removePushSubscription(): Promise<void> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  const remove = async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return;
    // Both steps are needed: even if the row cannot be deleted, the address stops working.
    await Promise.allSettled([
      supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint),
      subscription.unsubscribe(),
    ]);
  };
  await Promise.race([
    remove().catch((error) => console.error('Reminders could not be turned off:', error)),
    new Promise<void>((resolve) => setTimeout(resolve, 4000)),
  ]);
}
