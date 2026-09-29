import React, { useState } from 'react';
import { Ellipsis, LayoutTemplate, StickyNote } from 'lucide-react';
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
  { id: 'stickies', Glyph: StickyNote, label: 'Stickies' },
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
            ? 'h-14 min-w-0 flex-col gap-0.5 rounded-xl px-1 pt-1 text-[10px] [&_svg]:size-5'
            : 'h-12 min-w-12 shrink-0 rounded-xl px-3 text-muted-foreground transition-all duration-200 [&_svg]:size-6 md:h-[3.25rem] md:min-w-14 md:[&_svg]:size-[1.65rem] lg:h-14 lg:min-w-0 lg:px-3.5',
          isActive
            ? 'bg-primary text-primary-foreground shadow-md hover:bg-primary/90 hover:text-primary-foreground'
            : 'text-muted-foreground hover:bg-accent/80 hover:text-foreground'
        )}
      >
        <item.Glyph className="shrink-0" />
        <span className={compact ? 'block max-w-full truncate' : 'hidden text-xs font-semibold lg:inline'}>
          {item.label}
        </span>
      </Button>
    );
  };

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-2 top-11 z-40 mx-auto rounded-2xl border border-border/70 bg-card/90 p-1 shadow-xl backdrop-blur-xl md:w-fit"
    >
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
            side="bottom"
            sideOffset={10}
            className="w-[min(19rem,calc(100vw-1rem))] rounded-2xl border-border/70 bg-card/95 p-2 shadow-xl backdrop-blur-xl"
          >
            <div className="grid grid-cols-3 gap-1">
              {navItems.slice(5).map((item) => navButton(item, true))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="hidden items-center gap-1 md:flex">
        {navItems.map((item) => navButton(item))}
      </div>
    </nav>
  );
}
