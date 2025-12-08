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

export function Dashboard() {
  const { currentView, setCurrentView, setTheme, addTask, selectedDate } = useApp();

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
          // The popup will open when clicking on today in calendar
          break;
        case 'f':
          setCurrentView('focus');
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
        return <CalendarView />;
      case 'tasks':
        return <TasksView />;
      case 'focus':
        return <FocusView />;
      case 'notes':
        return <NotesView />;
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
