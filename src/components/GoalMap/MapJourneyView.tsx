import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Lock, Check, Trophy, Trash2, Navigation, Star, Zap, Flag, LoaderCircle } from 'lucide-react';
import { GoalMap, GoalMapLevel, useGoalMapLevels, completeLevel, deleteGoalMap } from './hooks';
import { THEMES, ThemeId, DIFFICULTY_META, DIFFICULTY_XP } from './themes';
import { gameProps, worldArtwork, kingdomWorld } from './worldArtwork';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';

interface Props { map: GoalMap; onBack: () => void; onRefresh: () => void; }

export function MapJourneyView({ map: initialMap, onBack, onRefresh }: Props) {
  const [map, setMap] = useState(initialMap);
  const { levels, loading, refresh } = useGoalMapLevels(map.id);
  const [selected, setSelected] = useState<GoalMapLevel | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [reward, setReward] = useState<string | null>(null);
  const flightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const theme = THEMES[map.theme as ThemeId] ?? THEMES.fantasy;
  const completedCount = levels.filter(l => l.status === 'completed').length;
  const progress = levels.length ? Math.round(completedCount / levels.length * 100) : 0;
  React.useEffect(() => () => { if (flightTimer.current) clearTimeout(flightTimer.current); }, []);

  const handleComplete = async (level: GoalMapLevel) => {
    if (saving) return;
    setSaving(true);
    try {
      const { mapCompleted, error } = await completeLevel(map, level, levels);
      if (error) { toast.error(error); return; }
      await refresh();
      setMap(previous => ({ ...previous, xp_earned: previous.xp_earned + DIFFICULTY_XP[previous.difficulty], ...(mapCompleted ? { status: 'completed', completed_at: new Date().toISOString() } : {}) }));
      setSelected(null);
      if (mapCompleted) setCelebrate(true);
      else {
        setReward(level.title);
        if (flightTimer.current) clearTimeout(flightTimer.current);
        flightTimer.current = setTimeout(() => setReward(null), 2200);
      }
      onRefresh();
    } catch { toast.error('Level could not be completed'); } finally { setSaving(false); }
  };
  const jumpToCurrent = () => viewport.current?.querySelector('[data-current-level="true"]')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });

  return <MotionConfig reducedMotion="user"><div className="adventure-world adventure-stage fixed inset-0 z-[60] flex flex-col overflow-hidden">
    <header className="adventure-hud relative z-20 px-3 py-3 sm:px-6 sm:py-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <Button variant="ghost" size="icon" className="adventure-hud-button shrink-0" aria-label="Back to goal maps" onClick={onBack}><ArrowLeft /></Button>
        <div className="min-w-0 text-center"><p className="adventure-gold mb-1 text-[10px] font-bold uppercase">{theme.name} · {DIFFICULTY_META[map.difficulty].label}</p><h1 className="truncate text-lg font-bold sm:text-2xl">{map.name}</h1></div>
        <div className="flex shrink-0 items-center gap-2"><span className="adventure-gold hidden items-center gap-1 text-sm font-bold sm:flex"><Zap className="h-4 w-4" />{map.xp_earned} XP</span><Button variant="ghost" size="icon" className="adventure-hud-button" aria-label="Delete map" onClick={() => setDeleteOpen(true)}><Trash2 /></Button></div>
      </div>
      <div className="mx-auto mt-3 flex max-w-3xl items-center gap-3"><span className="shrink-0 text-[11px]">{completedCount} / {levels.length} cleared</span><div className="adventure-track h-2 flex-1 overflow-hidden rounded-full" role="progressbar" aria-label="Journey progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><motion.div className="adventure-progress h-full rounded-full" animate={{ width: `${progress}%` }} transition={{ duration: 1 }} /></div><span className="adventure-gold text-xs font-bold">{progress}%</span></div>
    </header>
    <div ref={viewport} className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
      {loading ? <div className="flex h-64 items-center justify-center gap-3"><LoaderCircle className="h-6 w-6 animate-spin" />Loading journey</div> : levels.length ? <JourneyTerrain levels={levels} themeId={theme.id} finalDestination={map.final_destination} completed={map.status === 'completed'} onSelect={level => { if (level.status === 'locked') toast.message('Level locked', { description: 'Complete the previous level first.' }); else setSelected(level); }} /> : <div className="py-24 text-center">No levels in this journey.</div>}
    </div>
    <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 flex justify-center"><Button className="adventure-cta pointer-events-auto gap-2" onClick={jumpToCurrent}><Navigation className="h-4 w-4" />{map.status === 'completed' ? 'Final destination' : 'Current quest'}</Button></div>
    <Dialog open={!!selected} onOpenChange={open => { if (!open && !saving) setSelected(null); }}><DialogContent overlayClassName="z-[70]" className="z-[71] max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg sm:max-w-md">{selected && <>
      <div className="flex items-center gap-4"><img src={selected.status === 'completed' ? gameProps.treasure : gameProps.checkpoint} alt="" width={88} height={88} className="h-22 w-22 object-contain" /><div><p className="mb-1 text-xs font-semibold text-muted-foreground">QUEST {selected.level_number} · +{DIFFICULTY_XP[map.difficulty]} XP</p><DialogTitle className="text-xl">{selected.title}</DialogTitle></div></div>
      <DialogDescription>{selected.description || `Milestone ${selected.level_number} on the way to ${map.final_destination}.`}</DialogDescription>
      {selected.completion_criteria && <div className="border-y border-border py-4"><p className="mb-2 text-xs font-semibold text-muted-foreground">OBJECTIVE</p><p className="text-sm">{selected.completion_criteria}</p></div>}
      {selected.reward_badge && <p className="flex items-center gap-2 text-sm"><Star className="h-4 w-4 text-ios-yellow" />{selected.reward_badge}</p>}
      {selected.notes && <p className="text-sm text-muted-foreground">{selected.notes}</p>}
      <Button disabled={saving || selected.status === 'completed'} onClick={() => handleComplete(selected)}>{saving ? <LoaderCircle className="animate-spin" /> : <Check />}{selected.status === 'completed' ? 'Quest completed' : saving ? 'Saving…' : `Complete quest · +${DIFFICULTY_XP[map.difficulty]} XP`}</Button>
    </>}</DialogContent></Dialog>
    <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}><DialogContent overlayClassName="z-[70]" className="z-[71] w-[calc(100%-2rem)]"><DialogTitle>Delete this journey?</DialogTitle><DialogDescription>This permanently removes the map and its levels.</DialogDescription><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button><Button variant="destructive" onClick={async () => { try { await deleteGoalMap(map.id); toast.success('Map deleted'); onBack(); onRefresh(); } catch { toast.error('Map could not be deleted'); } }}>Delete map</Button></div></DialogContent></Dialog>
    <AnimatePresence>{reward && <motion.div className="adventure-arrival" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><motion.div className="adventure-arrival-content" initial={{ scale: .5, y: 70 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 1.1, y: -30 }} transition={{ type: 'spring', damping: 16 }}><motion.img src={gameProps.treasure} width={140} height={140} alt="" className="mx-auto h-32 w-32 object-contain" animate={reduced ? {} : { y: [0, -12, 0], rotate: [-4, 4, -4] }} transition={{ duration: 1.5, repeat: Infinity }} /><p className="adventure-gold text-2xl font-extrabold">Quest cleared!</p><p className="mt-2 max-w-64 text-sm">{reward}</p><p className="adventure-gold mt-3 text-lg font-bold">+{DIFFICULTY_XP[map.difficulty]} XP</p></motion.div></motion.div>}</AnimatePresence>
    {celebrate && <JourneyCelebration map={map} count={levels.length} onClose={() => setCelebrate(false)} />}
  </div></MotionConfig>;
}

