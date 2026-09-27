import React, { useState } from 'react';
import { Ellipsis, LayoutTemplate, Mountain, Sparkles } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { ViewType } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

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
  { id: 'templates', Glyph: LayoutTemplate, label: 'Plans' },
  { id: 'map', Glyph: MapGlyph, label: 'Map' },
  { id: 'focus', Glyph: FocusGlyph, label: 'Focus' },
  { id: 'notes', Glyph: NotesGlyph, label: 'Notes' },
  { id: 'quotes', Glyph: QuotesGlyph, label: 'Quotes' },
  { id: 'stats', Glyph: StatsGlyph, label: 'Stats' },
  { id: 'settings', Glyph: SettingsGlyph, label: 'Settings' },
];

export function SideNav() {
  const { currentView, setCurrentView } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);

  const selectView = (id: ViewType) => {
    setCurrentView(id);
    setMoreOpen(false);
  };

  const navButton = (item: NavItem, compact = false) => {
    const isActive = currentView === item.id;

    return (
      <Button
        key={item.id}
        type="button"
        variant="ghost"
        onClick={() => selectView(item.id)}
        aria-label={item.label}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          compact
            ? 'h-14 min-w-0 flex-col gap-0.5 rounded-xl px-1 pt-1 text-[9px] [&_svg]:size-5'
            : 'group relative h-11 w-11 shrink-0 rounded-xl p-0 text-muted-foreground transition-all duration-200 [&_svg]:size-[1.2rem] lg:h-12 lg:w-12',
          isActive
            ? 'nav-active text-primary-foreground hover:text-primary-foreground'
            : 'text-muted-foreground hover:bg-accent/80 hover:text-foreground'
        )}
      >
        <item.Glyph className="shrink-0" />
        <span className={compact ? 'block max-w-full truncate' : 'pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-lg group-hover:md:block'}>
          {item.label}
        </span>
      </Button>
    );
  };

  return (
    <nav aria-label="Main navigation" className="premium-nav fixed inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-40 rounded-2xl border border-border/70 p-1.5 shadow-2xl backdrop-blur-2xl md:inset-x-auto md:bottom-4 md:left-4 md:top-4 md:flex md:w-[4.25rem] md:flex-col md:items-center md:rounded-[1.75rem] md:px-2 md:py-3">
      <div className="hidden h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg md:flex" aria-hidden="true">
        <Mountain className="h-5 w-5" />
      </div>
      <div className="my-3 hidden h-px w-8 bg-border md:block" />
      <div className="grid grid-cols-6 gap-1 md:hidden">
        {navItems.slice(0, 5).map((item) => navButton(item, true))}
        <Popover open={moreOpen} onOpenChange={setMoreOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              aria-label="Show more navigation options"
              aria-expanded={moreOpen}
              className="h-14 min-w-0 flex-col gap-0.5 rounded-xl px-1 pt-1 text-[10px] text-muted-foreground [&_svg]:size-5"
            >
              <Ellipsis className="size-6" />
              <span>More</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            side="top"
            sideOffset={10}
            className="w-[min(19rem,calc(100vw-1rem))] rounded-2xl border-border/70 bg-card/95 p-2 shadow-xl backdrop-blur-xl"
          >
            <div className="grid grid-cols-3 gap-1">
              {navItems.slice(5).map((item) => navButton(item, true))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="hidden min-h-0 flex-1 flex-col items-center gap-0.5 overflow-y-auto no-scrollbar md:flex">
        {navItems.map((item) => navButton(item))}
      </div>
      <div className="mt-2 hidden h-8 w-8 items-center justify-center rounded-full border border-border bg-accent text-ios-yellow md:flex" aria-hidden="true">
        <Sparkles className="h-3.5 w-3.5" />
      </div>
    </nav>
  );
}
