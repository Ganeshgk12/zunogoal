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
import { worldArtwork, kingdomWorld, gameProps } from './worldArtwork';
import { MotionConfig } from 'framer-motion';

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
    <MotionConfig reducedMotion="user"><div className="adventure-world space-y-6">
      <section className="adventure-banner">
        <img src={kingdomWorld} alt="Castle, forest and waterfalls along an adventure trail" width={1024} height={1920} />
        <div className="adventure-banner-content">
          <p className="adventure-gold flex items-center gap-2 text-xs font-bold uppercase"><Sparkles className="h-4 w-4" />Adventure journal</p>
          <h1 className="mt-3 text-4xl font-bold">Goal Maps</h1>
          <p className="mt-3 max-w-sm text-sm leading-6">Your next great adventure starts with a single quest.</p>
          <Button className="adventure-cta mt-5" onClick={() => setWizardOpen(true)}><Plus />New adventure</Button>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-4 border-y border-border py-5 sm:grid-cols-4">
        <StatTile icon={Zap} label="Total XP" value={totalXp} accent="text-ios-yellow" />
        <StatTile icon={Trophy} label="Journeys conquered" value={completed.length} accent="text-ios-green" />
        <StatTile icon={Layers} label="Quests cleared" value={levelsCompleted ?? 0} accent="text-ios-teal" />
        <StatTile icon={MapIcon} label="Active adventures" value={active.length} accent="text-ios-pink" />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['active', 'completed', 'memories'] as Tab[]).map((t) => (
          <Button
            variant={tab === t ? 'secondary' : 'ghost'}
            aria-pressed={tab === t}
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-full text-sm font-semibold capitalize transition-all whitespace-nowrap ${
              tab === t
                ? 'bg-primary text-primary-foreground'
                : 'bg-card/60 backdrop-blur hover:bg-accent border border-border/40'
            }`}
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
    </div></MotionConfig>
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
  return <div className="flex items-center gap-3"><Icon className={`h-6 w-6 shrink-0 ${accent}`} /><div><p className="text-2xl font-bold tabular-nums">{value}</p><p className="text-xs text-muted-foreground">{label}</p></div></div>;
}

function MapCard({ map, index, onOpen }: { map: GoalMap; index: number; onOpen: () => void }) {
  const theme = THEMES[map.theme as ThemeId] ?? THEMES.fantasy;
  const diff = DIFFICULTY_META[map.difficulty];
  return <motion.div initial={{ opacity: 0, y: 35 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .08, type: 'spring', stiffness: 140, damping: 18 }} whileHover={{ y: -6 }}>
    <Button variant="ghost" onClick={onOpen} className="adventure-card group h-auto w-full flex-col items-stretch gap-0 overflow-hidden whitespace-normal rounded-lg border border-border bg-card p-0 text-left">
      <div className="adventure-cover"><img src={worldArtwork[theme.id]} alt={theme.name} width={480} height={512} loading="lazy" /><span className="adventure-tag absolute right-3 top-3 z-10 rounded-md px-2 py-1 text-[10px] font-bold">{diff.emoji} {diff.label}</span><div className="adventure-cover-label"><p className="adventure-gold mb-1 text-[10px] font-bold uppercase">{theme.name}</p><h3 className="text-xl font-bold">{map.name}</h3></div></div>
      <div className="w-full p-4"><p className="flex items-start gap-2 text-xs text-muted-foreground"><Trophy className="h-4 w-4 shrink-0 text-ios-yellow" />{map.final_destination}</p><div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs"><span className="flex items-center gap-1 text-ios-yellow"><Zap className="h-4 w-4" />{map.xp_earned} XP</span><span className="font-semibold">{map.status === 'completed' ? 'Journey conquered' : 'Continue adventure'} →</span></div>{map.due_date && <p className="mt-2 text-[10px] text-muted-foreground">Due {format(parseISO(map.due_date), 'MMM d')}</p>}</div>
    </Button>
  </motion.div>;
}

function MemoryCard({ memory, index }: { memory: GoalMapMemory; index: number }) {
  const theme = THEMES[(memory.theme as ThemeId) ?? 'fantasy'] ?? THEMES.fantasy;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      <div className="p-5 relative" style={{ backgroundImage: `linear-gradient(hsl(var(--game-night) / .72), hsl(var(--game-night) / .86)), url(${worldArtwork[theme.id]})`, backgroundSize: 'cover' }}>
        <div className="flex items-center gap-3 text-primary-foreground">
          <div className="w-14 h-14 rounded-2xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center text-3xl">
            {theme.emoji}
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-primary-foreground/70">Completed Journey</div>
            <h3 className="text-lg font-bold">{memory.name}</h3>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-primary-foreground text-center">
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
    <div className="rounded-xl bg-primary-foreground/15 backdrop-blur py-2">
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
  return <div className="flex flex-col items-center py-10 text-center"><motion.img src={gameProps.treasure} width={160} height={160} alt="Adventure treasure chest" className="mb-4 h-32 w-32 object-contain" animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity }} /><h3 className="text-lg font-semibold">{title}</h3><p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>{cta && <Button className="mt-5" onClick={onCta}><Plus />{cta}</Button>}</div>;
}
