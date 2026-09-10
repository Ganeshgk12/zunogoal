import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { ViewType } from '@/types';
import { cn } from '@/lib/utils';

import {
  CalendarGlyph, TimelineGlyph, TasksGlyph, HabitsGlyph, MapGlyph,
  FocusGlyph, NotesGlyph, QuotesGlyph, StatsGlyph, SettingsGlyph,
} from '@/components/DockIcons';

interface DockItem {
  id: ViewType;
  Glyph: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
}

const dockItems: DockItem[] = [
  { id: 'calendar', Glyph: CalendarGlyph, label: 'Calendar' },
  { id: 'timeline', Glyph: TimelineGlyph, label: 'Timeline' },
  { id: 'tasks', Glyph: TasksGlyph, label: 'Tasks' },
  { id: 'habits', Glyph: HabitsGlyph, label: 'Habits' },
  { id: 'map', Glyph: MapGlyph, label: 'Map' },
  { id: 'focus', Glyph: FocusGlyph, label: 'Focus' },
  { id: 'notes', Glyph: NotesGlyph, label: 'Notes' },
  { id: 'quotes', Glyph: QuotesGlyph, label: 'Quotes' },
  { id: 'stats', Glyph: StatsGlyph, label: 'Stats' },
  { id: 'settings', Glyph: SettingsGlyph, label: 'Settings' },
];

export function Dock() {
  const { currentView, setCurrentView } = useApp();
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
              <span
                data-view={item.id}
                className={cn(
                  'dock-icon flex items-center justify-center w-7 h-7 sm:w-12 sm:h-12 transition-all',
                  isActive && 'dock-icon-active',
                  isClicked && 'dock-bounce'
                )}
              >
                <item.Glyph className="w-[62%] h-[62%]" />
              </span>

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
