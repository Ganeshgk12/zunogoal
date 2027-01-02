import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { FocusTimerProvider } from '@/contexts/FocusTimerContext';
import { LoadErrorBanner } from './LoadErrorBanner';
import { MenuBar } from './MenuBar';
import { SideNav } from './SideNav';
import { CalendarView } from './Calendar/CalendarView';
import { TaskPopup } from './Calendar/TaskPopup';
import { ScreenBoundary, ScreenLoading } from './ScreenBoundary';
import { CelebrationPopup } from './CelebrationPopup';
import { HabitTracker } from './HabitTracker';
import { HabitMomentum } from './HabitMomentum';

import { AnimatedBackground } from './AnimatedBackground';
import { DailyGoalsWidget } from './DailyGoalsWidget';
import { TaskInvites } from './TaskInvites';
import { PaperPlaneOverlay } from './PaperPlaneOverlay';
import { SmartDayPlanner } from './SmartDayPlanner';
import { QuickCapture } from './QuickCapture';
import { ClaimedBadges } from './Rewards/ClaimedBadges';
import { DashboardStickers } from './Stickers/DashboardStickers';

// The calendar opens first; every other screen is its own small download.
const screens = {
  TimelineView: () => import('./TimelineView').then((m) => ({ default: m.TimelineView })),
  TasksView: () => import('./TasksView').then((m) => ({ default: m.TasksView })),
  TemplatesView: () => import('./TemplatesView').then((m) => ({ default: m.TemplatesView })),
  FocusView: () => import('./FocusView').then((m) => ({ default: m.FocusView })),
  NotesView: () => import('./NotesView').then((m) => ({ default: m.NotesView })),
  StatsView: () => import('./StatsView').then((m) => ({ default: m.StatsView })),
  SettingsView: () => import('./SettingsView').then((m) => ({ default: m.SettingsView })),
  QuotesWidget: () => import('./QuotesWidget').then((m) => ({ default: m.QuotesWidget })),
  LongTermGoals: () => import('./LongTermGoals').then((m) => ({ default: m.LongTermGoals })),
  GoalMapView: () => import('./GoalMap/GoalMapView').then((m) => ({ default: m.GoalMapView })),
  StickyBoardView: () => import('./StickyBoardView').then((m) => ({ default: m.StickyBoardView })),
  WeeklyReview: () => import('./WeeklyReview').then((m) => ({ default: m.WeeklyReview })),
};
const TimelineView = React.lazy(screens.TimelineView);
const TasksView = React.lazy(screens.TasksView);
const TemplatesView = React.lazy(screens.TemplatesView);
const FocusView = React.lazy(screens.FocusView);
const NotesView = React.lazy(screens.NotesView);
const StatsView = React.lazy(screens.StatsView);
const SettingsView = React.lazy(screens.SettingsView);
const QuotesWidget = React.lazy(screens.QuotesWidget);
const LongTermGoals = React.lazy(screens.LongTermGoals);
const GoalMapView = React.lazy(screens.GoalMapView);
const StickyBoardView = React.lazy(screens.StickyBoardView);
const WeeklyReview = React.lazy(screens.WeeklyReview);

export function Dashboard() {
  const { currentView, setCurrentView, setTheme, user, loadError, retryLoad } = useApp();
  // Changing the key rebuilds the open screen, so parts that load their own data retry as well.
  const [reloadKey, setReloadKey] = useState(0);
  const [addingTask, setAddingTask] = useState(false);
  const stickerSurface = useRef<HTMLDivElement>(null);

  // Shortcuts on the installed app's icon (see public/manifest.json).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (!action) return;
    if (action === 'add-task') setAddingTask(true);
    if (action === 'focus') setCurrentView('focus');
    params.delete('action');
    const rest = params.toString();
    window.history.replaceState({}, '', window.location.pathname + (rest ? `?${rest}` : ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch the other screens once the first one is ready, so they open at once and keep
  // working after a new version replaces the files on the server.
  useEffect(() => {
    const timer = setTimeout(() => {
      Object.values(screens).forEach((load) => void load().catch(() => {}));
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Leave browser shortcuts such as Ctrl+F alone.
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      // Ignore while the user is typing or a dialog is open.
      const target = e.target as HTMLElement;
      if (target.closest?.('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;

      switch (e.key.toLowerCase()) {
        case 'n':
          e.preventDefault(); // or the letter would be typed into the form
          setAddingTask(true);
          break;
        case 'f':
          setCurrentView('focus');
          break;
        case 'h':
          setCurrentView('habits');
          break;
        case 'd':
          setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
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

  const handleRetry = async () => {
    await retryLoad();
    setReloadKey((k) => k + 1);
  };

  return (
    <FocusTimerProvider>
    <div className="fixed inset-0 wallpaper overflow-hidden">
      <AnimatedBackground />
      <MenuBar />
      
      {/* Main content area — top space keeps content clear of the navigation */}
      <main className="workspace-main h-full overflow-y-auto px-3 pb-24 pt-[7rem] sm:px-5 md:pt-28 lg:px-8">
        <div className="w-full py-6">
          {loadError && <LoadErrorBanner onRetry={handleRetry} />}
          <TaskInvites key={`invites-${reloadKey}`} />
          <ScreenBoundary key={`view-${reloadKey}-${currentView}`}>
          <Suspense fallback={<ScreenLoading />}>
          {currentView === 'calendar' && user ? (
            <div ref={stickerSurface} className="relative min-h-[700px]">
              <DashboardStickers key={user.id} userId={user.id} surface={stickerSurface} />
              <ClaimedBadges />
              {renderView()}
            </div>
          ) : renderView()}
          </Suspense>
          </ScreenBoundary>
        </div>
      </main>

      <SideNav />
      <CelebrationPopup />
      <PaperPlaneOverlay />
      <QuickCapture />
      {addingTask && <TaskPopup date={new Date()} startAdding onClose={() => setAddingTask(false)} />}
    </div>
    </FocusTimerProvider>
  );
}