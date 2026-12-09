import React, { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Sun, Moon, Monitor, Flame, Pencil, Check } from 'lucide-react';
import { BatteryIndicator } from './BatteryIndicator';
import { AvatarBadge } from './Profile/AvatarBadge';
import { ProfileSheet } from './Profile/ProfileSheet';
import appIcon from '@/assets/zuno/logo-black.png.asset.json';

export function MenuBar() {
  const { user, theme, setTheme, todaysFocus, setTodaysFocus, streakData } = useApp();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isEditingFocus, setIsEditingFocus] = useState(false);
  const [focusInput, setFocusInput] = useState(todaysFocus);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setFocusInput(todaysFocus);
  }, [todaysFocus]);

  const handleFocusSubmit = () => {
    setTodaysFocus(focusInput);
    setIsEditingFocus(false);
  };

  const cycleTheme = () => {
    const themes: ('light' | 'dark' | 'system')[] = ['light', 'dark', 'system'];
    const nextIndex = (themes.indexOf(theme) + 1) % themes.length;
    setTheme(themes[nextIndex]);
  };

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;

  const formatTimeWithSeconds = (date: Date) => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  return (
    <div className="fixed top-0 left-0 right-0 h-9 menubar z-50 flex items-center justify-between gap-2 px-2 sm:px-4 text-sm">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <div className="flex shrink-0 items-center gap-2">
          <img src={appIcon.url} alt="Zuno Goal logo" width={24} height={24} className="h-6 w-6 rounded-[7px] object-cover ring-1 ring-border shadow-sm" />
          <span className="text-xs font-semibold tracking-tight text-foreground sm:text-sm">Zuno Goal</span>
        </div>
        <span aria-hidden="true" className="h-4 w-px bg-border" />
      {/* Left: profile */}
      <button
        onClick={() => setProfileOpen(true)}
        className="flex items-center gap-1.5 min-w-0 pl-0.5 pr-2 py-0.5 rounded-full border border-transparent hover:border-border hover:bg-accent/60 transition-colors"
        aria-label="Open profile"
      >
        <AvatarBadge avatarId={user?.avatar} name={user?.name} size={24} ring={false} className="ring-1 ring-border" />
        <span className="text-xs font-medium text-foreground truncate hidden sm:block sm:max-w-[160px]">
          {user?.name || 'Profile'}
        </span>
      </button>

      </div>
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Today's Focus */}
        <div className="hidden lg:flex items-center gap-2">
          {isEditingFocus ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={focusInput}
                onChange={(e) => setFocusInput(e.target.value)}
                placeholder="Today's focus..."
                className="px-2 py-0.5 text-xs rounded-md bg-secondary/50 border border-border focus:outline-none focus:border-primary w-40"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleFocusSubmit()}
              />
              <button onClick={handleFocusSubmit} className="p-1 rounded-md hover:bg-accent transition-colors">
                <Check className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditingFocus(true)}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <span className="truncate max-w-[150px]">{todaysFocus || "Set today's focus"}</span>
              <Pencil className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Battery */}
        <div className="hidden sm:block">
          <BatteryIndicator />
        </div>

        {/* Streak */}
        {streakData.currentStreak > 0 && (
          <div className="flex items-center gap-1 text-ios-orange">
            <Flame className="w-4 h-4" />
            <span className="font-medium text-xs sm:text-sm">{streakData.currentStreak}</span>
          </div>
        )}

        {/* Theme toggle */}
        <button
          onClick={cycleTheme}
          className="p-1.5 rounded-lg hover:bg-accent transition-colors"
          title={`Theme: ${theme}`}
        >
          <ThemeIcon className="w-4 h-4" />
        </button>

        {/* Time */}
        <span className="text-foreground font-medium tabular-nums font-mono text-[11px] sm:text-sm">
          {formatTimeWithSeconds(currentTime)}
        </span>
      </div>

      <ProfileSheet open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