export function JourneyTerrain({ levels, themeId, finalDestination, completed, onSelect }: { levels: GoalMapLevel[]; themeId: ThemeId; finalDestination: string; completed: boolean; onSelect: (level: GoalMapLevel) => void }) {
  const reduced = useReducedMotion();
  const height = Math.max(1480, levels.length * 220 + 380);
  const positions = useMemo(() => levels.map((_, i) => ({ x: [36, 63, 43, 66][i % 4], y: height - 200 - i * 220 })), [levels, height]);
  const destination = { x: 50, y: 155 };
  const points = [...positions, destination];
  const route = (items: typeof points) => items.reduce((d, p, i) => { const previous = items[i - 1]; return !previous ? `M ${p.x * 10} ${p.y}` : `${d} C ${previous.x * 10} ${(previous.y + p.y) / 2}, ${p.x * 10} ${(previous.y + p.y) / 2}, ${p.x * 10} ${p.y}`; }, '');
  const cleared = levels.filter(l => l.status === 'completed').length;
  const current = levels.findIndex(l => l.status === 'available' || l.status === 'in_progress');
  const container = useRef<HTMLDivElement>(null);
  const [canvasWidth, setCanvasWidth] = useState(0);
  React.useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setCanvasWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const artwork = themeId === 'fantasy' ? kingdomWorld : worldArtwork[themeId];
  const artworkRatio = themeId === 'fantasy' ? 1920 / 1024 : 512 / 480;
  const sceneryTiles = canvasWidth > 0 ? Math.ceil(height / (canvasWidth * artworkRatio)) : 1;
  React.useEffect(() => { const id = requestAnimationFrame(() => container.current?.querySelector('[data-current-level="true"]')?.scrollIntoView({ block: 'center', behavior: 'auto' })); return () => cancelAnimationFrame(id); }, []);
  return <div ref={container} className="adventure-map-canvas relative w-full" style={{ height }}>
    <div className="adventure-scenery" aria-hidden="true">
      {Array.from({ length: sceneryTiles }, (_, i) => <img key={i} src={artwork} alt="" width={themeId === 'fantasy' ? 1024 : 480} height={themeId === 'fantasy' ? 1920 : 512} className={`adventure-terrain ${i % 2 ? 'adventure-terrain-reflected' : ''}`} />)}
    </div>
    {!reduced && <motion.img src={gameProps.balloon} alt="" width={90} height={130} className="adventure-balloon right-[8%] top-[38%]" animate={{ y: [0, -32, 0], x: [0, 18, 0], rotate: [-4, 4, -4] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }} />}
    <svg viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <path d={route(points)} fill="none" className="adventure-route-shadow" strokeWidth={12} strokeLinecap="round" />
      <path d={route(points)} fill="none" className="adventure-route" strokeWidth={5} strokeDasharray="2 23" strokeLinecap="round" />
      {cleared > 0 && <motion.path d={route(points.slice(0, cleared + 1))} fill="none" className="adventure-route-earned" strokeWidth={5} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 1.7 }} />}
    </svg>
    {levels.map((level, i) => { const p = positions[i]; const active = i === current; const done = level.status === 'completed'; return <div key={level.id} data-current-level={active ? 'true' : undefined} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: p.y }}>
      <motion.div initial={reduced ? false : { opacity: 0, scale: .4, y: 30 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={{ once: true, margin: '100px' }} transition={{ type: 'spring', stiffness: 160, damping: 15 }} animate={active && !reduced ? { y: [0, -9, 0] } : {}}>
        <Button variant="ghost" aria-label={`Quest ${level.level_number}: ${level.title}, ${level.status}`} onClick={() => onSelect(level)} className={`group h-auto flex-col gap-0 whitespace-normal bg-transparent p-0 hover:bg-transparent ${active ? 'adventure-node-current' : done ? 'adventure-node-complete' : 'adventure-node-locked'}`}>
          {active && <span className="adventure-current-label mb-1">CURRENT QUEST</span>}
          <span className="adventure-waypoint"><img src={gameProps.checkpoint} width={122} height={122} alt="" loading="lazy" /><span className="adventure-level-number">{done ? <Check className="h-5 w-5" strokeWidth={3} /> : level.status === 'locked' ? <Lock className="h-4 w-4" /> : level.level_number}</span></span>
          <span className="adventure-node-title">{level.title || `Quest ${level.level_number}`}</span>
        </Button>
      </motion.div>
    </div>; })}
    <div data-current-level={completed ? 'true' : undefined} className="adventure-destination absolute left-1/2 top-7 flex -translate-x-1/2 flex-col items-center"><motion.img src={gameProps.trophy} alt="Final destination trophy" width={180} height={180} className="h-40 w-40 object-contain" animate={reduced ? {} : { y: [0, -10, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }} /><span className="adventure-node-title flex items-center gap-2 font-semibold"><Flag className="h-4 w-4 shrink-0" />{finalDestination}</span></div>
  </div>;
}

