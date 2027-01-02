import { useEffect } from 'react';
import { toast } from 'sonner';

/** Offers an update button when a new version is ready. The signal comes from public/register-sw.js. */
export function useUpdateNotice() {
  useEffect(() => {
    const show = () =>
      toast('A new version is ready', {
        id: 'update-ready',
        description: 'Save what you are working on, then update.',
        duration: Infinity,
        action: { label: 'Update', onClick: () => window.location.reload() },
      });
    if ((window as Window & { __zunoUpdateReady?: boolean }).__zunoUpdateReady) show();
    window.addEventListener('zuno-update-ready', show);
    return () => window.removeEventListener('zuno-update-ready', show);
  }, []);
}
