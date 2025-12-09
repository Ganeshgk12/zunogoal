import { useCallback } from 'react';
import { HapticIntensity, HAPTIC_OPTIONS } from '@/types';

export function useHapticFeedback(intensity: HapticIntensity = 'medium') {
  const triggerHaptic = useCallback(() => {
    if (intensity === 'off') return;
    
    const option = HAPTIC_OPTIONS.find(o => o.id === intensity);
    if (!option || option.duration === 0) return;

    if ('vibrate' in navigator) {
      navigator.vibrate(option.duration);
    }
  }, [intensity]);

  const triggerPattern = useCallback((pattern: number[]) => {
    if (intensity === 'off') return;
    
    // Scale pattern based on intensity
    const multiplier = intensity === 'light' ? 0.5 : intensity === 'strong' ? 1.5 : 1;
    const scaledPattern = pattern.map(p => Math.round(p * multiplier));

    if ('vibrate' in navigator) {
      navigator.vibrate(scaledPattern);
    }
  }, [intensity]);

  const triggerSuccess = useCallback(() => {
    if (intensity === 'off') return;
    
    const basePattern = [10, 50, 20];
    const multiplier = intensity === 'light' ? 0.5 : intensity === 'strong' ? 2 : 1;
    const scaledPattern = basePattern.map(p => Math.round(p * multiplier));

    if ('vibrate' in navigator) {
      navigator.vibrate(scaledPattern);
    }
  }, [intensity]);

  return {
    triggerHaptic,
    triggerPattern,
    triggerSuccess,
  };
}
