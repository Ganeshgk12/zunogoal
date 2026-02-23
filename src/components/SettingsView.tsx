import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Sun, Moon, Monitor, Download, Upload, LogOut, User, Palette, Keyboard, Vibrate, Sparkles, Bell } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from './ConfirmDialog';
import { VISUAL_THEMES, HAPTIC_OPTIONS, VisualTheme, HapticIntensity } from '@/types';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import { useNotifications } from '@/hooks/useNotifications';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

export function SettingsView() {
  const { 
    user, theme, setTheme, logout, tasks, notes, focusSessions, badges, dailyGoals, streakData,
    visualTheme, setVisualTheme, hapticIntensity, setHapticIntensity
  } = useApp();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const { triggerHaptic } = useHapticFeedback(hapticIntensity);
  const { isSupported, permission, subscribeToPush, isSubscribed } = useNotifications(user?.id);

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
    const userTasks = tasks.filter(t => t.userId === user?.id);
    const userNotes = notes.filter(n => n.userId === user?.id);
    const userSessions = focusSessions.filter(f => f.userId === user?.id);
    const userBadges = badges.filter(b => b.userId === user?.id);
    const userGoals = dailyGoals.filter(g => g.userId === user?.id);

    const completedTasks = userTasks.filter(t => t.completed);
    const pendingTasks = userTasks.filter(t => !t.completed);
    const totalFocusMinutes = Math.round(userSessions.reduce((a, s) => a + s.duration, 0) / 60);
    const exportDate = format(new Date(), 'MMMM d, yyyy');
    const exportTime = format(new Date(), 'h:mm a');

    const priorityOrder = { high: 0, medium: 1, low: 2 };
    const sortedPending = [...pendingTasks].sort((a, b) => {
      const pa = priorityOrder[a.priority as keyof typeof priorityOrder] ?? 1;
      const pb = priorityOrder[b.priority as keyof typeof priorityOrder] ?? 1;
      return pa - pb || a.date.localeCompare(b.date);
    });

    const tasksByDate = new Map<string, typeof userTasks>();
    sortedPending.forEach(t => {
      const list = tasksByDate.get(t.date) || [];
      list.push(t);
      tasksByDate.set(t.date, list);
    });

    const priorityColor = (p: string) => {
      if (p === 'high') return '#FF3B30';
      if (p === 'low') return '#34C759';
      return '#FF9500';
    };

    const priorityLabel = (p: string) => {
      if (p === 'high') return '🔴 High';
      if (p === 'low') return '🟢 Low';
      return '🟠 Medium';
    };

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Productivity Report - ${exportDate}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f1a; color: #e4e4e7; line-height: 1.6; padding: 40px 20px; }
  .container { max-width: 800px; margin: 0 auto; }
  .header { text-align: center; padding: 40px 30px; background: linear-gradient(135deg, #1a1a2e, #16213e, #0f3460); border-radius: 20px; margin-bottom: 30px; border: 1px solid rgba(255,255,255,0.08); }
  .header h1 { font-size: 28px; font-weight: 700; background: linear-gradient(135deg, #7c3aed, #ec4899, #f59e0b); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 8px; }
  .header .subtitle { color: #a1a1aa; font-size: 14px; }
  .header .user-name { font-size: 20px; color: #e4e4e7; margin-top: 12px; font-weight: 600; }
  .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 16px; margin-bottom: 30px; }
  .stat-card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 20px; text-align: center; }
  .stat-card .number { font-size: 32px; font-weight: 700; }
  .stat-card .label { font-size: 13px; color: #a1a1aa; margin-top: 4px; }
  .section { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 24px; margin-bottom: 20px; }
  .section-title { font-size: 18px; font-weight: 600; margin-bottom: 16px; display: flex; align-items: center; gap: 10px; }
  .task-row { display: flex; align-items: center; gap: 12px; padding: 10px 14px; background: rgba(255,255,255,0.03); border-radius: 10px; margin-bottom: 8px; }
  .task-row .dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
  .task-row .task-title { flex: 1; font-size: 14px; }
  .task-row .task-meta { font-size: 12px; color: #a1a1aa; }
  .date-group { margin-bottom: 16px; }
  .date-group .date-label { font-size: 13px; font-weight: 600; color: #7c3aed; margin-bottom: 8px; padding-left: 4px; }
  .badge-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; }
  .badge-card { text-align: center; padding: 16px 12px; background: rgba(255,255,255,0.03); border-radius: 12px; }
  .badge-card .badge-icon { font-size: 28px; margin-bottom: 6px; }
  .badge-card .badge-name { font-size: 13px; font-weight: 600; }
  .badge-card .badge-date { font-size: 11px; color: #a1a1aa; }
  .note-card { padding: 14px; background: rgba(255,255,255,0.03); border-radius: 10px; margin-bottom: 8px; border-left: 3px solid #f59e0b; }
  .note-card .note-text { font-size: 14px; white-space: pre-wrap; }
  .note-card .note-date { font-size: 11px; color: #a1a1aa; margin-top: 6px; }
  .footer { text-align: center; padding: 20px; color: #71717a; font-size: 12px; }
  .streak-fire { color: #f59e0b; }
  .completed-row { opacity: 0.6; }
  .completed-row .task-title { text-decoration: line-through; }
  .empty { color: #71717a; font-style: italic; font-size: 14px; padding: 10px 0; }
  @media print { body { background: #fff; color: #18181b; } .header { background: #f4f4f5; } .section, .stat-card { background: #fafafa; border-color: #e4e4e7; } }
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <h1>📊 Productivity Report</h1>
    <div class="subtitle">Generated on ${exportDate} at ${exportTime}</div>
    <div class="user-name">${user?.name || 'User'}</div>
  </div>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="number streak-fire">🔥 ${streakData.currentStreak}</div>
      <div class="label">Current Streak</div>
    </div>
    <div class="stat-card">
      <div class="number" style="color:#34C759">✅ ${completedTasks.length}</div>
      <div class="label">Tasks Completed</div>
    </div>
    <div class="stat-card">
      <div class="number" style="color:#FF9500">📋 ${pendingTasks.length}</div>
      <div class="label">Tasks Pending</div>
    </div>
    <div class="stat-card">
      <div class="number" style="color:#AF52DE">⏱ ${totalFocusMinutes}</div>
      <div class="label">Focus Minutes</div>
    </div>
    <div class="stat-card">
      <div class="number" style="color:#007AFF">📝 ${userNotes.length}</div>
      <div class="label">Notes</div>
    </div>
    <div class="stat-card">
      <div class="number" style="color:#FFD700">🏆 ${userBadges.length}</div>
      <div class="label">Badges Earned</div>
    </div>
  </div>

  ${sortedPending.length > 0 ? `
  <div class="section">
    <div class="section-title">📋 Upcoming Tasks</div>
    ${Array.from(tasksByDate.entries()).map(([date, tasks]) => `
      <div class="date-group">
        <div class="date-label">${(() => { try { return format(parseISO(date), 'EEEE, MMM d, yyyy'); } catch { return date; } })()}</div>
        ${tasks.map(t => `
          <div class="task-row">
            <div class="dot" style="background:${t.color || priorityColor(t.priority || 'medium')}"></div>
            <div class="task-title">${t.title}${t.tag ? ` <span style="color:#a1a1aa;font-size:11px;">[${t.tag}]</span>` : ''}</div>
            <div class="task-meta">${priorityLabel(t.priority || 'medium')}</div>
          </div>
        `).join('')}
      </div>
    `).join('')}
  </div>` : ''}

  ${completedTasks.length > 0 ? `
  <div class="section">
    <div class="section-title">✅ Completed Tasks (${completedTasks.length})</div>
    ${completedTasks.slice(0, 20).map(t => `
      <div class="task-row completed-row">
        <div class="dot" style="background:#34C759"></div>
        <div class="task-title">${t.title}</div>
        <div class="task-meta">${t.completedAt ? (() => { try { return format(parseISO(t.completedAt), 'MMM d'); } catch { return ''; } })() : t.date}</div>
      </div>
    `).join('')}
    ${completedTasks.length > 20 ? `<div class="empty">...and ${completedTasks.length - 20} more</div>` : ''}
  </div>` : ''}

  ${userBadges.length > 0 ? `
  <div class="section">
    <div class="section-title">🏆 Badges & Achievements</div>
    <div class="badge-grid">
      ${userBadges.map(b => `
        <div class="badge-card">
          <div class="badge-icon">${b.type === 'monthly_streak' ? '🏆' : b.type === 'weekly_streak' ? '🔥' : b.type === 'first_task' ? '✅' : b.type === 'focus_master' ? '⚡' : b.type === 'note_taker' ? '📝' : b.type === 'all_goals' ? '🎯' : b.type === 'early_bird' ? '🌅' : b.type === 'night_owl' ? '🌙' : '⭐'}</div>
          <div class="badge-name">${b.type.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}</div>
          <div class="badge-date">${(() => { try { return format(parseISO(b.earnedAt), 'MMM d, yyyy'); } catch { return ''; } })()}</div>
        </div>
      `).join('')}
    </div>
  </div>` : ''}

  ${userNotes.length > 0 ? `
  <div class="section">
    <div class="section-title">📝 Notes</div>
    ${userNotes.map(n => `
      <div class="note-card">
        <div class="note-text">${n.content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
        <div class="note-date">${(() => { try { return format(parseISO(n.createdAt), 'MMM d, yyyy'); } catch { return ''; } })()}</div>
      </div>
    `).join('')}
  </div>` : ''}

  ${userGoals.length > 0 ? `
  <div class="section">
    <div class="section-title">🎯 Daily Goals</div>
    ${userGoals.map(g => `
      <div class="task-row ${g.completed ? 'completed-row' : ''}">
        <div class="dot" style="background:${g.completed ? '#34C759' : '#FF9500'}"></div>
        <div class="task-title">${g.text}</div>
        <div class="task-meta">${g.date}</div>
      </div>
    `).join('')}
  </div>` : ''}

  <div class="footer">
    <p>Productivity Dashboard &mdash; Report generated on ${exportDate}</p>
    <p style="margin-top:4px">Best Streak: ${streakData.longestStreak} days</p>
  </div>
</div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `productivity-report-${format(new Date(), 'yyyy-MM-dd')}.html`;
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
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-ios-green" />
                Notifications enabled {isSubscribed && '& subscribed'}
              </div>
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