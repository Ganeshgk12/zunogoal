import React, { useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { MenuBar } from './MenuBar';
import { Dock } from './Dock';
import { CalendarView } from './Calendar/CalendarView';
import { TasksView } from './TasksView';
import { FocusView } from './FocusView';
import { NotesView } from './NotesView';
import { StatsView } from './StatsView';
import { SettingsView } from './SettingsView';
import { CelebrationPopup } from './CelebrationPopup';
import { HabitTracker } from './HabitTracker';
import { QuotesWidget } from './QuotesWidget';
import { WeatherWidget } from './WeatherWidget';
import { StackedNotifications } from './StackedNotifications';
import { AnimatedBackground } from './AnimatedBackground';

export function Dashboard() {
  const { currentView, setCurrentView, setTheme } = useApp();

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'n':
          setCurrentView('calendar');
          break;
        case 'f':
          setCurrentView('focus');
          break;
        case 'h':
          setCurrentView('habits');
          break;
        case 'd':
          const root = document.documentElement;
          const isDark = root.classList.contains('dark');
          setTheme(isDark ? 'light' : 'dark');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setCurrentView, setTheme]);

  const renderView = () => {
    switch (currentView) {
      case 'calendar':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <StackedNotifications />
              <div className="hidden md:block">
                <WeatherWidget />
              </div>
            </div>
            <div className="md:hidden max-w-md mx-auto">
              <WeatherWidget />
            </div>
            <CalendarView />
          </div>
        );
      case 'tasks':
        return <TasksView />;
      case 'habits':
        return (
          <div className="max-w-2xl mx-auto space-y-6">
            <h1 className="text-2xl font-bold text-foreground mb-6">Habit Tracker</h1>
            <HabitTracker />
          </div>
        );
      case 'focus':
        return <FocusView />;
      case 'notes':
        return <NotesView />;
      case 'quotes':
        return (
          <div className="max-w-2xl mx-auto space-y-6">
            <h1 className="text-2xl font-bold text-foreground mb-6">Daily Inspiration</h1>
            <QuotesWidget />
            <div className="mt-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">Weather</h2>
              <WeatherWidget />
            </div>
          </div>
        );
      case 'stats':
        return <StatsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <CalendarView />;
    }
  };

  return (
    <div className="fixed inset-0 wallpaper overflow-hidden">
      <AnimatedBackground />
      <MenuBar />
      
      {/* Main content area */}
      <main className="h-full pt-10 pb-24 px-4 sm:px-6 overflow-y-auto">
        <div className="max-w-7xl mx-auto py-6">
          {renderView()}
        </div>
      </main>

      <Dock />
      <CelebrationPopup />
    </div>
  );
}