import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { ViewType } from '@/types';
import { cn } from '@/lib/utils';

import calendarIcon from '@/assets/icons/calendar.png.asset.json';
import timelineIcon from '@/assets/icons/timeline.png.asset.json';
import tasksIcon from '@/assets/icons/tasks.png.asset.json';
import habitsIcon from '@/assets/icons/habits.png.asset.json';
import mapIcon from '@/assets/icons/map.png.asset.json';
import focusIcon from '@/assets/icons/focus.png.asset.json';
import notesIcon from '@/assets/icons/notes.png.asset.json';
import quotesIcon from '@/assets/icons/quotes.png.asset.json';
import statsIcon from '@/assets/icons/stats.png.asset.json';
import settingsIcon from '@/assets/icons/settings.png.asset.json';

import monoCalendar from '@/assets/icons-mono/calendar.png.asset.json';
import monoTimeline from '@/assets/icons-mono/timeline.png.asset.json';
import monoTasks from '@/assets/icons-mono/tasks.png.asset.json';
import monoHabits from '@/assets/icons-mono/habits.png.asset.json';
import monoMap from '@/assets/icons-mono/map.png.asset.json';
import monoFocus from '@/assets/icons-mono/focus.png.asset.json';
import monoNotes from '@/assets/icons-mono/notes.png.asset.json';
import monoQuotes from '@/assets/icons-mono/quotes.png.asset.json';
import monoStats from '@/assets/icons-mono/stats.png.asset.json';
import monoSettings from '@/assets/icons-mono/settings.png.asset.json';

interface DockItem {
  id: ViewType;
  icon: string;
  monoIcon: string;
  label: string;
}

const dockItems: DockItem[] = [
  { id: 'calendar', icon: calendarIcon.url, monoIcon: monoCalendar.url, label: 'Calendar' },
  { id: 'timeline', icon: timelineIcon.url, monoIcon: monoTimeline.url, label: 'Timeline' },
  { id: 'tasks', icon: tasksIcon.url, monoIcon: monoTasks.url, label: 'Tasks' },
  { id: 'habits', icon: habitsIcon.url, monoIcon: monoHabits.url, label: 'Habits' },
  { id: 'map', icon: mapIcon.url, monoIcon: monoMap.url, label: 'Map' },
  { id: 'focus', icon: focusIcon.url, monoIcon: monoFocus.url, label: 'Focus' },
  { id: 'notes', icon: notesIcon.url, monoIcon: monoNotes.url, label: 'Notes' },
  { id: 'quotes', icon: quotesIcon.url, monoIcon: monoQuotes.url, label: 'Quotes' },
  { id: 'stats', icon: statsIcon.url, monoIcon: monoStats.url, label: 'Stats' },
  { id: 'settings', icon: settingsIcon.url, monoIcon: monoSettings.url, label: 'Settings' },
];

export function Dock() {
  const { currentView, setCurrentView, visualTheme } = useApp();
  const isMono = visualTheme === 'mono';
  const [clickedId, setClickedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isCompact, setIsCompact] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const apply = () => setIsCompact(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const handleClick = (id: ViewType) => {
    setClickedId(id);
    setCurrentView(id);
    setTimeout(() => setClickedId(null), 600);
  };

  const getScale = useCallback((index: number) => {
    if (isCompact || !hoveredId) return 1;
    const hoveredIndex = dockItems.findIndex((item) => item.id === hoveredId);
    const distance = Math.abs(index - hoveredIndex);
    if (distance === 0) return 1.35;
    if (distance === 1) return 1.18;
    if (distance === 2) return 1.08;
    return 1;
  }, [hoveredId, isCompact]);

  const getTranslateY = useCallback((index: number) => {
    if (isCompact || !hoveredId) return 0;
    const hoveredIndex = dockItems.findIndex((item) => item.id === hoveredId);
    const distance = Math.abs(index - hoveredIndex);
    if (distance === 0) return -14;
    if (distance === 1) return -9;
    if (distance === 2) return -4;
    return 0;
  }, [hoveredId, isCompact]);

  return (
    <div className="fixed bottom-2 sm:bottom-4 left-0 right-0 z-50 flex justify-center px-1.5 sm:px-3 pointer-events-none">
      <div
        ref={dockRef}
        className="dock pointer-events-auto w-full sm:w-auto max-w-full px-1.5 sm:px-4 py-1.5 sm:py-2 pb-1.5 sm:pb-3 flex items-end justify-between sm:justify-center gap-0 sm:gap-2"
      >
        {dockItems.map((item, index) => {
          const isActive = currentView === item.id;
          const isClicked = clickedId === item.id;

          return (
            <button
              key={item.id}
              onClick={() => handleClick(item.id)}
              onMouseEnter={() => !isCompact && setHoveredId(item.id)}
              onMouseLeave={() => !isCompact && setHoveredId(null)}
              aria-label={item.label}
              className="relative flex flex-col items-center shrink min-w-0 flex-1 sm:flex-none dock-item-container group"
              style={{
                transform: `scale(${getScale(index)}) translateY(${getTranslateY(index)}px)`,
                transition: 'transform 0.15s cubic-bezier(0.25, 0.1, 0.25, 1)',
                transformOrigin: 'bottom center',
              }}
            >
              <img
                src={isMono ? item.monoIcon : item.icon}
                alt={item.label}
                loading="lazy"
                width={256}
                height={256}
                data-view={item.id}
                className={cn(
                  'dock-icon w-7 h-7 sm:w-12 sm:h-12 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.18)] transition-all',
                  isActive && 'drop-shadow-[0_0_12px_hsl(var(--primary)/0.7)]',
                  isClicked && 'dock-bounce'
                )}
              />

              <span
                className={cn(
                  'hidden sm:block text-[10px] text-foreground/70 font-medium mt-1 transition-all truncate max-w-full',
                  (isActive || hoveredId === item.id) && 'text-foreground'
                )}
              >
                {item.label}
              </span>

              {isActive && (
                <div className="mt-0.5 sm:mt-0 sm:absolute sm:-bottom-0.5 w-1 h-1 rounded-full bg-primary" />
              )}

              <div
                className={cn(
                  'absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-foreground/90 backdrop-blur-md text-background text-xs font-medium transition-all pointer-events-none whitespace-nowrap shadow-lg hidden md:block',
                  hoveredId === item.id ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                )}
              >
                {item.label}
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-2 h-2 bg-foreground/90 rotate-45" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
