import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Lock, Check, Sparkles, Trophy, X, Flag, Trash2 } from 'lucide-react';
import { GoalMap, GoalMapLevel, useGoalMapLevels, completeLevel, deleteGoalMap } from './hooks';
import { THEMES, ThemeId, DIFFICULTY_META, DIFFICULTY_XP } from './themes';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { toast } from 'sonner';

interface Props {
  map: GoalMap;
  onBack: () => void;
  onRefresh: () => void;
}

export function MapJourneyView({ map: initialMap, onBack, onRefresh }: Props) {
  const [map, setMap] = useState(initialMap);
  const { levels, refresh } = useGoalMapLevels(map.id);
  const [selected, setSelected] = useState<GoalMapLevel | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  const theme = THEMES[(map.theme as ThemeId) ?? 'fantasy'] ?? THEMES.fantasy;
  const completedCount = levels.filter((l) => l.status === 'completed').length;
  const progress = levels.length ? Math.round((completedCount / levels.length) * 100) : 0;

  const handleComplete = async (level: GoalMapLevel) => {
    const { mapCompleted, error } = await completeLevel(map, level, levels);
    if (error) {
      toast.error(error);
      return;
    }
    await refresh();
    const newXp = map.xp_earned + DIFFICULTY_XP[map.difficulty];
    setMap({ ...map, xp_earned: newXp, ...(mapCompleted ? { status: 'completed', completed_at: new Date().toISOString() } : {}) });
    setSelected(null);
    if (mapCompleted) {
      setCelebrate(true);
    } else {
      toast.success(`Level complete! +${DIFFICULTY_XP[map.difficulty]} XP`);
    }
    onRefresh();
  };

  const handleDelete = async () => {
    if (!confirm('Delete this map permanently?')) return;
    await deleteGoalMap(map.id);
    toast.success('Map deleted');
    onBack();
    onRefresh();
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-hidden" style={{ background: theme.background }}>
      {/* Layered ambience */}
      <Starfield />
      <ParallaxOrbs theme={theme} />
      <FloatingDecor decorations={theme.decorations} />
      <VignetteFrame theme={theme} />

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 pt-4 pb-3 backdrop-blur-md bg-black/30 border-b border-white/10">

        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium backdrop-blur"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="text-center">
          <div className={`text-base sm:text-lg font-bold ${theme.ink}`}>{map.name}</div>
          <div className="text-xs text-white/70">
            {completedCount}/{levels.length} levels · {progress}% · {map.xp_earned} XP
          </div>
        </div>
        <button
          onClick={handleDelete}
          className="p-2 rounded-xl bg-white/10 hover:bg-red-500/30 text-white backdrop-blur"
          aria-label="Delete map"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="relative z-10 px-4 sm:px-6 pt-2">
        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: theme.pathColor, boxShadow: `0 0 16px ${theme.glow}` }}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Journey */}
      <div className="relative z-10 h-[calc(100%-110px)] overflow-y-auto px-4 pb-32 pt-6">
        <JourneyPath
          levels={levels}
          theme={theme}
          mapCompleted={map.status === 'completed'}
          onSelect={(l) => {
            if (l.status === 'locked') {
              toast.message('Locked', { description: 'Complete the previous level first.' });
              return;
            }
            setSelected(l);
          }}
          finalDestination={map.final_destination}
        />
      </div>

      {/* Level detail */}
      <AnimatePresence>
        {selected && (
          <LevelDetailSheet
            level={selected}
            onClose={() => setSelected(null)}
            onComplete={() => handleComplete(selected)}
            xpReward={DIFFICULTY_XP[map.difficulty]}
            themeId={theme.id}
          />
        )}
      </AnimatePresence>

      {celebrate && (
        <JourneyCompleteCelebration
          map={map}
          totalLevels={levels.length}
          onClose={() => {
            setCelebrate(false);
            onRefresh();
          }}
        />
      )}
    </div>
  );
}

