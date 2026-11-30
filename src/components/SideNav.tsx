import React, { useState } from 'react';
import { Ellipsis, LayoutTemplate, StickyNote, ClipboardCheck, CalendarDays, ListOrdered, ListTodo, CircleCheck, Map, Timer, NotebookPen, Quote, ChartNoAxesCombined, Settings } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { ViewType } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface NavItem {
  id: ViewType;
  Glyph: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
}

const navItems: NavItem[] = [
  { id: 'calendar', Glyph: CalendarDays, label: 'Calendar' },
  { id: 'timeline', Glyph: ListOrdered, label: 'Timeline' },
  { id: 'tasks', Glyph: ListTodo, label: 'Tasks' },
  { id: 'habits', Glyph: CircleCheck, label: 'Habits' },
  { id: 'templates', Glyph: LayoutTemplate, label: 'Plans' },
  { id: 'map', Glyph: Map, label: 'Map' },
  { id: 'focus', Glyph: Timer, label: 'Focus' },
  { id: 'notes', Glyph: NotebookPen, label: 'Notes' },
  { id: 'stickies', Glyph: StickyNote, label: 'Stickies' },
  { id: 'quotes', Glyph: Quote, label: 'Quotes' },
  { id: 'review', Glyph: ClipboardCheck, label: 'Review' },
  { id: 'stats', Glyph: ChartNoAxesCombined, label: 'Stats' },
  { id: 'settings', Glyph: Settings, label: 'Settings' },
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
            ? 'premium-nav-item h-12 min-w-0 flex-col gap-1 rounded-lg px-1 py-0 text-[11px] leading-[14px] [&_svg]:size-[19px]'
            : 'premium-nav-item h-12 min-w-0 flex-1 flex-col gap-1 rounded-lg px-1 py-0 text-[11px] leading-[14px] [&_svg]:size-[19px]',
          isActive
            ? 'premium-nav-selected bg-foreground text-background hover:bg-foreground hover:text-background'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <item.Glyph className="shrink-0" />
        <span className="block max-w-full shrink-0 truncate font-medium">
          {item.label}
        </span>
      </Button>
    );
  };

  return (
    <nav
      aria-label="Main navigation"
      className="premium-nav fixed inset-x-3 top-11 z-40 mx-auto max-w-[60rem] rounded-xl p-1.5"
    >
      <div className="grid grid-cols-6 gap-1 lg:hidden">
        {navItems.slice(0, 5).map((item) => navButton(item, true))}
        <Popover open={moreOpen} onOpenChange={setMoreOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              aria-label="Show more navigation options"
              aria-expanded={moreOpen}
              title="More destinations"
              aria-current={navItems.slice(5).some(item => item.id === currentView) ? 'page' : undefined}
              className={cn('premium-nav-item h-12 min-w-0 flex-col gap-1 rounded-lg px-1 py-0 text-[11px] leading-[14px] text-muted-foreground [&_svg]:size-[19px]', navItems.slice(5).some(item => item.id === currentView) && 'premium-nav-selected bg-foreground text-background hover:bg-foreground hover:text-background')}
            >
              <Ellipsis className="size-6" />
              <span className="block max-w-full shrink-0 truncate font-medium">{navItems.slice(5).find(item => item.id === currentView)?.label ?? 'More'}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            side="bottom"
            sideOffset={10}
            className="premium-nav-menu w-[min(21rem,calc(100vw-1.5rem))] rounded-xl p-3"
          >
            <div className="grid grid-cols-3 gap-2">
              {navItems.slice(5).map((item) => navButton(item, true))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="hidden items-center gap-1 lg:flex">
        {navItems.map((item) => navButton(item))}
      </div>
    </nav>
  );
}
