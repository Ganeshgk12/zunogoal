import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { User, Task, TaskParticipant, DailyGoal, Note, NoteColor, FocusSession, Badge, StreakData, ViewType, Habit, HabitCompletion, ClockWidgetSettings, VisualTheme, HapticIntensity, pickTaskColor } from '@/types';
import { v4 as uuidv4, v5 as uuidv5 } from 'uuid';
import { format, parseISO, differenceInDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { computeAlertAt, computeReminderAt } from '@/lib/reminders';
import { getNewAchievementProgress } from '@/components/Rewards/achievementRules';

interface AppContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  session: Session | null;
  isAuthenticated: boolean;
  logout: () => Promise<void>;
  isLoading: boolean;
  
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'userId' | 'createdAt'>) => Promise<string | null>;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  getTasksForDate: (date: string) => Task[];
  refreshTasks: () => Promise<void>;
  
  dailyGoals: DailyGoal[];
  addDailyGoal: (text: string) => void;
  toggleDailyGoal: (id: string) => void;
  deleteDailyGoal: (id: string) => void;
  
  notes: Note[];
  addNote: (content: string, color?: NoteColor) => void;
  updateNote: (id: string, updates: { content?: string; color?: NoteColor }) => void;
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
  VISUAL_THEME: 'productivity_visual_theme',
  HAPTIC_INTENSITY: 'productivity_haptic_intensity',
};

function groupTaskParticipants(rows: Array<{ task_id: string; user_id: string; username: string; avatar: string | null }> | null) {
  const grouped = new Map<string, TaskParticipant[]>();
  (rows ?? []).forEach((row) => {
    const list = grouped.get(row.task_id) ?? [];
    list.push({ userId: row.user_id, name: row.username, avatar: row.avatar });
    grouped.set(row.task_id, list);
  });
  return grouped;
}

