import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Calendar, ListTodo, Clock, StickyNote, BarChart3, Settings, Flame, Quote } from 'lucide-react';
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
  { id: 'tasks', icon: ListTodo, label: 'Tasks', color: 'from-ios-blue to-ios-teal' },
  { id: 'habits', icon: Flame, label: 'Habits', color: 'from-ios-orange to-ios-yellow' },
  { id: 'focus', icon: Clock, label: 'Focus', color: 'from-ios-purple to-ios-pink' },
  { id: 'notes', icon: StickyNote, label: 'Notes', color: 'from-ios-yellow to-ios-orange' },
  { id: 'quotes', icon: Quote, label: 'Quotes', color: 'from-ios-pink to-ios-purple' },
  { id: 'stats', icon: BarChart3, label: 'Stats', color: 'from-ios-green to-ios-teal' },
  { id: 'settings', icon: Settings, label: 'Settings', color: 'from-secondary to-muted' },
];

export function Dock() {
  const { currentView, setCurrentView } = useApp();
  const [clickedId, setClickedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const handleClick = (id: ViewType) => {
    setClickedId(id);
    setCurrentView(id);
    setTimeout(() => setClickedId(null), 600);
  };

  // Calculate scale for neighbors on hover (macOS magnification effect)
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
      <div className="dock px-2 sm:px-3 py-2 flex items-end gap-0.5 sm:gap-1">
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
              className="relative flex flex-col items-center dock-item-container"
              title={item.label}
              style={{
                transform: `scale(${scale}) translateY(${translateY}px)`,
                transition: 'transform 0.15s cubic-bezier(0.25, 0.1, 0.25, 1)',
                transformOrigin: 'bottom center',
              }}
            >
              <div 
                className={cn(
                  'w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center bg-gradient-to-br shadow-lg transition-all',
                  item.color,
                  isActive && 'shadow-glow ring-2 ring-primary-foreground/30',
                  isClicked && 'dock-bounce'
                )}
              >
                <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary-foreground" />
              </div>
              
              {/* Active indicator dot */}
              {isActive && (
                <div className="absolute -bottom-1 w-1 h-1 rounded-full bg-foreground/60" />
              )}
              
              {/* Tooltip */}
              <span className={cn(
                "absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 rounded-md bg-foreground text-background text-xs font-medium transition-opacity pointer-events-none whitespace-nowrap",
                hoveredId === item.id ? "opacity-100" : "opacity-0"
              )}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}