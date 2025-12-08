import React from 'react';
import { useApp } from '@/contexts/AppContext';
import { Calendar, ListTodo, Clock, StickyNote, BarChart3, Settings } from 'lucide-react';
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
  { id: 'focus', icon: Clock, label: 'Focus', color: 'from-ios-purple to-ios-pink' },
  { id: 'notes', icon: StickyNote, label: 'Notes', color: 'from-ios-yellow to-ios-orange' },
  { id: 'stats', icon: BarChart3, label: 'Stats', color: 'from-ios-green to-ios-teal' },
  { id: 'settings', icon: Settings, label: 'Settings', color: 'from-secondary to-muted' },
];

export function Dock() {
  const { currentView, setCurrentView } = useApp();

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <div className="dock px-3 py-2 flex items-end gap-1 sm:gap-2">
        {dockItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={cn(
                'dock-icon group',
                isActive && 'active'
              )}
              title={item.label}
            >
              <div className={cn(
                'w-full h-full rounded-xl flex items-center justify-center bg-gradient-to-br shadow-ios transition-all',
                item.color,
                isActive && 'shadow-glow'
              )}>
                <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-primary-foreground" />
              </div>
              
              {/* Tooltip */}
              <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 rounded-md bg-foreground text-background text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
