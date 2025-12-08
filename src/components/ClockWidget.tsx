import React, { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Settings, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ClockWidgetSettings } from '@/types';

interface ClockWidgetProps {
  onClose?: () => void;
  showSettings?: boolean;
}

const CLOCK_STYLES = {
  digital: ['minimal', 'modern', 'neon', 'retro'],
  analog: ['minimal', 'classic', 'modern'],
} as const;

export function ClockWidget({ onClose, showSettings = false }: ClockWidgetProps) {
  const { user, updateClockWidget } = useApp();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const settings: ClockWidgetSettings = user?.clockWidget || {
    enabled: true,
    type: 'digital',
    style: 'modern',
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return { hours, minutes, seconds };
  };

  const { hours, minutes, seconds } = formatTime(currentTime);

  const renderDigitalClock = () => {
    switch (settings.style) {
      case 'minimal':
        return (
          <div className="font-light text-4xl tabular-nums text-foreground tracking-tight">
            {hours}:{minutes}<span className="text-muted-foreground text-2xl">:{seconds}</span>
          </div>
        );
      case 'modern':
        return (
          <div className="flex items-baseline gap-1 text-foreground">
            <span className="text-5xl font-bold tabular-nums">{hours}</span>
            <span className="text-5xl font-bold animate-pulse">:</span>
            <span className="text-5xl font-bold tabular-nums">{minutes}</span>
            <span className="text-2xl font-medium tabular-nums text-muted-foreground ml-1">:{seconds}</span>
          </div>
        );
      case 'neon':
        return (
          <div className="text-5xl font-bold tabular-nums text-ios-blue" style={{ 
            textShadow: '0 0 10px hsl(var(--ios-blue)), 0 0 20px hsl(var(--ios-blue)), 0 0 40px hsl(var(--ios-blue))',
          }}>
            {hours}:{minutes}<span className="text-3xl">:{seconds}</span>
          </div>
        );
      case 'retro':
        return (
          <div className="font-mono text-4xl tabular-nums bg-secondary/80 px-4 py-2 rounded-lg border border-border">
            <span className="text-ios-green">{hours}</span>
            <span className="text-ios-orange">:</span>
            <span className="text-ios-green">{minutes}</span>
            <span className="text-ios-orange">:</span>
            <span className="text-ios-yellow">{seconds}</span>
          </div>
        );
      default:
        return null;
    }
  };

  const renderAnalogClock = () => {
    const secondDeg = (currentTime.getSeconds() / 60) * 360;
    const minuteDeg = ((currentTime.getMinutes() + currentTime.getSeconds() / 60) / 60) * 360;
    const hourDeg = ((currentTime.getHours() % 12 + currentTime.getMinutes() / 60) / 12) * 360;

    const isMinimal = settings.style === 'minimal';
    const isClassic = settings.style === 'classic';
    const isModern = settings.style === 'modern';

    return (
      <div className={cn(
        "relative rounded-full flex items-center justify-center",
        isMinimal && "w-28 h-28 bg-card border-2 border-border",
        isClassic && "w-32 h-32 bg-gradient-to-br from-card to-secondary border-4 border-border shadow-lg",
        isModern && "w-28 h-28 bg-gradient-to-br from-ios-blue/20 to-ios-purple/20 border-2 border-primary/30"
      )}>
        {/* Clock face markers */}
        {isClassic && Array.from({ length: 12 }, (_, i) => (
          <div
            key={i}
            className="absolute w-1 h-3 bg-foreground rounded-full"
            style={{
              transform: `rotate(${i * 30}deg) translateY(-52px)`,
              transformOrigin: 'center center',
            }}
          />
        ))}
        {isModern && Array.from({ length: 4 }, (_, i) => (
          <div
            key={i}
            className="absolute w-1.5 h-1.5 bg-primary rounded-full"
            style={{
              transform: `rotate(${i * 90}deg) translateY(-48px)`,
              transformOrigin: 'center center',
            }}
          />
        ))}

        {/* Hour hand */}
        <div
          className={cn(
            "absolute origin-bottom rounded-full",
            isMinimal && "w-1 h-8 bg-foreground",
            isClassic && "w-1.5 h-10 bg-foreground",
            isModern && "w-1 h-8 bg-primary"
          )}
          style={{ transform: `rotate(${hourDeg}deg) translateY(-50%)` }}
        />
        
        {/* Minute hand */}
        <div
          className={cn(
            "absolute origin-bottom rounded-full",
            isMinimal && "w-0.5 h-10 bg-foreground",
            isClassic && "w-1 h-12 bg-foreground",
            isModern && "w-0.5 h-10 bg-primary"
          )}
          style={{ transform: `rotate(${minuteDeg}deg) translateY(-50%)` }}
        />
        
        {/* Second hand */}
        <div
          className={cn(
            "absolute origin-bottom rounded-full transition-transform",
            isMinimal && "w-0.5 h-12 bg-ios-red",
            isClassic && "w-0.5 h-14 bg-ios-red",
            isModern && "w-0.5 h-12 bg-ios-orange"
          )}
          style={{ transform: `rotate(${secondDeg}deg) translateY(-50%)` }}
        />
        
        {/* Center dot */}
        <div className={cn(
          "absolute rounded-full z-10",
          isMinimal && "w-2 h-2 bg-foreground",
          isClassic && "w-3 h-3 bg-foreground",
          isModern && "w-2 h-2 bg-primary"
        )} />
      </div>
    );
  };

  return (
    <div className="relative ios-card p-4 animate-fade-in">
      {(showSettings || onClose) && (
        <div className="absolute top-2 right-2 flex gap-1">
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="p-1.5 rounded-lg hover:bg-accent transition-colors"
          >
            <Settings className="w-4 h-4 text-muted-foreground" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-accent transition-colors"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col items-center justify-center py-2">
        {settings.type === 'digital' ? renderDigitalClock() : renderAnalogClock()}
        
        <div className="mt-2 text-sm text-muted-foreground">
          {currentTime.toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
          })}
        </div>
      </div>

      {isSettingsOpen && (
        <div className="mt-4 pt-4 border-t border-border space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">Type</label>
            <div className="flex gap-2">
              {(['digital', 'analog'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => updateClockWidget({ 
                    ...settings, 
                    type, 
                    style: CLOCK_STYLES[type][0] as any 
                  })}
                  className={cn(
                    "flex-1 py-2 rounded-lg text-sm font-medium transition-all",
                    settings.type === type 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-secondary text-secondary-foreground hover:bg-accent"
                  )}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">Style</label>
            <div className="grid grid-cols-2 gap-2">
              {CLOCK_STYLES[settings.type].map((style) => (
                <button
                  key={style}
                  onClick={() => updateClockWidget({ ...settings, style: style as any })}
                  className={cn(
                    "py-2 rounded-lg text-sm font-medium transition-all",
                    settings.style === style 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-secondary text-secondary-foreground hover:bg-accent"
                  )}
                >
                  {style.charAt(0).toUpperCase() + style.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}