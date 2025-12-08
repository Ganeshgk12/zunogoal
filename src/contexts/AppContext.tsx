import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Task, DailyGoal, Note, FocusSession, Badge, StreakData, ViewType, TASK_COLORS, Habit, HabitCompletion, ClockWidgetSettings } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { format, parseISO, differenceInDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';

interface AppContextType {
  user: User | null;
  setUserName: (name: string) => void;
  logout: () => void;
  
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
  USER: 'productivity_user',
  TASKS: 'productivity_tasks',
  DAILY_GOALS: 'productivity_daily_goals',
  NOTES: 'productivity_notes',
  FOCUS_SESSIONS: 'productivity_focus_sessions',
  BADGES: 'productivity_badges',
  HABITS: 'productivity_habits',
  HABIT_COMPLETIONS: 'productivity_habit_completions',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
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

  // Load data from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem(STORAGE_KEYS.USER);
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    const savedTasks = localStorage.getItem(STORAGE_KEYS.TASKS);
    if (savedTasks) {
      setTasks(JSON.parse(savedTasks));
    }

    const savedGoals = localStorage.getItem(STORAGE_KEYS.DAILY_GOALS);
    if (savedGoals) {
      setDailyGoals(JSON.parse(savedGoals));
    }

    const savedNotes = localStorage.getItem(STORAGE_KEYS.NOTES);
    if (savedNotes) {
      setNotes(JSON.parse(savedNotes));
    }

    const savedSessions = localStorage.getItem(STORAGE_KEYS.FOCUS_SESSIONS);
    if (savedSessions) {
      setFocusSessions(JSON.parse(savedSessions));
    }

    const savedBadges = localStorage.getItem(STORAGE_KEYS.BADGES);
    if (savedBadges) {
      setBadges(JSON.parse(savedBadges));
    }

    const savedHabits = localStorage.getItem(STORAGE_KEYS.HABITS);
    if (savedHabits) {
      setHabits(JSON.parse(savedHabits));
    }

    const savedHabitCompletions = localStorage.getItem(STORAGE_KEYS.HABIT_COMPLETIONS);
    if (savedHabitCompletions) {
      setHabitCompletions(JSON.parse(savedHabitCompletions));
    }
  }, []);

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

  // Save data to localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DAILY_GOALS, JSON.stringify(dailyGoals));
  }, [dailyGoals]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FOCUS_SESSIONS, JSON.stringify(focusSessions));
  }, [focusSessions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BADGES, JSON.stringify(badges));
  }, [badges]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(habits));
  }, [habits]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HABIT_COMPLETIONS, JSON.stringify(habitCompletions));
  }, [habitCompletions]);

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
  const checkMonthlyBadge = useCallback(() => {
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
        setBadges(prev => [...prev, newBadge]);
        setCelebrationBadge(newBadge);
        setShowCelebration(true);
      }
    }
  }, [user, tasks, badges]);

  useEffect(() => {
    checkMonthlyBadge();
  }, [checkMonthlyBadge]);

  const setUserName = (name: string) => {
    const newUser: User = {
      id: uuidv4(),
      name,
      createdAt: new Date().toISOString(),
      theme: 'system',
      todaysFocus: '',
      clockWidget: {
        enabled: true,
        type: 'digital',
        style: 'modern',
      },
    };
    setUser(newUser);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.USER);
  };

  const addTask = (taskData: Omit<Task, 'id' | 'userId' | 'createdAt'>) => {
    if (!user) return;
    const newTask: Task = {
      ...taskData,
      id: uuidv4(),
      userId: user.id,
      createdAt: new Date().toISOString(),
    };
    setTasks(prev => [...prev, newTask]);
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    setTasks(prev => prev.map(task => {
      if (task.id === id) {
        const updated = { ...task, ...updates };
        if (updates.completed && !task.completed) {
          updated.completedAt = new Date().toISOString();
        }
        return updated;
      }
      return task;
    }));
  };

  const deleteTask = (id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id));
  };

  const getTasksForDate = (date: string) => {
    return tasks.filter(t => t.date === date && t.userId === user?.id);
  };

  const addDailyGoal = (text: string) => {
    if (!user) return;
    const today = format(new Date(), 'yyyy-MM-dd');
    const newGoal: DailyGoal = {
      id: uuidv4(),
      userId: user.id,
      text,
      completed: false,
      date: today,
    };
    setDailyGoals(prev => [...prev, newGoal]);
  };

  const toggleDailyGoal = (id: string) => {
    setDailyGoals(prev => prev.map(goal =>
      goal.id === id ? { ...goal, completed: !goal.completed } : goal
    ));
  };

  const deleteDailyGoal = (id: string) => {
    setDailyGoals(prev => prev.filter(goal => goal.id !== id));
  };

  const addNote = (content: string) => {
    if (!user) return;
    const newNote: Note = {
      id: uuidv4(),
      userId: user.id,
      content,
      pinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setNotes(prev => [...prev, newNote]);
  };

  const updateNote = (id: string, content: string) => {
    setNotes(prev => prev.map(note =>
      note.id === id ? { ...note, content, updatedAt: new Date().toISOString() } : note
    ));
  };

  const deleteNote = (id: string) => {
    setNotes(prev => prev.filter(note => note.id !== id));
  };

  const toggleNotePin = (id: string) => {
    setNotes(prev => prev.map(note =>
      note.id === id ? { ...note, pinned: !note.pinned } : note
    ));
  };

  const addFocusSession = (sessionData: Omit<FocusSession, 'id' | 'userId'>) => {
    if (!user) return;
    const newSession: FocusSession = {
      ...sessionData,
      id: uuidv4(),
      userId: user.id,
    };
    setFocusSessions(prev => [...prev, newSession]);
  };

  // Habit functions
  const addHabit = (name: string, icon: string, color: string) => {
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
    setHabits(prev => [...prev, newHabit]);
  };

  const deleteHabit = (id: string) => {
    setHabits(prev => prev.filter(habit => habit.id !== id));
    setHabitCompletions(prev => prev.filter(c => c.habitId !== id));
  };

  const toggleHabitCompletion = (habitId: string, date: string) => {
    if (!user) return;
    const existing = habitCompletions.find(c => c.habitId === habitId && c.date === date);
    if (existing) {
      setHabitCompletions(prev => prev.filter(c => c.id !== existing.id));
    } else {
      const newCompletion: HabitCompletion = {
        id: uuidv4(),
        habitId,
        userId: user.id,
        date,
        completedAt: new Date().toISOString(),
      };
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

  const setTheme = (newTheme: 'light' | 'dark' | 'system') => {
    setThemeState(newTheme);
    if (user) {
      setUser({ ...user, theme: newTheme });
    }
  };

  const setTodaysFocus = (focus: string) => {
    if (user) {
      setUser({ ...user, todaysFocus: focus });
    }
  };

  const updateClockWidget = (settings: ClockWidgetSettings) => {
    if (user) {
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