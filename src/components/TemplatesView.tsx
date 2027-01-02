import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import {
  Calendar, Target, Dumbbell, BookOpen, Briefcase, Heart, DollarSign, Sparkles,
  Rocket, Brain, Users, Star, Plus, Trash2, LayoutTemplate, ArrowLeft, Check,
  BarChart3, Save, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, parseISO } from 'date-fns';
import { TASK_COLORS } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';

interface TemplateTask {
  title: string;
  description?: string;
  week: 1 | 2 | 3 | 4 | 'all';
  dayOfWeek?: number | 'all_week';
  priority: 'low' | 'medium' | 'high';
  color: string;
}

interface MonthlyTemplate {
  id: string;
  name: string;
  description: string;
  iconName: string;
  color: string;
  tasks: TemplateTask[];
  goals: string[];
  isCustom?: boolean;
}

interface SavedTemplate {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  tasks: TemplateTask[];
  goals: string[];
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dumbbell: Dumbbell, rocket: Rocket, book: BookOpen, dollar: DollarSign,
  heart: Heart, sparkles: Sparkles, briefcase: Briefcase, brain: Brain,
  target: Target, star: Star, users: Users, calendar: Calendar,
};

const TemplateIcon = ({ name, className }: { name: string; className?: string }) => {
  const Icon = ICONS[name] ?? LayoutTemplate;
  return <Icon className={className} />;
};

