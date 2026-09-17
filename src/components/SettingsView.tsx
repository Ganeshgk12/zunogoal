import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Sun, Moon, Monitor, Download, Upload, LogOut, User, Palette, Keyboard, Vibrate, Sparkles, Bell, BellRing } from 'lucide-react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from './ConfirmDialog';
import { VISUAL_THEMES, HAPTIC_OPTIONS, VisualTheme, HapticIntensity } from '@/types';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import { toast } from 'sonner';
import { buildReportHtml } from '@/lib/exportReport';

export function SettingsView() {
  const { 
    user, theme, setTheme, logout, tasks, notes, focusSessions, badges, dailyGoals, streakData,
    habits, habitCompletions,
    visualTheme, setVisualTheme, hapticIntensity, setHapticIntensity
  } = useApp();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const { triggerHaptic } = useHapticFeedback(hapticIntensity);
  const push = usePushNotifications();

  const themes: { id: 'light' | 'dark' | 'system'; label: string; icon: React.ElementType }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const html = await buildReportHtml({
        user,
        tasks,
        habits,
        habitCompletions,
        dailyGoals,
        notes,
        focusSessions,
        badges,
        streakData,
      });

      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `progress-report-${new Date().toISOString().split('T')[0]}.html`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Your progress report is ready');
    } catch {
      toast.error('Could not create the report. Please try again.');
    } finally {
      setExporting(false);
    }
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
      case 'mono':
        return 'linear-gradient(135deg, hsl(0, 0%, 100%), hsl(0, 0%, 55%), hsl(0, 0%, 10%))';
      default:
        return 'linear-gradient(135deg, hsl(211, 60%, 70%), hsl(280, 60%, 70%), hsl(330, 60%, 75%))';
    }
  };

  return (
    <div className="animate-fade-in max-w-4xl mx-auto lg:max-w-none lg:mx-0 space-y-6">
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

      {/* Push notifications */}
      <div className="ios-card p-6">
        <div className="flex items-center gap-3 mb-2">
          <Bell className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">Task Reminders</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Get reminders on this device — they arrive even when the app is closed. Set a reminder
          time on each task when you create it.
        </p>

        {push.status === 'unsupported' ? (
          <p className="text-sm text-muted-foreground">
            This device or browser does not support reminders. Install the app to your home screen
            and try again.
          </p>
        ) : push.status === 'open-in-new-tab' ? (
          <p className="text-sm text-ios-orange">
            Open the app in its own tab or install it to your home screen, then turn reminders on.
          </p>
        ) : push.status === 'denied' ? (
          <p className="text-sm text-destructive">
            Reminders are blocked for this site. Allow notifications in your browser settings, then
            reload the page.
          </p>
        ) : push.status === 'enabled' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-ios-green font-medium">
              <BellRing className="w-4 h-4" />
              Reminders are on for this device
            </div>
            <button
              onClick={push.disable}
              disabled={push.busy}
              className="w-full py-3 rounded-xl bg-secondary text-foreground font-medium hover:bg-accent transition-all disabled:opacity-50"
            >
              Turn off on this device
            </button>
          </div>
        ) : (
          <button
            onClick={push.enable}
            disabled={push.busy}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Bell className="w-5 h-5" />
            {push.busy ? 'Enabling…' : 'Turn on reminders'}
          </button>
        )}

        {push.error && <p className="text-sm text-destructive mt-3">{push.error}</p>}
      </div>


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
            disabled={exporting}
            className="w-full py-3 rounded-xl bg-ios-blue/10 text-ios-blue font-medium hover:bg-ios-blue/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-5 h-5" />
            {exporting ? 'Preparing report…' : 'Export Progress Report'}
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