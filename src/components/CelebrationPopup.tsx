import React, { useEffect, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Trophy, X } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { Button } from '@/components/ui/button';

const CONFETTI_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--ios-orange))',
  'hsl(var(--ios-yellow))',
  'hsl(var(--ios-green))',
  'hsl(var(--ios-blue))',
  'hsl(var(--ios-teal))',
];

export function CelebrationPopup() {
  const { showCelebration, celebrationBadge, dismissCelebration } = useApp();
  const [confetti, setConfetti] = useState<{ id: number; x: number; color: string; delay: number; size: number }[]>([]);
  const { playCelebration } = useSoundEffects();

  useEffect(() => {
    if (showCelebration) {
      // Play celebration sound
      playCelebration();
      
      // Generate confetti
      const pieces = Array.from({ length: 80 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        delay: Math.random() * 2,
        size: Math.random() * 8 + 4,
      }));
      setConfetti(pieces);
    }
  }, [showCelebration, playCelebration]);

  if (!showCelebration || !celebrationBadge) return null;

  const monthName = celebrationBadge.month 
    ? format(parseISO(`${celebrationBadge.month}-01`), 'MMMM yyyy')
    : '';

  return (
    <div className="fixed inset-0 bg-foreground/30 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
      {/* Confetti */}
      {confetti.map((piece) => (
        <div
          key={piece.id}
          className="absolute rounded-sm animate-confetti-fall"
          style={{
            left: `${piece.x}%`,
            top: '-20px',
            backgroundColor: piece.color,
            width: `${piece.size}px`,
            height: `${piece.size}px`,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${2 + Math.random() * 2}s`,
          }}
        />
      ))}

      <div className="ios-card w-full max-w-sm p-8 text-center animate-celebration-pop relative">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={dismissCelebration}
          className="absolute right-4 top-4 rounded-xl"
        >
          <X className="w-5 h-5" />
        </Button>

        <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-ios-yellow to-ios-orange flex items-center justify-center shadow-glow animate-bounce-in">
          <Trophy className="w-12 h-12 text-primary-foreground" />
        </div>

        <h2 className="mb-2 font-display text-3xl text-foreground">
          🎉 Congratulations!
        </h2>

        <p className="text-lg text-foreground mb-2">
          Monthly Productivity Champion
        </p>

        <p className="text-muted-foreground mb-6">
          You completed tasks every day in {monthName}!
        </p>

        <Button
          type="button"
          onClick={dismissCelebration}
          className="h-11 w-full rounded-xl"
        >
          Awesome!
        </Button>
      </div>
    </div>
  );
}