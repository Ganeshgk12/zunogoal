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
  
  // Use local state for clock settings with fallback
  const [localSettings, setLocalSettings] = useState<ClockWidgetSettings>({
    enabled: true,
    type: 'digital',
    style: 'modern',
  });

  // Sync local settings with user settings when user loads
  useEffect(() => {
    if (user?.clockWidget) {
      setLocalSettings(user.clockWidget);
    }
  }, [user?.clockWidget]);

  // Handler to update settings both locally and in DB
  const handleUpdateSettings = (newSettings: ClockWidgetSettings) => {
    setLocalSettings(newSettings); // Update local state immediately
    updateClockWidget(newSettings); // Update DB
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
    switch (localSettings.style) {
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
    const seconds = currentTime.getSeconds();
    const minutes = currentTime.getMinutes();
    const hours = currentTime.getHours() % 12;
    
    const secondDeg = (seconds / 60) * 360;
    const minuteDeg = ((minutes + seconds / 60) / 60) * 360;
    const hourDeg = ((hours + minutes / 60) / 12) * 360;

    const isMinimal = localSettings.style === 'minimal';
    const isClassic = localSettings.style === 'classic';
    const isModern = localSettings.style === 'modern';

    const clockSize = isClassic ? 120 : 112;
    const radius = clockSize / 2;

    return (
      <div 
        className={cn(
          "relative rounded-full flex items-center justify-center",
          isMinimal && "bg-card border-2 border-border",
          isClassic && "bg-gradient-to-br from-card to-secondary border-4 border-border shadow-lg",
          isModern && "bg-gradient-to-br from-ios-blue/20 to-ios-purple/20 border-2 border-primary/30"
        )}
        style={{ width: clockSize, height: clockSize }}
      >
        {/* Clock face markers */}
        {isClassic && Array.from({ length: 12 }, (_, i) => {
          const angle = (i * 30 - 90) * (Math.PI / 180);
          const markerRadius = radius - 12;
          const x = Math.cos(angle) * markerRadius;
          const y = Math.sin(angle) * markerRadius;
          return (
            <div
              key={i}
              className="absolute w-1 h-3 bg-foreground rounded-full"
              style={{
                left: `calc(50% + ${x}px - 2px)`,
                top: `calc(50% + ${y}px - 6px)`,
                transform: `rotate(${i * 30}deg)`,
              }}
            />
          );
        })}
        
        {isMinimal && Array.from({ length: 12 }, (_, i) => {
          const angle = (i * 30 - 90) * (Math.PI / 180);
          const markerRadius = radius - 8;
          const x = Math.cos(angle) * markerRadius;
          const y = Math.sin(angle) * markerRadius;
          const isHour = i % 3 === 0;
          return (
            <div
              key={i}
              className={cn(
                "absolute rounded-full bg-foreground",
                isHour ? "w-1.5 h-1.5" : "w-1 h-1"
              )}
              style={{
                left: `calc(50% + ${x}px - ${isHour ? 3 : 2}px)`,
                top: `calc(50% + ${y}px - ${isHour ? 3 : 2}px)`,
              }}
            />
          );
        })}
        
        {isModern && Array.from({ length: 4 }, (_, i) => {
          const angle = (i * 90 - 90) * (Math.PI / 180);
          const markerRadius = radius - 10;
          const x = Math.cos(angle) * markerRadius;
          const y = Math.sin(angle) * markerRadius;
          return (
            <div
              key={i}
              className="absolute w-2 h-2 bg-primary rounded-full"
              style={{
                left: `calc(50% + ${x}px - 4px)`,
                top: `calc(50% + ${y}px - 4px)`,
              }}
            />
          );
        })}

        {/* Hour hand */}
        <div
          className={cn(
            "absolute rounded-full",
            isMinimal && "w-1 bg-foreground",
            isClassic && "w-1.5 bg-foreground",
            isModern && "w-1 bg-primary"
          )}
          style={{ 
            height: isClassic ? 32 : 28,
            transformOrigin: 'bottom center',
            transform: `rotate(${hourDeg}deg)`,
            bottom: '50%',
            left: 'calc(50% - 2px)',
          }}
        />
        
        {/* Minute hand */}
        <div
          className={cn(
            "absolute rounded-full",
            isMinimal && "w-0.5 bg-foreground",
            isClassic && "w-1 bg-foreground",
            isModern && "w-0.5 bg-primary"
          )}
          style={{ 
            height: isClassic ? 40 : 36,
            transformOrigin: 'bottom center',
            transform: `rotate(${minuteDeg}deg)`,
            bottom: '50%',
            left: 'calc(50% - 1px)',
          }}
        />
        
        {/* Second hand */}
        <div
          className={cn(
            "absolute rounded-full",
            isMinimal && "w-0.5 bg-ios-red",
            isClassic && "w-0.5 bg-ios-red",
            isModern && "w-0.5 bg-ios-orange"
          )}
          style={{ 
            height: isClassic ? 48 : 44,
            transformOrigin: 'bottom center',
            transform: `rotate(${secondDeg}deg)`,
            bottom: '50%',
            left: 'calc(50% - 1px)',
            transition: 'none',
          }}
        />
        
        {/* Center dot */}
        <div className={cn(
          "absolute rounded-full z-10",
          isMinimal && "w-2 h-2 bg-foreground",
          isClassic && "w-3 h-3 bg-foreground",
          isModern && "w-2 h-2 bg-primary"
        )} 
        style={{
          left: 'calc(50% - 4px)',
          top: 'calc(50% - 4px)',
        }}
        />
      </div>
    );
  };

  return (
    <div className="relative ios-card p-4 animate-fade-in">
      {(showSettings || onClose) && (
        <div className="absolute top-2 right-2 flex gap-1">
          <button aria-label="Clock settings"
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="p-1.5 rounded-lg hover:bg-accent transition-colors"
          >
            <Settings className="w-4 h-4 text-muted-foreground" />
          </button>
          {onClose && (
            <button aria-label="Close the clock"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-accent transition-colors"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col items-center justify-center py-2">
        {localSettings.type === 'digital' ? renderDigitalClock() : renderAnalogClock()}
        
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
              {(['digital', 'analog'] as const).map((type) => {
                const defaultStyle = CLOCK_STYLES[type][0];
                return (
                  <button
                    key={type}
                    onClick={() => {
                      handleUpdateSettings({ 
                        enabled: localSettings.enabled,
                        type: type, 
                        style: defaultStyle as 'modern' | 'minimal' | 'classic' | 'neon' | 'retro'
                      });
                    }}
                    className={cn(
                      "flex-1 py-2 rounded-lg text-sm font-medium transition-all",
                      localSettings.type === type 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-secondary text-secondary-foreground hover:bg-accent"
                    )}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">Style</label>
            <div className="grid grid-cols-2 gap-2">
              {CLOCK_STYLES[localSettings.type].map((style) => (
                <button
                  key={style}
                  onClick={() => {
                    handleUpdateSettings({ 
                      enabled: localSettings.enabled,
                      type: localSettings.type,
                      style: style as 'modern' | 'minimal' | 'classic' | 'neon' | 'retro'
                    });
                  }}
                  className={cn(
                    "py-2 rounded-lg text-sm font-medium transition-all",
                    localSettings.style === style 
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