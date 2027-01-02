import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useApp } from '@/contexts/AppContext';
import { DIFFICULTY_XP } from './themes';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'legendary';
export type MapStatus = 'active' | 'completed' | 'archived';
export type LevelStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export interface GoalMap {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  final_destination: string;
  due_date: string | null;
  category: string | null;
  difficulty: Difficulty;
  theme: string;
  cover_color: string | null;
  status: MapStatus;
  started_at: string;
  completed_at: string | null;
  xp_earned: number;
  created_at: string;
  updated_at: string;
}

export interface GoalMapLevel {
  id: string;
  map_id: string;
  user_id: string;
  level_number: number;
  title: string;
  description: string | null;
  reward_badge: string | null;
  notes: string | null;
  completion_criteria: string | null;
  status: LevelStatus;
  completed_at: string | null;
}

export interface GoalMapMemory {
  id: string;
  user_id: string;
  map_id: string | null;
  name: string;
  theme: string;
  difficulty: Difficulty;
  started_at: string;
  completed_at: string;
  total_levels: number;
  time_taken_days: number;
  xp_earned: number;
  achievement_card: Record<string, unknown>;
  timeline: Array<{ at: string; label: string }>;
  created_at: string;
}

export function useGoalMaps() {
  const { user } = useApp();
  const [maps, setMaps] = useState<GoalMap[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user?.id) return;
    const { data, error } = await supabase
      .from('goal_maps')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setMaps(data as GoalMap[]);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { maps, loading, refresh };
}

export function useGoalMapLevels(mapId: string | null) {
  const [levels, setLevels] = useState<GoalMapLevel[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!mapId) {
      setLevels([]);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('goal_map_levels')
      .select('*')
      .eq('map_id', mapId)
      .order('level_number', { ascending: true });
    if (!error && data) setLevels(data as GoalMapLevel[]);
    setLoading(false);
  }, [mapId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { levels, loading, refresh };
}

export function useMemories() {
  const { user } = useApp();
  const [memories, setMemories] = useState<GoalMapMemory[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user?.id) return;
    const { data, error } = await supabase
      .from('goal_map_memories')
      .select('*')
      .order('completed_at', { ascending: false });
    if (!error && data) setMemories(data as unknown as GoalMapMemory[]);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { memories, loading, refresh };
}

export interface NewLevelInput {
  title: string;
  description?: string;
  reward_badge?: string;
  notes?: string;
  completion_criteria?: string;
}

export async function createGoalMap(
  userId: string,
  payload: {
    name: string;
    description?: string;
    final_destination: string;
    due_date?: string;
    category?: string;
    difficulty: Difficulty;
    theme: string;
  },
  levels: NewLevelInput[],
): Promise<{ mapId: string | null; error: string | null }> {
  const { data: map, error } = await supabase
    .from('goal_maps')
    .insert({
      user_id: userId,
      name: payload.name,
      description: payload.description ?? null,
      final_destination: payload.final_destination,
      due_date: payload.due_date ?? null,
      category: payload.category ?? null,
      difficulty: payload.difficulty,
      theme: payload.theme,
      status: 'active',
    })
    .select('*')
    .single();
  if (error || !map) return { mapId: null, error: error?.message ?? 'Failed to create' };

  const rows = levels.map((l, idx) => ({
    map_id: map.id,
    user_id: userId,
    level_number: idx + 1,
    title: l.title,
    description: l.description ?? null,
    reward_badge: l.reward_badge ?? null,
    notes: l.notes ?? null,
    completion_criteria: l.completion_criteria ?? null,
    status: (idx === 0 ? 'available' : 'locked') as LevelStatus,
  }));
  if (rows.length) {
    const { error: lErr } = await supabase.from('goal_map_levels').insert(rows);
    if (lErr) {
      // A map without levels cannot be played, so take it back.
      await supabase.from('goal_maps').delete().eq('id', map.id);
      return { mapId: null, error: lErr.message };
    }
  }
  return { mapId: map.id, error: null };
}

export async function completeLevel(
  map: GoalMap,
  level: GoalMapLevel,
  allLevels: GoalMapLevel[],
): Promise<{ mapCompleted: boolean; error: string | null }> {
  // 1. Mark this level completed
  const { error: e1 } = await supabase
    .from('goal_map_levels')
    .update({ status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', level.id);
  if (e1) return { mapCompleted: false, error: e1.message };

  // When a later step fails, reopen the level so it can be completed again.
  const undo = async (message: string) => {
    await supabase.from('goal_map_levels').update({ status: 'available', completed_at: null }).eq('id', level.id);
    return { mapCompleted: false, error: message };
  };

  const xpGain = DIFFICULTY_XP[map.difficulty];

  // 2. Unlock next level if any
  const next = allLevels.find((l) => l.level_number === level.level_number + 1);
  if (next) {
    const { error: unlockError } = await supabase
      .from('goal_map_levels')
      .update({ status: 'available' })
      .eq('id', next.id);
    if (unlockError) return undo(unlockError.message);
  }

  const newXp = map.xp_earned + xpGain;
  const isFinal = !next;

  if (isFinal) {
    const completedAt = new Date().toISOString();
    // Build timeline + memory
    const completedLevels = allLevels.map((l) =>
      l.id === level.id
        ? { at: completedAt, label: `Level ${l.level_number}: ${l.title}` }
        : { at: l.completed_at ?? completedAt, label: `Level ${l.level_number}: ${l.title}` },
    );
    const timeline = [
      { at: map.started_at, label: 'Journey Started' },
      ...completedLevels,
      { at: completedAt, label: 'Journey Completed' },
    ];
    const started = new Date(map.started_at).getTime();
    const finished = new Date(completedAt).getTime();
    const days = Math.max(1, Math.round((finished - started) / 86400000));

    const memoryId = crypto.randomUUID();
    const { error: memoryError } = await supabase.from('goal_map_memories').insert({
      id: memoryId,
      user_id: map.user_id,
      map_id: map.id,
      name: map.name,
      theme: map.theme,
      difficulty: map.difficulty,
      started_at: map.started_at,
      completed_at: completedAt,
      total_levels: allLevels.length,
      time_taken_days: days,
      xp_earned: newXp,
      achievement_card: {
        final_destination: map.final_destination,
        description: map.description,
      },
      timeline,
    });
    if (memoryError) return undo(memoryError.message);

    const { error: mapError } = await supabase
      .from('goal_maps')
      .update({ status: 'completed', completed_at: completedAt, xp_earned: newXp })
      .eq('id', map.id);
    if (mapError) {
      await supabase.from('goal_map_memories').delete().eq('id', memoryId);
      return undo(mapError.message);
    }
    return { mapCompleted: true, error: null };
  } else {
    const { error: xpError } = await supabase.from('goal_maps').update({ xp_earned: newXp }).eq('id', map.id);
    if (xpError) return undo(xpError.message);
    return { mapCompleted: false, error: null };
  }
}

export async function deleteGoalMap(mapId: string) {
  const { error } = await supabase.from('goal_maps').delete().eq('id', mapId);
  if (error) throw new Error(error.message);
}
