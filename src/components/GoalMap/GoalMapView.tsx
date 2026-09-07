import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Map as MapIcon, Trophy, Zap, Layers, Calendar as CalendarIcon, Sparkles } from 'lucide-react';
import { useGoalMaps, useMemories, GoalMap, GoalMapMemory } from './hooks';
import { THEMES, ThemeId, DIFFICULTY_META } from './themes';
import { CreateMapWizard } from './CreateMapWizard';
import { MapJourneyView } from './MapJourneyView';
import { supabase } from '@/integrations/supabase/client';
import { format, parseISO } from 'date-fns';

type Tab = 'active' | 'completed' | 'memories';

export function GoalMapView() {
  const { maps, refresh } = useGoalMaps();
  const { memories, refresh: refreshMemories } = useMemories();
  const [tab, setTab] = useState<Tab>('active');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [openMap, setOpenMap] = useState<GoalMap | null>(null);

  const active = maps.filter((m) => m.status === 'active');
  const completed = maps.filter((m) => m.status === 'completed');

  const totalXp = maps.reduce((sum, m) => sum + (m.xp_earned ?? 0), 0);
  const [levelsCompleted, setLevelsCompleted] = useState<number | null>(null);
  React.useEffect(() => {
    (async () => {
      const { count } = await supabase
        .from('goal_map_levels')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'completed');
      setLevelsCompleted(count ?? 0);
    })();
  }, [maps]);

  if (openMap) {
    return (
      <MapJourneyView
        map={openMap}
        onBack={() => setOpenMap(null)}
        onRefresh={() => {
          refresh();
          refreshMemories();
        }}
      />
    );
  }

  const shownMaps = tab === 'active' ? active : tab === 'completed' ? completed : [];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Hero header */}
      <div className="ios-card p-5 sm:p-7 overflow-hidden relative">
        <div className="absolute inset-0 opacity-30 pointer-events-none">
          <div className="absolute -top-10 -right-10 w-60 h-60 rounded-full bg-gradient-to-br from-fuchsia-500/30 to-purple-600/30 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 w-60 h-60 rounded-full bg-gradient-to-br from-cyan-500/30 to-blue-600/30 blur-3xl" />
        </div>
        <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
              <Sparkles className="w-3.5 h-3.5" /> Adventure Mode
            </div>
            <h1 className="text-[26px] sm:text-[34px] font-semibold tracking-[-0.02em] mt-1 text-foreground">
              Goal Maps
            </h1>
            <p className="text-muted-foreground text-sm mt-1 max-w-md">
              Turn your goals into epic journeys. Unlock levels. Reach legendary destinations.
            </p>
          </div>
          <button
            onClick={() => setWizardOpen(true)}
            className="self-start sm:self-end inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-sm active:scale-95 transition-transform"
          >
            <Plus className="w-4 h-4" /> New Map
          </button>
        </div>

        {/* Stats */}
        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          <StatTile icon={Zap} label="Total XP" value={totalXp} accent="from-amber-400 to-orange-500" />
          <StatTile
            icon={Trophy}
            label="Completed Maps"
            value={completed.length}
            accent="from-emerald-400 to-teal-500"
          />
          <StatTile
            icon={Layers}
            label="Levels Cleared"
            value={levelsCompleted ?? 0}
            accent="from-sky-400 to-indigo-500"
          />
          <StatTile
            icon={MapIcon}
            label="Active Maps"
            value={active.length}
            accent="from-fuchsia-400 to-purple-500"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['active', 'completed', 'memories'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-full text-sm font-semibold capitalize transition-all whitespace-nowrap ${
              tab === t
                ? 'bg-primary text-primary-foreground shadow-glow'
                : 'bg-card/60 backdrop-blur hover:bg-accent border border-border/40'
            }`}
          >
            {t === 'active' && `Active (${active.length})`}
            {t === 'completed' && `Completed (${completed.length})`}
            {t === 'memories' && `Memories (${memories.length})`}
          </button>
        ))}
      </div>

      {/* Content */}
      {tab !== 'memories' ? (
        shownMaps.length === 0 ? (
          <EmptyState
            title={tab === 'active' ? 'No active maps yet' : 'No completed maps yet'}
            subtitle={
              tab === 'active'
                ? 'Create your first map and start an unforgettable journey.'
                : 'Finish a map to see it here as a trophy.'
            }
            cta={tab === 'active' ? 'Create First Map' : undefined}
            onCta={() => setWizardOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {shownMaps.map((m, i) => (
              <MapCard key={m.id} map={m} index={i} onOpen={() => setOpenMap(m)} />
            ))}
          </div>
        )
      ) : memories.length === 0 ? (
        <EmptyState title="No memories yet" subtitle="Completed journeys are saved here forever." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {memories.map((m, i) => (
            <MemoryCard key={m.id} memory={m} index={i} />
          ))}
        </div>
      )}

      <CreateMapWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onCreated={(mapId) => {
          setWizardOpen(false);
          refresh().then(() => {
            // jump straight into the new map
            supabase
              .from('goal_maps')
              .select('*')
              .eq('id', mapId)
              .single()
              .then(({ data }) => data && setOpenMap(data as GoalMap));
          });
        }}
      />
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="rounded-2xl p-3 sm:p-4 bg-card/70 backdrop-blur border border-border/40">
      <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-[10px] bg-gradient-to-b ${accent} ring-1 ring-inset ring-white/25 shadow-sm flex items-center justify-center mb-2`}>
        <Icon className="w-4 h-4 text-white" strokeWidth={2.2} />
      </div>
      <div className="text-xl sm:text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
      <div className="text-[11px] sm:text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function MapCard({ map, index, onOpen }: { map: GoalMap; index: number; onOpen: () => void }) {
  const theme = THEMES[(map.theme as ThemeId) ?? 'fantasy'] ?? THEMES.fantasy;
  const diff = DIFFICULTY_META[map.difficulty];
  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      onClick={onOpen}
      className="text-left rounded-3xl overflow-hidden border border-border/40 shadow-lg group relative"
    >
      <div className="h-32 relative" style={{ background: theme.background }}>
        <div className="absolute inset-0 flex items-center justify-center text-6xl drop-shadow-xl group-hover:scale-110 transition-transform">
          {theme.emoji}
        </div>
        <div className="absolute top-2 right-2 px-2 py-1 rounded-full bg-black/50 backdrop-blur text-white text-[10px] font-bold flex items-center gap-1">
          <span>{diff.emoji}</span>
          {diff.label}
        </div>
        {map.status === 'completed' && (
          <div className="absolute top-2 left-2 px-2 py-1 rounded-full bg-emerald-500/90 text-white text-[10px] font-bold flex items-center gap-1">
            <Trophy className="w-3 h-3" /> Complete
          </div>
        )}
      </div>
      <div className="p-4 bg-card/80 backdrop-blur">
        <h3 className="font-semibold tracking-tight truncate">{map.name}</h3>
        <p className="text-xs text-muted-foreground truncate mt-0.5">→ {map.final_destination}</p>
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-500" /> {map.xp_earned} XP
          </span>
          {map.due_date && (
            <span className="flex items-center gap-1">
              <CalendarIcon className="w-3 h-3" /> {format(parseISO(map.due_date), 'MMM d')}
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
}

function MemoryCard({ memory, index }: { memory: GoalMapMemory; index: number }) {
  const theme = THEMES[(memory.theme as ThemeId) ?? 'fantasy'] ?? THEMES.fantasy;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="rounded-3xl overflow-hidden border border-border/40 shadow-lg"
    >
      <div className="p-5 relative" style={{ background: theme.background }}>
        <div className="flex items-center gap-3 text-white">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center text-3xl">
            {theme.emoji}
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-white/70">Completed Journey</div>
            <h3 className="text-lg font-bold">{memory.name}</h3>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-white text-center">
          <MiniStat label="Levels" value={memory.total_levels} />
          <MiniStat label="Days" value={memory.time_taken_days} />
          <MiniStat label="XP" value={memory.xp_earned} />
        </div>
      </div>
      <div className="p-4 bg-card/80 backdrop-blur">
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Timeline</div>
        <ol className="space-y-1.5 max-h-40 overflow-y-auto">
          {memory.timeline?.map((t, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
              <span className="flex-1">{t.label}</span>
              <span className="text-xs text-muted-foreground shrink-0">
                {format(new Date(t.at), 'MMM d')}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </motion.div>
  );
}

function MiniStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl bg-white/15 backdrop-blur py-2">
      <div className="text-lg font-extrabold">{value}</div>
      <div className="text-[10px] uppercase tracking-wider opacity-80">{label}</div>
    </div>
  );
}

function EmptyState({
  title,
  subtitle,
  cta,
  onCta,
}: {
  title: string;
  subtitle: string;
  cta?: string;
  onCta?: () => void;
}) {
  return (
    <div className="ios-card p-10 text-center">
      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center">
        <MapIcon className="w-8 h-8 text-white" />
      </div>
      <h3 className="text-lg font-semibold tracking-tight mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground mb-5">{subtitle}</p>
      {cta && (
        <button
          onClick={onCta}
          className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90"
        >
          {cta}
        </button>
      )}
    </div>
  );
}
