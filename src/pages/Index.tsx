import React from 'react';
import { AppProvider, useApp } from '@/contexts/AppContext';
import { WelcomeScreen } from '@/components/WelcomeScreen';
import { Dashboard } from '@/components/Dashboard';
import { Helmet } from 'react-helmet';

function AppContent() {
  const { user } = useApp();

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