function JourneyCelebration({ map, count, onClose }: { map: GoalMap; count: number; onClose: () => void }) {
  const { playCelebration } = useSoundEffects();
  const reduced = useReducedMotion();
  React.useEffect(() => { playCelebration(); }, [playCelebration]);
  const days = Math.max(1, Math.round((Date.now() - new Date(map.started_at).getTime()) / 86400000));
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent overlayClassName="z-[70]" className="z-[71] w-[calc(100%-2rem)] text-center"><motion.img src={gameProps.trophy} width={180} height={180} alt="Journey trophy" className="mx-auto h-44 w-44 object-contain" animate={reduced ? {} : { rotate: [-5, 5, -5], y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity }} /><DialogTitle className="text-2xl">Journey conquered!</DialogTitle><DialogDescription>You reached {map.final_destination}</DialogDescription><div className="grid grid-cols-3 gap-3 border-y border-border py-5">{[{ label: 'Quests', value: count }, { label: 'XP earned', value: map.xp_earned }, { label: 'Days', value: days }].map(stat => <div key={stat.label}><p className="text-xl font-bold">{stat.value}</p><p className="text-xs text-muted-foreground">{stat.label}</p></div>)}</div><Button onClick={onClose}><Trophy />View your journey</Button></DialogContent></Dialog>;
}
