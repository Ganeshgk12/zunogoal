import React, { useState } from 'react';
import { Ellipsis, LayoutTemplate, StickyNote, ClipboardCheck } from 'lucide-react';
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
  { id: 'review', Glyph: ClipboardCheck, label: 'Review' },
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
        title={item.label}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          compact
            ? 'liquid-glass-item h-14 min-w-0 flex-col gap-0.5 rounded-full px-1 pt-1 text-[10px] [&_svg]:size-5'
            : 'liquid-glass-item h-14 min-w-0 flex-1 flex-col gap-1 rounded-full px-1 text-[10px] [&_svg]:size-5',
          isActive
            ? 'liquid-glass-selected text-foreground'
            : 'text-foreground/70'
        )}
      >
        <item.Glyph className="shrink-0" />
        <span className="block max-w-full truncate font-medium">
          {item.label}
        </span>
      </Button>
    );
  };

  return (
    <nav
      aria-label="Main navigation"
      className="liquid-glass-nav fixed inset-x-2 top-11 z-40 mx-auto max-w-[56rem] rounded-full p-1"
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
              className={cn('liquid-glass-item h-14 min-w-0 flex-col gap-0.5 rounded-full px-1 pt-1 text-[10px] text-foreground/70 [&_svg]:size-5', navItems.slice(5).some(item => item.id === currentView) && 'liquid-glass-selected text-foreground')}
            >
              <Ellipsis className="size-6" />
              <span>More</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            side="bottom"
            sideOffset={10}
            className="liquid-glass-nav w-[min(19rem,calc(100vw-1rem))] rounded-3xl p-2"
          >
            <div className="grid grid-cols-3 gap-1">
              {navItems.slice(5).map((item) => navButton(item, true))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="hidden items-center gap-0.5 md:flex">
        {navItems.map((item) => navButton(item))}
      </div>
    </nav>
  );
}
