import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format } from 'date-fns';
import { Plus, Pin, PinOff, Trash2, StickyNote } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from './ConfirmDialog';

export function NotesView() {
  const { notes, user, addNote, updateNote, deleteNote, toggleNotePin } = useApp();
  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const userNotes = notes
    .filter(n => n.userId === user?.id)
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  const handleAddNote = () => {
    if (newNote.trim()) {
      addNote(newNote.trim());
      setNewNote('');
    }
  };

  const handleStartEdit = (note: { id: string; content: string }) => {
    setEditingId(note.id);
    setEditContent(note.content);
  };

  const handleSaveEdit = () => {
    if (editingId && editContent.trim()) {
      updateNote(editingId, editContent.trim());
    }
    setEditingId(null);
    setEditContent('');
  };

  const handleDelete = (id: string) => {
    deleteNote(id);
    setDeleteConfirm(null);
  };

  const NOTE_COLORS = [
    'bg-ios-yellow/20',
    'bg-ios-pink/20',
    'bg-ios-blue/20',
    'bg-ios-green/20',
    'bg-ios-purple/20',
    'bg-ios-orange/20',
  ];

  return (
    <div className="animate-fade-in">
      <div className="ios-card p-4 sm:p-6 mb-6 max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold text-foreground mb-4">Quick Notes</h2>
        
        {/* Add note form */}
        <div className="flex gap-2">
          <textarea
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Write a quick note..."
            rows={3}
            className="flex-1 px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground resize-none"
          />
        </div>
        <button
          onClick={handleAddNote}
          disabled={!newNote.trim()}
          className="mt-3 w-full py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Note
        </button>
      </div>

      {/* Notes grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto">
        {userNotes.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <StickyNote className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No notes yet. Start writing!</p>
          </div>
        ) : (
          userNotes.map((note, index) => (
            <div
              key={note.id}
              className={cn(
                'ios-card p-4 group transition-all hover:shadow-ios-lg',
                NOTE_COLORS[index % NOTE_COLORS.length],
                note.pinned && 'ring-2 ring-ios-yellow'
              )}
            >
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs text-muted-foreground">
                  {format(new Date(note.updatedAt), 'MMM d, h:mm a')}
                </span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => toggleNotePin(note.id)}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors',
                      note.pinned ? 'text-ios-yellow hover:bg-ios-yellow/20' : 'hover:bg-accent'
                    )}
                  >
                    {note.pinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(note.id)}
                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {editingId === note.id ? (
                <div className="space-y-2">
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-background/50 border border-border focus:border-primary outline-none transition-all text-foreground resize-none"
                    rows={4}
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingId(null)}
                      className="flex-1 py-2 rounded-lg bg-secondary text-foreground text-sm font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <p
                  onClick={() => handleStartEdit(note)}
                  className="text-foreground whitespace-pre-wrap cursor-pointer min-h-[60px]"
                >
                  {note.content}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {deleteConfirm && (
        <ConfirmDialog
          title="Delete Note"
          message="Are you sure you want to delete this note?"
          confirmLabel="Delete"
          onConfirm={() => handleDelete(deleteConfirm)}
          onCancel={() => setDeleteConfirm(null)}
          destructive
        />
      )}
    </div>
  );
}
