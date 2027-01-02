import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { X, Plus, GripVertical, Trash2, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { THEME_LIST, DIFFICULTY_META, ThemeId } from './themes';
import { createGoalMap, Difficulty, NewLevelInput } from './hooks';
import { useApp } from '@/contexts/AppContext';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (mapId: string) => void;
}

interface DraftLevel extends NewLevelInput {
  _id: string;
}

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function CreateMapWizard({ open, onClose, onCreated }: Props) {
  const { user } = useApp();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [destination, setDestination] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [theme, setTheme] = useState<ThemeId>('fantasy');
  const [levels, setLevels] = useState<DraftLevel[]>([
    { _id: newId(), title: '' },
  ]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const reset = () => {
    setStep(0);
    setName('');
    setDescription('');
    setDestination('');
    setDueDate('');
    setCategory('');
    setDifficulty('medium');
    setTheme('fantasy');
    setLevels([{ _id: newId(), title: '' }]);
  };

  const close = () => {
    if (saving) return;
    reset();
    onClose();
  };

  const addLevel = () =>
    setLevels((ls) => [...ls, { _id: newId(), title: '' }]);
  const updateLevel = (id: string, patch: Partial<DraftLevel>) =>
    setLevels((ls) => ls.map((l) => (l._id === id ? { ...l, ...patch } : l)));
  const removeLevel = (id: string) =>
    setLevels((ls) => (ls.length > 1 ? ls.filter((l) => l._id !== id) : ls));

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setLevels((ls) => {
      const oldIdx = ls.findIndex((l) => l._id === active.id);
      const newIdx = ls.findIndex((l) => l._id === over.id);
      return arrayMove(ls, oldIdx, newIdx);
    });
  };

  const canNextStep0 = name.trim() && destination.trim();
  const canCreate = levels.every((l) => l.title.trim());

  const handleCreate = async () => {
    if (!user?.id) return;
    if (!canCreate) {
      toast.error('Every level needs a title');
      return;
    }
    setSaving(true);
    const { mapId, error } = await createGoalMap(
      user.id,
      {
        name: name.trim(),
        description: description.trim() || undefined,
        final_destination: destination.trim(),
        due_date: dueDate || undefined,
        category: category.trim() || undefined,
        difficulty,
        theme,
      },
      levels.map(({ _id, ...rest }) => ({ ...rest, title: rest.title.trim() })),
    );
    setSaving(false);
    if (error || !mapId) {
      toast.error(error ?? 'Could not create map');
      return;
    }
    toast.success('Map created — your journey begins!');
    reset();
    onCreated(mapId);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-md">
      <motion.div
        initial={{ y: 60, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="ios-card w-full sm:max-w-2xl max-h-[92vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between p-5 border-b border-border/40">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Step {step + 1} of 3
            </p>
            <h2 className="text-lg font-bold">
              {step === 0 ? 'Basic Info' : step === 1 ? 'Choose Your World' : 'Build Your Levels'}
            </h2>
          </div>
          <button aria-label="Close" onClick={close} className="p-2 rounded-full hover:bg-accent">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="s0"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <Field label="Map Name *">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Become a Full Stack Developer"
                    className="ios-input"
                  />
                </Field>
                <Field label="Description">
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What is this journey about?"
                    rows={3}
                    className="ios-input resize-none"
                  />
                </Field>
                <Field label="Final Destination *">
                  <input
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="The ultimate goal you'll reach"
                    className="ios-input"
                  />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Due Date">
                    <input aria-label="Due date"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="ios-input"
                    />
                  </Field>
                  <Field label="Category">
                    <input
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="Learning, Fitness…"
                      className="ios-input"
                    />
                  </Field>
                </div>
                <Field label="Difficulty">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(Object.keys(DIFFICULTY_META) as Difficulty[]).map((d) => {
                      const m = DIFFICULTY_META[d];
                      const active = difficulty === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDifficulty(d)}
                          className={`relative rounded-2xl p-3 text-left transition-all border ${
                            active
                              ? 'border-transparent shadow-glow scale-[1.02]'
                              : 'border-border/40 hover:border-border'
                          } bg-gradient-to-br ${active ? m.color : 'from-muted to-muted'}`}
                        >
                          <div className={`text-xl ${active ? '' : 'opacity-70'}`}>{m.emoji}</div>
                          <div className={`text-sm font-semibold mt-1 ${active ? 'text-white' : ''}`}>
                            {m.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Field>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="s1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="grid grid-cols-2 sm:grid-cols-3 gap-3"
              >
                {THEME_LIST.map((t) => {
                  const active = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`relative h-32 rounded-2xl overflow-hidden border-2 transition-all ${
                        active ? 'border-primary scale-[1.03] shadow-glow' : 'border-transparent'
                      }`}
                      style={{ background: t.background }}
                    >
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white drop-shadow">
                        <span className="text-3xl">{t.emoji}</span>
                        <span className="text-xs font-semibold text-center px-2">{t.name}</span>
                      </div>
                      {active && (
                        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                          <Check className="w-4 h-4" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="s2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-3"
              >
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                  <SortableContext items={levels.map((l) => l._id)} strategy={verticalListSortingStrategy}>
                    {levels.map((l, i) => (
                      <SortableLevelRow
                        key={l._id}
                        level={l}
                        index={i}
                        onUpdate={(patch) => updateLevel(l._id, patch)}
                        onRemove={() => removeLevel(l._id)}
                        canRemove={levels.length > 1}
                      />
                    ))}
                  </SortableContext>
                </DndContext>
                <button
                  onClick={addLevel}
                  className="w-full py-3 rounded-2xl border-2 border-dashed border-border/60 hover:border-primary hover:bg-accent/40 transition-colors flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground"
                >
                  <Plus className="w-4 h-4" /> Add Level
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="p-4 border-t border-border/40 flex items-center justify-between gap-3">
          <button
            onClick={() => (step === 0 ? close() : setStep(step - 1))}
            className="px-4 py-2 rounded-xl hover:bg-accent text-sm font-medium flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            {step === 0 ? 'Cancel' : 'Back'}
          </button>
          {step < 2 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={step === 0 && !canNextStep0}
              className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold flex items-center gap-1 disabled:opacity-50 hover:opacity-90"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleCreate}
              disabled={saving || !canCreate}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-primary text-primary-foreground text-sm font-semibold disabled:opacity-50 hover:opacity-90"
            >
              {saving ? 'Creating…' : 'Begin Journey ✨'}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function SortableLevelRow({
  level,
  index,
  onUpdate,
  onRemove,
  canRemove,
}: {
  level: DraftLevel;
  index: number;
  onUpdate: (patch: Partial<DraftLevel>) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: level._id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-2xl border border-border/40 bg-card/60 backdrop-blur p-3"
    >
      <div className="flex items-start gap-2">
        <button aria-label={`Move level ${index + 1}`}
          {...attributes}
          {...listeners}
          className="p-2 rounded-lg hover:bg-accent cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </button>
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center">
              {index + 1}
            </span>
            <input
              value={level.title}
              onChange={(e) => onUpdate({ title: e.target.value })}
              placeholder="Level title (e.g. Learn HTML)"
              className="ios-input flex-1"
            />
          </div>
          <input
            value={level.description ?? ''}
            onChange={(e) => onUpdate({ description: e.target.value })}
            placeholder="Description (optional)"
            className="ios-input"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={level.reward_badge ?? ''}
              onChange={(e) => onUpdate({ reward_badge: e.target.value })}
              placeholder="Reward badge 🏅"
              className="ios-input"
            />
            <input
              value={level.completion_criteria ?? ''}
              onChange={(e) => onUpdate({ completion_criteria: e.target.value })}
              placeholder="How is it complete?"
              className="ios-input"
            />
          </div>
        </div>
        {canRemove && (
          <button aria-label={`Remove level ${index + 1}`} onClick={onRemove} className="p-2 rounded-lg hover:bg-destructive/10 text-destructive">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
