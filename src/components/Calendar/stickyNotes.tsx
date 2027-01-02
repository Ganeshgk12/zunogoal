import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Pin, PinOff, Plus, StickyNote, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import pushPin from '@/assets/push-pin.webp';

export const STICKY_DRAG_TYPE = 'application/x-sticky-id';

export const STICKY_COLORS: Record<string, string> = {
  yellow: '#FFE58A',
  pink: '#FFC2D1',
  blue: '#BFE0FF',
  green: '#C8F0C2',
};

export interface StickyNoteItem {
  id: string;
  content: string;
  color: string;
  pinned_date: string | null;
  created_at?: string;
}

interface StickyValue {
  notes: StickyNoteItem[];
  addNote: (content: string, color: string) => Promise<boolean>;
  pinNote: (id: string, date: Date | null) => Promise<void>;
  removeNote: (id: string) => Promise<void>;
  updateNote: (id: string, content: string, color: string) => Promise<boolean>;
  notesForDate: (date: Date) => StickyNoteItem[];
}

const Ctx = createContext<StickyValue | null>(null);

export function StickyNotesProvider({ children }: { children: React.ReactNode }) {
  const [notes, setNotes] = useState<StickyNoteItem[]>([]);

  useEffect(() => {
    supabase
      .from('sticky_notes')
      .select('id, content, color, pinned_date, created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error('Could not load sticky notes');
        setNotes((data as StickyNoteItem[]) || []);
      });
  }, []);

  const addNote = useCallback(async (content: string, color: string) => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      toast.error('Could not save sticky note');
      return false;
    }
    const { data, error } = await supabase
      .from('sticky_notes')
      .insert({ content, color, user_id: auth.user.id })
      .select('id, content, color, pinned_date, created_at')
      .single();
    if (error || !data) {
      toast.error('Could not save sticky note');
      return false;
    }
    setNotes((prev) => [data as StickyNoteItem, ...prev]);
    return true;
  }, []);

  const pinNote = useCallback(async (id: string, date: Date | null) => {
    const pinned_date = date ? format(date, 'yyyy-MM-dd') : null;
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned_date } : n)));
    const { error } = await supabase.from('sticky_notes').update({ pinned_date }).eq('id', id);
    if (error) toast.error('Could not pin sticky note');
    else toast.success(date ? `Pinned to ${format(date, 'MMM d')}` : 'Unpinned');
  }, []);

  const removeNote = useCallback(async (id: string) => {
    const { error } = await supabase.from('sticky_notes').delete().eq('id', id);
    if (error) return void toast.error('Could not delete sticky note');
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const updateNote = useCallback(async (id: string, content: string, color: string) => {
    const { error } = await supabase.from('sticky_notes').update({ content, color }).eq('id', id);
    if (error) {
      toast.error('Could not update sticky note');
      return false;
    }
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, content, color } : n)));
    toast.success('Sticky note updated');
    return true;
  }, []);

  const notesForDate = useCallback(
    (date: Date) => {
      const key = format(date, 'yyyy-MM-dd');
      return notes.filter((n) => n.pinned_date === key);
    },
    [notes]
  );

  const value = useMemo(
    () => ({ notes, addNote, pinNote, removeNote, updateNote, notesForDate }),
    [notes, addNote, pinNote, removeNote, updateNote, notesForDate]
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
      className={cn('pointer-events-auto relative inline-flex h-6 w-6 shrink-0 items-end justify-center', className)}
    >
      <span
        className="absolute bottom-0 h-4 w-4 rounded-[3px] shadow-sm"
        style={{ backgroundColor: STICKY_COLORS[notes[0].color] || STICKY_COLORS.yellow, transform: 'rotate(-6deg)' }}
      />
      <img src={pushPin} alt="" width={512} height={512} className="relative h-7 w-7 -translate-y-1.5 object-contain drop-shadow" />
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
      className={cn('relative mt-2 w-40 shrink-0 rounded-md p-3 pt-4 shadow-md', draggable && 'cursor-grab active:cursor-grabbing')}
      style={{
        backgroundColor: STICKY_COLORS[note.color] || STICKY_COLORS.yellow,
        backgroundImage: 'linear-gradient(160deg, rgba(255,255,255,0.5), rgba(0,0,0,0.07))',
        color: '#1D1D1F',
      }}
    >
      {note.pinned_date && (
        <img
          src={pushPin}
          alt=""
          width={512}
          height={512}
          className="absolute -top-4 left-1/2 h-10 w-10 -translate-x-1/2 object-contain drop-shadow-md"
        />
      )}
      <p className="line-clamp-4 min-h-[3rem] whitespace-pre-wrap break-words text-xs font-medium">{note.content}</p>
      <div className="mt-2 flex items-center justify-between gap-1 text-[10px] opacity-80">
        <span className="truncate">{note.pinned_date ? format(new Date(`${note.pinned_date}T00:00:00`), 'MMM d') : 'Not pinned'}</span>
        <span className="flex gap-0.5">
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" aria-label="Pin to a day" className="rounded p-1 hover:bg-black/10">
                <Pin className="h-3.5 w-3.5" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-56 space-y-2 p-3">
              <p className="text-xs font-medium">Pin to day</p>
              <Input aria-label="Date for this note" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <Button size="sm" className="w-full" onClick={() => date && pinNote(note.id, new Date(`${date}T00:00:00`))}>
                Pin note
              </Button>
            </PopoverContent>
          </Popover>
          {note.pinned_date && (
            <button type="button" aria-label="Unpin" className="rounded p-1 hover:bg-black/10" onClick={() => pinNote(note.id, null)}>
              <PinOff className="h-3.5 w-3.5" />
            </button>
          )}
          <button type="button" aria-label="Delete sticky note" className="rounded p-1 hover:bg-black/10" onClick={() => removeNote(note.id)}>
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </span>
      </div>
    </div>
  );
}

