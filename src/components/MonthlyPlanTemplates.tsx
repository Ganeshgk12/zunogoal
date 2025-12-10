import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { 
  Calendar, Target, Dumbbell, BookOpen, Briefcase, Heart, 
  DollarSign, Sparkles, Rocket, Brain, Users, Star, X, Check,
  ChevronRight, LayoutTemplate, Plus, Trash2, Save, Edit3, 
  Folder, FolderOpen, BarChart3, CircleCheck, Pencil
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, parseISO } from 'date-fns';
import { TASK_COLORS } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { Progress } from './ui/progress';

interface TemplateTask {
  title: string;
  description?: string;
  week: 1 | 2 | 3 | 4 | 'all';
  dayOfWeek?: number | 'all_week'; // 0-6 for specific day, or 'all_week' for entire week
  priority: 'low' | 'medium' | 'high';
  color: string;
}

interface MonthlyTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  iconName?: string;
  color: string;
  tasks: TemplateTask[];
  goals: string[];
  isCustom?: boolean;
}

interface SavedTemplate {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  tasks: TemplateTask[];
  goals: string[];
}

const TEMPLATE_ICONS: { name: string; icon: React.ReactNode }[] = [
  { name: 'dumbbell', icon: <Dumbbell className="w-5 h-5" /> },
  { name: 'rocket', icon: <Rocket className="w-5 h-5" /> },
  { name: 'book', icon: <BookOpen className="w-5 h-5" /> },
  { name: 'dollar', icon: <DollarSign className="w-5 h-5" /> },
  { name: 'heart', icon: <Heart className="w-5 h-5" /> },
  { name: 'sparkles', icon: <Sparkles className="w-5 h-5" /> },
  { name: 'briefcase', icon: <Briefcase className="w-5 h-5" /> },
  { name: 'brain', icon: <Brain className="w-5 h-5" /> },
  { name: 'target', icon: <Target className="w-5 h-5" /> },
  { name: 'star', icon: <Star className="w-5 h-5" /> },
  { name: 'users', icon: <Users className="w-5 h-5" /> },
  { name: 'calendar', icon: <Calendar className="w-5 h-5" /> },
];

const getIconByName = (name: string): React.ReactNode => {
  const found = TEMPLATE_ICONS.find(t => t.name === name);
  return found?.icon || <LayoutTemplate className="w-5 h-5" />;
};

