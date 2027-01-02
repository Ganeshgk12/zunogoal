import React, { Suspense, useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { AuthPage } from '@/components/AuthPage';
import { ScreenBoundary } from '@/components/ScreenBoundary';
import { LandingPage } from '@/components/LandingPage';
import { Helmet } from 'react-helmet';

const Dashboard = React.lazy(() => import('@/components/Dashboard').then((m) => ({ default: m.Dashboard })));

const LoadingScreen = () => (
  <div className="fixed inset-0 wallpaper flex items-center justify-center">
    <div className="animate-pulse text-foreground/60">Loading...</div>
  </div>
);

function AppContent() {
  const { isAuthenticated, isLoading, completeSignIn } = useApp();
  const [showLanding, setShowLanding] = useState(false);

  useEffect(() => {
    // Check if user has visited before
    const hasVisited = localStorage.getItem('has_visited');
    if (!hasVisited && !isAuthenticated) {
      setShowLanding(true);
    }
  }, [isAuthenticated]);

  const handleEnterFromLanding = () => {
    localStorage.setItem('has_visited', 'true');
    setShowLanding(false);
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (showLanding && !isAuthenticated) {
    return (
      <>
        <Helmet>
          <title>Zuno Goal | Goals, Tasks & Habits</title>
          <meta name="description" content="Plan your days with Zuno Goal: tasks, calendars, habits, focus sessions, and goal progress in one place." />
        </Helmet>
        <LandingPage onEnter={handleEnterFromLanding} />
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Zuno Goal | {isAuthenticated ? 'Dashboard' : 'Sign in'}</title>
        <meta name="description" content="Plan your days with Zuno Goal: tasks, calendars, habits, focus sessions, and goal progress in one place." />
      </Helmet>
      {isAuthenticated ? (
        <ScreenBoundary>
          <Suspense fallback={<LoadingScreen />}>
            <Dashboard />
          </Suspense>
        </ScreenBoundary>
      ) : (
        <AuthPage onAuthSuccess={completeSignIn} />
      )}
    </>
  );
}

const Index = () => {
  return <AppContent />;
};

export default Index;
