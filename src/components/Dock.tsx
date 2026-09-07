import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Calendar, ListTodo, Clock, StickyNote, BarChart3, Settings, Flame, Quote, Map as MapIcon, GanttChartSquare } from 'lucide-react';
import { ViewType } from '@/types';
import { cn } from '@/lib/utils';

interface DockItem {
  id: ViewType;
  icon: React.ElementType;
  label: string;
  color: string;
}

const dockItems: DockItem[] = [
  { id: 'calendar', icon: Calendar, label: 'Calendar', color: 'from-ios-red to-ios-orange' },
  { id: 'timeline', icon: GanttChartSquare, label: 'Timeline', color: 'from-ios-teal to-ios-green' },
  { id: 'tasks', icon: ListTodo, label: 'Tasks', color: 'from-ios-blue to-ios-teal' },
  { id: 'habits', icon: Flame, label: 'Habits', color: 'from-ios-orange to-ios-yellow' },
  { id: 'map', icon: MapIcon, label: 'Map', color: 'from-ios-purple to-ios-blue' },
  { id: 'focus', icon: Clock, label: 'Focus', color: 'from-ios-purple to-ios-pink' },
  { id: 'notes', icon: StickyNote, label: 'Notes', color: 'from-ios-yellow to-ios-orange' },
  { id: 'quotes', icon: Quote, label: 'Quotes', color: 'from-ios-pink to-ios-purple' },
  { id: 'stats', icon: BarChart3, label: 'Stats', color: 'from-ios-green to-ios-teal' },
  { id: 'settings', icon: Settings, label: 'Settings', color: 'from-zinc-500 to-zinc-600' },
];

export function Dock() {
  const { currentView, setCurrentView } = useApp();
  const [clickedId, setClickedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isCompact, setIsCompact] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);

  // Magnification only makes sense on pointer devices with room to grow.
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
    <div className="fixed bottom-2 sm:bottom-4 left-0 right-0 z-50 flex justify-center px-2 pointer-events-none">
      <div
        ref={dockRef}
        className="dock pointer-events-auto max-w-full overflow-x-auto overflow-y-hidden no-scrollbar px-2 sm:px-4 py-1.5 sm:py-2 pb-2 sm:pb-3 flex items-end gap-1 sm:gap-2"
      >
        {dockItems.map((item, index) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          const isClicked = clickedId === item.id;

          return (
            <button
              key={item.id}
              onClick={() => handleClick(item.id)}
              onMouseEnter={() => !isCompact && setHoveredId(item.id)}
              onMouseLeave={() => !isCompact && setHoveredId(null)}
              className="relative flex flex-col items-center shrink-0 dock-item-container group"
              style={{
                transform: `scale(${getScale(index)}) translateY(${getTranslateY(index)}px)`,
                transition: 'transform 0.15s cubic-bezier(0.25, 0.1, 0.25, 1)',
                transformOrigin: 'bottom center',
              }}
            >
              <div
                data-view={item.id}
                className={cn(
                  'dock-icon relative overflow-hidden w-10 h-10 sm:w-12 sm:h-12 rounded-[12px] sm:rounded-[14px] flex items-center justify-center bg-gradient-to-b shadow-[0_6px_14px_-6px_rgba(0,0,0,0.55)] ring-1 ring-black/10 transition-all',
                  item.color,
                  isActive && 'shadow-glow ring-white/40',
                  isClicked && 'dock-bounce'
                )}
              >
                {/* macOS-style top gloss + inner bevel */}
                <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent" />
                <span className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/25" />
                <Icon className="relative w-[18px] h-[18px] sm:w-[22px] sm:h-[22px] text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]" strokeWidth={2.1} />
              </div>

              <span
                className={cn(
                  'text-[8px] sm:text-[10px] text-foreground/70 font-medium mt-0.5 sm:mt-1 transition-all',
                  (isActive || hoveredId === item.id) && 'text-foreground'
                )}
              >
                {item.label}
              </span>

              {isActive && <div className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-primary" />}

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