/** Popup with a sticky-note-shaped editor, used for creating and editing. */
export function StickyEditorDialog({
  open,
  onOpenChange,
  note,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  note?: StickyNoteItem | null;
}) {
  const { addNote, updateNote } = useStickyNotes();
  const [text, setText] = useState('');
  const [color, setColor] = useState('yellow');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setText(note?.content ?? '');
      setColor(note?.color ?? 'yellow');
    }
  }, [open, note]);

  const save = async () => {
    const value = text.trim();
    if (!value || saving) return;
    setSaving(true);
    try {
      // Stay open when saving fails, so the text is not lost.
      const saved = note ? await updateNote(note.id, value, color) : await addNote(value, color);
      if (saved) onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{note ? 'Edit sticky note' : 'New sticky note'}</DialogTitle>
        </DialogHeader>
        <div
          className="relative mx-auto mt-4 aspect-square w-full max-w-[260px] rounded-sm p-5 pt-8 shadow-lg"
          style={{
            backgroundColor: STICKY_COLORS[color] || STICKY_COLORS.yellow,
            backgroundImage: 'linear-gradient(160deg, rgba(255,255,255,0.5), rgba(0,0,0,0.07))',
            color: '#1D1D1F',
            transform: 'rotate(-1.5deg)',
          }}
        >
          <img src={pushPin} alt="" width={512} height={512} className="absolute -top-7 left-1/2 h-14 w-14 -translate-x-1/2 object-contain drop-shadow-lg" />
          <textarea
            autoFocus
            value={text}
            maxLength={200}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write your note…"
            className="h-full w-full resize-none bg-transparent text-sm font-medium outline-none placeholder:text-black/40"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {Object.entries(STICKY_COLORS).map(([key, hex]) => (
              <button
                key={key}
                type="button"
                aria-label={`${key} note`}
                onClick={() => setColor(key)}
                className={cn('h-7 w-7 rounded-md border-2', color === key ? 'border-foreground' : 'border-transparent')}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <span className="text-[11px] text-muted-foreground">{text.length}/200</span>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={!text.trim() || saving}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function StickyNotesBoard() {
  const { notes } = useStickyNotes();
  const [open, setOpen] = useState(false);

  return (
    <section className="ios-card mb-4 space-y-3 p-3 sm:p-4 animate-fade-in">
      <div className="flex items-center gap-2">
        <StickyNote className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Sticky notes</h3>
        <span className="hidden text-[11px] text-muted-foreground md:inline">· drag a note onto a day, or use the pin button</span>
        <Button size="sm" className="ml-auto gap-1" onClick={() => setOpen(true)} aria-label="Add sticky note">
          <Plus className="h-4 w-4" /> New
        </Button>
      </div>
      {notes.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-1 pt-2">
          {notes.map((n) => (
            <StickyNoteCard key={n.id} note={n} draggable />
          ))}
        </div>
      )}
      <StickyEditorDialog open={open} onOpenChange={setOpen} />
    </section>
  );
}
