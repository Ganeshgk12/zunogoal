import React, { useEffect, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { MenuBar } from './MenuBar';
import { SideNav } from './SideNav';
import { CalendarView } from './Calendar/CalendarView';
import { TimelineView } from './TimelineView';
import { TasksView } from './TasksView';
import { TemplatesView } from './TemplatesView';
import { FocusView } from './FocusView';
import { NotesView } from './NotesView';
import { StatsView } from './StatsView';
import { SettingsView } from './SettingsView';
import { CelebrationPopup } from './CelebrationPopup';
import { HabitTracker } from './HabitTracker';
import { HabitMomentum } from './HabitMomentum';
import { QuotesWidget } from './QuotesWidget';

import { AnimatedBackground } from './AnimatedBackground';
import { LongTermGoals } from './LongTermGoals';
import { DailyGoalsWidget } from './DailyGoalsWidget';
import { GoalMapView } from './GoalMap/GoalMapView';
import { StickyBoardView } from './StickyBoardView';
import { TaskInvites } from './TaskInvites';
import { PaperPlaneOverlay } from './PaperPlaneOverlay';
import { SmartDayPlanner } from './SmartDayPlanner';
import { WeeklyReview } from './WeeklyReview';
import { QuickCapture } from './QuickCapture';
import { ClaimedBadges } from './Rewards/ClaimedBadges';
import { DashboardStickers } from './Stickers/DashboardStickers';

export function Dashboard() {
  const { currentView, setCurrentView, setTheme, user } = useApp();
  const stickerSurface = useRef<HTMLDivElement>(null);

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
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)] gap-4 lg:gap-6 items-start">
            <div className="min-w-0 space-y-4 lg:space-y-6">
              <CalendarView />
              <SmartDayPlanner />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-4 lg:gap-6 min-w-0">
              <div className="min-w-0 space-y-4 lg:space-y-6">
                <div className="h-[360px] min-w-0">
                  <HabitTracker />
                </div>
                <HabitMomentum />
              </div>
              <div className="h-[360px] min-w-0 overflow-hidden rounded-2xl">
                <DailyGoalsWidget />
              </div>
            </div>
          </div>

        );
      case 'timeline':
        return <TimelineView />;
      case 'tasks':
        return <TasksView />;
      case 'templates':
        return <TemplatesView />;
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
      case 'review':
        return <WeeklyReview />;
      case 'focus':
        return <FocusView />;
      case 'stickies':
        return <StickyBoardView />;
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
      
      {/* Main content area — top space keeps content clear of the navigation */}
      <main className="workspace-main h-full overflow-y-auto px-3 pb-24 pt-[7rem] sm:px-5 md:pt-28 lg:px-8">
        <div className="w-full py-6">
          <TaskInvites />
          {currentView === 'calendar' && user ? (
            <div ref={stickerSurface} className="relative min-h-[700px]">
              <DashboardStickers key={user.id} userId={user.id} surface={stickerSurface} />
              <ClaimedBadges />
              {renderView()}
            </div>
          ) : renderView()}
        </div>
      </main>

      <SideNav />
      <CelebrationPopup />
      <PaperPlaneOverlay />
      <QuickCapture />
    </div>
  );
}