/* ---------- Journey path with curved SVG ---------- */

function JourneyPath({
  levels,
  theme,
  mapCompleted,
  onSelect,
  finalDestination,
}: {
  levels: GoalMapLevel[];
  theme: (typeof THEMES)[ThemeId];
  mapCompleted: boolean;
  onSelect: (l: GoalMapLevel) => void;
  finalDestination: string;
}) {
  // Positions: alternating S-curve, vertical layout
  const ROW = 160;
  const positions = useMemo(() => {
    return levels.map((_, i) => {
      const side = i % 2 === 0 ? 0.25 : 0.75; // x ratio
      const wobble = Math.sin(i * 0.9) * 0.05;
      return { xRatio: side + wobble, y: 80 + i * ROW };
    });
  }, [levels]);

  const height = (levels.length + 1) * ROW + 160;
  const completedIdx = levels.findIndex((l) => l.status !== 'completed');
  const progressedTo = completedIdx === -1 ? levels.length : completedIdx;

  return (
    <div className="relative max-w-3xl mx-auto" style={{ height }}>
      {/* SVG path */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        preserveAspectRatio="none"
        viewBox={`0 0 100 ${height}`}
      >
        <defs>
          <linearGradient id="pathGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.pathColor} stopOpacity="0.9" />
            <stop offset="100%" stopColor={theme.pathColor} stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path
          d={buildPath(positions, height)}
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1.6"
          fill="none"
          strokeDasharray="0.8 2.4"
          strokeLinecap="round"
        />
        <motion.path
          d={buildPath(positions.slice(0, progressedTo + 1), height)}
          stroke="url(#pathGrad)"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: 'easeInOut' }}
          style={{ filter: `drop-shadow(0 0 6px ${theme.glow})` }}
        />
        {/* Animated comet traveling along completed path */}
        {progressedTo > 0 && (
          <circle r="1.2" fill="#ffffff" style={{ filter: `drop-shadow(0 0 5px ${theme.glow})` }}>
            <animateMotion
              dur="5s"
              repeatCount="indefinite"
              rotate="auto"
              path={buildPath(positions.slice(0, progressedTo + 1), height)}
            />
          </circle>
        )}


      </svg>

      {/* Nodes */}
      {levels.map((l, i) => {
        const p = positions[i];
        return (
          <LevelNode
            key={l.id}
            level={l}
            index={i}
            xRatio={p.xRatio}
            y={p.y}
            theme={theme}
            onSelect={() => onSelect(l)}
          />
        );
      })}

      {/* Final destination flag */}
      <FinalFlag
        y={height - 140}
        theme={theme}
        completed={mapCompleted}
        label={finalDestination}
      />
    </div>
  );
}

function buildPath(positions: { xRatio: number; y: number }[], _h: number) {
  if (!positions.length) return '';
  const pts = positions.map((p) => ({ x: p.xRatio * 100, y: p.y }));
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const cur = pts[i];
    const midY = (prev.y + cur.y) / 2;
    d += ` C ${prev.x} ${midY}, ${cur.x} ${midY}, ${cur.x} ${cur.y}`;
  }
  return d;
}