const defaultTemplates: MonthlyTemplate[] = [
  {
    id: 'fitness',
    name: 'Fitness Journey',
    description: 'Build a consistent workout routine with progressive goals',
    icon: <Dumbbell className="w-5 h-5" />,
    iconName: 'dumbbell',
    color: '#FF3B30',
    tasks: [
      { title: 'Morning workout - 30 mins cardio', week: 'all', dayOfWeek: 1, priority: 'high', color: '#FF3B30' },
      { title: 'Morning workout - Strength training', week: 'all', dayOfWeek: 3, priority: 'high', color: '#FF3B30' },
      { title: 'Morning workout - HIIT session', week: 'all', dayOfWeek: 5, priority: 'high', color: '#FF3B30' },
      { title: 'Active recovery - Yoga/Stretching', week: 'all', dayOfWeek: 0, priority: 'low', color: '#5AC8FA' },
      { title: 'Meal prep for the week', week: 'all', dayOfWeek: 0, priority: 'medium', color: '#34C759' },
      { title: 'Track body measurements', week: 1, priority: 'medium', color: '#AF52DE' },
      { title: 'Review fitness progress', week: 4, priority: 'medium', color: '#AF52DE' },
    ],
    goals: ['Complete 12 workouts this month', 'Drink 8 glasses of water daily', 'Sleep 7+ hours each night', 'Hit 10,000 steps 20 days']
  },
  {
    id: 'productivity',
    name: 'Productivity Master',
    description: 'Optimize your work habits and achieve more',
    icon: <Rocket className="w-5 h-5" />,
    iconName: 'rocket',
    color: '#007AFF',
    tasks: [
      { title: 'Weekly planning session', week: 'all', dayOfWeek: 0, priority: 'high', color: '#007AFF' },
      { title: 'Morning review & priorities', week: 'all', dayOfWeek: 1, priority: 'high', color: '#007AFF' },
      { title: 'Inbox zero cleanup', week: 'all', dayOfWeek: 2, priority: 'medium', color: '#5AC8FA' },
      { title: 'Deep work block - Focus session', week: 'all', dayOfWeek: 3, priority: 'high', color: '#007AFF' },
      { title: 'Weekly review & reflection', week: 'all', dayOfWeek: 5, priority: 'high', color: '#AF52DE' },
      { title: 'Learn new skill - 1 hour', week: 'all', dayOfWeek: 6, priority: 'medium', color: '#FF9500' },
      { title: 'Monthly goal review', week: 4, priority: 'high', color: '#34C759' },
    ],
    goals: ['Complete 4 deep work sessions weekly', 'Respond to emails within 24 hours', 'No social media during work hours', 'Read 1 productivity book']
  },
  {
    id: 'learning',
    name: 'Learning & Growth',
    description: 'Continuous learning and skill development',
    icon: <BookOpen className="w-5 h-5" />,
    iconName: 'book',
    color: '#34C759',
    tasks: [
      { title: 'Read for 30 minutes', week: 'all', dayOfWeek: 1, priority: 'medium', color: '#34C759' },
      { title: 'Online course - 1 module', week: 'all', dayOfWeek: 2, priority: 'high', color: '#007AFF' },
      { title: 'Practice new skill', week: 'all', dayOfWeek: 4, priority: 'high', color: '#FF9500' },
      { title: 'Write learning journal', week: 'all', dayOfWeek: 5, priority: 'medium', color: '#AF52DE' },
      { title: 'Watch educational content', week: 'all', dayOfWeek: 6, priority: 'low', color: '#5AC8FA' },
      { title: 'Monthly learning review', week: 4, priority: 'high', color: '#FF2D55' },
    ],
    goals: ['Finish 1 online course', 'Read 2 books', 'Write 4 learning journal entries', 'Apply 1 new skill in real project']
  },
  {
    id: 'finance',
    name: 'Financial Wellness',
    description: 'Take control of your finances and build wealth',
    icon: <DollarSign className="w-5 h-5" />,
    iconName: 'dollar',
    color: '#34C759',
    tasks: [
      { title: 'Review daily expenses', week: 'all', dayOfWeek: 0, priority: 'medium', color: '#34C759' },
      { title: 'Update budget tracker', week: 'all', dayOfWeek: 1, priority: 'high', color: '#007AFF' },
      { title: 'Check investment portfolio', week: 1, priority: 'medium', color: '#FF9500' },
      { title: 'Review subscriptions', week: 2, priority: 'medium', color: '#AF52DE' },
      { title: 'Pay bills & set reminders', week: 1, priority: 'high', color: '#FF3B30' },
      { title: 'Monthly financial review', week: 4, priority: 'high', color: '#FFCC00' },
      { title: 'Set next month financial goals', week: 4, priority: 'high', color: '#34C759' },
    ],
    goals: ['Save 20% of income', 'No impulse purchases', 'Review all subscriptions', 'Create emergency fund contribution']
  },
  {
    id: 'wellness',
    name: 'Self-Care & Wellness',
    description: 'Prioritize mental health and personal wellbeing',
    icon: <Heart className="w-5 h-5" />,
    iconName: 'heart',
    color: '#FF2D55',
    tasks: [
      { title: 'Morning meditation - 10 mins', week: 'all', dayOfWeek: 1, priority: 'high', color: '#FF2D55' },
      { title: 'Gratitude journaling', week: 'all', dayOfWeek: 2, priority: 'medium', color: '#FFCC00' },
      { title: 'Digital detox - 2 hours', week: 'all', dayOfWeek: 3, priority: 'medium', color: '#5AC8FA' },
      { title: 'Self-care Sunday routine', week: 'all', dayOfWeek: 0, priority: 'high', color: '#AF52DE' },
      { title: 'Connect with friend/family', week: 'all', dayOfWeek: 6, priority: 'medium', color: '#34C759' },
      { title: 'Monthly mental health check-in', week: 4, priority: 'high', color: '#FF2D55' },
    ],
    goals: ['Meditate 20 days this month', 'Write 12 gratitude entries', 'Take 4 digital detox breaks', 'Spend quality time with loved ones weekly']
  },
  {
    id: 'creative',
    name: 'Creative Projects',
    description: 'Nurture your creativity and complete passion projects',
    icon: <Sparkles className="w-5 h-5" />,
    iconName: 'sparkles',
    color: '#AF52DE',
    tasks: [
      { title: 'Brainstorm creative ideas', week: 1, priority: 'high', color: '#AF52DE' },
      { title: 'Work on creative project - 2 hours', week: 'all', dayOfWeek: 6, priority: 'high', color: '#FF9500' },
      { title: 'Seek inspiration - Art/Music/Nature', week: 'all', dayOfWeek: 3, priority: 'low', color: '#5AC8FA' },
      { title: 'Share work & get feedback', week: 2, priority: 'medium', color: '#34C759' },
      { title: 'Learn new creative technique', week: 3, priority: 'medium', color: '#007AFF' },
      { title: 'Finish & showcase project', week: 4, priority: 'high', color: '#FF2D55' },
    ],
    goals: ['Complete 1 creative project', 'Try 2 new creative techniques', 'Share work publicly', 'Dedicate 8 hours to creativity']
  },
];