async function saveSucceeded(
  operation: PromiseLike<{ error: { message: string } | null }>,
  failureMessage: string,
) {
  const { error } = await operation;
  if (!error) return true;

  console.error(failureMessage, error);
  toast.error(failureMessage);
  return false;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentView, setCurrentView] = useState<ViewType>('calendar');
  const [tasks, setTasks] = useState<Task[]>([]);
  const tasksRef = useRef<Task[]>([]);
  const manualUncheckedRef = useRef<Set<string>>(new Set());
  const autoInFlightRef = useRef<Set<string>>(new Set());
  useEffect(() => { tasksRef.current = tasks; }, [tasks]);
  const [dailyGoals, setDailyGoals] = useState<DailyGoal[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const rewardsLoadedFor = useRef<string | null>(null);
  const rewardInFlight = useRef(new Set<string>());
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitCompletions, setHabitCompletions] = useState<HabitCompletion[]>([]);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationBadge, setCelebrationBadge] = useState<Badge | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [theme, setThemeState] = useState<'light' | 'dark' | 'system'>('light');
  const [visualTheme, setVisualThemeState] = useState<VisualTheme>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.VISUAL_THEME);
    return saved === 'default' || saved === 'golden' ? saved : 'mono';
  });
  const [hapticIntensity, setHapticIntensityState] = useState<HapticIntensity>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.HAPTIC_INTENSITY);
    return (saved as HapticIntensity) || 'medium';
  });

  const isAuthenticated = !!session?.user;

  // Load all user data from Supabase
  const loadUserData = useCallback(async (userId: string) => {
    rewardsLoadedFor.current = null;
    console.log('Loading user data for:', userId);
    // Remember the user's time zone so the 11 AM "no tasks yet" reminder fires on their local clock.
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      void supabase.from('daily_nudges').upsert({ user_id: userId, timezone: tz }, { onConflict: 'user_id' }).then(() => {});
    } catch { /* ignore */ }
    try {
      // Load tasks
      const { data: tasksData, error: tasksError } = await supabase
        .from('tasks')
        .select('*');
      const { data: participantRows } = await supabase.rpc('my_task_participants');
      const participantsByTask = groupTaskParticipants(participantRows);
      
      console.log('Tasks loaded:', tasksData?.length, tasksError);
      
      if (tasksData) {
        setTasks(tasksData.map(t => ({
          id: t.id,
          userId: t.user_id,
          title: t.title,
          description: t.description || undefined,
          date: t.date,
          time: (t as any).time || undefined,
          endTime: (t as any).end_time || undefined,
          endDate: (t as any).end_date || undefined,
          allDay: (t as any).all_day ?? false,
          autoComplete: (t as any).auto_complete ?? false,
          reminderType: ((t as any).reminder_type as 'start' | 'end' | null) ?? null,
          reminderMinutes: (t as any).reminder_minutes ?? null,
          reminderAt: (t as any).reminder_at ?? null,
          toneType: (((t as any).tone_type as 'default' | 'voice') ?? 'default'),
          voiceMessage: (t as any).voice_message ?? null,
          voiceGender: ((t as any).voice_gender as 'male' | 'female' | null) ?? null,
          toneAudioUrl: (t as any).tone_audio_url ?? null,
          completed: t.completed || false,
          completedAt: t.completed_at || undefined,
          priority: (t.priority as 'low' | 'medium' | 'high') || 'medium',
          color: t.color || undefined,
          tag: t.tag || undefined,
          createdAt: t.created_at,
          isShared: t.user_id !== userId,
          participants: participantsByTask.get(t.id),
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
          color: n.color as NoteColor,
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
      const { data: badgesData, error: badgesError } = await supabase
        .from('badges')
        .select('*')
        .eq('user_id', userId);
      
      if (badgesData && !badgesError) {
        rewardsLoadedFor.current = userId;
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

  // Load or create user profile
  const loadOrCreateUserProfile = useCallback(async (authUser: SupabaseUser) => {
    const { data: userData, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();
    
    if (userData) {
      const loadedUser: User = {
        id: userData.id,
        name: userData.username,
        createdAt: userData.created_at,
        theme: (userData.theme as 'light' | 'dark' | 'system') || 'light',
        todaysFocus: userData.todays_focus || '',
        avatar: (userData as any).avatar || undefined,
        bio: (userData as any).bio || '',
        email: (userData as any).email || authUser.email || '',
        whatsapp: (userData as any).whatsapp_number || undefined,
        clockWidget: {
          enabled: userData.clock_widget_enabled ?? true,
          type: (userData.clock_widget_type as 'digital' | 'analog') || 'digital',
          style: (userData.clock_widget_style as 'modern' | 'minimal' | 'classic' | 'retro') || 'modern',
        },
      };
      setUser(loadedUser);
      setThemeState(loadedUser.theme);
      await loadUserData(authUser.id);
    } else if (!error || error.code === 'PGRST116') {
      // User doesn't exist, create profile
      // Neon Auth returns the sign-up name as `displayName`; `name` is kept for older sessions.
      const userName = authUser.user_metadata?.displayName || authUser.user_metadata?.name
        || authUser.email?.split('@')[0] || 'User';
      const { error: insertError } = await supabase.from('users').insert({
        id: authUser.id,
        username: userName,
        // Needed so friends can find this user by email when inviting them to a task.
        email: authUser.email || null,
        theme: 'light',
        todays_focus: '',
        clock_widget_enabled: true,
        clock_widget_type: 'digital',
        clock_widget_style: 'modern',
      });

      if (!insertError) {
        const newUser: User = {
          id: authUser.id,
          name: userName,
          email: authUser.email || '',
          createdAt: new Date().toISOString(),
          theme: 'light',
          todaysFocus: '',
          clockWidget: {
            enabled: true,
            type: 'digital',
            style: 'modern',
          },
        };
        setUser(newUser);
      }
    }
  }, [loadUserData]);

  // Set up auth state listener
  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        console.log('Auth state changed:', event, newSession?.user?.id);
        setSession(newSession);
        if (event === 'INITIAL_SESSION') setIsLoading(false);

        if (newSession?.user) {
          // Defer the profile loading to avoid deadlock
          setTimeout(() => {
            loadOrCreateUserProfile(newSession.user);
          }, 0);
        } else {
          // Clear user data on logout
          setUser(null);
          setTasks([]);
          setDailyGoals([]);
          setNotes([]);
          setFocusSessions([]);
          setBadges([]);
          setHabits([]);
          setHabitCompletions([]);
        }
      }
    );

    // THEN check for existing session
    // Neon Auth can abort this request when the tab loses focus, so the loading screen
    // must never wait on it alone: errors and a timeout also end loading.
    const loadingTimeout = setTimeout(() => setIsLoading(false), 8000);
    supabase.auth.getSession()
      .then(({ data: { session: existingSession } }) => {
        console.log('Existing session:', existingSession?.user?.id);
        setSession(existingSession);

        if (existingSession?.user) {
          loadOrCreateUserProfile(existingSession.user);
        }
      })
      .catch((error) => console.error('Session check failed:', error))
      .finally(() => {
        clearTimeout(loadingTimeout);
        setIsLoading(false);
      });

    return () => subscription.unsubscribe();
  }, [loadOrCreateUserProfile]);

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
    root.classList.remove('theme-liquid-glass', 'theme-aurora', 'theme-neon', 'theme-mono', 'theme-golden');
    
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

    const lastDate = sortedDates[0];
    const streakActive = lastDate === today || lastDate === yesterday;

    if (streakActive) {
      let checkDate = lastDate === today ? new Date() : new Date(Date.now() - 86400000);
      while (completedDates.has(format(checkDate, 'yyyy-MM-dd'))) {
        currentStreak++;
        checkDate = new Date(checkDate.getTime() - 86400000);
      }
    }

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

  useEffect(() => {
    if (!user || rewardsLoadedFor.current !== user.id) return;
    const earned = new Set(badges.filter(b => b.userId === user.id).map(b => b.type));
    const eligible = getNewAchievementProgress({ userId: user.id, tasks, focusSessions, notes, dailyGoals, habitCompletions, longestStreak: streakData.longestStreak })
      .filter(r => r.eligible && !earned.has(r.type) && !rewardInFlight.current.has(`${user.id}:${r.type}`));
    if (!eligible.length) return;
    const userId = user.id;
    const records = eligible.map(r => {
      rewardInFlight.current.add(`${userId}:${r.type}`);
      return { id: uuidv5(`goalpath:achievement:${userId}:${r.type}`, uuidv5.URL), user_id: userId, type: r.type, earned_at: new Date().toISOString() };
    });
    void (async () => {
      try {
        const { data, error } = await supabase.from('badges').upsert(records, { onConflict: 'id', ignoreDuplicates: true }).select('*');
        if (error) { toast.error('Rewards could not be saved', { description: error.message }); return; }
        if (rewardsLoadedFor.current !== userId) return;
        // Fetch saved records, including another tab's successful insert. Never unlock from progress alone.
        const { data: saved, error: readError } = await supabase.from('badges').select('*').eq('user_id', userId).in('type', eligible.map(r => r.type));
        if (readError || !saved) return;
        setBadges(previous => [...previous, ...saved.filter(r => !previous.some(b => b.id === r.id)).map(r => ({ id: r.id, userId: r.user_id, type: r.type as Badge['type'], earnedAt: r.earned_at, month: r.month ?? undefined }))]);
        if (data?.length) {
          const first = eligible.find(r => r.type === data[0].type);
          toast.success(first ? `${first.label} unlocked` : 'Achievement unlocked', { description: data.length > 1 ? `${data.length} new badges added to your collection` : 'Added to your achievement collection' });
        }
      } catch {
        toast.error('Rewards could not be saved');
      } finally {
        eligible.forEach(r => rewardInFlight.current.delete(`${userId}:${r.type}`));
      }
    })();
  }, [user, tasks, focusSessions, notes, dailyGoals, habitCompletions, streakData.longestStreak, badges]);

  const logout = async () => {
    console.log('Logging out');
    await supabase.auth.signOut();
  };

  /**
   * Generates (or regenerates) the spoken assistant tone for a task and stores
   * the resulting audio file reference on the task.
   */
  const ensureToneAudio = async (
    taskId: string,
    message: string,
    gender: 'male' | 'female',
  ) => {
    try {
      const { data, error } = await supabase.functions.invoke('generate-reminder-tone', {
        body: { taskId, message, gender },
      });
      if (error || !data?.path) {
        console.error('Voice tone generation failed:', error);
        toast.error('Could not create the voice reminder. The standard alert will be used.');
        return;
      }
      await supabase.from('tasks').update({ tone_audio_url: data.path } as any).eq('id', taskId);
      setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, toneAudioUrl: data.path } : t)));
    } catch (err) {
      console.error('Voice tone generation error:', err);
    }
  };

  const addTask = async (taskData: Omit<Task, 'id' | 'userId' | 'createdAt'>): Promise<string | null> => {
    if (!user) return null;

    // Colors are assigned automatically by code using a rotating palette so
    // that consecutive tasks never repeat the same hue.
    const sameDay = tasks.filter(t => t.date === taskData.date);
    const lastColor = sameDay.length
      ? sameDay[sameDay.length - 1].color
      : tasks[tasks.length - 1]?.color;
    const autoColor = pickTaskColor(tasks.length + sameDay.length, lastColor);

    const newTask: Task = {
      ...taskData,
      color: autoColor,
      id: uuidv4(),
      userId: user.id,
      createdAt: new Date().toISOString(),
    };
    newTask.reminderAt = computeReminderAt({
      date: newTask.date,
      time: newTask.time,
      endTime: newTask.endTime,
      allDay: newTask.allDay,
      reminderType: newTask.reminderType,
      reminderMinutes: newTask.reminderMinutes,
    });

    
    const saved = await saveSucceeded(supabase.from('tasks').insert({
      id: newTask.id,
      user_id: newTask.userId,
      title: newTask.title,
      description: newTask.description,
      date: newTask.date,
      time: newTask.time || null,
      end_time: newTask.endTime || null,
      end_date: newTask.endDate || null,
      all_day: newTask.allDay ?? !newTask.time,
      auto_complete: newTask.autoComplete ?? false,
      reminder_type: newTask.reminderType ?? null,
      reminder_minutes: newTask.reminderMinutes ?? null,
      reminder_at: newTask.reminderAt,
      alert_at: computeAlertAt({
        date: newTask.date,
        time: newTask.time,
        endTime: newTask.endTime,
        allDay: newTask.allDay,
        autoComplete: newTask.autoComplete,
      }),
      tone_type: newTask.toneType ?? 'default',
      voice_message: newTask.toneType === 'voice' ? (newTask.voiceMessage || newTask.title) : null,
      voice_gender: newTask.toneType === 'voice' ? (newTask.voiceGender ?? 'female') : null,
      completed: newTask.completed,
      completed_at: newTask.completedAt,
      priority: newTask.priority,
      color: newTask.color,
      tag: newTask.tag,
    }), 'Task could not be saved');
    if (!saved) return null;
    
    setTasks(prev => [...prev, newTask]);

    if (newTask.toneType === 'voice') {
      void ensureToneAudio(newTask.id, newTask.voiceMessage || newTask.title, newTask.voiceGender ?? 'female');
    }
    return newTask.id;
  };

  const updateTask = async (id: string, updates: Partial<Task>, fromAuto = false) => {
    const task = tasksRef.current.find(t => t.id === id);
    if (!task) return;

    // Shared with me: I can only tick it complete; the owner controls everything else.
    if (task.isShared) {
      if (updates.completed === undefined) return;
      const done = updates.completed;
      const next = { ...task, completed: done, completedAt: done ? new Date().toISOString() : undefined };
      tasksRef.current = tasksRef.current.map(t => t.id === id ? next : t);
      setTasks(prev => prev.map(t => t.id === id ? next : t));
      const { error } = await supabase.rpc('set_shared_task_completed', { _task_id: id, _completed: done });
      if (error) {
        tasksRef.current = tasksRef.current.map(t => t.id === id ? task : t);
        setTasks(prev => prev.map(t => t.id === id ? task : t));
        toast.error('Could not update the shared task');
      }
      return;
    }

    // User manually un-completed an auto-complete task: never re-complete it automatically.
    if (!fromAuto && updates.completed === false && task.completed) {
      manualUncheckedRef.current.add(id);
    }
    if (!fromAuto && updates.completed === true) {
      manualUncheckedRef.current.delete(id);
    }
    
    const updated = { ...task, ...updates };
    if (updates.completed === true && !task.completed) {
      updated.completedAt = new Date().toISOString();
    } else if (updates.completed === false) {
      updated.completedAt = undefined;
    }
    updated.reminderAt = computeReminderAt({
      date: updated.date,
      time: updated.time,
      endTime: updated.endTime,
      allDay: updated.allDay,
      reminderType: updated.reminderType,
      reminderMinutes: updated.reminderMinutes,
    });
    const prevAlertAt = computeAlertAt({
      date: task.date,
      time: task.time,
      endTime: task.endTime,
      allDay: task.allDay,
      autoComplete: task.autoComplete,
    });
    const nextAlertAt = computeAlertAt({
      date: updated.date,
      time: updated.time,
      endTime: updated.endTime,
      allDay: updated.allDay,
      autoComplete: updated.autoComplete,
    });
    // Re-arm the reminder when the schedule or reminder settings change.
    const rescheduled = updated.reminderAt !== task.reminderAt;

    // Optimistic update so the checkbox responds instantly and never flickers back.
    tasksRef.current = tasksRef.current.map(t => t.id === id ? updated : t);
    setTasks(prev => prev.map(t => t.id === id ? updated : t));
    
    const saved = await saveSucceeded(supabase.from('tasks').update({
      title: updated.title,
      description: updated.description,
      date: updated.date,
      time: updated.time || null,
      end_time: updated.endTime || null,
      end_date: updated.endDate || null,
      all_day: updated.allDay ?? !updated.time,
      auto_complete: updated.autoComplete ?? false,
      reminder_type: updated.reminderType ?? null,
      reminder_minutes: updated.reminderMinutes ?? null,
      reminder_at: updated.reminderAt,
      alert_at: nextAlertAt,
      ...(nextAlertAt !== prevAlertAt ? { alert_sent_at: null } : {}),
      tone_type: updated.toneType ?? 'default',
      voice_message: updated.toneType === 'voice' ? (updated.voiceMessage || updated.title) : null,
      voice_gender: updated.toneType === 'voice' ? (updated.voiceGender ?? 'female') : null,
      ...(rescheduled ? { reminder_sent_at: null } : {}),
      completed: updated.completed,
      completed_at: updated.completedAt ?? null,
      priority: updated.priority,
      color: updated.color,
      tag: updated.tag,
    }).eq('id', id), 'Task changes could not be saved');
    if (!saved) {
      // Roll back only if nothing newer replaced this change.
      const current = tasksRef.current.find(t => t.id === id);
      if (current === updated) {
        tasksRef.current = tasksRef.current.map(t => t.id === id ? task : t);
        setTasks(prev => prev.map(t => t.id === id ? task : t));
      }
      return;
    }

    const voiceChanged =
      updated.toneType === 'voice' &&
      (task.toneType !== 'voice' ||
        !updated.toneAudioUrl ||
        (updated.voiceMessage || updated.title) !== (task.voiceMessage || task.title) ||
        updated.voiceGender !== task.voiceGender);
    if (voiceChanged) {
      void ensureToneAudio(id, updated.voiceMessage || updated.title, updated.voiceGender ?? 'female');
    }
  };

  // Auto-complete engine: tasks flagged with autoComplete are marked done
  // only after their real end (end date + end time, or start + 1h fallback).
  useEffect(() => {
    if (!user) return;
    const tick = () => {
      const now = new Date();
      tasksRef.current.forEach((t) => {
        if (!t.autoComplete || t.completed) return;
        if (manualUncheckedRef.current.has(t.id)) return;
        if (autoInFlightRef.current.has(t.id)) return;
        const endDay = t.endDate && t.endDate > t.date ? t.endDate : t.date;
        const [y, mo, d] = endDay.split('-').map(Number);
        if (!y || !mo || !d) return;
        let end: Date;
        const ref = t.endTime || t.time;
        if (t.allDay || !ref) {
          end = new Date(y, mo - 1, d + 1, 0, 0, 0); // after the day is over
        } else {
          const [h, m] = ref.split(':').map(Number);
          if (Number.isNaN(h)) return;
          end = new Date(y, mo - 1, d, h, m || 0, 0);
          if (!t.endTime) end = new Date(end.getTime() + 60 * 60000);
          // End time earlier than start on the same day means it crosses midnight.
          if (t.endTime && t.time && endDay === t.date && t.endTime < t.time) {
            end = new Date(end.getTime() + 24 * 60 * 60000);
          }
        }
        if (now < end) return;
        autoInFlightRef.current.add(t.id);
        void updateTask(t.id, { completed: true }, true).finally(() => {
          autoInFlightRef.current.delete(t.id);
        });
      });
    };
    tick();
    const interval = setInterval(tick, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);



  const deleteTask = async (id: string) => {
    if (tasksRef.current.find(t => t.id === id)?.isShared) {
      toast.error('Only the task owner can delete a shared task');
      return;
    }
    const saved = await saveSucceeded(
      supabase.from('tasks').delete().eq('id', id),
      'Task could not be deleted',
    );
    if (!saved) return;
    setTasks(prev => prev.filter(task => task.id !== id));
  };

  const getTasksForDate = (date: string) => {
    return tasks.filter(t => t.date === date);
  };

  const refreshTasks = async () => {
    if (!user) return;
    const { data: tasksData } = await supabase
      .from('tasks')
      .select('*');
    const { data: participantRows } = await supabase.rpc('my_task_participants');
    const participantsByTask = groupTaskParticipants(participantRows);
    
    if (tasksData) {
      setTasks(tasksData.map(t => ({
        id: t.id,
        userId: t.user_id,
        title: t.title,
        description: t.description || undefined,
        date: t.date,
        time: (t as any).time || undefined,
        endTime: (t as any).end_time || undefined,
        endDate: (t as any).end_date || undefined,
        allDay: (t as any).all_day ?? false,
        autoComplete: (t as any).auto_complete ?? false,
        reminderType: ((t as any).reminder_type as 'start' | 'end' | null) ?? null,
        reminderMinutes: (t as any).reminder_minutes ?? null,
        reminderAt: (t as any).reminder_at ?? null,
        toneType: (((t as any).tone_type as 'default' | 'voice') ?? 'default'),
        voiceMessage: (t as any).voice_message ?? null,
        voiceGender: ((t as any).voice_gender as 'male' | 'female' | null) ?? null,
        toneAudioUrl: (t as any).tone_audio_url ?? null,
        completed: t.completed || false,
        completedAt: t.completed_at || undefined,
        priority: (t.priority as 'low' | 'medium' | 'high') || 'medium',
        color: t.color || undefined,
        tag: t.tag || undefined,
        createdAt: t.created_at,
          isShared: t.user_id !== user.id,
          participants: participantsByTask.get(t.id),
      })));
    }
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
    
    const saved = await saveSucceeded(supabase.from('daily_goals').insert({
      id: newGoal.id,
      user_id: newGoal.userId,
      text: newGoal.text,
      completed: newGoal.completed,
      date: newGoal.date,
    }), 'Goal could not be saved');
    if (!saved) return;
    
    setDailyGoals(prev => [...prev, newGoal]);
  };

  const toggleDailyGoal = async (id: string) => {
    const goal = dailyGoals.find(g => g.id === id);
    if (!goal) return;
    
    const newCompleted = !goal.completed;
    const saved = await saveSucceeded(
      supabase.from('daily_goals').update({ completed: newCompleted }).eq('id', id),
      'Goal changes could not be saved',
    );
    if (!saved) return;
    
    setDailyGoals(prev => prev.map(g =>
      g.id === id ? { ...g, completed: newCompleted } : g
    ));
  };

  const deleteDailyGoal = async (id: string) => {
    const saved = await saveSucceeded(
      supabase.from('daily_goals').delete().eq('id', id),
      'Goal could not be deleted',
    );
    if (!saved) return;
    setDailyGoals(prev => prev.filter(goal => goal.id !== id));
  };

  const addNote = async (content: string, color: NoteColor = 'lavender') => {
    if (!user) return;
    const newNote: Note = {
      id: uuidv4(),
      userId: user.id,
      content,
      pinned: false,
      color,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    const saved = await saveSucceeded(supabase.from('notes').insert({
      id: newNote.id,
      user_id: newNote.userId,
      content: newNote.content,
      pinned: newNote.pinned,
      color: newNote.color,
    }), 'Note could not be saved');
    if (!saved) return;
    
    setNotes(prev => [...prev, newNote]);
  };

  const updateNote = async (id: string, updates: { content?: string; color?: NoteColor }) => {
    const now = new Date().toISOString();
    const databaseUpdates = {
      ...(updates.content !== undefined ? { content: updates.content } : {}),
      ...(updates.color !== undefined ? { color: updates.color } : {}),
      updated_at: now,
    };
    const saved = await saveSucceeded(
      supabase.from('notes').update(databaseUpdates).eq('id', id),
      'Note changes could not be saved',
    );
    if (!saved) return;
    
    setNotes(prev => prev.map(note =>
      note.id === id ? { ...note, ...updates, updatedAt: now } : note
    ));
  };

  const deleteNote = async (id: string) => {
    const saved = await saveSucceeded(
      supabase.from('notes').delete().eq('id', id),
      'Note could not be deleted',
    );
    if (!saved) return;
    setNotes(prev => prev.filter(note => note.id !== id));
  };

  const toggleNotePin = async (id: string) => {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    
    const newPinned = !note.pinned;
    const saved = await saveSucceeded(
      supabase.from('notes').update({ pinned: newPinned }).eq('id', id),
      'Note pin could not be saved',
    );
    if (!saved) return;
    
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
    
    const saved = await saveSucceeded(supabase.from('focus_sessions').insert({
      id: newSession.id,
      user_id: newSession.userId,
      task_id: newSession.taskId,
      duration: newSession.duration,
      completed_at: newSession.completedAt,
    }), 'Focus session could not be saved');
    if (!saved) return;
    
    setFocusSessions(prev => [...prev, newSession]);
  };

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
    
    const saved = await saveSucceeded(supabase.from('habits').insert({
      id: newHabit.id,
      user_id: newHabit.userId,
      name: newHabit.name,
      icon: newHabit.icon,
      color: newHabit.color,
      frequency: newHabit.frequency,
    }), 'Habit could not be saved');
    if (!saved) return;
    
    setHabits(prev => [...prev, newHabit]);
  };

  const deleteHabit = async (id: string) => {
    const completionsDeleted = await saveSucceeded(
      supabase.from('habit_completions').delete().eq('habit_id', id),
      'Habit could not be deleted',
    );
    if (!completionsDeleted) return;
    const habitDeleted = await saveSucceeded(
      supabase.from('habits').delete().eq('id', id),
      'Habit could not be deleted',
    );
    if (!habitDeleted) return;
    
    setHabits(prev => prev.filter(habit => habit.id !== id));
    setHabitCompletions(prev => prev.filter(c => c.habitId !== id));
  };

  const toggleHabitCompletion = async (habitId: string, date: string) => {
    if (!user) return;
    const existing = habitCompletions.find(c => c.habitId === habitId && c.date === date);
    
    if (existing) {
      const saved = await saveSucceeded(
        supabase.from('habit_completions').delete().eq('id', existing.id),
        'Habit progress could not be saved',
      );
      if (!saved) return;
      setHabitCompletions(prev => prev.filter(c => c.id !== existing.id));
    } else {
      const newCompletion: HabitCompletion = {
        id: uuidv4(),
        habitId,
        userId: user.id,
        date,
        completedAt: new Date().toISOString(),
      };
      
      const saved = await saveSucceeded(supabase.from('habit_completions').insert({
        id: newCompletion.id,
        habit_id: newCompletion.habitId,
        user_id: newCompletion.userId,
        date: newCompletion.date,
        completed_at: newCompletion.completedAt,
      }), 'Habit progress could not be saved');
      if (!saved) return;
      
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
      const saved = await saveSucceeded(
        supabase.from('users').update({ theme: newTheme }).eq('id', user.id),
        'Theme preference could not be saved',
      );
      if (!saved) return;
      setUser({ ...user, theme: newTheme });
    }
  };

  const setTodaysFocus = async (focus: string) => {
    if (user) {
      const saved = await saveSucceeded(
        supabase.from('users').update({ todays_focus: focus }).eq('id', user.id),
        "Today's focus could not be saved",
      );
      if (!saved) return;
      setUser({ ...user, todaysFocus: focus });
    }
  };

  const updateClockWidget = async (settings: ClockWidgetSettings) => {
    if (user) {
      const saved = await saveSucceeded(supabase.from('users').update({
        clock_widget_enabled: settings.enabled,
        clock_widget_type: settings.type,
        clock_widget_style: settings.style,
      }).eq('id', user.id), 'Clock settings could not be saved');
      if (!saved) return;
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
      setUser,
      session,
      isAuthenticated,
      logout,
      isLoading,
      currentView,
      setCurrentView,
      tasks,
      addTask,
      updateTask,
      deleteTask,
      getTasksForDate,
      refreshTasks,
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
