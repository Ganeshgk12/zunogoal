import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format } from 'date-fns';
import { Play, Pause, RotateCcw, Check, Clock, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

const PRESETS = [
  { label: '25 min', seconds: 25 * 60 },
  { label: '45 min', seconds: 45 * 60 },
  { label: '60 min', seconds: 60 * 60 },
];

export function FocusView() {
  const { tasks, user, addFocusSession, focusSessions } = useApp();
  const [duration, setDuration] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [customMinutes, setCustomMinutes] = useState('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const today = format(new Date(), 'yyyy-MM-dd');
  const todaysTasks = tasks.filter(t => t.date === today && t.userId === user?.id && !t.completed);
  const todaysSessions = focusSessions.filter(s => s.completedAt.startsWith(today) && s.userId === user?.id);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      // Timer completed
      setIsRunning(false);
      addFocusSession({
        taskId: selectedTaskId || undefined,
        duration,
        completedAt: new Date().toISOString(),
      });
      // Play notification sound (browser notification)
      if (Notification.permission === 'granted') {
        new Notification('Focus Session Complete!', {
          body: 'Great work! Take a short break.',
          icon: '/favicon.ico',
        });
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, timeLeft, duration, selectedTaskId, today, addFocusSession]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = ((duration - timeLeft) / duration) * 100;

  const handleStart = () => setIsRunning(true);
  const handlePause = () => setIsRunning(false);
  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(duration);
  };

  const handlePresetSelect = (seconds: number) => {
    setDuration(seconds);
    setTimeLeft(seconds);
    setIsRunning(false);
  };

  const handleCustomSet = () => {
    const mins = parseInt(customMinutes);
    if (mins > 0 && mins <= 180) {
      const seconds = mins * 60;
      setDuration(seconds);
      setTimeLeft(seconds);
      setCustomMinutes('');
    }
  };

  return (
    <div className="ios-card p-6 sm:p-8 animate-fade-in max-w-lg mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-foreground mb-2">Focus Mode</h2>
        <p className="text-muted-foreground">Stay focused and productive</p>
      </div>

      {/* Timer circle */}
      <div className="relative w-64 h-64 mx-auto mb-8">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            className="text-secondary"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 45}`}
            strokeDashoffset={`${2 * Math.PI * 45 * (1 - progress / 100)}`}
            className="text-ios-purple transition-all duration-1000"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-bold text-foreground tabular-nums">
            {formatTime(timeLeft)}
          </span>
          {selectedTaskId && (
            <span className="text-sm text-muted-foreground mt-2 max-w-[150px] truncate">
              {todaysTasks.find(t => t.id === selectedTaskId)?.title}
            </span>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 mb-8">
        <button
          onClick={handleReset}
          className="p-4 rounded-full bg-secondary hover:bg-accent transition-all"
        >
          <RotateCcw className="w-6 h-6" />
        </button>
        
        <button
          onClick={isRunning ? handlePause : handleStart}
          className="p-6 rounded-full bg-ios-purple text-primary-foreground hover:opacity-90 transition-all shadow-glow"
        >
          {isRunning ? (
            <Pause className="w-8 h-8" />
          ) : (
            <Play className="w-8 h-8 ml-1" />
          )}
        </button>
        
        <button
          onClick={() => {}}
          className="p-4 rounded-full bg-secondary hover:bg-accent transition-all opacity-0 pointer-events-none"
        >
          <Check className="w-6 h-6" />
        </button>
      </div>

      {/* Duration presets */}
      <div className="flex justify-center gap-2 mb-6">
        {PRESETS.map((preset) => (
          <button
            key={preset.seconds}
            onClick={() => handlePresetSelect(preset.seconds)}
            className={cn(
              'px-4 py-2 rounded-xl text-sm font-medium transition-all',
              duration === preset.seconds
                ? 'bg-ios-purple text-primary-foreground'
                : 'bg-secondary text-foreground hover:bg-accent'
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Custom duration */}
      <div className="flex gap-2 mb-8">
        <input
          type="number"
          value={customMinutes}
          onChange={(e) => setCustomMinutes(e.target.value)}
          placeholder="Custom (min)"
          min="1"
          max="180"
          className="flex-1 px-4 py-2 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
        />
        <button
          onClick={handleCustomSet}
          disabled={!customMinutes}
          className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition-all disabled:opacity-50"
        >
          Set
        </button>
      </div>

      {/* Task selection */}
      {todaysTasks.length > 0 && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-2">
            Focus on task (optional)
          </label>
          <select
            value={selectedTaskId || ''}
            onChange={(e) => setSelectedTaskId(e.target.value || null)}
            className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground"
          >
            <option value="">No task selected</option>
            {todaysTasks.map(task => (
              <option key={task.id} value={task.id}>{task.title}</option>
            ))}
          </select>
        </div>
      )}

      {/* Today's sessions */}
      <div className="pt-6 border-t border-border">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-medium text-foreground">Today's Sessions</span>
          <div className="flex items-center gap-1 text-ios-purple">
            <Zap className="w-4 h-4" />
            <span className="font-bold">{todaysSessions.length}</span>
          </div>
        </div>
        
        {todaysSessions.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {todaysSessions.map((session) => (
              <div
                key={session.id}
                className="px-3 py-1.5 rounded-full bg-ios-purple/10 text-ios-purple text-sm font-medium"
              >
                {Math.round(session.duration / 60)} min
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No sessions yet. Start focusing!</p>
        )}
      </div>
    </div>
  );
}
