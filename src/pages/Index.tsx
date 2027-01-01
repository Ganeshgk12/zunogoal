import React, { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { AuthPage } from '@/components/AuthPage';
import { Dashboard } from '@/components/Dashboard';
import { LandingPage } from '@/components/LandingPage';
import { getPasswordResetToken } from '@/lib/passwordReset';
import { Helmet } from 'react-helmet';

function AppContent() {
  const { user, isAuthenticated, isLoading } = useApp();
  const [showLanding, setShowLanding] = useState(false);

  useEffect(() => {
    // Check if user has visited before
    const hasVisited = localStorage.getItem('has_visited');
    if (!hasVisited && !isAuthenticated && !getPasswordResetToken()) {
      setShowLanding(true);
    }
  }, [isAuthenticated]);

  const handleEnterFromLanding = () => {
    localStorage.setItem('has_visited', 'true');
    setShowLanding(false);
  };

  const handleAuthSuccess = () => {
    // Auth success is handled by the auth state listener
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 wallpaper flex items-center justify-center">
        <div className="animate-pulse text-foreground/60">Loading...</div>
      </div>
    );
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
      {isAuthenticated ? <Dashboard /> : <AuthPage onAuthSuccess={handleAuthSuccess} />}
    </>
  );
}

const Index = () => {
  return <AppContent />;
};

export default Index;
