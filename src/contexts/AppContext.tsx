import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Task, DailyGoal, Note, FocusSession, Badge, StreakData, ViewType, TASK_COLORS, Habit, HabitCompletion, ClockWidgetSettings, VisualTheme, HapticIntensity } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { format, parseISO, differenceInDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';

interface AppContextType {
  user: User | null;
  setUserName: (name: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'userId' | 'createdAt'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  getTasksForDate: (date: string) => Task[];
  
  dailyGoals: DailyGoal[];
  addDailyGoal: (text: string) => void;
  toggleDailyGoal: (id: string) => void;
  deleteDailyGoal: (id: string) => void;
  
  notes: Note[];
  addNote: (content: string) => void;
  updateNote: (id: string, content: string) => void;
  deleteNote: (id: string) => void;
  toggleNotePin: (id: string) => void;
  
  focusSessions: FocusSession[];
  addFocusSession: (session: Omit<FocusSession, 'id' | 'userId'>) => void;
  
  habits: Habit[];
  habitCompletions: HabitCompletion[];
  addHabit: (name: string, icon: string, color: string) => void;
  deleteHabit: (id: string) => void;
  toggleHabitCompletion: (habitId: string, date: string) => void;
  getHabitStreak: (habitId: string) => number;
  
  badges: Badge[];
  streakData: StreakData;
  
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  
  visualTheme: VisualTheme;
  setVisualTheme: (theme: VisualTheme) => void;
  
  hapticIntensity: HapticIntensity;
  setHapticIntensity: (intensity: HapticIntensity) => void;
  
  todaysFocus: string;
  setTodaysFocus: (focus: string) => void;
  
  showCelebration: boolean;
  celebrationBadge: Badge | null;
  dismissCelebration: () => void;
  
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;

  updateClockWidget: (settings: ClockWidgetSettings) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USER_ID: 'productivity_user_id',
  VISUAL_THEME: 'productivity_visual_theme',
  HAPTIC_INTENSITY: 'productivity_haptic_intensity',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentView, setCurrentView] = useState<ViewType>('calendar');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [dailyGoals, setDailyGoals] = useState<DailyGoal[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitCompletions, setHabitCompletions] = useState<HabitCompletion[]>([]);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationBadge, setCelebrationBadge] = useState<Badge | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [theme, setThemeState] = useState<'light' | 'dark' | 'system'>('system');
  const [visualTheme, setVisualThemeState] = useState<VisualTheme>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.VISUAL_THEME);
    return (saved as VisualTheme) || 'default';
  });
  const [hapticIntensity, setHapticIntensityState] = useState<HapticIntensity>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.HAPTIC_INTENSITY);
    return (saved as HapticIntensity) || 'medium';
  });

  // Load all user data from Supabase
  const loadUserData = useCallback(async (userId: string) => {
    console.log('Loading user data for:', userId);
    try {
      // Load tasks
      const { data: tasksData, error: tasksError } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId);
      
      console.log('Tasks loaded:', tasksData?.length, tasksError);
      
      if (tasksData) {
        setTasks(tasksData.map(t => ({
          id: t.id,
          userId: t.user_id,
          title: t.title,
          description: t.description || undefined,
          date: t.date,
          completed: t.completed || false,
          completedAt: t.completed_at || undefined,
          priority: (t.priority as 'low' | 'medium' | 'high') || 'medium',
          color: t.color || undefined,
          tag: t.tag || undefined,
          createdAt: t.created_at,
        })));
      }

      // Load daily goals
      const { data: goalsData } = await supabase
        .from('daily_goals')
        .select('*')
        .eq('user_id', userId);
      
      if (goalsData) {
        setDailyGoals(goalsData.map(g => ({
          id: g.id,
          userId: g.user_id,
          text: g.text,
          completed: g.completed || false,
          date: g.date,
        })));
      }

      // Load notes
      const { data: notesData } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', userId);
      
      if (notesData) {
        setNotes(notesData.map(n => ({
          id: n.id,
          userId: n.user_id,
          content: n.content,
          pinned: n.pinned || false,
          createdAt: n.created_at,
          updatedAt: n.updated_at,
        })));
      }

      // Load focus sessions
      const { data: sessionsData } = await supabase
        .from('focus_sessions')
        .select('*')
        .eq('user_id', userId);
      
      if (sessionsData) {
        setFocusSessions(sessionsData.map(s => ({
          id: s.id,
          userId: s.user_id,
          taskId: s.task_id ?? undefined,
          duration: s.duration,
          completedAt: s.completed_at,
        })));
      }

      // Load habits
      const { data: habitsData } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', userId);
      
      if (habitsData) {
        setHabits(habitsData.map(h => ({
          id: h.id,
          userId: h.user_id,
          name: h.name,
          icon: h.icon,
          color: h.color,
          frequency: (h.frequency as 'daily' | 'weekly') || 'daily',
          createdAt: h.created_at,
        })));
      }

      // Load habit completions
      const { data: completionsData } = await supabase
        .from('habit_completions')
        .select('*')
        .eq('user_id', userId);
      
      if (completionsData) {
        setHabitCompletions(completionsData.map(c => ({
          id: c.id,
          habitId: c.habit_id,
          userId: c.user_id,
          date: c.date,
          completedAt: c.completed_at,
        })));
      }

      // Load badges
      const { data: badgesData } = await supabase
        .from('badges')
        .select('*')
        .eq('user_id', userId);
      
      if (badgesData) {
        setBadges(badgesData.map(b => ({
          id: b.id,
          userId: b.user_id,
          type: b.type as Badge['type'],
          earnedAt: b.earned_at,
          month: b.month ?? undefined,
        })));
      }
      
      console.log('All data loaded successfully');
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  }, []);

  // Check for existing session on mount
  useEffect(() => {
    const initializeUser = async () => {
      const savedUserId = localStorage.getItem(STORAGE_KEYS.USER_ID);
      console.log('Initializing with saved user ID:', savedUserId);
      
      if (savedUserId) {
        // Try to load user from database
        const { data: userData, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', savedUserId)
          .maybeSingle();
        
        console.log('User data from DB:', userData, error);
        
        if (userData) {
          const loadedUser: User = {
            id: userData.id,
            name: userData.username,
            createdAt: userData.created_at,
            theme: (userData.theme as 'light' | 'dark' | 'system') || 'system',
            todaysFocus: userData.todays_focus || '',
            clockWidget: {
              enabled: userData.clock_widget_enabled ?? true,
              type: (userData.clock_widget_type as 'digital' | 'analog') || 'digital',
              style: (userData.clock_widget_style as 'modern' | 'minimal' | 'classic' | 'retro') || 'modern',
            },
          };
          setUser(loadedUser);
          setThemeState(loadedUser.theme);
          await loadUserData(userData.id);
        } else {
          // User not found in DB, clear localStorage
          console.log('User not found in DB, clearing localStorage');
          localStorage.removeItem(STORAGE_KEYS.USER_ID);
        }
      }
      
      setIsLoading(false);
    };

    initializeUser();
  }, [loadUserData]);

  // Apply theme
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(mediaQuery.matches ? 'dark' : 'light');
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  // Apply visual theme
  useEffect(() => {
    const root = window.document.documentElement;
    // Remove all visual theme classes
    root.classList.remove('theme-liquid-glass', 'theme-aurora', 'theme-neon');
    
    if (visualTheme !== 'default') {
      root.classList.add(`theme-${visualTheme}`);
    }
    
    localStorage.setItem(STORAGE_KEYS.VISUAL_THEME, visualTheme);
  }, [visualTheme]);

  // Save haptic intensity
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HAPTIC_INTENSITY, hapticIntensity);
  }, [hapticIntensity]);

  const setVisualTheme = (theme: VisualTheme) => {
    setVisualThemeState(theme);
  };

  const setHapticIntensity = (intensity: HapticIntensity) => {
    setHapticIntensityState(intensity);
  };

  // Calculate streak data
  const streakData = React.useMemo((): StreakData => {
    const completedDates = new Set(
      tasks
        .filter(t => t.completed && t.userId === user?.id)
        .map(t => t.date)
    );

    const sortedDates = Array.from(completedDates).sort().reverse();
    
    if (sortedDates.length === 0) {
      return { currentStreak: 0, longestStreak: 0, lastCompletedDate: null };
    }

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    const today = format(new Date(), 'yyyy-MM-dd');
    const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');

    // Check if streak is active (completed today or yesterday)
    const lastDate = sortedDates[0];
    const streakActive = lastDate === today || lastDate === yesterday;

    if (streakActive) {
      let checkDate = lastDate === today ? new Date() : new Date(Date.now() - 86400000);
      while (completedDates.has(format(checkDate, 'yyyy-MM-dd'))) {
        currentStreak++;
        checkDate = new Date(checkDate.getTime() - 86400000);
      }
    }

    // Calculate longest streak
    const allDates = Array.from(completedDates).sort();
    for (let i = 0; i < allDates.length; i++) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const prevDate = parseISO(allDates[i - 1]);
        const currDate = parseISO(allDates[i]);
        if (differenceInDays(currDate, prevDate) === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak);
    }

    return {
      currentStreak,
      longestStreak: Math.max(longestStreak, currentStreak),
      lastCompletedDate: sortedDates[0] || null,
    };
  }, [tasks, user?.id]);

  // Check for monthly badge
  const checkMonthlyBadge = useCallback(async () => {
    if (!user) return;

    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    
    // Only check if we're on the last day of the month
    if (format(now, 'yyyy-MM-dd') !== format(monthEnd, 'yyyy-MM-dd')) return;

    const completedDates = new Set(
      tasks
        .filter(t => t.completed && t.userId === user.id)
        .map(t => t.date)
    );

    const allDaysCompleted = daysInMonth.every(day => 
      completedDates.has(format(day, 'yyyy-MM-dd'))
    );

    if (allDaysCompleted) {
      const monthKey = format(now, 'yyyy-MM');
      const existingBadge = badges.find(b => b.type === 'monthly_streak' && b.month === monthKey);
      
      if (!existingBadge) {
        const newBadge: Badge = {
          id: uuidv4(),
          userId: user.id,
          type: 'monthly_streak',
          earnedAt: new Date().toISOString(),
          month: monthKey,
        };
        
        // Save to database
        await supabase.from('badges').insert({
          id: newBadge.id,
          user_id: newBadge.userId,
          type: newBadge.type,
          earned_at: newBadge.earnedAt,
          month: newBadge.month,
        });
        
        setBadges(prev => [...prev, newBadge]);
        setCelebrationBadge(newBadge);
        setShowCelebration(true);
      }
    }
  }, [user, tasks, badges]);

  useEffect(() => {
    checkMonthlyBadge();
  }, [checkMonthlyBadge]);

  // This function handles BOTH login and signup
  // It first checks if user exists, if yes - logs in, if no - creates new user
  const setUserName = async (name: string) => {
    const trimmedName = name.trim();
    console.log('setUserName called with:', trimmedName);
    
    // First, check if user already exists (case-insensitive)
    const { data: existingUser, error: searchError } = await supabase
      .from('users')
      .select('*')
      .ilike('username', trimmedName)
      .maybeSingle();
    
    console.log('Existing user search result:', existingUser, searchError);
    
    if (existingUser) {
      // User exists - LOG IN
      console.log('User found, logging in:', existingUser.id);
      const loadedUser: User = {
        id: existingUser.id,
        name: existingUser.username,
        createdAt: existingUser.created_at,
        theme: (existingUser.theme as 'light' | 'dark' | 'system') || 'system',
        todaysFocus: existingUser.todays_focus || '',
        clockWidget: {
          enabled: existingUser.clock_widget_enabled ?? true,
          type: (existingUser.clock_widget_type as 'digital' | 'analog') || 'digital',
          style: (existingUser.clock_widget_style as 'modern' | 'minimal' | 'classic' | 'retro') || 'modern',
        },
      };
      
      localStorage.setItem(STORAGE_KEYS.USER_ID, existingUser.id);
      setUser(loadedUser);
      setThemeState(loadedUser.theme);
      await loadUserData(existingUser.id);
      console.log('Login complete, data loaded');
    } else {
      // User doesn't exist - CREATE NEW
      console.log('User not found, creating new user');
      const newUserId = uuidv4();
      const newUser: User = {
        id: newUserId,
        name: trimmedName,
        createdAt: new Date().toISOString(),
        theme: 'system',
        todaysFocus: '',
        clockWidget: {
          enabled: true,
          type: 'digital',
          style: 'modern',
        },
      };
      
      // Save to database
      const { error: insertError } = await supabase.from('users').insert({
        id: newUserId,
        username: trimmedName,
        theme: 'system',
        todays_focus: '',
        clock_widget_enabled: true,
        clock_widget_type: 'digital',
        clock_widget_style: 'modern',
      });
      
      console.log('User created:', newUserId, insertError);
      
      // Save user ID to localStorage for persistence
      localStorage.setItem(STORAGE_KEYS.USER_ID, newUserId);
      setUser(newUser);
    }
  };

  const logout = () => {
    console.log('Logging out');
    setUser(null);
    setTasks([]);
    setDailyGoals([]);
    setNotes([]);
    setFocusSessions([]);
    setBadges([]);
    setHabits([]);
    setHabitCompletions([]);
    localStorage.removeItem(STORAGE_KEYS.USER_ID);
  };

  const addTask = async (taskData: Omit<Task, 'id' | 'userId' | 'createdAt'>) => {
    if (!user) return;
    const newTask: Task = {
      ...taskData,
      id: uuidv4(),
      userId: user.id,
      createdAt: new Date().toISOString(),
    };
    
    // Save to database
    await supabase.from('tasks').insert({
      id: newTask.id,
      user_id: newTask.userId,
      title: newTask.title,
      description: newTask.description,
      date: newTask.date,
      completed: newTask.completed,
      completed_at: newTask.completedAt,
      priority: newTask.priority,
      color: newTask.color,
      tag: newTask.tag,
    });
    
    setTasks(prev => [...prev, newTask]);
  };

  const updateTask = async (id: string, updates: Partial<Task>) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    const updated = { ...task, ...updates };
    if (updates.completed && !task.completed) {
      updated.completedAt = new Date().toISOString();
    }
    
    // Update in database
    await supabase.from('tasks').update({
      title: updated.title,
      description: updated.description,
      date: updated.date,
      completed: updated.completed,
      completed_at: updated.completedAt,
      priority: updated.priority,
      color: updated.color,
      tag: updated.tag,
    }).eq('id', id);
    
    setTasks(prev => prev.map(t => t.id === id ? updated : t));
  };

  const deleteTask = async (id: string) => {
    await supabase.from('tasks').delete().eq('id', id);
    setTasks(prev => prev.filter(task => task.id !== id));
  };

  const getTasksForDate = (date: string) => {
    return tasks.filter(t => t.date === date && t.userId === user?.id);
  };

  const addDailyGoal = async (text: string) => {
    if (!user) return;
    const today = format(new Date(), 'yyyy-MM-dd');
    const newGoal: DailyGoal = {
      id: uuidv4(),
      userId: user.id,
      text,
      completed: false,
      date: today,
    };
    
    await supabase.from('daily_goals').insert({
      id: newGoal.id,
      user_id: newGoal.userId,
      text: newGoal.text,
      completed: newGoal.completed,
      date: newGoal.date,
    });
    
    setDailyGoals(prev => [...prev, newGoal]);
  };

  const toggleDailyGoal = async (id: string) => {
    const goal = dailyGoals.find(g => g.id === id);
    if (!goal) return;
    
    const newCompleted = !goal.completed;
    await supabase.from('daily_goals').update({ completed: newCompleted }).eq('id', id);
    
    setDailyGoals(prev => prev.map(g =>
      g.id === id ? { ...g, completed: newCompleted } : g
    ));
  };

  const deleteDailyGoal = async (id: string) => {
    await supabase.from('daily_goals').delete().eq('id', id);
    setDailyGoals(prev => prev.filter(goal => goal.id !== id));
  };

  const addNote = async (content: string) => {
    if (!user) return;
    const newNote: Note = {
      id: uuidv4(),
      userId: user.id,
      content,
      pinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    await supabase.from('notes').insert({
      id: newNote.id,
      user_id: newNote.userId,
      content: newNote.content,
      pinned: newNote.pinned,
    });
    
    setNotes(prev => [...prev, newNote]);
  };

  const updateNote = async (id: string, content: string) => {
    const now = new Date().toISOString();
    await supabase.from('notes').update({ content, updated_at: now }).eq('id', id);
    
    setNotes(prev => prev.map(note =>
      note.id === id ? { ...note, content, updatedAt: now } : note
    ));
  };

  const deleteNote = async (id: string) => {
    await supabase.from('notes').delete().eq('id', id);
    setNotes(prev => prev.filter(note => note.id !== id));
  };

  const toggleNotePin = async (id: string) => {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    
    const newPinned = !note.pinned;
    await supabase.from('notes').update({ pinned: newPinned }).eq('id', id);
    
    setNotes(prev => prev.map(n =>
      n.id === id ? { ...n, pinned: newPinned } : n
    ));
  };

  const addFocusSession = async (sessionData: Omit<FocusSession, 'id' | 'userId'>) => {
    if (!user) return;
    const newSession: FocusSession = {
      ...sessionData,
      id: uuidv4(),
      userId: user.id,
    };
    
    await supabase.from('focus_sessions').insert({
      id: newSession.id,
      user_id: newSession.userId,
      task_id: newSession.taskId,
      duration: newSession.duration,
      completed_at: newSession.completedAt,
    });
    
    setFocusSessions(prev => [...prev, newSession]);
  };

  // Habit functions
  const addHabit = async (name: string, icon: string, color: string) => {
    if (!user) return;
    const newHabit: Habit = {
      id: uuidv4(),
      userId: user.id,
      name,
      icon,
      color,
      frequency: 'daily',
      createdAt: new Date().toISOString(),
    };
    
    await supabase.from('habits').insert({
      id: newHabit.id,
      user_id: newHabit.userId,
      name: newHabit.name,
      icon: newHabit.icon,
      color: newHabit.color,
      frequency: newHabit.frequency,
    });
    
    setHabits(prev => [...prev, newHabit]);
  };

  const deleteHabit = async (id: string) => {
    await supabase.from('habit_completions').delete().eq('habit_id', id);
    await supabase.from('habits').delete().eq('id', id);
    
    setHabits(prev => prev.filter(habit => habit.id !== id));
    setHabitCompletions(prev => prev.filter(c => c.habitId !== id));
  };

  const toggleHabitCompletion = async (habitId: string, date: string) => {
    if (!user) return;
    const existing = habitCompletions.find(c => c.habitId === habitId && c.date === date);
    
    if (existing) {
      await supabase.from('habit_completions').delete().eq('id', existing.id);
      setHabitCompletions(prev => prev.filter(c => c.id !== existing.id));
    } else {
      const newCompletion: HabitCompletion = {
        id: uuidv4(),
        habitId,
        userId: user.id,
        date,
        completedAt: new Date().toISOString(),
      };
      
      await supabase.from('habit_completions').insert({
        id: newCompletion.id,
        habit_id: newCompletion.habitId,
        user_id: newCompletion.userId,
        date: newCompletion.date,
        completed_at: newCompletion.completedAt,
      });
      
      setHabitCompletions(prev => [...prev, newCompletion]);
    }
  };

  const getHabitStreak = (habitId: string) => {
    const completions = habitCompletions
      .filter(c => c.habitId === habitId)
      .map(c => c.date)
      .sort()
      .reverse();

    if (completions.length === 0) return 0;

    let streak = 0;
    const today = format(new Date(), 'yyyy-MM-dd');
    const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');

    if (completions[0] !== today && completions[0] !== yesterday) return 0;

    let checkDate = completions[0] === today ? new Date() : new Date(Date.now() - 86400000);
    while (completions.includes(format(checkDate, 'yyyy-MM-dd'))) {
      streak++;
      checkDate = new Date(checkDate.getTime() - 86400000);
    }

    return streak;
  };

  const setTheme = async (newTheme: 'light' | 'dark' | 'system') => {
    setThemeState(newTheme);
    if (user) {
      await supabase.from('users').update({ theme: newTheme }).eq('id', user.id);
      setUser({ ...user, theme: newTheme });
    }
  };

  const setTodaysFocus = async (focus: string) => {
    if (user) {
      await supabase.from('users').update({ todays_focus: focus }).eq('id', user.id);
      setUser({ ...user, todaysFocus: focus });
    }
  };

  const updateClockWidget = async (settings: ClockWidgetSettings) => {
    if (user) {
      await supabase.from('users').update({
        clock_widget_enabled: settings.enabled,
        clock_widget_type: settings.type,
        clock_widget_style: settings.style,
      }).eq('id', user.id);
      setUser({ ...user, clockWidget: settings });
    }
  };

  const dismissCelebration = () => {
    setShowCelebration(false);
    setCelebrationBadge(null);
  };

  return (
    <AppContext.Provider value={{
      user,
      setUserName,
      logout,
      isLoading,
      currentView,
      setCurrentView,
      tasks,
      addTask,
      updateTask,
      deleteTask,
      getTasksForDate,
      dailyGoals,
      addDailyGoal,
      toggleDailyGoal,
      deleteDailyGoal,
      notes,
      addNote,
      updateNote,
      deleteNote,
      toggleNotePin,
      focusSessions,
      addFocusSession,
      habits,
      habitCompletions,
      addHabit,
      deleteHabit,
      toggleHabitCompletion,
      getHabitStreak,
      badges,
      streakData,
      theme,
      setTheme,
      visualTheme,
      setVisualTheme,
      hapticIntensity,
      setHapticIntensity,
      todaysFocus: user?.todaysFocus || '',
      setTodaysFocus,
      showCelebration,
      celebrationBadge,
      dismissCelebration,
      selectedDate,
      setSelectedDate,
      updateClockWidget,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
