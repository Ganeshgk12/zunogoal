import React, { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { CheckSquare, Inbox, NotebookPen, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

interface Capture { id: string; text: string; at: string }

export function QuickCapture() {
  const { user, addTask, addNote } = useApp();
  const key = `quick_capture_${user?.id ?? 'guest'}`;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [items, setItems] = useState<Capture[]>([]);
  const itemsRef = useRef<Capture[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    try { itemsRef.current = JSON.parse(localStorage.getItem(key) || '[]'); } catch { itemsRef.current = []; }
    setItems(itemsRef.current);
  }, [key]);
  const save = (next: Capture[]) => { itemsRef.current = next; setItems(next); localStorage.setItem(key, JSON.stringify(next)); };

  const capture = () => {
    const v = text.trim();
    if (!v) return;
    save([{ id: crypto.randomUUID(), text: v, at: new Date().toISOString() }, ...itemsRef.current]);
    setText('');
  };
  const remove = (id: string) => save(itemsRef.current.filter((i) => i.id !== id));
  // An idea leaves the inbox only once it is safely saved somewhere else.
  const move = async (i: Capture, saveElsewhere: () => Promise<boolean>, message: string) => {
    if (busyId) return;
    setBusyId(i.id);
    try {
      if (!(await saveElsewhere())) return;
      remove(i.id);
      toast.success(message);
    } finally {
      setBusyId(null);
    }
  };
  const toTask = (i: Capture) => move(i, async () => Boolean(await addTask({ title: i.text.slice(0, 120), description: i.text.length > 120 ? i.text : undefined, date: format(new Date(), 'yyyy-MM-dd'), completed: false, priority: 'medium' })), "Added to today's tasks");
  const toNote = (i: Capture) => move(i, () => addNote(i.text), 'Saved to Notes');

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        aria-label="Quick capture"
        className="fixed bottom-6 right-4 z-40 h-14 w-14 rounded-full shadow-lg sm:right-6"
        size="icon"
      >
        <Plus className="h-6 w-6" />
        {items.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{items.length}</span>
        )}
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl sm:mx-auto sm:max-w-lg">
          <SheetHeader><SheetTitle className="flex items-center gap-2"><Inbox className="h-5 w-5 text-primary" /> Quick Capture</SheetTitle></SheetHeader>
          <div className="mt-4 space-y-2">
            <Textarea
              autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="What's on your mind?"
              className="min-h-[80px] rounded-xl"
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) capture(); }}
            />
            <Button className="w-full rounded-xl" onClick={capture} disabled={!text.trim()}>Capture</Button>
          </div>
          <div className="mt-5 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Inbox · {items.length}</p>
            {items.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Your inbox is empty.</p>}
            {items.map((i) => (
              <div key={i.id} className="rounded-xl bg-muted/50 p-3">
                <p className="whitespace-pre-wrap break-words text-sm text-foreground">{i.text}</p>
                <div className="mt-2 flex items-center gap-1">
                  <span className="mr-auto text-[11px] text-muted-foreground">{format(new Date(i.at), 'MMM d, h:mm a')}</span>
                  <Button variant="ghost" size="sm" className="h-7 rounded-lg text-xs" disabled={busyId !== null} onClick={() => toTask(i)}><CheckSquare className="mr-1 h-3.5 w-3.5" />Task today</Button>
                  <Button variant="ghost" size="sm" className="h-7 rounded-lg text-xs" disabled={busyId !== null} onClick={() => toNote(i)}><NotebookPen className="mr-1 h-3.5 w-3.5" />Note</Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" disabled={busyId !== null} onClick={() => remove(i.id)} aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
