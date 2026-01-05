import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Sun, Moon, Monitor, Download, Upload, LogOut, User, Palette, Keyboard, Vibrate, Sparkles, Bell, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from './ConfirmDialog';
import { VISUAL_THEMES, HAPTIC_OPTIONS, VisualTheme, HapticIntensity } from '@/types';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import { useNotifications } from '@/hooks/useNotifications';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export function SettingsView() {
  const { 
    user, theme, setTheme, logout, tasks, notes, focusSessions, badges, dailyGoals, streakData,
    visualTheme, setVisualTheme, hapticIntensity, setHapticIntensity
  } = useApp();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const { triggerHaptic } = useHapticFeedback(hapticIntensity);
  const { isSupported, permission, subscribeToPush, isSubscribed } = useNotifications(user?.id);

  const handleTestNotification = async () => {
    setIsSendingTest(true);
    try {
      // First ensure we're subscribed
      if (!isSubscribed) {
        const result = await subscribeToPush();
        if (!result) {
          toast.error('Please enable notifications first');
          setIsSendingTest(false);
          return;
        }
      }
      
      // Call the edge function to send notifications
      const { data, error } = await supabase.functions.invoke('send-push-notifications', {
        body: {}
      });
      
      if (error) {
        toast.error('Failed to send notification: ' + error.message);
      } else {
        toast.success('Notification sent! Check your mobile device.');
        console.log('Notification response:', data);
      }
    } catch (err) {
      toast.error('Error sending notification');
      console.error(err);
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleEnableNotifications = async () => {
    const subscription = await subscribeToPush();
    if (subscription) {
      toast.success('Push notifications enabled!');
    } else {
      toast.error('Failed to enable notifications. Please allow notifications in your browser settings.');
    }
  };

  const themes: { id: 'light' | 'dark' | 'system'; label: string; icon: React.ElementType }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  const handleExport = () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      user,
      tasks: tasks.filter(t => t.userId === user?.id),
      notes: notes.filter(n => n.userId === user?.id),
      focusSessions: focusSessions.filter(f => f.userId === user?.id),
      badges: badges.filter(b => b.userId === user?.id),
      dailyGoals: dailyGoals.filter(g => g.userId === user?.id),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `productivity-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.version !== 1) {
          setImportError('Unsupported backup version');
          return;
        }
        setImportError('Import feature coming soon! For now, your data is stored locally.');
      } catch {
        setImportError('Invalid backup file');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleVisualThemeChange = (newTheme: VisualTheme) => {
    setVisualTheme(newTheme);
    triggerHaptic();
  };

  const handleHapticChange = (intensity: HapticIntensity) => {
    setHapticIntensity(intensity);
    if (intensity !== 'off' && 'vibrate' in navigator) {
      const duration = intensity === 'light' ? 5 : intensity === 'strong' ? 30 : 15;
      navigator.vibrate(duration);
    }
  };

  const shortcuts = [
    { key: 'N', action: 'Add new task for today' },
    { key: 'F', action: 'Open Focus mode' },
    { key: 'D', action: 'Toggle dark/light mode' },
  ];

  const getThemePreviewGradient = (themeId: VisualTheme) => {
    switch (themeId) {
      case 'liquid-glass':
        return 'linear-gradient(135deg, hsl(200, 80%, 65%), hsl(260, 70%, 60%), hsl(320, 70%, 65%))';
      case 'aurora':
        return 'linear-gradient(135deg, hsl(160, 70%, 60%), hsl(200, 60%, 55%), hsl(280, 50%, 60%))';
      case 'neon':
        return 'linear-gradient(135deg, hsl(320, 80%, 50%), hsl(260, 70%, 55%), hsl(200, 80%, 50%))';
      default:
        return 'linear-gradient(135deg, hsl(211, 60%, 70%), hsl(280, 60%, 70%), hsl(330, 60%, 75%))';
    }
  };

  return (
    <div className="animate-fade-in max-w-2xl mx-auto space-y-6">
      {/* Profile */}
      <div className="ios-card p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-ios-purple flex items-center justify-center">
            <User className="w-8 h-8 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{user?.name}</h2>
            <p className="text-sm text-muted-foreground">
              Streak: {streakData.currentStreak} days
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowLogoutConfirm(true)}
          className="w-full py-3 rounded-xl bg-destructive/10 text-destructive font-medium hover:bg-destructive/20 transition-all flex items-center justify-center gap-2"
        >
          <LogOut className="w-5 h-5" />
          Log Out
        </button>
      </div>

      {/* Push Notifications */}
      {isSupported && (
        <div className="ios-card p-6">
          <div className="flex items-center gap-3 mb-4">
            <Bell className="w-5 h-5 text-ios-red" />
            <h3 className="font-semibold text-foreground">Push Notifications</h3>
          </div>

          <div className="space-y-3">
            {permission !== 'granted' ? (
              <button
                onClick={handleEnableNotifications}
                className="w-full py-3 rounded-xl bg-ios-green/10 text-ios-green font-medium hover:bg-ios-green/20 transition-all flex items-center justify-center gap-2"
              >
                <Bell className="w-5 h-5" />
                Enable Notifications
              </button>
            ) : (
              <>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <div className="w-2 h-2 rounded-full bg-ios-green" />
                  Notifications enabled {isSubscribed && '& subscribed'}
                </div>
                <button
                  onClick={handleTestNotification}
                  disabled={isSendingTest}
                  className="w-full py-3 rounded-xl bg-ios-blue/10 text-ios-blue font-medium hover:bg-ios-blue/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                  {isSendingTest ? 'Sending...' : 'Send Test Notification'}
                </button>
              </>
            )}
            <p className="text-xs text-muted-foreground text-center">
              Receive hourly reminders about your pending tasks and goals
            </p>
          </div>
        </div>
      )}

      {/* Visual Theme */}
      <div className="ios-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Sparkles className="w-5 h-5 text-ios-pink" />
          <h3 className="font-semibold text-foreground">Visual Theme</h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {VISUAL_THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => handleVisualThemeChange(t.id)}
              className={cn(
                'relative flex flex-col p-4 rounded-xl transition-all overflow-hidden',
                visualTheme === t.id
                  ? 'ring-2 ring-primary ring-offset-2 ring-offset-background'
                  : 'bg-secondary hover:bg-accent'
              )}
            >
              <div 
                className="absolute inset-0 opacity-30"
                style={{ background: getThemePreviewGradient(t.id) }}
              />
              <div className="relative z-10">
                <span className="text-sm font-semibold text-foreground">{t.name}</span>
                <span className="text-xs text-muted-foreground block mt-1">{t.description}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Light/Dark Mode */}
      <div className="ios-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Palette className="w-5 h-5 text-ios-purple" />
          <h3 className="font-semibold text-foreground">Appearance</h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {themes.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  triggerHaptic();
                }}
                className={cn(
                  'flex flex-col items-center gap-2 p-4 rounded-xl transition-all',
                  theme === t.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-foreground hover:bg-accent'
                )}
              >
                <Icon className="w-6 h-6" />
                <span className="text-sm font-medium">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Haptic Feedback */}
      <div className="ios-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Vibrate className="w-5 h-5 text-ios-orange" />
          <h3 className="font-semibold text-foreground">Haptic Feedback</h3>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {HAPTIC_OPTIONS.map((option) => (
            <button
              key={option.id}
              onClick={() => handleHapticChange(option.id)}
              className={cn(
                'flex flex-col items-center gap-1 p-3 rounded-xl transition-all',
                hapticIntensity === option.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-foreground hover:bg-accent'
              )}
            >
              <span className="text-sm font-medium">{option.name}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          Haptic feedback works on supported mobile devices
        </p>
      </div>

      {/* Data Management */}
      <div className="ios-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Download className="w-5 h-5 text-ios-blue" />
          <h3 className="font-semibold text-foreground">Data Management</h3>
        </div>

        <div className="space-y-3">
          <button
            onClick={handleExport}
            className="w-full py-3 rounded-xl bg-ios-blue/10 text-ios-blue font-medium hover:bg-ios-blue/20 transition-all flex items-center justify-center gap-2"
          >
            <Download className="w-5 h-5" />
            Export Data
          </button>

          <label className="w-full py-3 rounded-xl bg-secondary text-foreground font-medium hover:bg-accent transition-all flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-5 h-5" />
            Import Data
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </label>

          {importError && (
            <p className="text-sm text-destructive text-center">{importError}</p>
          )}
        </div>
      </div>

      {/* Keyboard Shortcuts */}
      <div className="ios-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Keyboard className="w-5 h-5 text-ios-green" />
          <h3 className="font-semibold text-foreground">Keyboard Shortcuts</h3>
        </div>

        <div className="space-y-2">
          {shortcuts.map((shortcut) => (
            <div
              key={shortcut.key}
              className="flex items-center justify-between py-2"
            >
              <span className="text-muted-foreground">{shortcut.action}</span>
              <kbd className="px-3 py-1 rounded-lg bg-secondary text-foreground font-mono text-sm">
                {shortcut.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>

      {/* About */}
      <div className="ios-card p-6 text-center">
        <p className="text-sm text-muted-foreground mb-2">
          Productivity Dashboard
        </p>
        <p className="text-xs text-muted-foreground">
          Your data is stored locally on this device
        </p>
      </div>

      {showLogoutConfirm && (
        <ConfirmDialog
          title="Log Out"
          message="Are you sure you want to log out? Your data will remain on this device."
          confirmLabel="Log Out"
          onConfirm={() => {
            logout();
            setShowLogoutConfirm(false);
          }}
          onCancel={() => setShowLogoutConfirm(false)}
          destructive
        />
      )}
    </div>
  );
}