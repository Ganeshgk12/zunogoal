import React from 'react';
import { useApp } from '@/contexts/AppContext';
import { ViewType } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

import {
  CalendarGlyph, TimelineGlyph, TasksGlyph, HabitsGlyph, MapGlyph,
  FocusGlyph, NotesGlyph, QuotesGlyph, StatsGlyph, SettingsGlyph,
} from '@/components/DockIcons';

interface NavItem {
  id: ViewType;
  Glyph: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
}

const navItems: NavItem[] = [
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

export function SideNav() {
  const { currentView, setCurrentView } = useApp();

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-3 z-50 mx-auto w-[calc(100%-1rem)] max-w-fit overflow-hidden rounded-2xl border border-border/70 bg-card/90 p-1.5 shadow-xl backdrop-blur-xl sm:bottom-4 sm:w-auto sm:rounded-[1.35rem]"
    >
      <div className="flex max-w-[calc(100vw-1rem)] items-center gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:max-w-[calc(100vw-2rem)]">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <Button
              key={item.id}
              type="button"
              variant="ghost"
              onClick={() => setCurrentView(item.id)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'group h-12 min-w-12 shrink-0 rounded-xl px-3 text-muted-foreground transition-all duration-200 [&_svg]:size-6 sm:h-[3.25rem] sm:min-w-14 sm:[&_svg]:size-[1.65rem] lg:h-14 lg:min-w-0 lg:px-3.5',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-md hover:bg-primary/90 hover:text-primary-foreground'
                  : 'hover:bg-accent/80 hover:text-foreground'
              )}
            >
              <item.Glyph className="shrink-0" />
              <span className="hidden text-xs font-semibold lg:inline">{item.label}</span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
}
