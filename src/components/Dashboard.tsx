import React, { useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { MenuBar } from './MenuBar';
import { Dock } from './Dock';
import { CalendarView } from './Calendar/CalendarView';
import { TimelineView } from './TimelineView';
import { TasksView } from './TasksView';
import { FocusView } from './FocusView';
import { NotesView } from './NotesView';
import { StatsView } from './StatsView';
import { SettingsView } from './SettingsView';
import { CelebrationPopup } from './CelebrationPopup';
import { HabitTracker } from './HabitTracker';
import { QuotesWidget } from './QuotesWidget';

import { StackedNotifications } from './StackedNotifications';
import { AnimatedBackground } from './AnimatedBackground';
import { LongTermGoals } from './LongTermGoals';
import { DailyGoalsWidget } from './DailyGoalsWidget';
import { ClockWidget } from './ClockWidget';
import { GoalMapView } from './GoalMap/GoalMapView';
import { useNotifications } from '@/hooks/useNotifications';

export function Dashboard() {
  const { currentView, setCurrentView, setTheme, user } = useApp();
  
  // Initialize notifications for the dashboard
  useNotifications(user?.id);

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
            <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 items-start">
              <div className="ios-card p-4 sm:p-5 order-1">
                <ClockWidget showSettings />
              </div>
              <div className="order-2">
                <StackedNotifications />
              </div>
            </div>
            <CalendarView />
          </div>
        );
      case 'timeline':
        return <TimelineView />;
      case 'tasks':
        return <TasksView />;
      case 'habits':
        return (
          <div className="w-full space-y-6">
            <h1 className="text-2xl font-bold text-foreground mb-6">Habit Tracker</h1>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <HabitTracker />
              <div className="ios-card p-4 sm:p-6">
                <LongTermGoals />
              </div>
            </div>
          </div>
        );
      case 'map':
        return <GoalMapView />;
      case 'focus':
        return <FocusView />;
      case 'notes':
        return <NotesView />;
      case 'quotes':
        return (
          <div className="w-full space-y-6">
            <h1 className="text-2xl font-bold text-foreground mb-6">Daily Inspiration</h1>
            <QuotesWidget />
          </div>
        );
      case 'stats':
        return (
          <div className="space-y-6 w-full">
            <StatsView />
            <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-6">
              <DailyGoalsWidget />
              <div className="ios-card p-4 sm:p-6">
                <LongTermGoals />
              </div>
            </div>
          </div>
        );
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