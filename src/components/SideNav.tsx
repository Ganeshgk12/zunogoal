import React, { useEffect, useState } from 'react';
import { PanelLeftOpen, PanelLeftClose } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { ViewType } from '@/types';
import { cn } from '@/lib/utils';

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
  const [open, setOpen] = useState(false);

  // Start expanded on desktop, collapsed on mobile.
  useEffect(() => {
    setOpen(window.matchMedia('(min-width: 768px)').matches);
  }, []);

  const handleSelect = (id: ViewType) => {
    setCurrentView(id);
    // On small screens, collapse after choosing a page.
    if (window.matchMedia('(max-width: 767px)').matches) setOpen(false);
  };

  return (
    <>
      {/* Scrim behind the open panel on mobile */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-background/50 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <nav
        aria-label="Main navigation"
        className={cn(
          'fixed left-0 top-10 bottom-0 z-50 flex flex-col border-r border-border/60',
          'bg-card/85 backdrop-blur-xl shadow-lg transition-[width] duration-200 ease-out',
          open ? 'w-52' : 'w-14'
        )}
      >
        {/* Open / close toggle */}
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          className="flex items-center gap-3 h-12 px-3.5 text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
        >
          {open
            ? <PanelLeftClose className="w-6 h-6 shrink-0" />
            : <PanelLeftOpen className="w-6 h-6 shrink-0" />}
          {open && <span className="text-sm font-medium truncate">Menu</span>}
        </button>

        <div className="flex-1 overflow-y-auto py-2 flex flex-col gap-1 px-2">
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 h-11 rounded-xl px-2.5 transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground/75 hover:bg-accent/70 hover:text-foreground'
                )}
              >
                <item.Glyph className="w-6 h-6 shrink-0" />
                {open && (
                  <span className="text-sm font-medium truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
