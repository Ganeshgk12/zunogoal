import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from '@/contexts/AppContext';
import { WelcomeScreen } from '@/components/WelcomeScreen';
import { Dashboard } from '@/components/Dashboard';
import { LandingPage } from '@/components/LandingPage';
import { Helmet } from 'react-helmet';

function AppContent() {
  const { user } = useApp();
  const [showLanding, setShowLanding] = useState(false);

  useEffect(() => {
    // Check if user has visited before
    const hasVisited = localStorage.getItem('has_visited');
    if (!hasVisited && !user) {
      setShowLanding(true);
    }
  }, [user]);

  const handleEnterFromLanding = () => {
    localStorage.setItem('has_visited', 'true');
    setShowLanding(false);
  };

  if (showLanding && !user) {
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
      {user ? <Dashboard /> : <WelcomeScreen />}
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