const defaultTemplates: MonthlyTemplate[] = [
  {
    id: 'fitness', name: 'Fitness Journey', iconName: 'dumbbell', color: '#FF3B30',
    description: 'Build a consistent workout routine with progressive goals',
    tasks: [
      { title: 'Morning workout - 30 mins cardio', week: 'all', dayOfWeek: 1, priority: 'high', color: '#FF3B30' },
      { title: 'Morning workout - Strength training', week: 'all', dayOfWeek: 3, priority: 'high', color: '#FF3B30' },
      { title: 'Morning workout - HIIT session', week: 'all', dayOfWeek: 5, priority: 'high', color: '#FF3B30' },
      { title: 'Active recovery - Yoga/Stretching', week: 'all', dayOfWeek: 0, priority: 'low', color: '#5AC8FA' },
      { title: 'Meal prep for the week', week: 'all', dayOfWeek: 0, priority: 'medium', color: '#34C759' },
      { title: 'Track body measurements', week: 1, priority: 'medium', color: '#AF52DE' },
      { title: 'Review fitness progress', week: 4, priority: 'medium', color: '#AF52DE' },
    ],
    goals: ['Complete 12 workouts this month', 'Drink 8 glasses of water daily', 'Sleep 7+ hours each night', 'Hit 10,000 steps 20 days'],
  },
  {
    id: 'productivity', name: 'Productivity Master', iconName: 'rocket', color: '#007AFF',
    description: 'Optimize your work habits and achieve more',
    tasks: [
      { title: 'Weekly planning session', week: 'all', dayOfWeek: 0, priority: 'high', color: '#007AFF' },
      { title: 'Morning review & priorities', week: 'all', dayOfWeek: 1, priority: 'high', color: '#007AFF' },
      { title: 'Inbox zero cleanup', week: 'all', dayOfWeek: 2, priority: 'medium', color: '#5AC8FA' },
      { title: 'Deep work block - Focus session', week: 'all', dayOfWeek: 3, priority: 'high', color: '#007AFF' },
      { title: 'Weekly review & reflection', week: 'all', dayOfWeek: 5, priority: 'high', color: '#AF52DE' },
      { title: 'Learn new skill - 1 hour', week: 'all', dayOfWeek: 6, priority: 'medium', color: '#FF9500' },
      { title: 'Monthly goal review', week: 4, priority: 'high', color: '#34C759' },
    ],
    goals: ['Complete 4 deep work sessions weekly', 'Respond to emails within 24 hours', 'No social media during work hours', 'Read 1 productivity book'],
  },
  {
    id: 'learning', name: 'Learning & Growth', iconName: 'book', color: '#34C759',
    description: 'Continuous learning and skill development',
    tasks: [
      { title: 'Read for 30 minutes', week: 'all', dayOfWeek: 1, priority: 'medium', color: '#34C759' },
      { title: 'Online course - 1 module', week: 'all', dayOfWeek: 2, priority: 'high', color: '#007AFF' },
      { title: 'Practice new skill', week: 'all', dayOfWeek: 4, priority: 'high', color: '#FF9500' },
      { title: 'Write learning journal', week: 'all', dayOfWeek: 5, priority: 'medium', color: '#AF52DE' },
      { title: 'Watch educational content', week: 'all', dayOfWeek: 6, priority: 'low', color: '#5AC8FA' },
      { title: 'Monthly learning review', week: 4, priority: 'high', color: '#FF2D55' },
    ],
    goals: ['Finish 1 online course', 'Read 2 books', 'Write 4 learning journal entries', 'Apply 1 new skill in real project'],
  },
  {
    id: 'finance', name: 'Financial Wellness', iconName: 'dollar', color: '#34C759',
    description: 'Take control of your finances and build wealth',
    tasks: [
      { title: 'Review daily expenses', week: 'all', dayOfWeek: 0, priority: 'medium', color: '#34C759' },
      { title: 'Update budget tracker', week: 'all', dayOfWeek: 1, priority: 'high', color: '#007AFF' },
      { title: 'Check investment portfolio', week: 1, priority: 'medium', color: '#FF9500' },
      { title: 'Review subscriptions', week: 2, priority: 'medium', color: '#AF52DE' },
      { title: 'Pay bills & set reminders', week: 1, priority: 'high', color: '#FF3B30' },
      { title: 'Monthly financial review', week: 4, priority: 'high', color: '#FFCC00' },
      { title: 'Set next month financial goals', week: 4, priority: 'high', color: '#34C759' },
    ],
    goals: ['Save 20% of income', 'No impulse purchases', 'Review all subscriptions', 'Create emergency fund contribution'],
  },
  {
    id: 'wellness', name: 'Self-Care & Wellness', iconName: 'heart', color: '#FF2D55',
    description: 'Prioritize mental health and personal wellbeing',
    tasks: [
      { title: 'Morning meditation - 10 mins', week: 'all', dayOfWeek: 1, priority: 'high', color: '#FF2D55' },
      { title: 'Gratitude journaling', week: 'all', dayOfWeek: 2, priority: 'medium', color: '#FFCC00' },
      { title: 'Digital detox - 2 hours', week: 'all', dayOfWeek: 3, priority: 'medium', color: '#5AC8FA' },
      { title: 'Self-care Sunday routine', week: 'all', dayOfWeek: 0, priority: 'high', color: '#AF52DE' },
      { title: 'Connect with friend/family', week: 'all', dayOfWeek: 6, priority: 'medium', color: '#34C759' },
      { title: 'Monthly mental health check-in', week: 4, priority: 'high', color: '#FF2D55' },
    ],
    goals: ['Meditate 20 days this month', 'Write 12 gratitude entries', 'Take 4 digital detox breaks', 'Spend quality time with loved ones weekly'],
  },
  {
    id: 'creative', name: 'Creative Projects', iconName: 'sparkles', color: '#AF52DE',
    description: 'Nurture your creativity and complete passion projects',
    tasks: [
      { title: 'Brainstorm creative ideas', week: 1, priority: 'high', color: '#AF52DE' },
      { title: 'Work on creative project - 2 hours', week: 'all', dayOfWeek: 6, priority: 'high', color: '#FF9500' },
      { title: 'Seek inspiration - Art/Music/Nature', week: 'all', dayOfWeek: 3, priority: 'low', color: '#5AC8FA' },
      { title: 'Share work & get feedback', week: 2, priority: 'medium', color: '#34C759' },
      { title: 'Learn new creative technique', week: 3, priority: 'medium', color: '#007AFF' },
      { title: 'Finish & showcase project', week: 4, priority: 'high', color: '#FF2D55' },
    ],
    goals: ['Complete 1 creative project', 'Try 2 new creative techniques', 'Share work publicly', 'Dedicate 8 hours to creativity'],
  },
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const weekLabel = (week: TemplateTask['week']) => (week === 'all' ? 'Every week' : `Week ${week}`);
const dayLabel = (day?: number | 'all_week') =>
  day === undefined ? 'Any day' : day === 'all_week' ? 'All days' : DAY_NAMES[day];

type Screen =
  | { name: 'browse' }
  | { name: 'apply'; template: MonthlyTemplate }
  | { name: 'create' }
  | { name: 'progress'; template: MonthlyTemplate };

// These live outside TemplatesView on purpose: a component defined inside it is a new component on
// every render, so React would rebuild its inputs and drop the keyboard focus after each letter.
const TaskEditor = ({
  items, onChange, emptyText,
}: { items: TemplateTask[]; onChange: (next: TemplateTask[]) => void; emptyText: string }) => {
  const update = (i: number, patch: Partial<TemplateTask>) =>
    onChange(items.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm">Tasks ({items.length})</Label>
        <Button
          size="sm" variant="ghost" className="rounded-xl text-primary"
          onClick={() => onChange([...items, {
            title: '', week: 1, priority: 'medium',
            color: TASK_COLORS[items.length % TASK_COLORS.length],
          }])}
        >
          <Plus className="mr-1 size-4" /> Add task
        </Button>
      </div>

      {items.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border/70 py-6 text-center text-xs text-muted-foreground">
          {emptyText}
        </p>
      )}

      {items.map((task, i) => (
        <div key={i} className="space-y-3 rounded-2xl border border-border/60 bg-secondary/40 p-3">
          <div className="flex items-center gap-2">
            <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: task.color }} />
            <Input
              value={task.title}
              placeholder="Task title"
              onChange={(e) => update(i, { title: e.target.value })}
              className="h-9 rounded-xl border-transparent bg-background"
            />
            <Button
              size="sm" variant="ghost" aria-label="Remove task"
              className="shrink-0 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Select
              value={String(task.week)}
              onValueChange={(v) => update(i, { week: v === 'all' ? 'all' : (Number(v) as 1 | 2 | 3 | 4) })}
            >
              <SelectTrigger aria-label="Week" className="h-9 rounded-xl bg-background text-xs"><SelectValue /></SelectTrigger>
              <SelectContent className="z-50">
                <SelectItem value="all">Every week</SelectItem>
                <SelectItem value="1">Week 1</SelectItem>
                <SelectItem value="2">Week 2</SelectItem>
                <SelectItem value="3">Week 3</SelectItem>
                <SelectItem value="4">Week 4</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={task.dayOfWeek === undefined ? 'any' : String(task.dayOfWeek)}
              onValueChange={(v) => update(i, {
                dayOfWeek: v === 'any' ? undefined : v === 'all_week' ? 'all_week' : Number(v),
              })}
            >
              <SelectTrigger aria-label="Day of the week" className="h-9 rounded-xl bg-background text-xs"><SelectValue /></SelectTrigger>
              <SelectContent className="z-50">
                <SelectItem value="any">Any day</SelectItem>
                <SelectItem value="all_week">All days</SelectItem>
                {DAY_NAMES.map((d, idx) => (
                  <SelectItem key={d} value={String(idx)}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={task.priority}
              onValueChange={(v) => update(i, { priority: v as TemplateTask['priority'] })}
            >
              <SelectTrigger aria-label="Priority" className="h-9 rounded-xl bg-background text-xs"><SelectValue /></SelectTrigger>
              <SelectContent className="z-50">
                <SelectItem value="low">Low priority</SelectItem>
                <SelectItem value="medium">Medium priority</SelectItem>
                <SelectItem value="high">High priority</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {TASK_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Colour ${c}`}
                onClick={() => update(i, { color: c })}
                style={{ backgroundColor: c }}
                className={cn(
                  'size-5 rounded-full transition-all',
                  task.color === c && 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
                )}
              />
            ))}
            <span className="ml-auto text-[11px] text-muted-foreground">
              {weekLabel(task.week)} · {dayLabel(task.dayOfWeek)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

const GoalEditor = ({
  items, onChange,
}: { items: string[]; onChange: (next: string[]) => void }) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <Label className="text-sm">Goals ({items.length})</Label>
      <Button size="sm" variant="ghost" className="rounded-xl text-primary" onClick={() => onChange([...items, ''])}>
        <Plus className="mr-1 size-4" /> Add goal
      </Button>
    </div>
    {items.length === 0 && (
      <p className="rounded-2xl border border-dashed border-border/70 py-6 text-center text-xs text-muted-foreground">
        No goals yet.
      </p>
    )}
    {items.map((goal, i) => (
      <div key={i} className="flex items-center gap-2 rounded-2xl border border-border/60 bg-secondary/40 p-2">
        <Target className="size-4 shrink-0 text-primary" />
        <Input
          value={goal}
          placeholder="Goal description"
          onChange={(e) => onChange(items.map((g, idx) => (idx === i ? e.target.value : g)))}
          className="h-9 rounded-xl border-transparent bg-background"
        />
        <Button
          size="sm" variant="ghost" aria-label="Remove goal"
          className="shrink-0 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => onChange(items.filter((_, idx) => idx !== i))}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    ))}
  </div>
);

const MonthField = ({ value, onChange }: { value: string; onChange: (month: string) => void }) => (
  <div className="space-y-1.5">
    <Label htmlFor="template-month" className="text-sm">Month</Label>
    <Input
      id="template-month" type="month" value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-11 rounded-xl"
    />
  </div>
);

export function TemplatesView() {
  const { addTasks, addDailyGoals, user, tasks } = useApp();
  const [screen, setScreen] = useState<Screen>({ name: 'browse' });
  const [savedTemplates, setSavedTemplates] = useState<SavedTemplate[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [busy, setBusy] = useState(false);

  // apply state
  const [draftTasks, setDraftTasks] = useState<TemplateTask[]>([]);
  const [draftGoals, setDraftGoals] = useState<string[]>([]);

  // create state
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newIcon, setNewIcon] = useState('target');
  const [newColor, setNewColor] = useState(TASK_COLORS[0]);
  const [newTasks, setNewTasks] = useState<TemplateTask[]>([]);
  const [newGoals, setNewGoals] = useState<string[]>([]);

  const loadSaved = async () => {
    if (!user) return;
    const { data } = await supabase.from('monthly_templates').select('*').eq('user_id', user.id);
    if (data) {
      setSavedTemplates(
        data.map((t) => ({
          id: t.id, name: t.name, description: t.description, icon: t.icon, color: t.color,
          tasks: t.tasks as unknown as TemplateTask[],
          goals: t.goals as unknown as string[],
        }))
      );
    }
  };

  useEffect(() => { loadSaved(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user]);

  const customTemplates: MonthlyTemplate[] = useMemo(
    () => savedTemplates.map((t) => ({
      id: t.id, name: t.name, description: t.description || 'Custom template',
      iconName: t.icon, color: t.color, tasks: t.tasks ?? [], goals: t.goals ?? [], isCustom: true,
    })),
    [savedTemplates]
  );

  const progressFor = (template: MonthlyTemplate) => {
    const monthStart = startOfMonth(new Date(selectedMonth + '-01'));
    const monthEnd = endOfMonth(monthStart);
    const list = tasks.filter(
      (t) => t.tag === template.name &&
        t.date >= format(monthStart, 'yyyy-MM-dd') &&
        t.date <= format(monthEnd, 'yyyy-MM-dd')
    );
    const completed = list.filter((t) => t.completed).length;
    return {
      tasks: list,
      total: list.length,
      completed,
      percentage: list.length ? Math.round((completed / list.length) * 100) : 0,
    };
  };

  const openApply = (template: MonthlyTemplate) => {
    setDraftTasks([...template.tasks]);
    setDraftGoals([...template.goals]);
    setScreen({ name: 'apply', template });
  };

  const applyTemplate = async (template: MonthlyTemplate) => {
    setBusy(true);
    const monthStart = startOfMonth(new Date(selectedMonth + '-01'));
    const days = eachDayOfInterval({ start: monthStart, end: endOfMonth(monthStart) });
    const calendarWeek = (d: Date) => Math.ceil(d.getDate() / 7);

    const newTasks: Parameters<typeof addTasks>[0] = [];
    for (const task of draftTasks) {
      const dates: string[] = [];
      const pool = task.week === 'all' ? days : days.filter((d) => calendarWeek(d) === task.week);

      if (task.dayOfWeek === 'all_week') {
        pool.forEach((d) => dates.push(format(d, 'yyyy-MM-dd')));
      } else if (task.dayOfWeek !== undefined) {
        const matches = pool.filter((d) => getDay(d) === task.dayOfWeek);
        (task.week === 'all' ? matches : matches.slice(0, 1)).forEach((d) => dates.push(format(d, 'yyyy-MM-dd')));
      } else if (pool[0]) {
        dates.push(format(pool[0], 'yyyy-MM-dd'));
      }

      for (const date of dates) {
        newTasks.push({
          title: task.title, description: task.description, date,
          priority: task.priority, color: task.color, completed: false, tag: template.name,
        });
      }
    }

    // On failure nothing was saved, so the plan stays open and can be added again.
    if (!(await addTasks(newTasks))) {
      setBusy(false);
      return;
    }
    const goalsSaved = await addDailyGoals(draftGoals.map((goal) => `[${template.name}] ${goal}`));
    setBusy(false);
    toast({
      title: 'Plan added',
      description: goalsSaved
        ? `${template.name} is now on your calendar.`
        : 'The tasks are on your calendar, but the goals could not be saved.',
    });
    setScreen({ name: 'progress', template });
  };

  const saveCustomTemplate = async () => {
    if (!user || !newName.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('monthly_templates').insert([{
      user_id: user.id,
      name: newName.trim(),
      description: newDescription.trim() || null,
      icon: newIcon,
      color: newColor,
      tasks: JSON.parse(JSON.stringify(newTasks)),
      goals: JSON.parse(JSON.stringify(newGoals)),
    }]);
    setBusy(false);
    if (error) {
      toast({ title: 'Could not save', description: 'Please try again.', variant: 'destructive' });
      return;
    }
    await loadSaved();
    setNewName(''); setNewDescription(''); setNewIcon('target');
    setNewColor(TASK_COLORS[0]); setNewTasks([]); setNewGoals([]);
    toast({ title: 'Template saved' });
    setScreen({ name: 'browse' });
  };

  const deleteTemplate = async (id: string) => {
    const { error } = await supabase.from('monthly_templates').delete().eq('id', id);
    if (error) {
      toast({ title: 'Could not delete the template', description: 'Please try again.', variant: 'destructive' });
      return;
    }
    await loadSaved();
  };

  /* ---------- shared pieces ---------- */

  const TemplateCard = ({ template }: { template: MonthlyTemplate }) => {
    const p = progressFor(template);
    return (
      <div className="ios-card flex flex-col gap-4 rounded-2xl border border-border/70 bg-card/80 p-4 backdrop-blur-sm transition-shadow hover:shadow-md">
        <div className="flex items-start gap-3">
          <div
            className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: template.color }}
          >
            <TemplateIcon name={template.iconName} className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold text-foreground">{template.name}</h3>
            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{template.description}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {template.tasks.length} tasks · {template.goals.length} goals
            </p>
          </div>
        </div>

        {p.total > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>This month</span>
              <span className="font-semibold text-foreground">{p.percentage}%</span>
            </div>
            <Progress value={p.percentage} className="h-1.5" />
          </div>
        )}

        <div className="flex gap-2">
          <Button size="sm" className="flex-1 rounded-xl" onClick={() => openApply(template)}>
            Use plan
          </Button>
          <Button
            size="sm" variant="secondary" className="flex-1 rounded-xl"
            aria-label="View progress"
            onClick={() => setScreen({ name: 'progress', template })}
          >
            <BarChart3 className="size-4" />
          </Button>
          {template.isCustom && (
            <Button
              size="sm" variant="ghost" aria-label="Delete template"
              className="rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => deleteTemplate(template.id)}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </div>
    );
  };

  const Header = ({ title, subtitle, onBack }: { title: string; subtitle: string; onBack?: () => void }) => (
    <div className="mb-6 flex items-start gap-3">
      {onBack && (
        <Button variant="ghost" size="sm" aria-label="Back" className="mt-0.5 rounded-xl" onClick={onBack}>
          <ArrowLeft className="size-5" />
        </Button>
      )}
      <div>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
    </div>
  );

  /* ---------- screens ---------- */

  if (screen.name === 'create') {
    return (
      <div className="mx-auto w-full max-w-3xl animate-fade-in">
        <Header title="New template" subtitle="Save a plan you can reuse each month" onBack={() => setScreen({ name: 'browse' })} />

        <div className="space-y-6 rounded-3xl border border-border/70 bg-card/80 p-4 backdrop-blur-sm sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tpl-name" className="text-sm">Name</Label>
              <Input id="tpl-name" value={newName} onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. My Morning Routine" className="h-11 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tpl-desc" className="text-sm">Description</Label>
              <Input id="tpl-desc" value={newDescription} onChange={(e) => setNewDescription(e.target.value)}
                placeholder="What is this plan for?" className="h-11 rounded-xl" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-sm">Icon</Label>
              <div className="flex flex-wrap gap-2">
                {Object.keys(ICONS).map((name) => (
                  <button
                    key={name} type="button" aria-label={name}
                    onClick={() => setNewIcon(name)}
                    className={cn(
                      'flex size-10 items-center justify-center rounded-xl border border-border/60 transition-all',
                      newIcon === name ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground hover:bg-accent'
                    )}
                  >
                    <TemplateIcon name={name} className="size-5" />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Colour</Label>
              <div className="flex flex-wrap gap-2">
                {TASK_COLORS.map((c) => (
                  <button
                    key={c} type="button" aria-label={`Colour ${c}`}
                    onClick={() => setNewColor(c)} style={{ backgroundColor: c }}
                    className={cn('size-8 rounded-full transition-all',
                      newColor === c && 'ring-2 ring-foreground ring-offset-2 ring-offset-background')}
                  />
                ))}
              </div>
            </div>
          </div>

          <TaskEditor items={newTasks} onChange={setNewTasks} emptyText="Add the tasks this plan should create." />
          <GoalEditor items={newGoals} onChange={setNewGoals} />

          <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
            <Button variant="ghost" className="rounded-xl" onClick={() => setScreen({ name: 'browse' })}>Cancel</Button>
            <Button className="rounded-xl" disabled={busy || !newName.trim()} onClick={saveCustomTemplate}>
              {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
              Save template
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (screen.name === 'apply') {
    const template = screen.template;
    return (
      <div className="mx-auto w-full max-w-3xl animate-fade-in">
        <Header title={template.name} subtitle="Review the plan, then add it to your month" onBack={() => setScreen({ name: 'browse' })} />

        <div className="space-y-6 rounded-3xl border border-border/70 bg-card/80 p-4 backdrop-blur-sm sm:p-6">
          <MonthField value={selectedMonth} onChange={setSelectedMonth} />
          <TaskEditor items={draftTasks} onChange={setDraftTasks} emptyText="This plan has no tasks yet." />
          <GoalEditor items={draftGoals} onChange={setDraftGoals} />

          <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
            <Button variant="ghost" className="rounded-xl" onClick={() => setScreen({ name: 'browse' })}>Cancel</Button>
            <Button className="rounded-xl" disabled={busy || draftTasks.length === 0} onClick={() => applyTemplate(template)}>
              {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />}
              Add to {format(new Date(selectedMonth + '-01'), 'MMMM')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (screen.name === 'progress') {
    const template = screen.template;
    const p = progressFor(template);
    return (
      <div className="mx-auto w-full max-w-3xl animate-fade-in">
        <Header title={template.name} subtitle="Progress for the selected month" onBack={() => setScreen({ name: 'browse' })} />

        <div className="space-y-6 rounded-3xl border border-border/70 bg-card/80 p-4 backdrop-blur-sm sm:p-6">
          <MonthField value={selectedMonth} onChange={setSelectedMonth} />

          <div className="rounded-2xl border border-border/60 bg-secondary/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">Overall progress</span>
              <span className="text-2xl font-bold text-primary">{p.percentage}%</span>
            </div>
            <Progress value={p.percentage} className="h-2.5" />
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
              <span>{p.completed} completed</span>
              <span>{p.total - p.completed} remaining</span>
            </div>
          </div>

          {p.total > 0 ? (
            <div className="space-y-2">
              {p.tasks.map((task) => (
                <div
                  key={task.id}
                  className={cn('flex items-center gap-3 rounded-2xl border border-border/60 p-3',
                    task.completed ? 'bg-primary/5' : 'bg-secondary/40')}
                >
                  <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full',
                    task.completed ? 'bg-primary text-primary-foreground' : 'border-2 border-muted-foreground')}>
                    {task.completed && <Check className="size-3" />}
                  </span>
                  <span className={cn('flex-1 truncate text-sm',
                    task.completed ? 'text-muted-foreground line-through' : 'text-foreground')}>
                    {task.title}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{format(parseISO(task.date), 'MMM d')}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border/70 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                Nothing from this plan in {format(new Date(selectedMonth + '-01'), 'MMMM yyyy')}.
              </p>
              <Button className="mt-4 rounded-xl" onClick={() => openApply(template)}>Use this plan</Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl animate-fade-in">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Plan templates</h1>
          <p className="text-sm text-muted-foreground">Ready-made monthly plans, or your own saved ones</p>
        </div>
        <Button className="rounded-xl" onClick={() => setScreen({ name: 'create' })}>
          <Plus className="mr-2 size-4" /> New template
        </Button>
      </div>

      <Tabs defaultValue="prebuilt" className="w-full">
        <TabsList className="mb-4 w-full max-w-sm rounded-xl">
          <TabsTrigger value="prebuilt" className="flex-1 rounded-lg">Pre-built</TabsTrigger>
          <TabsTrigger value="mine" className="flex-1 rounded-lg">
            Mine{customTemplates.length > 0 ? ` (${customTemplates.length})` : ''}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="prebuilt" className="mt-0">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {defaultTemplates.map((t) => <TemplateCard key={t.id} template={t} />)}
          </div>
        </TabsContent>

        <TabsContent value="mine" className="mt-0">
          {customTemplates.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border/70 py-14 text-center">
              <LayoutTemplate className="mx-auto mb-3 size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">You haven't saved any templates yet.</p>
              <Button className="mt-4 rounded-xl" onClick={() => setScreen({ name: 'create' })}>
                <Plus className="mr-2 size-4" /> Create one
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {customTemplates.map((t) => <TemplateCard key={t.id} template={t} />)}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
