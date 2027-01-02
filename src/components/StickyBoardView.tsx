import React, { useMemo, useState } from 'react';
import { addWeeks, endOfWeek, format, isWithinInterval, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, Pencil, StickyNote, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StickyNotesProvider, useStickyNotes, STICKY_COLORS, StickyEditorDialog, type StickyNoteItem } from '@/components/Calendar/stickyNotes';
import pushPin from '@/assets/push-pin.webp';

const TILTS = [-3, 2, -1.5, 3, -2.5, 1.5];

function Board() {
  const { notes, removeNote } = useStickyNotes();
  const [editing, setEditing] = useState<StickyNoteItem | null>(null);
  const [offset, setOffset] = useState(0);
  const start = startOfWeek(addWeeks(new Date(), offset), { weekStartsOn: 1 });
  const end = endOfWeek(start, { weekStartsOn: 1 });

  const weekNotes = useMemo(
    () =>
      notes.filter((n) => n.created_at && isWithinInterval(new Date(n.created_at), { start, end })),
    [notes, start.getTime()]
  );

  return (
    <div className="w-full space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <StickyNote className="h-6 w-6 text-primary" /> Sticky Board
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Previous week" onClick={() => setOffset((o) => o - 1)}>
            <ChevronLeft />
          </Button>
          <div className="min-w-[11rem] text-center">
            <p className="text-sm font-semibold text-foreground">
              {format(start, 'MMM d')} – {format(end, 'MMM d, yyyy')}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {offset === 0 ? 'This week' : offset === -1 ? 'Last week' : `${Math.abs(offset)} weeks ${offset < 0 ? 'ago' : 'ahead'}`}
            </p>
          </div>
          <Button variant="outline" size="icon" aria-label="Next week" onClick={() => setOffset((o) => o + 1)}>
            <ChevronRight />
          </Button>
          {offset !== 0 && (
            <Button variant="ghost" size="sm" onClick={() => setOffset(0)}>Today</Button>
          )}
        </div>
      </div>

      <div
        className="relative min-h-[60vh] rounded-3xl border-[10px] border-secondary bg-muted p-6 shadow-inner sm:p-8"
        style={{
          backgroundImage:
            'radial-gradient(hsl(var(--foreground) / 0.08) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      >
        {weekNotes.length === 0 ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <StickyNote className="h-10 w-10 opacity-40" />
            <p className="text-sm">No sticky notes created this week.</p>
            <p className="text-xs">Add them from the Calendar screen.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {weekNotes.map((n, i) => (
              <div
                key={n.id}
                className="group relative mt-5 aspect-square rounded-sm p-4 pt-7 shadow-lg transition-transform hover:z-10 hover:scale-105"
                style={{
                  backgroundColor: STICKY_COLORS[n.color] || STICKY_COLORS.yellow,
                  backgroundImage: 'linear-gradient(160deg, rgba(255,255,255,0.5), rgba(0,0,0,0.07))',
                  color: '#1D1D1F',
                  transform: `rotate(${TILTS[i % TILTS.length]}deg)`,
                }}
              >
                {/* real push pin */}
                <img
                  src={pushPin}
                  alt=""
                  width={512}
                  height={512}
                  className="absolute -top-7 left-1/2 h-14 w-14 -translate-x-1/2 object-contain drop-shadow-lg"
                />
                <p className="line-clamp-6 whitespace-pre-wrap break-words text-sm font-medium">{n.content}</p>
                <div className="absolute inset-x-3 bottom-2 flex items-center justify-between text-[10px] opacity-70">
                  <span>{format(new Date(n.created_at!), 'EEE, MMM d')}</span>
                  {n.pinned_date && <span>📌 {format(new Date(`${n.pinned_date}T00:00:00`), 'MMM d')}</span>}
                </div>
                <div className="absolute right-1.5 top-1 flex gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <button
                    type="button"
                    aria-label="Edit sticky note"
                    onClick={() => setEditing(n)}
                    className="rounded p-1 hover:bg-black/10"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete sticky note"
                    onClick={() => removeNote(n.id)}
                    className="rounded p-1 hover:bg-black/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <StickyEditorDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} note={editing} />
    </div>
  );
}

export function StickyBoardView() {
  return (
    <StickyNotesProvider>
      <Board />
    </StickyNotesProvider>
  );
}
