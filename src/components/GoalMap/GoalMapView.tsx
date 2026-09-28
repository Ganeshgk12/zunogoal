import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Map as MapIcon, Trophy, Zap, Layers, Calendar as CalendarIcon, Sparkles } from 'lucide-react';
import { useGoalMaps, useMemories, GoalMap, GoalMapMemory } from './hooks';
import { THEMES, ThemeId, DIFFICULTY_META } from './themes';
import { CreateMapWizard } from './CreateMapWizard';
import { MapJourneyView } from './MapJourneyView';
import { supabase } from '@/integrations/supabase/client';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';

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
      <div className="ios-card relative overflow-hidden p-5 sm:p-7">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-ios-orange to-ios-teal" />
        <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
              <Sparkles className="w-3.5 h-3.5" /> Adventure Mode
            </div>
            <h1 className="mt-1 font-display text-[30px] text-foreground sm:text-[38px]">
              Goal Maps
            </h1>
            <p className="text-muted-foreground text-sm mt-1 max-w-md">
              Turn your goals into epic journeys. Unlock levels. Reach legendary destinations.
            </p>
          </div>
          <Button
            onClick={() => setWizardOpen(true)}
            className="self-start rounded-xl px-4 sm:self-end sm:px-5"
          >
            <Plus className="w-4 h-4" /> New Map
          </Button>
        </div>

        {/* Stats */}
        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          <StatTile icon={Zap} label="Total XP" value={totalXp} accent="warm" />
          <StatTile
            icon={Trophy}
            label="Completed Maps"
            value={completed.length}
            accent="cool"
          />
          <StatTile
            icon={Layers}
            label="Levels Cleared"
            value={levelsCompleted ?? 0}
            accent="blue"
          />
          <StatTile
            icon={MapIcon}
            label="Active Maps"
            value={active.length}
            accent="coral"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['active', 'completed', 'memories'] as Tab[]).map((t) => (
          <Button
            key={t}
            type="button"
            variant={tab === t ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTab(t)}
            className="rounded-xl px-4 capitalize"
          >
            {t === 'active' && `Active (${active.length})`}
            {t === 'completed' && `Completed (${completed.length})`}
            {t === 'memories' && `Memories (${memories.length})`}
          </Button>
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
  accent: 'warm' | 'cool' | 'blue' | 'coral';
}) {
  const accentClass = {
    warm: 'bg-ios-yellow/15 text-ios-yellow',
    cool: 'bg-ios-green/15 text-ios-green',
    blue: 'bg-ios-blue/15 text-ios-blue',
    coral: 'bg-primary/15 text-primary',
  }[accent];
  return (
    <div className="rounded-xl border border-border/70 bg-card/70 p-3 backdrop-blur sm:p-4">
      <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg sm:h-9 sm:w-9 ${accentClass}`}>
        <Icon className="h-4 w-4" strokeWidth={2.2} />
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
        <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full border border-border/50 bg-popover/80 px-2 py-1 text-[10px] font-bold text-popover-foreground backdrop-blur">
          <span>{diff.emoji}</span>
          {diff.label}
        </div>
        {map.status === 'completed' && (
          <div className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-ios-green px-2 py-1 text-[10px] font-bold text-primary-foreground">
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
      <div className="icon-tile mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl">
        <MapIcon className="h-8 w-8 text-primary-foreground" />
      </div>
      <h3 className="text-lg font-semibold tracking-tight mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground mb-5">{subtitle}</p>
      {cta && (
        <Button
          onClick={onCta}
          className="rounded-xl px-5"
        >
          {cta}
        </Button>
      )}
    </div>
  );
}