interface MonthlyPlanTemplatesProps {
  onClose: () => void;
}

export function MonthlyPlanTemplates({ onClose }: MonthlyPlanTemplatesProps) {
  const { addTask, addDailyGoal, user, tasks } = useApp();
  const [selectedTemplate, setSelectedTemplate] = useState<MonthlyTemplate | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [customTasks, setCustomTasks] = useState<TemplateTask[]>([]);
  const [customGoals, setCustomGoals] = useState<string[]>([]);
  const [step, setStep] = useState<'select' | 'customize' | 'create' | 'progress'>('select');
  const [isApplying, setIsApplying] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState<SavedTemplate[]>([]);
  const [editingTaskIndex, setEditingTaskIndex] = useState<number | null>(null);

  // Custom template creation state
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateDescription, setNewTemplateDescription] = useState('');
  const [newTemplateIcon, setNewTemplateIcon] = useState('target');
  const [newTemplateColor, setNewTemplateColor] = useState(TASK_COLORS[0]);
  const [newTemplateTasks, setNewTemplateTasks] = useState<TemplateTask[]>([]);
  const [newTemplateGoals, setNewTemplateGoals] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Load saved templates from Supabase
  useEffect(() => {
    if (user) {
      loadSavedTemplates();
    }
  }, [user]);

  const loadSavedTemplates = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('monthly_templates')
      .select('*')
      .eq('user_id', user.id);
    
    if (data && !error) {
      setSavedTemplates(data.map(t => ({
        ...t,
        tasks: t.tasks as unknown as TemplateTask[],
        goals: t.goals as unknown as string[],
      })));
    }
  };

  // Calculate progress for the selected month
  const progressData = useMemo(() => {
    if (!user || !selectedTemplate) return null;

    const monthStart = startOfMonth(new Date(selectedMonth + '-01'));
    const monthEnd = endOfMonth(monthStart);
    const tag = selectedTemplate.name;

    // Get tasks for this template/month
    const templateTasks = tasks.filter(t => 
      t.userId === user.id && 
      t.tag === tag &&
      t.date >= format(monthStart, 'yyyy-MM-dd') &&
      t.date <= format(monthEnd, 'yyyy-MM-dd')
    );

    const totalTasks = templateTasks.length;
    const completedTasks = templateTasks.filter(t => t.completed).length;
    const percentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return {
      total: totalTasks,
      completed: completedTasks,
      percentage,
      tasks: templateTasks,
    };
  }, [user, selectedTemplate, selectedMonth, tasks]);

  const handleSelectTemplate = (template: MonthlyTemplate) => {
    setSelectedTemplate(template);
    setCustomTasks([...template.tasks]);
    setCustomGoals([...template.goals]);
    setStep('customize');
  };

  const handleViewProgress = (template: MonthlyTemplate) => {
    setSelectedTemplate(template);
    setStep('progress');
  };

  const removeTask = (index: number) => {
    setCustomTasks(prev => prev.filter((_, i) => i !== index));
  };

  const removeGoal = (index: number) => {
    setCustomGoals(prev => prev.filter((_, i) => i !== index));
  };

  const addCustomTask = () => {
    setCustomTasks(prev => [...prev, {
      title: 'New Task',
      week: 1,
      priority: 'medium',
      color: TASK_COLORS[Math.floor(Math.random() * TASK_COLORS.length)]
    }]);
  };

  const addCustomGoal = () => {
    setCustomGoals(prev => [...prev, 'New Goal']);
  };

  const updateTask = (index: number, updates: Partial<TemplateTask>) => {
    setCustomTasks(prev => prev.map((task, i) => i === index ? { ...task, ...updates } : task));
  };

  const updateGoal = (index: number, value: string) => {
    setCustomGoals(prev => prev.map((goal, i) => i === index ? value : goal));
  };

  // New template creation functions
  const addNewTemplateTask = () => {
    setNewTemplateTasks(prev => [...prev, {
      title: 'New Task',
      week: 1,
      priority: 'medium',
      color: newTemplateColor
    }]);
  };

  const addNewTemplateGoal = () => {
    setNewTemplateGoals(prev => [...prev, 'New Goal']);
  };

  const updateNewTemplateTask = (index: number, updates: Partial<TemplateTask>) => {
    setNewTemplateTasks(prev => prev.map((task, i) => i === index ? { ...task, ...updates } : task));
  };

  const updateNewTemplateGoal = (index: number, value: string) => {
    setNewTemplateGoals(prev => prev.map((goal, i) => i === index ? value : goal));
  };

  const removeNewTemplateTask = (index: number) => {
    setNewTemplateTasks(prev => prev.filter((_, i) => i !== index));
  };

  const removeNewTemplateGoal = (index: number) => {
    setNewTemplateGoals(prev => prev.filter((_, i) => i !== index));
  };

  const saveCustomTemplate = async () => {
    if (!user || !newTemplateName.trim()) return;
    setIsSaving(true);

    const { error } = await supabase.from('monthly_templates').insert([{
      user_id: user.id,
      name: newTemplateName.trim(),
      description: newTemplateDescription.trim() || null,
      icon: newTemplateIcon,
      color: newTemplateColor,
      tasks: JSON.parse(JSON.stringify(newTemplateTasks)),
      goals: JSON.parse(JSON.stringify(newTemplateGoals)),
    }]);

    if (!error) {
      await loadSavedTemplates();
      // Reset form
      setNewTemplateName('');
      setNewTemplateDescription('');
      setNewTemplateIcon('target');
      setNewTemplateColor(TASK_COLORS[0]);
      setNewTemplateTasks([]);
      setNewTemplateGoals([]);
      setStep('select');
    }
    setIsSaving(false);
  };

  const deleteCustomTemplate = async (templateId: string) => {
    const { error } = await supabase
      .from('monthly_templates')
      .delete()
      .eq('id', templateId);
    
    if (!error) {
      await loadSavedTemplates();
    }
  };

  const applyTemplate = async () => {
    if (!selectedTemplate) return;
    
    setIsApplying(true);
    
    const monthStart = startOfMonth(new Date(selectedMonth + '-01'));
    const monthEnd = endOfMonth(monthStart);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

    // Helper to get calendar week number (1-4) for a day in the month
    const getCalendarWeek = (day: Date): number => {
      const dayOfMonth = day.getDate();
      return Math.ceil(dayOfMonth / 7);
    };

    // Add tasks based on the template
    for (const task of customTasks) {
      const tasksToCreate: { date: string }[] = [];

      if (task.week === 'all') {
        // Add for every week
        if (task.dayOfWeek === 'all_week') {
          // Add to all days of every week
          daysInMonth.forEach(day => {
            tasksToCreate.push({ date: format(day, 'yyyy-MM-dd') });
          });
        } else if (task.dayOfWeek !== undefined) {
          // Add to specific day of every week
          daysInMonth.forEach(day => {
            if (getDay(day) === task.dayOfWeek) {
              tasksToCreate.push({ date: format(day, 'yyyy-MM-dd') });
            }
          });
        }
      } else {
        // Add for specific week (calendar week Mon-Sun)
        const weekNum = task.week as number;
        const weekDays = daysInMonth.filter(day => getCalendarWeek(day) === weekNum);

        if (task.dayOfWeek === 'all_week') {
          // Add to all days of the specified week
          weekDays.forEach(day => {
            tasksToCreate.push({ date: format(day, 'yyyy-MM-dd') });
          });
        } else if (task.dayOfWeek !== undefined) {
          // Add to specific day of the specified week
          const targetDay = weekDays.find(d => getDay(d) === task.dayOfWeek);
          if (targetDay) {
            tasksToCreate.push({ date: format(targetDay, 'yyyy-MM-dd') });
          }
        } else {
          // Add to first day of the week
          if (weekDays[0]) {
            tasksToCreate.push({ date: format(weekDays[0], 'yyyy-MM-dd') });
          }
        }
      }

      for (const { date } of tasksToCreate) {
        addTask({
          title: task.title,
          description: task.description,
          date,
          priority: task.priority,
          color: task.color,
          completed: false,
          tag: selectedTemplate.name
        });
      }
    }

    // Add goals
    for (const goal of customGoals) {
      addDailyGoal(`[${selectedTemplate.name}] ${goal}`);
    }

    setIsApplying(false);
    onClose();
  };

  const getDayName = (day?: number | 'all_week') => {
    if (day === undefined) return 'Any day';
    if (day === 'all_week') return 'All days';
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[day];
  };

  const getWeekLabel = (week: 1 | 2 | 3 | 4 | 'all') => {
    if (week === 'all') return 'Every week';
    return `Week ${week}`;
  };

  // Combine default and saved templates
  const allTemplates: MonthlyTemplate[] = [
    ...defaultTemplates,
    ...savedTemplates.map(t => ({
      id: t.id,
      name: t.name,
      description: t.description || '',
      icon: getIconByName(t.icon),
      iconName: t.icon,
      color: t.color,
      tasks: t.tasks,
      goals: t.goals,
      isCustom: true,
    }))
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 overflow-y-auto">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
      
      <div className="relative rounded-3xl shadow-2xl w-full max-w-2xl mb-24 overflow-hidden animate-scale-in bg-background/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-border/50">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <LayoutTemplate className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">Monthly Plan Templates</h2>
              <p className="text-xs text-muted-foreground">
                {step === 'select' && 'Choose a template or create your own'}
                {step === 'customize' && 'Customize your plan'}
                {step === 'create' && 'Create new template'}
                {step === 'progress' && 'Track your progress'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(70vh-140px)] p-4">
          {step === 'select' && (
            <div className="space-y-4">
              {/* Create New Template Button */}
              <button
                onClick={() => setStep('create')}
                className="w-full p-4 rounded-2xl border-2 border-dashed border-primary/50 hover:border-primary hover:bg-primary/5 text-left transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center group-hover:bg-primary/30 transition-colors">
                    <Plus className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Create Custom Template</h3>
                    <p className="text-xs text-muted-foreground">Save your own monthly plan for reuse</p>
                  </div>
                </div>
              </button>

              {/* Saved Templates Section */}
              {savedTemplates.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                    <FolderOpen className="w-4 h-4" />
                    Your Templates
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedTemplates.map(template => (
                      <div
                        key={template.id}
                        className="p-4 rounded-2xl bg-secondary/50 hover:bg-secondary border border-border/50 transition-all group relative"
                      >
                        <div className="flex items-start gap-3">
                          <div 
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                            style={{ backgroundColor: template.color }}
                          >
                            {getIconByName(template.icon)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground">{template.name}</h3>
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {template.description || 'Custom template'}
                            </p>
                            <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                              <span>{template.tasks.length} tasks</span>
                              <span>•</span>
                              <span>{template.goals.length} goals</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() => handleSelectTemplate({
                              id: template.id,
                              name: template.name,
                              description: template.description || '',
                              icon: getIconByName(template.icon),
                              color: template.color,
                              tasks: template.tasks,
                              goals: template.goals,
                              isCustom: true,
                            })}
                            className="flex-1 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-all"
                          >
                            Apply
                          </button>
                          <button
                            onClick={() => handleViewProgress({
                              id: template.id,
                              name: template.name,
                              description: template.description || '',
                              icon: getIconByName(template.icon),
                              color: template.color,
                              tasks: template.tasks,
                              goals: template.goals,
                              isCustom: true,
                            })}
                            className="px-3 py-2 rounded-xl bg-secondary text-foreground text-xs font-medium hover:bg-accent transition-all"
                          >
                            <BarChart3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteCustomTemplate(template.id)}
                            className="px-3 py-2 rounded-xl bg-destructive/10 text-destructive text-xs font-medium hover:bg-destructive/20 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Default Templates */}
              <div>
                <h3 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                  <Folder className="w-4 h-4" />
                  Pre-built Templates
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {defaultTemplates.map(template => (
                    <button
                      key={template.id}
                      onClick={() => handleSelectTemplate(template)}
                      className="p-4 rounded-2xl bg-secondary/50 hover:bg-secondary border border-border/50 text-left transition-all group"
                    >
                      <div className="flex items-start gap-3">
                        <div 
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                          style={{ backgroundColor: template.color }}
                        >
                          {template.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                            {template.name}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            {template.description}
                          </p>
                          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                            <span>{template.tasks.length} tasks</span>
                            <span>•</span>
                            <span>{template.goals.length} goals</span>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 'create' && (
            <div className="space-y-6">
              {/* Template Name */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Template Name *</label>
                <input
                  type="text"
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  placeholder="e.g., My Morning Routine"
                  className="w-full px-4 py-3 rounded-xl bg-secondary border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground"
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Description</label>
                <input
                  type="text"
                  value={newTemplateDescription}
                  onChange={(e) => setNewTemplateDescription(e.target.value)}
                  placeholder="What is this template for?"
                  className="w-full px-4 py-3 rounded-xl bg-secondary border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground"
                />
              </div>

              {/* Icon & Color */}
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-sm font-medium text-foreground mb-2 block">Icon</label>
                  <div className="flex flex-wrap gap-2">
                    {TEMPLATE_ICONS.map((item) => (
                      <button
                        key={item.name}
                        onClick={() => setNewTemplateIcon(item.name)}
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center transition-all',
                          newTemplateIcon === item.name
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-foreground hover:bg-accent'
                        )}
                      >
                        {item.icon}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">Color</label>
                  <div className="flex flex-wrap gap-2">
                    {TASK_COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setNewTemplateColor(c)}
                        className={cn(
                          'w-8 h-8 rounded-full transition-all',
                          newTemplateColor === c && 'ring-2 ring-offset-2 ring-offset-background ring-foreground'
                        )}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Tasks */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-foreground">Tasks ({newTemplateTasks.length})</label>
                  <button
                    onClick={addNewTemplateTask}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Task
                  </button>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {newTemplateTasks.map((task, index) => (
                    <div key={index} className="p-3 rounded-xl bg-secondary/50 space-y-2">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: task.color }}
                        />
                        <input
                          type="text"
                          value={task.title}
                          onChange={(e) => updateNewTemplateTask(index, { title: e.target.value })}
                          className="flex-1 bg-transparent outline-none text-sm text-foreground"
                          placeholder="Task title"
                        />
                        <button
                          onClick={() => removeNewTemplateTask(index)}
                          className="p-1 rounded-lg hover:bg-destructive/10 text-destructive transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex gap-2 pl-5">
                        <select
                          value={task.week}
                          onChange={(e) => updateNewTemplateTask(index, { week: e.target.value === 'all' ? 'all' : parseInt(e.target.value) as 1 | 2 | 3 | 4 })}
                          className="text-xs px-2 py-1 rounded-lg bg-background border border-border text-foreground"
                        >
                          <option value="all">Every week</option>
                          <option value="1">Week 1</option>
                          <option value="2">Week 2</option>
                          <option value="3">Week 3</option>
                          <option value="4">Week 4</option>
                        </select>
                        <select
                          value={task.dayOfWeek ?? ''}
                          onChange={(e) => updateNewTemplateTask(index, { dayOfWeek: e.target.value === 'all_week' ? 'all_week' : e.target.value ? parseInt(e.target.value) : undefined })}
                          className="text-xs px-2 py-1 rounded-lg bg-background border border-border text-foreground"
                        >
                          <option value="">Any day</option>
                          <option value="all_week">All days (entire week)</option>
                          <option value="0">Sun</option>
                          <option value="1">Mon</option>
                          <option value="2">Tue</option>
                          <option value="3">Wed</option>
                          <option value="4">Thu</option>
                          <option value="5">Fri</option>
                          <option value="6">Sat</option>
                        </select>
                        <select
                          value={task.priority}
                          onChange={(e) => updateNewTemplateTask(index, { priority: e.target.value as 'low' | 'medium' | 'high' })}
                          className="text-xs px-2 py-1 rounded-lg bg-background border border-border text-foreground"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                    </div>
                  ))}
                  {newTemplateTasks.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">No tasks yet. Add some to get started.</p>
                  )}
                </div>
              </div>

              {/* Goals */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-foreground">Goals ({newTemplateGoals.length})</label>
                  <button
                    onClick={addNewTemplateGoal}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Goal
                  </button>
                </div>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {newTemplateGoals.map((goal, index) => (
                    <div key={index} className="flex items-center gap-2 p-3 rounded-xl bg-secondary/50">
                      <Target className="w-4 h-4 text-primary flex-shrink-0" />
                      <input
                        type="text"
                        value={goal}
                        onChange={(e) => updateNewTemplateGoal(index, e.target.value)}
                        className="flex-1 bg-transparent outline-none text-sm text-foreground"
                        placeholder="Goal description"
                      />
                      <button
                        onClick={() => removeNewTemplateGoal(index)}
                        className="p-1 rounded-lg hover:bg-destructive/10 text-destructive transition-all"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {newTemplateGoals.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">No goals yet. Add some to track your progress.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 'customize' && selectedTemplate && (
            <div className="space-y-6">
              {/* Month selector */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Select Month
                </label>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-secondary border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground"
                />
              </div>

              {/* Tasks with inline editing */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-foreground">
                    Scheduled Tasks ({customTasks.length})
                  </label>
                  <button
                    onClick={addCustomTask}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Task
                  </button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {customTasks.map((task, index) => (
                    <div key={index} className="p-3 rounded-xl bg-secondary/50 group">
                      {editingTaskIndex === index ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={task.title}
                              onChange={(e) => updateTask(index, { title: e.target.value })}
                              className="flex-1 px-2 py-1 rounded-lg bg-background border border-border text-sm text-foreground"
                              autoFocus
                            />
                            <button
                              onClick={() => setEditingTaskIndex(null)}
                              className="p-1 rounded-lg bg-primary text-primary-foreground"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="flex gap-2">
                            <select
                              value={task.week}
                              onChange={(e) => updateTask(index, { week: e.target.value === 'all' ? 'all' : parseInt(e.target.value) as 1 | 2 | 3 | 4 })}
                              className="text-xs px-2 py-1 rounded-lg bg-background border border-border text-foreground"
                            >
                              <option value="all">Every week</option>
                              <option value="1">Week 1</option>
                              <option value="2">Week 2</option>
                              <option value="3">Week 3</option>
                              <option value="4">Week 4</option>
                            </select>
                            <select
                              value={task.dayOfWeek ?? ''}
                              onChange={(e) => updateTask(index, { dayOfWeek: e.target.value === 'all_week' ? 'all_week' : e.target.value ? parseInt(e.target.value) : undefined })}
                              className="text-xs px-2 py-1 rounded-lg bg-background border border-border text-foreground"
                            >
                              <option value="">Any day</option>
                              <option value="all_week">All days (entire week)</option>
                              <option value="0">Sun</option>
                              <option value="1">Mon</option>
                              <option value="2">Tue</option>
                              <option value="3">Wed</option>
                              <option value="4">Thu</option>
                              <option value="5">Fri</option>
                              <option value="6">Sat</option>
                            </select>
                            <select
                              value={task.priority}
                              onChange={(e) => updateTask(index, { priority: e.target.value as 'low' | 'medium' | 'high' })}
                              className="text-xs px-2 py-1 rounded-lg bg-background border border-border text-foreground"
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                            </select>
                            <div className="flex gap-1">
                              {TASK_COLORS.slice(0, 4).map((c) => (
                                <button
                                  key={c}
                                  onClick={() => updateTask(index, { color: c })}
                                  className={cn(
                                    'w-5 h-5 rounded-full transition-all',
                                    task.color === c && 'ring-2 ring-offset-1 ring-foreground'
                                  )}
                                  style={{ backgroundColor: c }}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: task.color }}
                          />
                          <span className="flex-1 text-sm text-foreground">{task.title}</span>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {getWeekLabel(task.week)} • {getDayName(task.dayOfWeek)}
                          </span>
                          <button
                            onClick={() => setEditingTaskIndex(index)}
                            className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-accent text-muted-foreground transition-all"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => removeTask(index)}
                            className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-destructive transition-all"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Goals */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-foreground">
                    Monthly Goals ({customGoals.length})
                  </label>
                  <button
                    onClick={addCustomGoal}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Goal
                  </button>
                </div>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {customGoals.map((goal, index) => (
                    <div key={index} className="flex items-center gap-2 p-3 rounded-xl bg-secondary/50 group">
                      <Target className="w-4 h-4 text-primary flex-shrink-0" />
                      <input
                        type="text"
                        value={goal}
                        onChange={(e) => updateGoal(index, e.target.value)}
                        className="flex-1 bg-transparent outline-none text-sm text-foreground"
                      />
                      <button
                        onClick={() => removeGoal(index)}
                        className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-destructive transition-all"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 'progress' && selectedTemplate && (
            <div className="space-y-6">
              {/* Template Header */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-secondary/50">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: selectedTemplate.color }}
                >
                  {selectedTemplate.icon}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-foreground">{selectedTemplate.name}</h3>
                  <p className="text-sm text-muted-foreground">{selectedTemplate.description}</p>
                </div>
              </div>

              {/* Month selector */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Select Month</label>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-secondary border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground"
                />
              </div>

              {/* Progress Stats */}
              {progressData && progressData.total > 0 ? (
                <div className="space-y-4">
                  {/* Overall Progress */}
                  <div className="p-4 rounded-2xl bg-secondary/50">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-foreground">Overall Progress</span>
                      <span className="text-2xl font-bold text-primary">{progressData.percentage}%</span>
                    </div>
                    <Progress value={progressData.percentage} className="h-3" />
                    <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                      <span>{progressData.completed} completed</span>
                      <span>{progressData.total - progressData.completed} remaining</span>
                    </div>
                  </div>

                  {/* Task List with completion status */}
                  <div>
                    <h4 className="text-sm font-medium text-foreground mb-3">Tasks</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {progressData.tasks.map(task => (
                        <div 
                          key={task.id} 
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-xl transition-all",
                            task.completed ? "bg-ios-green/10" : "bg-secondary/50"
                          )}
                        >
                          <div className={cn(
                            "w-5 h-5 rounded-full flex items-center justify-center",
                            task.completed ? "bg-ios-green" : "border-2 border-muted-foreground"
                          )}>
                            {task.completed && <Check className="w-3 h-3 text-white" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className={cn(
                              "text-sm",
                              task.completed ? "text-muted-foreground line-through" : "text-foreground"
                            )}>
                              {task.title}
                            </span>
                            <span className="text-xs text-muted-foreground ml-2">
                              {format(parseISO(task.date), 'MMM d')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <CircleCheck className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No tasks found for this template in {format(new Date(selectedMonth + '-01'), 'MMMM yyyy')}</p>
                  <button
                    onClick={() => setStep('customize')}
                    className="mt-4 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all"
                  >
                    Apply Template
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-border bg-muted/30">
          {step === 'select' ? (
            <div />
          ) : (
            <button
              onClick={() => setStep('select')}
              className="px-4 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Back
            </button>
          )}
          
          {step === 'customize' && (
            <button
              onClick={applyTemplate}
              disabled={isApplying || customTasks.length === 0}
              className="px-6 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isApplying ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Applying...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Apply Template
                </>
              )}
            </button>
          )}

          {step === 'create' && (
            <button
              onClick={saveCustomTemplate}
              disabled={isSaving || !newTemplateName.trim()}
              className="px-6 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Template
                </>
              )}
            </button>
          )}

          {step === 'progress' && progressData && progressData.total > 0 && (
            <button
              onClick={() => setStep('customize')}
              className="px-6 py-2 rounded-xl bg-secondary text-foreground text-sm font-medium hover:bg-accent transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add More Tasks
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