function LevelNode({
  level,
  index,
  xRatio,
  y,
  theme,
  onSelect,
}: {
  level: GoalMapLevel;
  index: number;
  xRatio: number;
  y: number;
  theme: (typeof THEMES)[ThemeId];
  onSelect: () => void;
}) {
  const status = level.status;
  const isLocked = status === 'locked';
  const isCompleted = status === 'completed';
  const isAvailable = status === 'available' || status === 'in_progress';

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.06, type: 'spring', stiffness: 200 }}
      whileHover={!isLocked ? { scale: 1.08 } : {}}
      whileTap={!isLocked ? { scale: 0.95 } : {}}
      onClick={onSelect}
      className="absolute -translate-x-1/2 -translate-y-1/2 group"
      style={{ left: `${xRatio * 100}%`, top: y }}
    >
      <div className="relative flex flex-col items-center">
        {/* Rotating conic ring for available */}
        {isAvailable && (
          <>
            <motion.div
              className="absolute w-24 h-24 rounded-full"
              style={{
                background: `conic-gradient(from 0deg, transparent, ${theme.pathColor}, transparent)`,
                filter: 'blur(2px)',
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            />
            <motion.div
              className="absolute w-20 h-20 rounded-full"
              style={{ background: theme.glow }}
              animate={{ scale: [1, 1.5, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
          </>
        )}
        {/* Floating star above completed */}
        {isCompleted && (
          <motion.div
            className="absolute -top-3 text-yellow-300 text-sm pointer-events-none"
            animate={{ y: [-2, -6, -2], rotate: [0, 15, -15, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            style={{ filter: `drop-shadow(0 0 6px ${theme.glow})` }}
          >
            ⭐
          </motion.div>
        )}
        <div
          className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center font-bold text-xl shadow-2xl border-2 overflow-hidden ${
            isCompleted
              ? `bg-gradient-to-br ${theme.nodeGradient} border-white/60 text-white`
              : isAvailable
              ? 'bg-gradient-to-br from-white/95 to-white/75 border-white text-foreground'
              : 'bg-black/50 border-white/20 text-white/40'
          }`}
          style={isAvailable ? { boxShadow: `0 0 35px ${theme.glow}` } : undefined}
        >
          {/* Inner shine */}
          {(isAvailable || isCompleted) && (
            <div
              className="absolute inset-0 opacity-40 pointer-events-none"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.6) 0%, transparent 50%)',
              }}
            />
          )}
          {isLocked ? (
            <Lock className="w-6 h-6" />
          ) : isCompleted ? (
            <Check className="w-7 h-7 relative z-10" strokeWidth={3} />
          ) : (
            <span className="relative z-10">{level.level_number}</span>
          )}
        </div>

        <div
          className={`mt-2 px-2.5 py-1 rounded-lg text-xs font-medium backdrop-blur-md max-w-[140px] text-center ${
            isLocked ? 'bg-black/30 text-white/50' : 'bg-black/40 text-white'
          }`}
        >
          {level.title || `Level ${level.level_number}`}
        </div>
      </div>
    </motion.button>
  );
}

function FinalFlag({
  y,
  theme,
  completed,
  label,
}: {
  y: number;
  theme: (typeof THEMES)[ThemeId];
  completed: boolean;
  label: string;
}) {
  return (
    <motion.div
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.4, type: 'spring' }}
      className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center"
      style={{ top: y }}
    >
      <motion.div
        animate={completed ? { rotate: [0, -10, 10, 0] } : {}}
        transition={{ repeat: Infinity, duration: 3 }}
        className={`w-24 h-24 sm:w-28 sm:h-28 rounded-3xl flex items-center justify-center shadow-2xl bg-gradient-to-br ${theme.nodeGradient} border-4 border-white/60`}
        style={{ boxShadow: `0 0 60px ${theme.glow}` }}
      >
        {completed ? (
          <Trophy className="w-12 h-12 text-white" />
        ) : (
          <Flag className="w-12 h-12 text-white" />
        )}
      </motion.div>
      <div className="mt-3 px-4 py-2 rounded-xl bg-black/50 backdrop-blur text-white text-sm font-semibold max-w-[260px] text-center">
        🏆 {label}
      </div>
    </motion.div>
  );
}

/* ---------- Decorations ---------- */

function Starfield() {
  const stars = useMemo(
    () =>
      Array.from({ length: 80 }).map(() => ({
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 2 + 0.5,
        delay: Math.random() * 4,
        duration: 2 + Math.random() * 3,
      })),
    [],
  );
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {stars.map((s, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size }}
          animate={{ opacity: [0.2, 1, 0.2], scale: [1, 1.4, 1] }}
          transition={{ duration: s.duration, repeat: Infinity, delay: s.delay, ease: 'easeInOut' }}
        />
      ))}
      {/* Shooting stars */}
      {Array.from({ length: 3 }).map((_, i) => (
        <motion.div
          key={`shoot-${i}`}
          className="absolute h-px w-24 bg-gradient-to-r from-transparent via-white to-transparent"
          style={{ top: `${10 + i * 25}%`, left: '-10%' }}
          animate={{ x: ['0vw', '120vw'], opacity: [0, 1, 0] }}
          transition={{ duration: 2.5, repeat: Infinity, delay: i * 4 + 2, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

function ParallaxOrbs({ theme }: { theme: (typeof THEMES)[ThemeId] }) {
  const orbs = useMemo(
    () =>
      Array.from({ length: 6 }).map((_, i) => ({
        x: (i * 37) % 100,
        y: (i * 53) % 100,
        size: 120 + Math.random() * 180,
        delay: Math.random() * 3,
        duration: 10 + Math.random() * 8,
      })),
    [],
  );
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {orbs.map((o, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-3xl opacity-40"
          style={{
            left: `${o.x}%`,
            top: `${o.y}%`,
            width: o.size,
            height: o.size,
            background: theme.glow,
          }}
          animate={{ x: [0, 40, -20, 0], y: [0, -30, 20, 0] }}
          transition={{ duration: o.duration, repeat: Infinity, delay: o.delay, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

function VignetteFrame({ theme }: { theme: (typeof THEMES)[ThemeId] }) {
  return (
    <>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.55) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none border-[6px] rounded-none"
        style={{ borderColor: 'transparent', boxShadow: `inset 0 0 120px ${theme.glow}` }}
      />
    </>
  );
}

function FloatingDecor({ decorations }: { decorations: string[] }) {

  const items = useMemo(() => {
    return Array.from({ length: 14 }).map((_, i) => ({
      char: decorations[i % decorations.length],
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 18 + Math.random() * 24,
      delay: Math.random() * 4,
      duration: 6 + Math.random() * 6,
    }));
  }, [decorations]);
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {items.map((it, i) => (
        <motion.div
          key={i}
          className="absolute opacity-30"
          style={{ left: `${it.x}%`, top: `${it.y}%`, fontSize: it.size }}
          animate={{ y: [0, -20, 0], rotate: [0, 8, -8, 0] }}
          transition={{ duration: it.duration, repeat: Infinity, delay: it.delay, ease: 'easeInOut' }}
        >
          {it.char}
        </motion.div>
      ))}
    </div>
  );
}

/* ---------- Level detail sheet ---------- */

function LevelDetailSheet({
  level,
  onClose,
  onComplete,
  xpReward,
  themeId,
}: {
  level: GoalMapLevel;
  onClose: () => void;
  onComplete: () => void;
  xpReward: number;
  themeId: ThemeId;
}) {
  const theme = THEMES[themeId];
  const canComplete = level.status === 'available' || level.status === 'in_progress';
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
        style={{ background: theme.background }}
      >
        <div className="p-6 text-white">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${theme.nodeGradient} flex items-center justify-center font-bold text-lg`}
              >
                {level.level_number}
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-white/60">
                  Level {level.level_number}
                </div>
                <h3 className="text-xl font-bold">{level.title}</h3>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>

          {level.description && (
            <p className="mt-4 text-white/80 leading-relaxed text-sm">{level.description}</p>
          )}
          {level.completion_criteria && (
            <div className="mt-4 p-3 rounded-xl bg-white/10 backdrop-blur">
              <div className="text-xs text-white/60 uppercase tracking-wider mb-1">
                Completion criteria
              </div>
              <div className="text-sm">{level.completion_criteria}</div>
            </div>
          )}
          {level.reward_badge && (
            <div className="mt-3 p-3 rounded-xl bg-white/10 backdrop-blur flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="text-sm">Reward: {level.reward_badge}</span>
            </div>
          )}
          {level.notes && (
            <div className="mt-3 text-sm text-white/70 italic">"{level.notes}"</div>
          )}

          {level.status === 'completed' ? (
            <div className="mt-6 w-full py-3 rounded-2xl bg-emerald-500/30 text-center font-semibold flex items-center justify-center gap-2">
              <Check className="w-5 h-5" /> Completed
            </div>
          ) : (
            <button
              disabled={!canComplete}
              onClick={onComplete}
              className="mt-6 w-full py-3.5 rounded-2xl bg-white text-black font-bold disabled:opacity-50 hover:scale-[1.02] transition-transform shadow-xl"
            >
              {canComplete ? `Complete Level · +${xpReward} XP` : 'Locked'}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------- Final celebration ---------- */

const CONFETTI = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#007AFF', '#AF52DE', '#FF2D55'];

function JourneyCompleteCelebration({
  map,
  totalLevels,
  onClose,
}: {
  map: GoalMap;
  totalLevels: number;
  onClose: () => void;
}) {
  const { playCelebration } = useSoundEffects();
  React.useEffect(() => {
    playCelebration();
  }, [playCelebration]);

  const started = new Date(map.started_at);
  const finished = new Date();
  const days = Math.max(1, Math.round((finished.getTime() - started.getTime()) / 86400000));

  const confetti = useMemo(
    () =>
      Array.from({ length: 120 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
        delay: Math.random() * 2,
        size: 4 + Math.random() * 8,
      })),
    [],
  );

  return (
    <div className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-hidden">
      {confetti.map((c) => (
        <div
          key={c.id}
          className="absolute rounded-sm animate-confetti-fall"
          style={{
            left: `${c.x}%`,
            top: '-20px',
            backgroundColor: c.color,
            width: c.size,
            height: c.size,
            animationDelay: `${c.delay}s`,
            animationDuration: `${2.5 + Math.random() * 2}s`,
          }}
        />
      ))}

      {/* Firework rings */}
      {Array.from({ length: 5 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border-2"
          style={{
            borderColor: CONFETTI[i % CONFETTI.length],
            left: `${20 + i * 15}%`,
            top: `${20 + (i % 2) * 40}%`,
          }}
          initial={{ width: 0, height: 0, opacity: 0.9 }}
          animate={{ width: 200, height: 200, opacity: 0, x: -100, y: -100 }}
          transition={{ duration: 1.6, delay: i * 0.3, repeat: Infinity, repeatDelay: 1 }}
        />
      ))}

      <motion.div
        initial={{ scale: 0.6, opacity: 0, y: 40 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        className="ios-card max-w-md w-full p-8 text-center relative"
      >
        <motion.div
          animate={{ rotate: [0, -8, 8, -8, 0] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          className="w-28 h-28 mx-auto mb-5 rounded-full bg-gradient-to-br from-yellow-400 via-orange-500 to-pink-500 flex items-center justify-center shadow-glow"
        >
          <Trophy className="w-14 h-14 text-white" />
        </motion.div>
        <h2 className="text-3xl font-extrabold mb-2 bg-gradient-to-r from-yellow-400 to-pink-500 bg-clip-text text-transparent">
          Journey Complete!
        </h2>
        <p className="text-muted-foreground mb-5">
          You reached <strong className="text-foreground">{map.final_destination}</strong>
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6 text-left">
          <Stat label="Levels" value={`${totalLevels}`} />
          <Stat label="XP Earned" value={`${map.xp_earned + DIFFICULTY_XP[map.difficulty]}`} />
          <Stat label="Days Taken" value={`${days}`} />
          <Stat label="Difficulty" value={DIFFICULTY_META[map.difficulty].label} />
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90"
        >
          Save to Memories
        </button>
      </motion.div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-accent/40 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg font-bold">{value}</div>
    </div>
  );
}
