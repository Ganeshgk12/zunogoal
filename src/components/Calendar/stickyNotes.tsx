import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Pin, PinOff, Plus, StickyNote, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export const STICKY_DRAG_TYPE = 'application/x-sticky-id';

export const STICKY_COLORS: Record<string, string> = {
  yellow: 'hsl(var(--note-gold))',
  pink: 'hsl(var(--note-coral))',
  blue: 'hsl(var(--note-pearl))',
  green: 'hsl(var(--note-teal))',
};

export interface StickyNoteItem {
  id: string;
  content: string;
  color: string;
  pinned_date: string | null;
}

interface StickyValue {
  notes: StickyNoteItem[];
  addNote: (content: string, color: string) => Promise<void>;
  pinNote: (id: string, date: Date | null) => Promise<void>;
  removeNote: (id: string) => Promise<void>;
  notesForDate: (date: Date) => StickyNoteItem[];
}

const Ctx = createContext<StickyValue | null>(null);

export function StickyNotesProvider({ children }: { children: React.ReactNode }) {
  const [notes, setNotes] = useState<StickyNoteItem[]>([]);

  useEffect(() => {
    supabase
      .from('sticky_notes')
      .select('id, content, color, pinned_date')
      .order('created_at', { ascending: false })
      .then(({ data }) => setNotes((data as StickyNoteItem[]) || []));
  }, []);

  const addNote = useCallback(async (content: string, color: string) => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const { data, error } = await supabase
      .from('sticky_notes')
      .insert({ content, color, user_id: auth.user.id })
      .select('id, content, color, pinned_date')
      .single();
    if (error || !data) return void toast.error('Could not save sticky note');
    setNotes((prev) => [data as StickyNoteItem, ...prev]);
  }, []);

  const pinNote = useCallback(async (id: string, date: Date | null) => {
    const pinned_date = date ? format(date, 'yyyy-MM-dd') : null;
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned_date } : n)));
    const { error } = await supabase.from('sticky_notes').update({ pinned_date }).eq('id', id);
    if (error) toast.error('Could not pin sticky note');
    else toast.success(date ? `Pinned to ${format(date, 'MMM d')}` : 'Unpinned');
  }, []);

  const removeNote = useCallback(async (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await supabase.from('sticky_notes').delete().eq('id', id);
  }, []);

  const notesForDate = useCallback(
    (date: Date) => {
      const key = format(date, 'yyyy-MM-dd');
      return notes.filter((n) => n.pinned_date === key);
    },
    [notes]
  );

  const value = useMemo(
    () => ({ notes, addNote, pinNote, removeNote, notesForDate }),
    [notes, addNote, pinNote, removeNote, notesForDate]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStickyNotes() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStickyNotes must be used inside StickyNotesProvider');
  return ctx;
}

/** Small pinned-sticky marker shown on a calendar cell. */
export function StickyPinMarker({ notes, className }: { notes: StickyNoteItem[]; className?: string }) {
  if (!notes.length) return null;
  return (
    <span
      role="img"
      aria-label={`${notes.length} sticky note${notes.length > 1 ? 's' : ''} pinned`}
      title={notes.map((n) => n.content).join('\n')}
      className={cn('pointer-events-auto relative inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] shadow-sm', className)}
      style={{ backgroundColor: STICKY_COLORS[notes[0].color] || STICKY_COLORS.yellow, transform: 'rotate(-6deg)' }}
    >
      <Pin className="absolute -top-1.5 h-2.5 w-2.5 fill-destructive text-destructive" />
    </span>
  );
}

export function StickyNoteCard({ note, draggable }: { note: StickyNoteItem; draggable?: boolean }) {
  const { pinNote, removeNote } = useStickyNotes();
  const [date, setDate] = useState(note.pinned_date || format(new Date(), 'yyyy-MM-dd'));
  return (
    <div
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData(STICKY_DRAG_TYPE, note.id);
        e.dataTransfer.effectAllowed = 'copy';
      }}
      className={cn('sticky-card relative w-40 shrink-0 rounded-lg p-3 pt-4 shadow-md', draggable && 'cursor-grab active:cursor-grabbing')}
      style={{ backgroundColor: STICKY_COLORS[note.color] || STICKY_COLORS.yellow }}
    >
      {note.pinned_date && <Pin className="absolute left-1/2 top-0.5 h-3.5 w-3.5 -translate-x-1/2 fill-destructive text-destructive" />}
      <p className="line-clamp-4 min-h-[3rem] whitespace-pre-wrap break-words text-xs font-medium">{note.content}</p>
      <div className="mt-2 flex items-center justify-between gap-1 text-[10px] opacity-80">
        <span className="truncate">{note.pinned_date ? format(new Date(`${note.pinned_date}T00:00:00`), 'MMM d') : 'Not pinned'}</span>
        <span className="flex gap-0.5">
          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Pin to a day" className="h-6 w-6 rounded-md text-inherit hover:bg-foreground/10 hover:text-inherit">
                <Pin className="h-3.5 w-3.5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 space-y-2 p-3">
              <p className="text-xs font-medium">Pin to day</p>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <Button size="sm" className="w-full" onClick={() => date && pinNote(note.id, new Date(`${date}T00:00:00`))}>
                Pin note
              </Button>
            </PopoverContent>
          </Popover>
          {note.pinned_date && (
            <Button type="button" variant="ghost" size="icon" aria-label="Unpin" className="h-6 w-6 rounded-md text-inherit hover:bg-foreground/10 hover:text-inherit" onClick={() => pinNote(note.id, null)}>
              <PinOff className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button type="button" variant="ghost" size="icon" aria-label="Delete sticky note" className="h-6 w-6 rounded-md text-inherit hover:bg-foreground/10 hover:text-inherit" onClick={() => removeNote(note.id)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </span>
      </div>
    </div>
  );
}

export function StickyNotesBoard() {
  const { notes, addNote } = useStickyNotes();
  const [text, setText] = useState('');
  const [color, setColor] = useState('yellow');

  const submit = async () => {
    if (!text.trim()) return;
    await addNote(text.trim(), color);
    setText('');
  };

  return (
    <section className="sticky-shelf mb-4 space-y-3 overflow-hidden rounded-2xl border border-border p-3 sm:p-4 animate-fade-in">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ios-yellow/15 text-ios-yellow"><StickyNote className="h-3.5 w-3.5" /></span>
        <h3 className="font-display text-lg text-foreground">Sticky notes</h3>
        <span className="hidden text-[11px] text-muted-foreground md:inline">· drag a note onto a day, or use the pin button</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={text}
          maxLength={200}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Write a sticky note…"
          className="min-w-0 flex-1"
        />
        <div className="flex gap-1">
          {Object.entries(STICKY_COLORS).map(([key, hex]) => (
            <Button
              key={key}
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`${key} note`}
              onClick={() => setColor(key)}
              className={cn('h-7 w-7 rounded-md border-2 p-0', color === key ? 'border-foreground' : 'border-transparent')}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
        <Button size="icon" onClick={submit} aria-label="Add sticky note">
          <Plus />
        </Button>
      </div>
      {notes.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-1 pt-2">
          {notes.map((n) => (
            <StickyNoteCard key={n.id} note={n} draggable />
          ))}
        </div>
      )}
    </section>
  );
}
