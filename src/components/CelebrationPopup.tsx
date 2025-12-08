import React, { useEffect, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Trophy, X } from 'lucide-react';
import { format, parseISO } from 'date-fns';

const CONFETTI_COLORS = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#007AFF', '#AF52DE', '#FF2D55'];

export function CelebrationPopup() {
  const { showCelebration, celebrationBadge, dismissCelebration } = useApp();
  const [confetti, setConfetti] = useState<{ id: number; x: number; color: string; delay: number }[]>([]);

  useEffect(() => {
    if (showCelebration) {
      const pieces = Array.from({ length: 50 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        delay: Math.random() * 2,
      }));
      setConfetti(pieces);
    }
  }, [showCelebration]);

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
          className="confetti-piece"
          style={{
            left: `${piece.x}%`,
            backgroundColor: piece.color,
            animationDelay: `${piece.delay}s`,
          }}
        />
      ))}

      <div className="ios-card w-full max-w-sm p-8 text-center animate-celebration-pop relative">
        <button
          onClick={dismissCelebration}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-accent transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-ios-yellow to-ios-orange flex items-center justify-center shadow-glow animate-bounce-in">
          <Trophy className="w-12 h-12 text-primary-foreground" />
        </div>

        <h2 className="text-2xl font-bold text-foreground mb-2">
          🎉 Congratulations!
        </h2>

        <p className="text-lg text-foreground mb-2">
          Monthly Productivity Champion
        </p>

        <p className="text-muted-foreground mb-6">
          You completed tasks every day in {monthName}!
        </p>

        <button
          onClick={dismissCelebration}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-all"
        >
          Awesome!
        </button>
      </div>
    </div>
  );
}
