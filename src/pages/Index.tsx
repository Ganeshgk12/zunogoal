import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from '@/contexts/AppContext';
import { AuthPage } from '@/components/AuthPage';
import { Dashboard } from '@/components/Dashboard';
import { LandingPage } from '@/components/LandingPage';
import { Helmet } from 'react-helmet';

function AppContent() {
  const { user, isAuthenticated, isLoading } = useApp();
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
          <title>Productivity | Beautiful Task Management</title>
          <meta name="description" content="The most beautiful way to organize your life. Inspired by macOS, designed for humans. Calendar, tasks, focus timer, habit tracking and more." />
        </Helmet>
        <LandingPage onEnter={handleEnterFromLanding} />
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{user ? `${user.name}'s Dashboard` : 'Productivity'} | Personal Task Manager</title>
        <meta name="description" content="A beautiful macOS-inspired productivity dashboard with calendar, tasks, focus timer, and more." />
      </Helmet>
      {isAuthenticated ? <Dashboard /> : <AuthPage onAuthSuccess={handleAuthSuccess} />}
    </>
  );
}

const Index = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default Index;
