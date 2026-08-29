import React, { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Sun, Moon, Monitor, Flame, Pencil, Check, Bell } from 'lucide-react';
import { format } from 'date-fns';
import { BatteryIndicator } from './BatteryIndicator';
import { AvatarBadge } from './Profile/AvatarBadge';
import { ProfileSheet } from './Profile/ProfileSheet';
import { StackedNotifications } from './StackedNotifications';

export function MenuBar() {
  const { user, theme, setTheme, todaysFocus, setTodaysFocus, streakData } = useApp();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isEditingFocus, setIsEditingFocus] = useState(false);
  const [focusInput, setFocusInput] = useState(todaysFocus);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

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
    const currentIndex = themes.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themes.length;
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
    <div className="fixed top-0 left-0 right-0 h-8 menubar z-50 flex items-center justify-between px-4 text-sm">
      <div className="flex items-center gap-3">
        <span className="font-semibold text-foreground">Productivity</span>
        <span className="text-muted-foreground hidden sm:block">
          {format(currentTime, 'EEEE, MMMM d, yyyy')}
        </span>
        <button
          onClick={() => setProfileOpen(true)}
          className="ml-1 group flex items-center gap-1.5 px-1.5 py-0.5 rounded-full hover:bg-accent/60 transition-colors"
          title="Edit profile"
          aria-label="Open profile"
        >
          <AvatarBadge avatarId={user?.avatar} size={22} ring={false} />
        </button>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Today's Focus */}
        <div className="hidden md:flex items-center gap-2">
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
              <button
                onClick={handleFocusSubmit}
                className="p-1 rounded-md hover:bg-accent transition-colors"
              >
                <Check className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditingFocus(true)}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <span className="truncate max-w-[150px]">
                {todaysFocus || "Set today's focus"}
              </span>
              <Pencil className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setNotificationsOpen((v) => !v)}
            className="p-1.5 rounded-lg hover:bg-accent transition-colors"
            title="Notifications"
            aria-label="Open notifications"
          >
            <Bell className="w-4 h-4" />
          </button>
          {notificationsOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setNotificationsOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 z-50 w-[min(92vw,380px)] animate-fade-in">
                <StackedNotifications />
              </div>
            </>
          )}
        </div>

        {/* Battery Indicator */}
        <BatteryIndicator />

        {/* Streak */}
        {streakData.currentStreak > 0 && (
          <div className="flex items-center gap-1 text-ios-orange">
            <Flame className="w-4 h-4" />
            <span className="font-medium">{streakData.currentStreak}</span>
          </div>
        )}

        {/* User greeting */}
        <span className="text-foreground hidden sm:block">
          Hi, {user?.name}!
        </span>

        {/* Theme toggle */}
        <button
          onClick={cycleTheme}
          className="p-1.5 rounded-lg hover:bg-accent transition-colors"
          title={`Theme: ${theme}`}
        >
          <ThemeIcon className="w-4 h-4" />
        </button>

        {/* Time with seconds */}
        <span className="text-foreground font-medium tabular-nums font-mono text-xs sm:text-sm">
          {formatTimeWithSeconds(currentTime)}
        </span>
      </div>
      <ProfileSheet open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}