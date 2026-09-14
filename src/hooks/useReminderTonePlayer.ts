import { useEffect } from 'react';

function playTone(url: string) {
  try {
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.volume = 1;
    void audio.play().catch(() => {
      // Autoplay blocked — play on the next user interaction instead.
      const resume = () => {
        void audio.play().catch(() => {});
        window.removeEventListener('pointerdown', resume);
      };
      window.addEventListener('pointerdown', resume, { once: true });
    });
  } catch {
    /* ignore */
  }
}

/**
 * Plays a task's spoken reminder when it fires.
 * Two paths: the service worker posts the audio to an open tab, or the app is
 * opened from the notification with the audio link in the URL.
 */
export function useReminderTonePlayer() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tone = params.get('tone');
    if (tone) {
      playTone(tone);
      params.delete('tone');
      const rest = params.toString();
      window.history.replaceState({}, '', window.location.pathname + (rest ? `?${rest}` : ''));
    }

    if (!('serviceWorker' in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; url?: string } | undefined;
      if (data?.type === 'play-reminder-tone' && data.url) playTone(data.url);
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, []);
}
