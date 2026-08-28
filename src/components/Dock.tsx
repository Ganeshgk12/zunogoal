import React, { useState, useRef, useCallback } from 'react';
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
  const [touchPosition, setTouchPosition] = useState<number | null>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  const handleClick = (id: ViewType) => {
    setClickedId(id);
    setCurrentView(id);
    setTimeout(() => setClickedId(null), 600);
  };

  // Calculate which item is closest to touch position
  const getClosestItemIndex = useCallback((clientX: number): number | null => {
    if (!dockRef.current) return null;
    
    const buttons = dockRef.current.querySelectorAll('button');
    let closestIndex: number | null = null;
    let closestDistance = Infinity;

    buttons.forEach((button, index) => {
      const rect = button.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const distance = Math.abs(clientX - centerX);
      
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    return closestIndex;
  }, []);

  // Handle touch events for mobile magnification
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    setTouchPosition(touch.clientX);
    const closestIndex = getClosestItemIndex(touch.clientX);
    if (closestIndex !== null) {
      setHoveredId(dockItems[closestIndex].id);
    }
  }, [getClosestItemIndex]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    setTouchPosition(touch.clientX);
    const closestIndex = getClosestItemIndex(touch.clientX);
    if (closestIndex !== null) {
      setHoveredId(dockItems[closestIndex].id);
    }
  }, [getClosestItemIndex]);

  const handleTouchEnd = useCallback(() => {
    setTouchPosition(null);
    setHoveredId(null);
  }, []);

  // Calculate scale for neighbors (macOS magnification effect)
  const getScale = (index: number) => {
    if (!hoveredId) return 1;
    const hoveredIndex = dockItems.findIndex(item => item.id === hoveredId);
    const distance = Math.abs(index - hoveredIndex);
    if (distance === 0) return 1.4;
    if (distance === 1) return 1.2;
    if (distance === 2) return 1.1;
    return 1;
  };

  const getTranslateY = (index: number) => {
    if (!hoveredId) return 0;
    const hoveredIndex = dockItems.findIndex(item => item.id === hoveredId);
    const distance = Math.abs(index - hoveredIndex);
    if (distance === 0) return -16;
    if (distance === 1) return -10;
    if (distance === 2) return -4;
    return 0;
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <div 
        ref={dockRef}
        className="dock px-3 sm:px-4 py-2 pb-3 flex items-end gap-1 sm:gap-2"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {dockItems.map((item, index) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          const isClicked = clickedId === item.id;
          const scale = getScale(index);
          const translateY = getTranslateY(index);
          
          return (
            <button
              key={item.id}
              onClick={() => handleClick(item.id)}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="relative flex flex-col items-center dock-item-container group touch-none"
              style={{
                transform: `scale(${scale}) translateY(${translateY}px)`,
                transition: 'transform 0.15s cubic-bezier(0.25, 0.1, 0.25, 1)',
                transformOrigin: 'bottom center',
              }}
            >
              <div 
                data-view={item.id}
                className={cn(
                  'dock-icon w-11 h-11 sm:w-13 sm:h-13 rounded-xl sm:rounded-2xl flex items-center justify-center bg-gradient-to-br shadow-lg transition-all',
                  item.color,
                  isActive && 'shadow-glow ring-2 ring-primary-foreground/30',
                  isClicked && 'dock-bounce'
                )}
              >
                <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary-foreground" />
              </div>
              
              {/* Label under icon */}
              <span className={cn(
                "text-[9px] sm:text-[10px] text-foreground/70 font-medium mt-1 transition-all",
                isActive && "text-foreground",
                hoveredId === item.id && "text-foreground"
              )}>
                {item.label}
              </span>
              
              {/* Active indicator dot */}
              {isActive && (
                <div className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-primary" />
              )}
              
              {/* Hover tooltip with reflection effect - only show on desktop */}
              <div className={cn(
                "absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-foreground/90 backdrop-blur-md text-background text-xs font-medium transition-all pointer-events-none whitespace-nowrap shadow-lg hidden sm:block",
                hoveredId === item.id ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
              )}>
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