import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Sun, Moon, Monitor, Download, Upload, LogOut, User, Palette, Keyboard, Vibrate, Sparkles, Bell, BellRing } from 'lucide-react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from './ConfirmDialog';
import { VISUAL_THEMES, HAPTIC_OPTIONS, VisualTheme, HapticIntensity } from '@/types';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import { toast } from 'sonner';
import { useAvatarUrl } from './Profile/avatarUrl';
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

  const avatarUrl = useAvatarUrl(user?.avatar);
  const initials = (user?.name || '?').trim().slice(0, 2).toUpperCase();

  const Section = ({
    icon: Icon,
    tone,
    title,
    subtitle,
    children,
  }: {
    icon: React.ElementType;
    tone: string;
    title: string;
    subtitle?: string;
    children: React.ReactNode;
  }) => (
    <section className="ios-card p-5 sm:p-6">
      <header className="mb-4 flex items-start gap-3">
        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tone)}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </header>
      {children}
    </section>
  );

  const segment = (active: boolean) =>
    cn(
      'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium transition-all',
      active ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
    );

  return (
    <div className="animate-fade-in w-full space-y-6">
      {/* Hero */}
      <section className="ios-card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-ios-purple/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-ios-purple text-2xl font-bold text-primary-foreground shadow-lg overflow-hidden">
            {avatarUrl ? <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" /> : initials || <User className="h-8 w-8" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Settings</p>
            <h1 className="truncate text-2xl font-bold text-foreground sm:text-3xl">{user?.name}</h1>
            {user?.email && <p className="truncate text-sm text-muted-foreground">{user.email}</p>}
          </div>
          <div className="grid grid-cols-3 gap-2 sm:w-auto">
            {[
              { label: 'Streak', value: `${streakData.currentStreak}d` },
              { label: 'Best', value: `${streakData.longestStreak}d` },
              { label: 'Tasks', value: tasks.filter((t) => t.completed).length },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-secondary/70 px-4 py-2 text-center">
                <p className="text-lg font-bold text-foreground">{s.value}</p>
                <p className="text-[11px] text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Section icon={Palette} tone="bg-ios-purple/15 text-ios-purple" title="Appearance" subtitle="Light, dark or follow your device">
            <div className="flex gap-1 rounded-xl bg-secondary p-1">
              {themes.map((t) => {
                const Icon = t.icon;
                return (
                  <button key={t.id} onClick={() => { setTheme(t.id); triggerHaptic(); }} className={segment(theme === t.id)}>
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </Section>

          <Section icon={Sparkles} tone="bg-ios-pink/15 text-ios-pink" title="Visual theme" subtitle="Choose the overall style">
            <div className="grid grid-cols-2 gap-3">
              {VISUAL_THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleVisualThemeChange(t.id)}
                  className={cn(
                    'overflow-hidden rounded-2xl border-2 text-left transition-all',
                    visualTheme === t.id ? 'border-primary' : 'border-transparent bg-secondary hover:bg-accent'
                  )}
                >
                  <div className="h-16" style={{ background: getThemePreviewGradient(t.id) }} />
                  <div className="p-3">
                    <span className="block text-sm font-semibold text-foreground">{t.name}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{t.description}</span>
                  </div>
                </button>
              ))}
            </div>
          </Section>

          <Section icon={Vibrate} tone="bg-ios-orange/15 text-ios-orange" title="Haptic feedback" subtitle="Works on supported phones">
            <div className="flex gap-1 rounded-xl bg-secondary p-1">
              {HAPTIC_OPTIONS.map((o) => (
                <button key={o.id} onClick={() => handleHapticChange(o.id)} className={segment(hapticIntensity === o.id)}>
                  {o.name}
                </button>
              ))}
            </div>
          </Section>
        </div>

        <div className="space-y-6">
          <Section icon={Bell} tone="bg-primary/15 text-primary" title="Task reminders" subtitle="Arrive even when the app is closed">
            {push.status === 'unsupported' ? (
              <p className="rounded-xl bg-secondary p-3 text-sm text-muted-foreground">
                This device or browser does not support reminders. Install the app to your home screen and try again.
              </p>
            ) : push.status === 'open-in-new-tab' ? (
              <p className="rounded-xl bg-ios-orange/10 p-3 text-sm text-ios-orange">
                Open the app in its own tab or install it to your home screen, then turn reminders on.
              </p>
            ) : push.status === 'denied' ? (
              <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                Reminders are blocked for this site. Allow notifications in your browser settings, then reload the page.
              </p>
            ) : push.status === 'enabled' ? (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-ios-green/10 p-3">
                <span className="flex items-center gap-2 text-sm font-medium text-ios-green">
                  <BellRing className="h-4 w-4" /> On for this device
                </span>
                <button onClick={push.disable} disabled={push.busy} className="rounded-lg bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-sm disabled:opacity-50">
                  Turn off
                </button>
              </div>
            ) : (
              <button
                onClick={push.enable}
                disabled={push.busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-medium text-primary-foreground transition-all hover:opacity-90 disabled:opacity-50"
              >
                <Bell className="h-5 w-5" />
                {push.busy ? 'Enabling…' : 'Turn on reminders'}
              </button>
            )}
            {push.error && <p className="mt-3 text-sm text-destructive">{push.error}</p>}
          </Section>

          <Section icon={Download} tone="bg-ios-blue/15 text-ios-blue" title="Your data" subtitle="Download a report of your progress">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                onClick={handleExport}
                disabled={exporting}
                className="flex items-center justify-center gap-2 rounded-xl bg-ios-blue/10 py-3 font-medium text-ios-blue transition-all hover:bg-ios-blue/20 disabled:opacity-50"
              >
                <Download className="h-5 w-5" />
                {exporting ? 'Preparing…' : 'Export report'}
              </button>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-secondary py-3 font-medium text-foreground transition-all hover:bg-accent">
                <Upload className="h-5 w-5" />
                Import data
                <input type="file" accept=".json" onChange={handleImport} className="hidden" />
              </label>
            </div>
            {importError && <p className="mt-3 text-center text-sm text-destructive">{importError}</p>}
          </Section>

          <Section icon={Keyboard} tone="bg-ios-green/15 text-ios-green" title="Keyboard shortcuts" subtitle="On laptop and tablet keyboards">
            <div className="divide-y divide-border rounded-xl bg-secondary/60">
              {shortcuts.map((s) => (
                <div key={s.key} className="flex items-center justify-between px-3 py-2.5">
                  <span className="text-sm text-foreground">{s.action}</span>
                  <kbd className="min-w-[2rem] rounded-md border border-border bg-card px-2 py-0.5 text-center font-mono text-xs text-foreground shadow-sm">
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </Section>

          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-destructive/10 py-3.5 font-medium text-destructive transition-all hover:bg-destructive/20"
          >
            <LogOut className="h-5 w-5" />
            Log out
          </button>
        </div>
      </div>

      <p className="pb-2 text-center text-xs text-muted-foreground">GoalPath · Plan your path, one step at a time</p>

      {showLogoutConfirm && (
        <ConfirmDialog
          title="Log Out"
          message="Are you sure you want to log out?"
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