import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { 
  Calendar, Target, Dumbbell, BookOpen, Briefcase, Heart, 
  DollarSign, Sparkles, Rocket, Brain, Users, Star, X, Check,
  ChevronRight, LayoutTemplate, Plus, Trash2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay } from 'date-fns';
import { TASK_COLORS } from '@/types';

interface TemplateTask {
  title: string;
  description?: string;
  week: 1 | 2 | 3 | 4 | 'all';
  dayOfWeek?: number; // 0-6, Sunday-Saturday
  priority: 'low' | 'medium' | 'high';
  color: string;
}

interface MonthlyTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  tasks: TemplateTask[];
  goals: string[];
}

const templates: MonthlyTemplate[] = [
  {
    id: 'fitness',
    name: 'Fitness Journey',
    description: 'Build a consistent workout routine with progressive goals',
    icon: <Dumbbell className="w-5 h-5" />,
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
  {
    id: 'career',
    name: 'Career Growth',
    description: 'Accelerate your professional development',
    icon: <Briefcase className="w-5 h-5" />,
    color: '#FF9500',
    tasks: [
      { title: 'Update LinkedIn profile', week: 1, priority: 'high', color: '#007AFF' },
      { title: 'Network - Connect with 1 person', week: 'all', dayOfWeek: 2, priority: 'medium', color: '#5AC8FA' },
      { title: 'Skill development session', week: 'all', dayOfWeek: 4, priority: 'high', color: '#FF9500' },
      { title: 'Update resume/portfolio', week: 2, priority: 'medium', color: '#34C759' },
      { title: 'Industry news & trends review', week: 'all', dayOfWeek: 1, priority: 'low', color: '#AF52DE' },
      { title: 'Monthly career goals review', week: 4, priority: 'high', color: '#FF3B30' },
    ],
    goals: ['Make 4 new professional connections', 'Complete 1 certification/course', 'Update portfolio with new work', 'Set quarterly career objectives']
  },
  {
    id: 'mindfulness',
    name: 'Mindfulness Journey',
    description: 'Develop inner peace and emotional intelligence',
    icon: <Brain className="w-5 h-5" />,
    color: '#5AC8FA',
    tasks: [
      { title: 'Morning breathwork - 5 mins', week: 'all', dayOfWeek: 1, priority: 'high', color: '#5AC8FA' },
      { title: 'Mindful walking - 15 mins', week: 'all', dayOfWeek: 3, priority: 'medium', color: '#34C759' },
      { title: 'Body scan meditation', week: 'all', dayOfWeek: 5, priority: 'medium', color: '#AF52DE' },
      { title: 'Emotion journaling', week: 'all', dayOfWeek: 0, priority: 'medium', color: '#FFCC00' },
      { title: 'Loving-kindness meditation', week: 2, priority: 'low', color: '#FF2D55' },
      { title: 'Review mindfulness progress', week: 4, priority: 'high', color: '#007AFF' },
    ],
    goals: ['Practice mindfulness 25 days', 'Complete 8 journal entries', 'Try 3 different meditation styles', 'Reduce stress response instances']
  }
];

interface MonthlyPlanTemplatesProps {
  onClose: () => void;
}

export function MonthlyPlanTemplates({ onClose }: MonthlyPlanTemplatesProps) {
  const { addTask, addDailyGoal, user } = useApp();
  const [selectedTemplate, setSelectedTemplate] = useState<MonthlyTemplate | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [customTasks, setCustomTasks] = useState<TemplateTask[]>([]);
  const [customGoals, setCustomGoals] = useState<string[]>([]);
  const [step, setStep] = useState<'select' | 'customize' | 'preview'>('select');
  const [isApplying, setIsApplying] = useState(false);

  const handleSelectTemplate = (template: MonthlyTemplate) => {
    setSelectedTemplate(template);
    setCustomTasks([...template.tasks]);
    setCustomGoals([...template.goals]);
    setStep('customize');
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

  const applyTemplate = async () => {
    if (!selectedTemplate) return;
    
    setIsApplying(true);
    
    const monthStart = startOfMonth(new Date(selectedMonth + '-01'));
    const monthEnd = endOfMonth(monthStart);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

    // Add tasks based on the template
    for (const task of customTasks) {
      const tasksToCreate: { date: string }[] = [];

      if (task.week === 'all') {
        // Add for every week on the specified day
        daysInMonth.forEach(day => {
          if (task.dayOfWeek !== undefined && getDay(day) === task.dayOfWeek) {
            tasksToCreate.push({ date: format(day, 'yyyy-MM-dd') });
          }
        });
      } else {
        // Add for specific week
        const weekNum = task.week as number;
        const weekDays = daysInMonth.filter(day => {
          const dayNum = Math.floor((day.getTime() - monthStart.getTime()) / (1000 * 60 * 60 * 24));
          return dayNum >= (weekNum - 1) * 7 && dayNum < weekNum * 7;
        });

        if (task.dayOfWeek !== undefined) {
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

    // Add goals - addDailyGoal takes a string
    for (const goal of customGoals) {
      addDailyGoal(`[${selectedTemplate.name}] ${goal}`);
    }

    setIsApplying(false);
    onClose();
  };

  const getDayName = (day?: number) => {
    if (day === undefined) return 'Any day';
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[day];
  };

  const getWeekLabel = (week: 1 | 2 | 3 | 4 | 'all') => {
    if (week === 'all') return 'Every week';
    return `Week ${week}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative bg-card rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <LayoutTemplate className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">Monthly Plan Templates</h2>
              <p className="text-xs text-muted-foreground">
                {step === 'select' && 'Choose a template to get started'}
                {step === 'customize' && 'Customize your plan'}
                {step === 'preview' && 'Review and apply'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(85vh-140px)] p-4">
          {step === 'select' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {templates.map(template => (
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

              {/* Tasks */}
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
                    <div key={index} className="flex items-center gap-2 p-3 rounded-xl bg-secondary/50 group">
                      <div 
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: task.color }}
                      />
                      <input
                        type="text"
                        value={task.title}
                        onChange={(e) => updateTask(index, { title: e.target.value })}
                        className="flex-1 bg-transparent outline-none text-sm text-foreground"
                      />
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {getWeekLabel(task.week)} • {getDayName(task.dayOfWeek)}
                      </span>
                      <button
                        onClick={() => removeTask(index)}
                        className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-destructive transition-all"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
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
        </div>
      </div>
    </div>
  );
}