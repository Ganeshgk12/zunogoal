import React, { useMemo, useRef, useState } from 'react';
import { format, isAfter, subDays } from 'date-fns';
import {
  ArrowDownAZ,
  Check,
  Clock3,
  Folder,
  LayoutGrid,
  ListFilter,
  Pin,
  PinOff,
  Plus,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import type { NoteColor } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from './ConfirmDialog';

type NoteFilter = 'all' | 'pinned' | 'recent' | 'older';
type NoteSort = 'updated' | 'created' | 'alphabetical';

const NOTE_COLORS: Array<{ id: NoteColor; label: string; card: string; swatch: string }> = [
  { id: 'lavender', label: 'Lavender', card: 'bg-notes-lavender', swatch: 'bg-notes-lavender' },
  { id: 'rose', label: 'Rose', card: 'bg-notes-rose', swatch: 'bg-notes-rose' },
  { id: 'peach', label: 'Peach', card: 'bg-notes-peach', swatch: 'bg-notes-peach' },
  { id: 'amber', label: 'Amber', card: 'bg-notes-amber', swatch: 'bg-notes-amber' },
  { id: 'sky', label: 'Sky', card: 'bg-notes-sky', swatch: 'bg-notes-sky' },
  { id: 'blue', label: 'Blue', card: 'bg-notes-blue', swatch: 'bg-notes-blue' },
  { id: 'slate', label: 'Slate', card: 'bg-notes-slate', swatch: 'bg-notes-slate' },
  { id: 'graphite', label: 'Graphite', card: 'bg-notes-graphite text-notes-canvas', swatch: 'bg-notes-graphite' },
];

function noteColorClasses(color: NoteColor) {
  return NOTE_COLORS.find((item) => item.id === color)?.card || 'bg-notes-lavender';
}

function ColorPalette({ value, onChange, compact = false }: { value: NoteColor; onChange: (color: NoteColor) => void; compact?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Note color">
      {NOTE_COLORS.map((color) => (
        <Button
          key={color.id}
          type="button"
          variant="ghost"
          size="icon"
          role="radio"
          aria-checked={value === color.id}
          aria-label={color.label}
          title={color.label}
          onClick={() => onChange(color.id)}
          className={cn(
            'rounded-full border border-notes-ink/15 p-0 hover:scale-105 hover:bg-transparent',
            compact ? 'h-7 w-7' : 'h-8 w-8',
            color.swatch,
            value === color.id && 'ring-2 ring-foreground ring-offset-2 ring-offset-card'
          )}
        >
          {value === color.id && <Check className={cn('h-3.5 w-3.5 text-notes-ink', color.id === 'graphite' && 'text-notes-canvas')} />}
        </Button>
      ))}
    </div>
  );
}

const FILTERS: Array<{ id: NoteFilter; label: string; icon: typeof Folder }> = [
  { id: 'all', label: 'All notes', icon: LayoutGrid },
  { id: 'pinned', label: 'Pinned', icon: Pin },
  { id: 'recent', label: 'Last 7 days', icon: Clock3 },
  { id: 'older', label: 'Earlier', icon: Folder },
];

function noteTitle(content: string) {
  const firstLine = content.split('\n').find((line) => line.trim())?.trim() || 'Untitled note';
  return firstLine.length > 46 ? `${firstLine.slice(0, 46)}…` : firstLine;
}

function noteBody(content: string) {
  const lines = content.split('\n');
  if (lines.length > 1) return lines.slice(1).join('\n').trim();
  return content;
}

export function NotesView() {
  const { notes, user, addNote, updateNote, deleteNote, toggleNotePin } = useApp();
  const [newNote, setNewNote] = useState('');
  const [newNoteColor, setNewNoteColor] = useState<NoteColor>('lavender');
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editColor, setEditColor] = useState<NoteColor>('lavender');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<NoteFilter>('all');
  const [sort, setSort] = useState<NoteSort>('updated');
  const composerRef = useRef<HTMLTextAreaElement>(null);

  const userNotes = useMemo(() => notes.filter((note) => note.userId === user?.id), [notes, user?.id]);
  const recentBoundary = useMemo(() => subDays(new Date(), 7), []);

  const counts = useMemo(() => ({
    all: userNotes.length,
    pinned: userNotes.filter((note) => note.pinned).length,
    recent: userNotes.filter((note) => isAfter(new Date(note.updatedAt), recentBoundary)).length,
    older: userNotes.filter((note) => !isAfter(new Date(note.updatedAt), recentBoundary)).length,
  }), [recentBoundary, userNotes]);

  const visibleNotes = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return userNotes
      .filter((note) => {
        if (needle && !note.content.toLocaleLowerCase().includes(needle)) return false;
        if (filter === 'pinned') return note.pinned;
        if (filter === 'recent') return isAfter(new Date(note.updatedAt), recentBoundary);
        if (filter === 'older') return !isAfter(new Date(note.updatedAt), recentBoundary);
        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (sort === 'alphabetical') return noteTitle(a.content).localeCompare(noteTitle(b.content));
        const aTime = new Date(sort === 'created' ? a.createdAt : a.updatedAt).getTime();
        const bTime = new Date(sort === 'created' ? b.createdAt : b.updatedAt).getTime();
        return bTime - aTime;
      });
  }, [filter, query, recentBoundary, sort, userNotes]);

  const openComposer = () => {
    setComposerOpen(true);
    window.setTimeout(() => composerRef.current?.focus(), 50);
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    if (!(await addNote(newNote.trim(), newNoteColor))) return;
    setNewNote('');
    setComposerOpen(false);
  };

  const startEdit = (id: string, content: string, color: NoteColor) => {
    setEditingId(id);
    setEditContent(content);
    setEditColor(color);
  };

  const saveEdit = () => {
    if (editingId && editContent.trim()) updateNote(editingId, { content: editContent.trim(), color: editColor });
    setEditingId(null);
    setEditContent('');
  };

  const activeFilterLabel = FILTERS.find((item) => item.id === filter)?.label || 'All notes';

  return (
    <div className="notes-workspace min-w-0 animate-fade-in overflow-hidden rounded-lg border border-border bg-notes-canvas text-notes-ink shadow-ios">
      <header className="flex min-w-0 flex-col gap-4 border-b border-border bg-card/75 px-3 py-4 backdrop-blur-md sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-ios-orange" /> Personal workspace
          </div>
          <h1 className="font-['Sora'] text-2xl font-bold text-foreground sm:text-3xl">My Notes</h1>
          <p className="mt-1 text-sm text-muted-foreground">{userNotes.length} note{userNotes.length === 1 ? '' : 's'} in your collection</p>
        </div>
        <div className="flex min-w-0 w-full flex-col gap-2 sm:flex-row lg:max-w-xl">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search every note"
              className="h-11 w-full rounded-md border border-border bg-background/90 pl-10 pr-10 text-sm text-foreground outline-none transition focus:border-foreground/30 focus:ring-2 focus:ring-ring/20"
            />
            {query && (
              <Button variant="ghost" size="icon" className="absolute right-0.5 top-0.5 h-10 w-10" onClick={() => setQuery('')} aria-label="Clear search">
                <X />
              </Button>
            )}
          </label>
          <Button className="h-11 w-full shrink-0 bg-notes-ink text-notes-canvas hover:bg-notes-ink/85 sm:w-auto" onClick={openComposer}>
            <Plus /> New note
          </Button>
        </div>
      </header>

      <div className="grid min-w-0 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-border bg-card/55 p-2 sm:p-3 lg:min-h-[620px] lg:border-b-0 lg:border-r lg:p-4">
          <div className="mb-2 hidden px-3 pt-2 text-[11px] font-bold uppercase text-muted-foreground lg:block">Smart folders</div>
          <nav className="flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible" aria-label="Note filters">
            {FILTERS.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant="ghost"
                onClick={() => setFilter(id)}
                className={cn(
                  'h-10 shrink-0 justify-start gap-2 px-3 font-medium lg:w-full',
                  filter === id ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'text-muted-foreground'
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                <span className="ml-auto hidden min-w-5 text-right text-xs opacity-70 lg:inline">{counts[id]}</span>
              </Button>
            ))}
          </nav>
          <div className="mt-8 hidden border-t border-border pt-5 lg:block">
            <div className="flex flex-wrap gap-1.5 px-3" aria-hidden="true">
              {NOTE_COLORS.map((color) => <span key={color.id} className={cn('h-2.5 w-2.5 rounded-full', color.swatch)} />)}
            </div>
            <p className="mt-3 px-3 text-xs leading-5 text-muted-foreground">Pin important ideas so they always stay at the top.</p>
          </div>
        </aside>

        <main className="min-w-0 p-3 sm:p-6 lg:p-8">
          {composerOpen && (
            <section className="mb-6 border border-foreground/15 bg-card p-4 shadow-ios sm:p-5" aria-label="Create note">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="font-['Sora'] text-sm font-bold text-foreground">Capture a thought</h2>
                  <p className="text-xs text-muted-foreground">Use the first line as your note title.</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setComposerOpen(false)} aria-label="Close new note"><X /></Button>
              </div>
              <textarea
                ref={composerRef}
                value={newNote}
                onChange={(event) => setNewNote(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') handleAddNote();
                }}
                placeholder={'Note title\nStart writing…'}
                rows={5}
                className="w-full resize-none rounded-md border border-border bg-background px-4 py-3 text-sm leading-6 text-foreground outline-none transition placeholder:text-muted-foreground focus:border-foreground/30 focus:ring-2 focus:ring-ring/20"
              />
              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Choose a color</p>
                  <ColorPalette value={newNoteColor} onChange={setNewNoteColor} />
                </div>
                <Button onClick={handleAddNote} disabled={!newNote.trim()} className="w-full bg-notes-ink text-notes-canvas hover:bg-notes-ink/85 sm:w-auto">
                  <Check /> Save note
                </Button>
              </div>
            </section>
          )}

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-['Sora'] text-lg font-bold text-foreground">{activeFilterLabel}</h2>
              <p className="text-xs text-muted-foreground">{visibleNotes.length} result{visibleNotes.length === 1 ? '' : 's'}</p>
            </div>
            <div className="relative">
              <ListFilter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as NoteSort)}
                aria-label="Sort notes"
                className="h-10 appearance-none rounded-md border border-border bg-card pl-9 pr-9 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              >
                <option value="updated">Recently updated</option>
                <option value="created">Recently created</option>
                <option value="alphabetical">Alphabetical</option>
              </select>
              <ArrowDownAZ className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          {visibleNotes.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center border border-dashed border-border bg-card/45 px-6 text-center">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground"><StickyNote className="h-5 w-5" /></span>
              <h3 className="font-['Sora'] text-base font-bold text-foreground">{query ? 'No matching notes' : 'This folder is empty'}</h3>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">{query ? 'Try a different word or clear your search.' : 'Capture your first thought and it will appear here.'}</p>
              {!query && <Button className="mt-5" onClick={openComposer}><Plus /> New note</Button>}
            </div>
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
              {visibleNotes.map((note) => (
                <article
                  key={note.id}
                  className={cn(
                    'group relative flex min-h-56 min-w-0 flex-col overflow-hidden rounded-2xl border border-notes-ink/10 p-4 text-notes-ink shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-ios-lg sm:min-h-64 sm:p-5',
                    noteColorClasses(note.color)
                  )}
                >
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase opacity-65">
                      <Clock3 className="h-3.5 w-3.5" /> {format(new Date(note.updatedAt), 'MMM d, yyyy')}
                    </div>
                    {note.pinned && <Pin className="h-4 w-4 fill-current" aria-label="Pinned note" />}
                  </div>

                  {editingId === note.id ? (
                    <div className="flex flex-1 flex-col">
                      <textarea aria-label="Note text"
                        value={editContent}
                        onChange={(event) => setEditContent(event.target.value)}
                        rows={7}
                        autoFocus
                        className="min-h-36 w-full flex-1 resize-none rounded-md border border-notes-ink/20 bg-card/55 px-3 py-2 text-sm leading-6 text-notes-ink outline-none focus:ring-2 focus:ring-notes-ink/20"
                      />
                       <div className="mt-3">
                         <p className="mb-2 text-[11px] font-semibold uppercase opacity-60">Color</p>
                         <ColorPalette value={editColor} onChange={setEditColor} compact />
                       </div>
                      <div className="mt-3 flex gap-2">
                        <Button variant="outline" className="flex-1 border-notes-ink/20 bg-card/40 text-notes-ink hover:bg-card/65" onClick={() => setEditingId(null)}>Cancel</Button>
                        <Button className="flex-1 bg-notes-ink text-notes-canvas hover:bg-notes-ink/85" onClick={saveEdit}>Save</Button>
                      </div>
                    </div>
                  ) : (
                    <Button type="button" variant="ghost" onClick={() => startEdit(note.id, note.content, note.color)} className="h-auto min-w-0 flex-1 flex-col items-stretch justify-start whitespace-normal p-0 text-left text-inherit hover:bg-transparent hover:text-inherit" aria-label={`Edit ${noteTitle(note.content)}`}>
                      <h3 className="font-['Sora'] text-lg font-bold leading-snug">{noteTitle(note.content)}</h3>
                      <p className="mt-3 line-clamp-5 break-words whitespace-pre-wrap text-sm leading-6 opacity-75">{noteBody(note.content)}</p>
                    </Button>
                  )}

                  {editingId !== note.id && (
                    <div className="mt-6 flex items-end justify-between gap-3 border-t border-notes-ink/10 pt-3">
                      <span className="text-[11px] font-medium opacity-60">{note.content.trim().split(/\s+/).filter(Boolean).length} words</span>
                      <div className="flex gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-notes-ink hover:bg-card/50 hover:text-notes-ink" onClick={() => toggleNotePin(note.id)} aria-label={note.pinned ? 'Unpin note' : 'Pin note'} title={note.pinned ? 'Unpin note' : 'Pin note'}>
                          {note.pinned ? <PinOff /> : <Pin />}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-notes-ink hover:bg-card/50 hover:text-notes-ink" onClick={() => setDeleteConfirm(note.id)} aria-label="Delete note" title="Delete note">
                          <Trash2 />
                        </Button>
                      </div>
                    </div>
                  )}
                </article>
              ))}

              <Button
                type="button"
                variant="ghost"
                onClick={openComposer}
                className="flex h-auto min-h-44 flex-col items-center justify-center gap-3 whitespace-normal rounded-2xl border border-dashed border-foreground/25 bg-card/30 p-5 text-muted-foreground transition hover:border-foreground/45 hover:bg-card/60 hover:text-foreground sm:min-h-64"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card"><Plus className="h-5 w-5" /></span>
                <span className="font-['Sora'] text-sm font-bold">New note</span>
              </Button>
            </div>
          )}
        </main>
      </div>

      {deleteConfirm && (
        <ConfirmDialog
          title="Delete note"
          message="This note will be permanently removed."
          confirmLabel="Delete"
          onConfirm={() => {
            deleteNote(deleteConfirm);
            setDeleteConfirm(null);
          }}
          onCancel={() => setDeleteConfirm(null)}
          destructive
        />
      )}
    </div>
  );
}